import React, { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  Target,
  Sparkles,
  MessageSquare,
  BellRing,
  BookOpen,
  BarChart3,
  FileSpreadsheet,
  Settings,
  Search,
  Bell,
  Plus,
  Menu,
  X,
  WifiOff,
  ChevronRight,
  ShieldCheck,
  LogOut,
} from 'lucide-react';
import type { NavPage } from '../../types/domain';
import { useLeadPilot } from '../../store/useLeadPilotStore';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface NavItem {
  id: NavPage;
  label: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'leads', label: 'Leads', icon: <Users className="w-4 h-4" /> },
  { id: 'campaigns', label: 'Campaigns', icon: <Target className="w-4 h-4" /> },
  { id: 'qualification', label: 'AI Qualification', icon: <Sparkles className="w-4 h-4" /> },
  { id: 'messages', label: 'Message Studio', icon: <MessageSquare className="w-4 h-4" /> },
  { id: 'followups', label: 'Follow-ups', icon: <BellRing className="w-4 h-4" /> },
  { id: 'knowledge', label: 'Knowledge Base', icon: <BookOpen className="w-4 h-4" /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'csv', label: 'CSV Center', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

const PAGE_TITLES: Record<NavPage, string> = {
  dashboard: 'Dashboard',
  leads: 'Leads',
  'lead-details': 'Lead Details',
  campaigns: 'Campaigns',
  qualification: 'AI Qualification',
  messages: 'Message Studio',
  followups: 'Follow-ups',
  knowledge: 'Knowledge Base',
  analytics: 'Analytics',
  csv: 'CSV Center',
  settings: 'Settings',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentPage,
    setCurrentPage,
    globalSearch,
    setGlobalSearch,
    campaigns,
    activeCampaignId,
    setActiveCampaignId,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    user,
    isOnline,
    supabaseConnected,
    authEmail,
    signOut,
    setQuickAddOpen,
    followUps,
    unknownQuestions,
    leads,
    selectedLeadId,
  } = useLeadPilot();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const dueFollowUpsCount = followUps.filter((f) => f.status === 'Due').length;
  const pendingQuestionsCount = unknownQuestions.filter((q) => q.status === 'Pending Review').length;
  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId);
  const selectedLead = selectedLeadId ? leads.find((l) => l.id === selectedLeadId) : null;

  const handleNav = (id: NavPage) => {
    setCurrentPage(id, id === 'lead-details' ? selectedLeadId : null);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Dark Navy Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#0F172A] text-slate-200 border-r border-slate-800 z-30">
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-slate-800/80">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-xs">
            LP
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white tracking-tight truncate">LeadPilot AI</p>
            <p className="text-[11px] text-slate-400 truncate">BDE Workspace</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active =
              currentPage === item.id || (currentPage === 'lead-details' && item.id === 'leads');
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {item.id === 'followups' && dueFollowUpsCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-amber-500 text-slate-950">
                    {dueFollowUpsCount}
                  </span>
                )}
                {item.id === 'knowledge' && pendingQuestionsCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-blue-500 text-white">
                    {pendingQuestionsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800/80 space-y-2">
          <div className="px-3 py-2 rounded-lg bg-slate-800/60 border border-slate-700/60">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{supabaseConnected ? 'Supabase Connected' : 'Demo Mode (Local)'}</span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              {supabaseConnected ? 'Cloud sync active' : 'Fictional sample data only'}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 px-2 py-1.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center text-xs font-semibold shrink-0">
                {user.fullName
                  .split(' ')
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join('')}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-white truncate">{user.fullName}</p>
                <p className="text-[11px] text-slate-400 truncate">{authEmail || user.role}</p>
              </div>
            </div>
            {authEmail && (
              <button
                onClick={() => signOut()}
                title="Sign out"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#0F172A] text-slate-200 flex flex-col z-50">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
              <span className="text-sm font-semibold text-white">LeadPilot AI</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-blue-600 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {item.icon}
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumbs */}
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <button
                onClick={() => handleNav('dashboard')}
                className="hover:text-slate-900 font-medium cursor-pointer"
              >
                LeadPilot
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              {currentPage === 'lead-details' ? (
                <>
                  <button
                    onClick={() => handleNav('leads')}
                    className="hover:text-slate-900 font-medium cursor-pointer"
                  >
                    Leads
                  </button>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-900 font-semibold truncate">
                    {selectedLead?.fullName || 'Lead Details'}
                  </span>
                </>
              ) : (
                <span className="text-slate-900 font-semibold">{PAGE_TITLES[currentPage]}</span>
              )}
            </div>
          </div>

          {/* Global Search */}
          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (currentPage !== 'leads' && e.target.value.trim().length > 1) {
                    setCurrentPage('leads');
                  }
                }}
                placeholder="Search leads by name, skill, company, or location..."
                className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-100/80 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
              />
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {!isOnline && (
              <Badge variant="amber">
                <WifiOff className="w-3 h-3" />
                Offline
              </Badge>
            )}

            {/* Current Campaign Indicator */}
            <div className="hidden xl:flex items-center gap-1.5">
              <select
                value={activeCampaignId}
                onChange={(e) => setActiveCampaignId(e.target.value)}
                aria-label="Active campaign"
                className="text-xs font-medium bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-700 max-w-[210px] truncate focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Notification Center */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-40 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">Notifications</span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-blue-600 hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-500 p-4 text-center">No notifications</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.targetPage) handleNav(n.targetPage);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                            !n.read ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Button
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={() => setQuickAddOpen(true)}
            >
              <span className="hidden sm:inline">Quick Add Lead</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </header>

        {/* Active Campaign Banner on smaller screens */}
        {activeCampaign && (
          <div className="xl:hidden bg-slate-100/80 border-b border-slate-200 px-4 py-1.5 flex items-center justify-between text-xs text-slate-600">
            <span className="truncate">
              Active Campaign: <strong className="text-slate-900">{activeCampaign.name}</strong>
            </span>
          </div>
        )}

        {/* Page Body */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
