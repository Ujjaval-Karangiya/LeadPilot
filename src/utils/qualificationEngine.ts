import type {
  Campaign,
  Lead,
  QualificationCategory,
  QualificationDimension,
  QualificationResult,
} from '../types/domain';

function parseExperienceRange(range: string): { min: number; max: number } {
  const match = range.match(/(\d+)\s*[-–to]+\s*(\d+)/i);
  if (match) return { min: Number(match[1]), max: Number(match[2]) };
  const single = range.match(/(\d+)/);
  if (single) return { min: Number(single[1]), max: Number(single[1]) + 3 };
  return { min: 0, max: 5 };
}

export function categorizeScore(
  overallScore: number,
  missingCount: number
): QualificationCategory {
  if (missingCount >= 3) return 'Insufficient Information';
  if (overallScore >= 85) return 'Excellent Match';
  if (overallScore >= 70) return 'Good Match';
  if (overallScore >= 50) return 'Partial Match';
  return 'Low Match';
}

/**
 * Evaluates a lead against a campaign's requirements and weights.
 * Strict rules:
 * - Never invents candidate information
 * - Missing information is marked 'Unknown' with null score
 * - Explains every dimension with explicit evidence
 * - Never auto-rejects candidates
 */
export function evaluateLeadQualification(
  lead: Lead,
  campaign: Campaign,
  evaluatedBy: string,
  modelName = 'LeadPilot Rule-Based Evaluator (Demo Mode)'
): QualificationResult {
  const w = campaign.weights;
  const req = campaign.requirements;
  const missingInformation: string[] = [];

  // 1. Technical Skills
  let skillsDim: QualificationDimension;
  if (!lead.technicalSkills || lead.technicalSkills.length === 0) {
    missingInformation.push('Technical skills');
    skillsDim = {
      score: null,
      maxScore: w.skills,
      status: 'Unknown',
      evidence: 'Unknown — no technical skills recorded on this lead profile.',
    };
  } else if (req.requiredSkills.length === 0) {
    skillsDim = {
      score: w.skills,
      maxScore: w.skills,
      status: 'Matched',
      evidence: `Candidate lists: ${lead.technicalSkills.join(', ')}. Campaign has no restricted skill list.`,
    };
  } else {
    const leadSkillsLower = lead.technicalSkills.map((s) => s.toLowerCase().trim());
    const matched = req.requiredSkills.filter((rs) =>
      leadSkillsLower.some((ls) => ls.includes(rs.toLowerCase()) || rs.toLowerCase().includes(ls))
    );
    const ratio = matched.length / Math.min(req.requiredSkills.length, 3);
    const clampedRatio = Math.min(1, ratio);
    const score = Math.round(w.skills * clampedRatio);
    skillsDim = {
      score,
      maxScore: w.skills,
      status: clampedRatio >= 0.66 ? 'Matched' : clampedRatio > 0 ? 'Partial' : 'Mismatch',
      evidence:
        matched.length > 0
          ? `Matched ${matched.length} target skill(s): ${matched.join(', ')}.`
          : `No overlap found between candidate skills (${lead.technicalSkills.join(', ')}) and campaign target (${req.requiredSkills.join(', ')}).`,
    };
  }

  // 2. Experience
  let expDim: QualificationDimension;
  if (lead.experienceYears === null || lead.experienceYears === undefined) {
    missingInformation.push('Experience years');
    expDim = {
      score: null,
      maxScore: w.experience,
      status: 'Unknown',
      evidence: 'Unknown — years of experience not specified.',
    };
  } else {
    const { min, max } = parseExperienceRange(req.experienceRange);
    if (lead.experienceYears >= min && lead.experienceYears <= max) {
      expDim = {
        score: w.experience,
        maxScore: w.experience,
        status: 'Matched',
        evidence: `${lead.experienceYears} yr(s) fits target range (${req.experienceRange}).`,
      };
    } else if (Math.abs(lead.experienceYears - max) <= 1.5 || Math.abs(lead.experienceYears - min) <= 1) {
      expDim = {
        score: Math.round(w.experience * 0.6),
        maxScore: w.experience,
        status: 'Partial',
        evidence: `${lead.experienceYears} yr(s) is close to target range (${req.experienceRange}).`,
      };
    } else {
      expDim = {
        score: Math.round(w.experience * 0.2),
        maxScore: w.experience,
        status: 'Mismatch',
        evidence: `${lead.experienceYears} yr(s) is outside target range (${req.experienceRange}).`,
      };
    }
  }

  // 3. Education / Graduation
  let eduDim: QualificationDimension;
  if (!lead.education && !lead.graduationMonthYear) {
    missingInformation.push('Education & graduation date');
    eduDim = {
      score: null,
      maxScore: w.education,
      status: 'Unknown',
      evidence: 'Unknown — education and graduation date are not recorded.',
    };
  } else {
    const targetGrad = req.graduationTarget.toLowerCase().trim();
    const leadGrad = (lead.graduationMonthYear || '').toLowerCase().trim();
    if (!targetGrad) {
      eduDim = {
        score: w.education,
        maxScore: w.education,
        status: 'Matched',
        evidence: `Education recorded: ${lead.education || 'Provided'} (${lead.graduationMonthYear || 'Grad date N/A'}).`,
      };
    } else if (leadGrad && (leadGrad.includes(targetGrad) || targetGrad.includes(leadGrad))) {
      eduDim = {
        score: w.education,
        maxScore: w.education,
        status: 'Matched',
        evidence: `Graduation (${lead.graduationMonthYear}) aligns with target (${req.graduationTarget}).`,
      };
    } else if (leadGrad) {
      const targetYear = targetGrad.match(/\d{4}/)?.[0];
      const leadYear = leadGrad.match(/\d{4}/)?.[0];
      if (targetYear && leadYear && targetYear === leadYear) {
        eduDim = {
          score: Math.round(w.education * 0.75),
          maxScore: w.education,
          status: 'Partial',
          evidence: `Same graduation year (${leadYear}) as target (${req.graduationTarget}), different month.`,
        };
      } else {
        eduDim = {
          score: Math.round(w.education * 0.35),
          maxScore: w.education,
          status: 'Mismatch',
          evidence: `Graduation (${lead.graduationMonthYear}) differs from target (${req.graduationTarget}).`,
        };
      }
    } else {
      missingInformation.push('Graduation month/year');
      eduDim = {
        score: Math.round(w.education * 0.4),
        maxScore: w.education,
        status: 'Partial',
        evidence: `Education (${lead.education}) provided, but graduation month/year is Unknown.`,
      };
    }
  }

  // 4. Location
  let locDim: QualificationDimension;
  if (!lead.location) {
    missingInformation.push('Location');
    locDim = {
      score: null,
      maxScore: w.location,
      status: 'Unknown',
      evidence: 'Unknown — candidate location not provided.',
    };
  } else if (req.locations.length === 0) {
    locDim = {
      score: w.location,
      maxScore: w.location,
      status: 'Matched',
      evidence: `Location (${lead.location}) recorded; no location restriction on campaign.`,
    };
  } else {
    const locLower = lead.location.toLowerCase();
    const matchedLoc = req.locations.some(
      (l) =>
        locLower.includes(l.toLowerCase()) ||
        (l.toLowerCase() === 'usa' && (locLower.includes('united states') || /\b[A-Z]{2}\b/.test(lead.location)))
    );
    locDim = {
      score: matchedLoc ? w.location : Math.round(w.location * 0.25),
      maxScore: w.location,
      status: matchedLoc ? 'Matched' : 'Mismatch',
      evidence: matchedLoc
        ? `Location "${lead.location}" matches campaign target (${req.locations.join(', ')}).`
        : `Location "${lead.location}" does not match target (${req.locations.join(', ')}).`,
    };
  }

  // 5. Employment Interest
  let empDim: QualificationDimension;
  if (!lead.employmentInterest || lead.employmentInterest.toLowerCase() === 'unknown') {
    missingInformation.push('Employment interest');
    empDim = {
      score: null,
      maxScore: w.employmentInterest,
      status: 'Unknown',
      evidence: 'Unknown — employment interest has not been verified.',
    };
  } else {
    const targetEmp = req.employmentInterest.toLowerCase();
    const leadEmp = lead.employmentInterest.toLowerCase();
    const matches = !targetEmp || leadEmp.includes(targetEmp) || targetEmp.includes(leadEmp);
    empDim = {
      score: matches ? w.employmentInterest : Math.round(w.employmentInterest * 0.3),
      maxScore: w.employmentInterest,
      status: matches ? 'Matched' : 'Mismatch',
      evidence: matches
        ? `Employment interest (${lead.employmentInterest}) aligns with campaign (${req.employmentInterest}).`
        : `Employment interest (${lead.employmentInterest}) differs from campaign (${req.employmentInterest}).`,
    };
  }

  const knownScores = [skillsDim, expDim, eduDim, locDim, empDim].reduce(
    (sum, d) => sum + (d.score ?? 0),
    0
  );
  const overallScore = Math.min(100, Math.max(0, Math.round(knownScores)));
  const category = categorizeScore(overallScore, missingInformation.length);

  let suggestedNextAction = 'Review profile manually before outreach.';
  if (category === 'Excellent Match' || category === 'Good Match') {
    suggestedNextAction = 'Prepare personalized connection request note in Message Studio.';
  } else if (category === 'Insufficient Information') {
    suggestedNextAction = `Verify missing details (${missingInformation.join(', ')}) manually from profile.`;
  } else if (category === 'Partial Match') {
    suggestedNextAction = 'Review partial matches and decide whether to include in campaign outreach.';
  } else {
    suggestedNextAction = 'Hold for human review; consider assigning to a better-fitting campaign.';
  }

  const explanation = [
    `Evaluated against "${campaign.name}" (${overallScore}/100 — ${category}).`,
    missingInformation.length > 0
      ? `Missing fields marked Unknown: ${missingInformation.join(', ')}.`
      : 'All 5 qualification dimensions have recorded evidence.',
  ].join(' ');

  return {
    id: `qual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    leadId: lead.id,
    campaignId: campaign.id,
    overallScore,
    category,
    dimensions: {
      skills: skillsDim,
      experience: expDim,
      education: eduDim,
      location: locDim,
      employmentInterest: empDim,
    },
    missingInformation,
    explanation,
    suggestedNextAction,
    modelName,
    evaluationVersion: 'v1.0',
    isManualOverride: false,
    evaluatedBy,
    createdAt: new Date().toISOString(),
  };
}
