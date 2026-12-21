// Supabase Edge Function: ai-assist
// Keeps OpenAI / Gemini API keys strictly on the server.
// Deploy with: supabase functions deploy ai-assist

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { task, payload } = await req.json();
    const provider = Deno.env.get('AI_PROVIDER') || 'gemini';
    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    const openaiKey = Deno.env.get('OPENAI_API_KEY');

    if (!geminiKey && !openaiKey) {
      return new Response(
        JSON.stringify({
          mode: 'demo',
          message: 'No server-side AI API key configured. Client will use deterministic Demo Mode.',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    const prompt =
      task === 'qualify'
        ? `Evaluate candidate JSON against campaign JSON. Never invent missing fields; mark missing as Unknown. Return JSON with overallScore, explanation, suggestedNextAction.\n${JSON.stringify(payload)}`
        : `Draft a BDE outreach message using ONLY verified knowledge provided. If a question cannot be answered from verified knowledge, reply: "I need an approved explanation before answering this question."\n${JSON.stringify(payload)}`;

    if (provider === 'openai' && openaiKey) {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
        }),
      });
      const data = await resp.json();
      return new Response(
        JSON.stringify({ mode: 'openai', content: data.choices?.[0]?.message?.content || '' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    if (geminiKey) {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );
      const data = await resp.json();
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return new Response(
        JSON.stringify({ mode: 'gemini', content: text }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    return new Response(JSON.stringify({ mode: 'demo' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    });
  }
});
