import React, { useState } from 'react';
import { LeadPilotProvider, useLeadPilot } from './store/useLeadPilotStore';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/Feedback';
import { LeadFormModal } from './components/leads/LeadFormModal';
import { SignInPage } from './pages/SignInPage';
import { DashboardPage } from './pages/DashboardPage';
import { LeadsPage } from './pages/LeadsPage';
import { LeadDetailsPage } from './pages/LeadDetailsPage';
import { CampaignsPage } from './pages/CampaignsPage';
import { QualificationPage } from './pages/QualificationPage';
import { MessageStudioPage } from './pages/MessageStudioPage';
import { FollowUpsPage } from './pages/FollowUpsPage';
import { KnowledgeBasePage } from './pages/KnowledgeBasePage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { CsvCenterPage } from './pages/CsvCenterPage';
import { SettingsPage } from './pages/SettingsPage';

const PageRouter: React.FC = () => {
  const {
    currentPage,
    isQuickAddOpen,
    setQuickAddOpen,
    toasts,
    dismissToast,
    supabaseConnected,
    authEmail,
    authLoading,
  } = useLeadPilot();
  const [demoBypass, setDemoBypass] = useState(false);

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-xs text-slate-500">
        Loading workspace...
      </div>
    );
  }

  if (supabaseConnected && !authEmail && !demoBypass) {
    return <SignInPage onContinueDemo={() => setDemoBypass(true)} />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'leads':
        return <LeadsPage />;
      case 'lead-details':
        return <LeadDetailsPage />;
      case 'campaigns':
        return <CampaignsPage />;
      case 'qualification':
        return <QualificationPage />;
      case 'messages':
        return <MessageStudioPage />;
      case 'followups':
        return <FollowUpsPage />;
      case 'knowledge':
        return <KnowledgeBasePage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'csv':
        return <CsvCenterPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <>
      <AppShell>{renderPage()}</AppShell>
      <LeadFormModal open={isQuickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export function App() {
  return (
    <LeadPilotProvider>
      <PageRouter />
    </LeadPilotProvider>
  );
}

export default App;
