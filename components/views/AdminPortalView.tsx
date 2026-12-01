'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  BookHeart,
  Briefcase,
  Building2,
  CheckCircle2,
  Handshake,
  Image as ImageIcon,
  Kanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquareQuote,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { supabase } from '@/lib/supabaseClient';
import { withTimeout } from '@/lib/utils';
import { AdminLoginGate } from '@/components/admin/AdminLoginGate';
import { DashboardOverviewTab } from '@/components/admin/DashboardOverviewTab';
import { VenuesCMSTab } from '@/components/admin/VenuesCMSTab';
import { VendorsCMSTab } from '@/components/admin/VendorsCMSTab';
import { WebsiteMediaCMSTab } from '@/components/admin/WebsiteMediaCMSTab';
import { RealWeddingsCMSTab } from '@/components/admin/RealWeddingsCMSTab';
import { TestimonialsCMSTab } from '@/components/admin/TestimonialsCMSTab';
import { CRMPipelineTab } from '@/components/admin/CRMPipelineTab';
import { PartnerApplicationsTab } from '@/components/admin/PartnerApplicationsTab';
import { CareersHRTab } from '@/components/admin/CareersHRTab';

type AdminTab =
  | 'overview'
  | 'venues'
  | 'vendors'
  | 'partners'
  | 'careers'
  | 'media'
  | 'real-weddings'
  | 'testimonials'
  | 'crm';

export function AdminPortalView() {
  const {
    data,
    cloudStatus,
    storageWarning,
    clearStorageWarning,
    syncFromSupabase,
  } = useTWDData();

  const [session, setSession] = useState<Session | null>(null);
  const [authChecking, setAuthChecking] = useState<boolean>(() =>
    Boolean(supabase)
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const verifySession = useCallback(async () => {
    const client = supabase;
    if (!client) {
      setSession(null);
      setAuthChecking(false);
      return;
    }

    setAuthChecking(true);
    setAuthError(null);
    try {
      const { data: sessionData, error } = await withTimeout(
        client.auth.getSession(),
        8000,
        'Atelier session verification'
      );
      if (error) {
        setSession(null);
        setAuthError(error.message);
        return;
      }
      setSession(sessionData.session ?? null);
    } catch (err) {
      setSession(null);
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Unable to verify Atelier session.'
      );
    } finally {
      setAuthChecking(false);
    }
  }, []);

  // Verify persisted Supabase Auth session & listen for auth state transitions
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;

    void verifySession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      setAuthError(null);
      setAuthChecking(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [verifySession]);

  // Fetch fresh Supabase tables including CRM leads strictly after Supabase Auth confirmation
  const authenticatedUserId = session?.user?.id ?? null;
  useEffect(() => {
    if (!authenticatedUserId) return;
    void syncFromSupabase(true);
  }, [authenticatedUserId, syncFromSupabase]);

  // Do NOT render any CMS/CRM data, sidebar, or dashboard HTML before session is verified
  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614] px-5 flex items-center justify-center">
        <div className="bg-[#FFFDF9] border border-[#C59B27]/45 px-8 py-7 flex items-center gap-3 shadow-[0_20px_50px_-30px_rgba(30,22,20,0.22)] rounded-2xl">
          <Loader2 className="w-4 h-4 animate-spin text-[#9E1B24]" />
          <span className="font-serif text-lg text-[#1E1614]">
            Verifying Atelier Session...
          </span>
        </div>
      </div>
    );
  }

  if (authError && !session?.user) {
    return (
      <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614] px-5 flex items-center justify-center">
        <div className="w-full max-w-md bg-[#FFFDF9] border border-[#9E1B24]/45 p-7 space-y-4 shadow-[0_20px_50px_-30px_rgba(30,22,20,0.22)] rounded-2xl">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[#9E1B24] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h1 className="font-serif text-2xl text-[#1E1614]">
                Session Check Failed
              </h1>
              <p className="text-xs text-[#5C4F47] leading-relaxed">
                {authError}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void verifySession()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer rounded-xl"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Session Check</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="px-4 py-2.5 border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer rounded-xl"
            >
              Continue to Sign In
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!session?.user) {
    return (
      <AdminLoginGate
        onAuthenticated={(nextSession) => {
          setSession(nextSession);
          notify('Welcome back to The Wedding Dreams Studio Admin Suite.');
        }}
      />
    );
  }

  const newLeadsCount = data.leads.filter((l) => l.status === 'New Lead').length;
  const pendingPartnersCount = data.partnerApplications.filter(
    (app) => app.status === 'Pending Review'
  ).length;
  const newJobAppsCount = (data.jobApplications || []).filter(
    (app) => app.status === 'New'
  ).length;

  const navItems: {
    id: AdminTab;
    label: string;
    icon: React.ElementType;
    count?: number;
    badgeAccent?: boolean;
  }[] = [
    {
      id: 'overview',
      label: 'Dashboard Overview',
      icon: LayoutDashboard,
    },
    {
      id: 'venues',
      label: 'Venues CMS',
      icon: Building2,
      count: data.venues.length,
    },
    {
      id: 'vendors',
      label: 'Vendors CMS',
      icon: Sparkles,
      count: data.vendors.length,
    },
    {
      id: 'media',
      label: 'Website Media & Content',
      icon: ImageIcon,
      count:
        data.siteContent.heroSlides.length +
        data.siteContent.scenographyItems.length +
        data.siteContent.teamMembers.length,
    },
    {
      id: 'real-weddings',
      label: 'Real Weddings CMS',
      icon: BookHeart,
      count: data.realWeddings.length,
    },
    {
      id: 'testimonials',
      label: 'Testimonials CMS',
      icon: MessageSquareQuote,
      count: data.testimonials.length,
    },
    {
      id: 'crm',
      label: 'CRM Lead Pipeline',
      icon: Kanban,
      count: data.leads.length,
      badgeAccent: newLeadsCount > 0,
    },
    {
      id: 'partners',
      label: 'Partner Applications',
      icon: Handshake,
      count: pendingPartnersCount,
      badgeAccent: pendingPartnersCount > 0,
    },
    {
      id: 'careers',
      label: 'Careers & Hiring',
      icon: Briefcase,
      count: newJobAppsCount,
      badgeAccent: newJobAppsCount > 0,
    },
  ];

  const handleOpenTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const handleInspectLead = (leadId: string) => {
    setSelectedLeadId(leadId);
    setActiveTab('crm');
    setMobileMenuOpen(false);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      if (supabase) {
        await supabase.auth.signOut();
      }
    } finally {
      setSession(null);
      setSelectedLeadId(null);
      setMobileMenuOpen(false);
      setSigningOut(false);
    }
  };

  const currentTabLabel =
    navItems.find((item) => item.id === activeTab)?.label ??
    'Dashboard Overview';

  const SidebarContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-6">
        {/* Studio Crest Header */}
        <div className="px-5 pt-6 pb-5 border-b border-[#C59B27]/30 space-y-3.5">
          {data.brand.logoDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={data.brand.logoDataUrl}
              alt="The Wedding Dreams"
              className="h-16 w-auto max-w-[230px] object-contain"
            />
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 border border-[#C59B27] bg-[#FFFDF9] flex items-center justify-center font-serif text-xl text-[#9E1B24] shrink-0">
                WD
              </div>
              <div>
                <p className="font-serif text-xl text-[#1E1614] leading-tight">
                  The Wedding Dreams
                </p>
                <p className="text-[11px] text-[#5C4F47] mt-0.5">
                  CMS &amp; CRM Suite
                </p>
              </div>
            </div>
          )}

          <div className="pt-1">
            <p className="text-[10px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
              Enterprise Atelier Suite
            </p>
            <p className="text-xs font-medium text-[#1E1614] truncate mt-0.5">
              Admin CRM — The Wedding Dreams
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="px-3 space-y-1" aria-label="Atelier Admin Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleOpenTab(item.id)}
                className={`w-full px-3.5 py-3 text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#FFFDF9] border-[#C59B27]/65 text-[#9E1B24] shadow-[0_6px_20px_-14px_rgba(30,22,20,0.3)]'
                    : 'border-transparent text-[#1E1614] hover:bg-[#FFFDF9]/70 hover:text-[#9E1B24]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      active ? 'text-[#9E1B24]' : 'text-[#C59B27]'
                    }`}
                    strokeWidth={1.7}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 text-[10px] tabular-nums shrink-0 ${
                      item.badgeAccent
                        ? 'bg-[#9E1B24] text-[#FFFDF9]'
                        : active
                          ? 'bg-[#F3EBE0] text-[#1E1614]'
                          : 'bg-[#FFFDF9]/80 text-[#5C4F47]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utility Actions */}
      <div className="p-4 border-t border-[#C59B27]/30">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full px-3.5 py-2.5 border border-[#9E1B24]/35 hover:bg-[#9E1B24] text-xs font-medium text-[#9E1B24] hover:text-[#FFFDF9] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {signingOut ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <LogOut className="w-3.5 h-3.5" />
          )}
          <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614]">
      {/* Mobile Workspace Toolbar */}
      <div className="lg:hidden sticky top-0 z-30 bg-[#F3EBE0]/95 backdrop-blur-md border-b border-[#C59B27]/35 px-4 py-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-xs font-medium text-[#1E1614] cursor-pointer"
        >
          <Menu className="w-4 h-4 text-[#9E1B24]" />
          <span>{currentTabLabel}</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            aria-label="Sign Out"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#9E1B24]/40 text-[11px] font-medium text-[#9E1B24] bg-[#FFFDF9] cursor-pointer disabled:opacity-60"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      <div className="flex min-h-screen">
        {/* Desktop Persistent Left Sidebar */}
        <aside className="hidden lg:block w-72 shrink-0 bg-[#F3EBE0] border-r border-[#C59B27]/35">
          <div className="sticky top-0 h-screen overflow-y-auto">
            {SidebarContent}
          </div>
        </aside>

        {/* Mobile Collapsible Sidebar Drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-[60] lg:hidden bg-[#1E1614]/45 backdrop-blur-sm flex"
            >
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="w-72 max-w-[85vw] h-full bg-[#F3EBE0] border-r border-[#C59B27]/45 relative overflow-y-auto"
              >
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="absolute top-4 right-4 p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                {SidebarContent}
              </motion.aside>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Workspace Canvas */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 xl:p-10 space-y-6">
          {/* Cloud Sync Error Banner with Retry */}
          {cloudStatus.connectionState === 'error' && cloudStatus.lastError && (
            <div className="bg-[#FFFDF9] border border-[#9E1B24]/50 p-4 flex flex-wrap items-center justify-between gap-4 rounded-xl">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-[#9E1B24] shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-[#9E1B24]">
                    Supabase Sync Error
                  </p>
                  <p className="text-xs text-[#1E1614] leading-relaxed">
                    {cloudStatus.lastError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void syncFromSupabase(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer shrink-0 rounded-xl"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Sync</span>
              </button>
            </div>
          )}

          {/* Graceful localStorage Quota Warning Banner */}
          {storageWarning && (
            <div className="bg-[#FFFDF9] border border-[#9E1B24]/50 p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-[#9E1B24] shrink-0 mt-0.5" />
                <p className="text-xs text-[#1E1614] leading-relaxed">
                  {storageWarning}
                </p>
              </div>
              <button
                type="button"
                onClick={clearStorageWarning}
                aria-label="Dismiss storage warning"
                className="p-1 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <DashboardOverviewTab
              onOpenTab={handleOpenTab}
              onInspectLead={handleInspectLead}
              onNotify={notify}
            />
          )}

          {activeTab === 'venues' && <VenuesCMSTab onNotify={notify} />}

          {activeTab === 'vendors' && <VendorsCMSTab onNotify={notify} />}

          {activeTab === 'partners' && (
            <PartnerApplicationsTab onNotify={notify} />
          )}

          {activeTab === 'careers' && <CareersHRTab onNotify={notify} />}

          {activeTab === 'media' && <WebsiteMediaCMSTab onNotify={notify} />}

          {activeTab === 'real-weddings' && (
            <RealWeddingsCMSTab onNotify={notify} />
          )}

          {activeTab === 'testimonials' && (
            <TestimonialsCMSTab onNotify={notify} />
          )}

          {activeTab === 'crm' && (
            <CRMPipelineTab
              selectedLeadId={selectedLeadId}
              onSelectLead={setSelectedLeadId}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Floating Ivory & Gold Feedback Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-5 right-5 z-[80] max-w-md bg-[#FFFDF9] border border-[#C59B27] shadow-[0_18px_40px_-18px_rgba(30,22,20,0.35)] px-4 py-3 flex items-center gap-3"
          >
            <CheckCircle2 className="w-4 h-4 text-[#9E1B24] shrink-0" />
            <p className="text-xs font-medium text-[#1E1614]">{toastMessage}</p>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss notification"
              className="p-0.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
