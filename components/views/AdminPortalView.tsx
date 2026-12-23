'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertTriangle,
  BookHeart,
  Box,
  Briefcase,
  Building2,
  CheckCircle2,
  Handshake,
  History,
  Image as ImageIcon,
  Kanban,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  MessageSquareQuote,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { supabase } from '@/lib/supabaseClient';
import { withTimeout } from '@/lib/utils';
import { getActiveStaffName, setActiveStaffName } from '@/lib/auditLog';
import {
  AdminUserProfile,
  FULL_ACCESS_PERMISSIONS,
} from '@/lib/adminRbac';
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
import { ActivityLogTab } from '@/components/admin/ActivityLogTab';
import { TeamAccessTab } from '@/components/admin/TeamAccessTab';
import {
  BookingConversionPrefill,
  ClientsChatTab,
} from '@/components/admin/ClientsChatTab';
import { DecorStudioTab } from '@/components/admin/DecorStudioTab';

type AdminTab =
  | 'overview'
  | 'venues'
  | 'vendors'
  | 'partners'
  | 'careers'
  | 'media'
  | 'real-weddings'
  | 'testimonials'
  | 'crm'
  | 'clients'
  | 'decor-studio'
  | 'activity-log'
  | 'team';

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

  const [staffName, setStaffNameState] = useState<string>('');
  const [staffHydrated, setStaffHydrated] = useState(false);
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [customStaffDraft, setCustomStaffDraft] = useState('');

  const [rbacProfile, setRbacProfile] = useState<AdminUserProfile | null>(null);
  const [rbacLoading, setRbacLoading] = useState(false);
  const [deactivatedLocked, setDeactivatedLocked] = useState(false);
  const [clientAccountBlocked, setClientAccountBlocked] = useState(false);
  const [teamMemberNames, setTeamMemberNames] = useState<string[]>([]);
  const [prefillClientBooking, setPrefillClientBooking] =
    useState<BookingConversionPrefill | null>(null);

  useEffect(() => {
    const saved = getActiveStaffName();
    setStaffNameState(saved);
    setStaffHydrated(true);
  }, []);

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

  const handleTeamMembersLoaded = useCallback((list: AdminUserProfile[]) => {
    setTeamMemberNames(
      list
        .filter((m) => m.is_active)
        .map((m) => m.full_name.trim())
        .filter(Boolean)
    );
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

  // Fetch fresh Supabase tables + RBAC profile strictly after Supabase Auth confirmation
  const authenticatedUserId = session?.user?.id ?? null;
  const sessionAccessToken = session?.access_token ?? '';
  useEffect(() => {
    if (!authenticatedUserId) {
      setRbacProfile(null);
      setRbacLoading(false);
      return;
    }

    let cancelled = false;
    setRbacLoading(true);
    setDeactivatedLocked(false);
    setClientAccountBlocked(false);

    void (async () => {
      try {
        const res = await fetch('/api/admin/me', {
          headers: sessionAccessToken
            ? { Authorization: `Bearer ${sessionAccessToken}` }
            : undefined,
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          profile?: AdminUserProfile;
          error?: string;
        };

        if (cancelled) return;

        if (res.status === 403) {
          setClientAccountBlocked(true);
          return;
        }

        if (res.ok && json.ok && json.profile) {
          if (!json.profile.is_active) {
            setRbacProfile(json.profile);
            setDeactivatedLocked(true);
            if (supabase) {
              await supabase.auth.signOut().catch(() => null);
            }
            setSession(null);
            return;
          }
          setRbacProfile(json.profile);
        }
      } catch {
        // Non-blocking fallback
      } finally {
        if (!cancelled) setRbacLoading(false);
      }

      // Sync active team names into CRM Lead Ownership dropdown
      try {
        if (supabase) {
          const { data: teamRows } = await supabase
            .from('admin_users')
            .select('full_name, is_active')
            .eq('is_active', true);
          if (!cancelled && Array.isArray(teamRows)) {
            setTeamMemberNames(
              teamRows
                .map((r) => String(r.full_name ?? '').trim())
                .filter(Boolean)
            );
          }
        }
      } catch {
        // Table may not exist yet
      }

      if (!cancelled) {
        void syncFromSupabase(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authenticatedUserId, sessionAccessToken, syncFromSupabase]);

  const effectiveRole = rbacProfile?.role ?? 'Founder';
  const isFullAccessRole =
    effectiveRole === 'Founder' ||
    effectiveRole === 'Owner' ||
    effectiveRole === 'Manager';
  const effectivePermissions =
    rbacProfile?.permissions ?? FULL_ACCESS_PERMISSIONS;
  const canExportCsv =
    isFullAccessRole || effectivePermissions.can_export_csv;
  const canDelete = isFullAccessRole || effectivePermissions.can_delete;
  const onlyAssignedLeads =
    !isFullAccessRole && effectivePermissions.only_assigned_leads;

  const isTabAllowed = useCallback(
    (tabId: AdminTab): boolean => {
      if (isFullAccessRole) return true;
      switch (tabId) {
        case 'overview':
          return false;
        case 'venues':
          return effectivePermissions.venues;
        case 'vendors':
          return effectivePermissions.vendors;
        case 'partners':
          return effectivePermissions.partners;
        case 'careers':
          return effectivePermissions.careers;
        case 'crm':
          return effectivePermissions.leads;
        case 'clients':
          return effectiveRole === 'Operations';
        case 'decor-studio':
          return (
            effectiveRole === 'Operations' ||
            effectiveRole === 'Sales' ||
            effectivePermissions.venues
          );
        case 'activity-log':
          return effectivePermissions.activity_log;
        case 'team':
          return effectivePermissions.team;
        case 'media':
        case 'real-weddings':
        case 'testimonials':
          return false;
        default:
          return false;
      }
    },
    [effectivePermissions, effectiveRole, isFullAccessRole]
  );

  // Auto-select the first permitted tab on login so restricted users never land on a restricted tab
  useEffect(() => {
    if (!authenticatedUserId || rbacLoading) return;
    const candidateOrder: AdminTab[] = [
      'overview',
      'crm',
      'clients',
      'decor-studio',
      'venues',
      'vendors',
      'partners',
      'careers',
      'media',
      'real-weddings',
      'testimonials',
      'activity-log',
      'team',
    ];
    if (!isTabAllowed(activeTab)) {
      const firstPermitted = candidateOrder.find((t) => isTabAllowed(t));
      if (firstPermitted) {
        setActiveTab(firstPermitted);
      }
    }
  }, [activeTab, authenticatedUserId, isTabAllowed, rbacLoading]);

  // Strict Isolation: Client accounts must NEVER enter /atelier-control
  if (clientAccountBlocked) {
    return (
      <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614] px-5 flex items-center justify-center">
        <div className="w-full max-w-md bg-[#FFFDF9] border border-[#C59B27]/55 p-8 space-y-5 text-center shadow-[0_20px_50px_-30px_rgba(30,22,20,0.22)] rounded-2xl">
          <ShieldAlert className="w-10 h-10 text-[#7A1620] mx-auto" />
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A1620] font-medium">
              Client Portal Account
            </p>
            <h1 className="font-serif text-3xl text-[#1E1614]">
              Atelier Control is Staff-Only
            </h1>
            <p className="text-xs text-[#5C4F47] leading-relaxed">
              You are currently signed in with a client account. Please visit
              your personal My Wedding Concierge portal to view saved
              shortlists, chat, and proposals.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <Link
              href="/my-wedding"
              className="w-full h-10 bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium rounded-xl inline-flex items-center justify-center transition-colors"
            >
              Go to My Wedding Portal
            </Link>
            <button
              type="button"
              onClick={() => {
                setClientAccountBlocked(false);
                if (supabase) {
                  void supabase.auth.signOut().catch(() => null);
                }
                setSession(null);
              }}
              className="w-full h-10 bg-[#FBF7F0] hover:bg-[#F3EBE0] border border-[#C59B27]/55 text-[#1E1614] text-xs font-medium rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer"
            >
              Sign Out & Switch Account
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Immediate Lockout Screen for Deactivated Accounts
  if (deactivatedLocked) {
    return (
      <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614] px-5 flex items-center justify-center">
        <div className="w-full max-w-md bg-[#FFFDF9] border border-[#9E1B24]/50 p-8 space-y-5 text-center shadow-[0_20px_50px_-30px_rgba(30,22,20,0.22)] rounded-2xl">
          <ShieldAlert className="w-10 h-10 text-[#9E1B24] mx-auto" />
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.18em] text-[#9E1B24] font-medium">
              Access Revoked
            </p>
            <h1 className="font-serif text-3xl text-[#1E1614]">
              Account Deactivated — Contact Manager
            </h1>
            <p className="text-xs text-[#5C4F47] leading-relaxed">
              Your Atelier Control access has been deactivated by a Founder,
              Owner, or Manager. Please reach out to your team lead to restore
              access.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeactivatedLocked(false);
              setRbacProfile(null);
            }}
            className="w-full h-10 bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium rounded-xl cursor-pointer transition-colors"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    );
  }

  // Do NOT render any CMS/CRM data, sidebar, or dashboard HTML before session & RBAC are verified
  if (authChecking || (session?.user && rbacLoading)) {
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

  const allNavItems: {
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
      id: 'clients',
      label: 'Clients & Chat',
      icon: MessageSquare,
    },
    {
      id: 'decor-studio',
      label: '3D Decor Studio',
      icon: Box,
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
    {
      id: 'activity-log',
      label: 'Activity Log',
      icon: History,
    },
    {
      id: 'team',
      label: 'Team & Access',
      icon: Users,
    },
  ];

  const navItems = allNavItems.filter((item) => isTabAllowed(item.id));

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

  const STAFF_QUICK_CHIPS = Array.from(
    new Set([
      ...(rbacProfile?.full_name && !rbacProfile.isFallbackFounder
        ? [rbacProfile.full_name]
        : []),
      'Varun',
      'Sales Team',
      'Operations',
      'Concierge Desk',
    ])
  );

  const handleSelectStaff = (rawName: string) => {
    const trimmed = rawName.trim();
    if (!trimmed) return;
    setActiveStaffName(trimmed);
    setStaffNameState(trimmed);
    setCustomStaffDraft('');
    setStaffModalOpen(false);
    notify(`Operating as ${trimmed}.`);
  };

  const needsInitialStaffSelection = staffHydrated && !staffName;
  const showStaffModal = needsInitialStaffSelection || staffModalOpen;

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
            onClick={() => setStaffModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-[#C59B27]/55 bg-[#FFFDF9] text-[11px] font-medium text-[#1E1614] cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5 text-[#7A1620]" />
            <span className="truncate max-w-[110px]">
              {staffName || 'Select'}
            </span>
            <span className="text-[#9E1B24] underline">(Switch)</span>
          </button>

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
          {/* Desktop Top Utility Bar with Active Staff Switcher */}
          <div className="hidden lg:flex items-center justify-between gap-4 pb-3 border-b border-[#C59B27]/25">
            <p className="text-xs text-[#5C4F47]">
              Signed in as{' '}
              <span className="font-medium text-[#1E1614]">
                {session.user.email || 'Authenticated Admin'}
              </span>
              {rbacProfile && (
                <span className="ml-2 px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/45 text-[10px] font-medium text-[#7A1620]">
                  {rbacProfile.role}
                </span>
              )}
            </p>
            <button
              type="button"
              onClick={() => setStaffModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#7A1620] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#7A1620]" />
              <span>
                Active:{' '}
                <strong className="text-[#7A1620]">
                  {staffName || 'Unassigned'}
                </strong>{' '}
                <span className="text-[#9E1B24] underline underline-offset-2 ml-0.5">
                  (Switch)
                </span>
              </span>
            </button>
          </div>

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

          {activeTab === 'overview' && isTabAllowed('overview') && (
            <DashboardOverviewTab
              onOpenTab={handleOpenTab}
              onInspectLead={handleInspectLead}
              onNotify={notify}
            />
          )}

          {activeTab === 'venues' && isTabAllowed('venues') && (
            <VenuesCMSTab onNotify={notify} canDelete={canDelete} />
          )}

          {activeTab === 'vendors' && isTabAllowed('vendors') && (
            <VendorsCMSTab onNotify={notify} canDelete={canDelete} />
          )}

          {activeTab === 'partners' && isTabAllowed('partners') && (
            <PartnerApplicationsTab
              onNotify={notify}
              canDelete={canDelete}
            />
          )}

          {activeTab === 'careers' && isTabAllowed('careers') && (
            <CareersHRTab onNotify={notify} />
          )}

          {activeTab === 'media' && isTabAllowed('media') && (
            <WebsiteMediaCMSTab onNotify={notify} />
          )}

          {activeTab === 'real-weddings' && isTabAllowed('real-weddings') && (
            <RealWeddingsCMSTab onNotify={notify} />
          )}

          {activeTab === 'testimonials' && isTabAllowed('testimonials') && (
            <TestimonialsCMSTab onNotify={notify} />
          )}

          {activeTab === 'crm' && isTabAllowed('crm') && (
            <CRMPipelineTab
              selectedLeadId={selectedLeadId}
              onSelectLead={setSelectedLeadId}
              onNotify={notify}
              canExportCsv={canExportCsv}
              canDelete={canDelete}
              onlyAssignedLeads={onlyAssignedLeads}
              currentAdminName={rbacProfile?.full_name || staffName}
              teamMemberNames={teamMemberNames}
              onConvertLeadToClientPortal={
                isTabAllowed('clients')
                  ? (lead) => {
                      setPrefillClientBooking({
                        leadId: lead.id,
                        coupleName: lead.coupleName,
                        email: lead.email,
                        phone: lead.phone,
                        city: lead.location,
                      });
                      setSelectedLeadId(null);
                      setActiveTab('clients');
                    }
                  : undefined
              }
            />
          )}

          {activeTab === 'clients' && isTabAllowed('clients') && (
            <ClientsChatTab
              onNotify={notify}
              prefillBooking={prefillClientBooking}
              onClearPrefill={() => setPrefillClientBooking(null)}
              currentPlannerName={staffName || rbacProfile?.full_name || 'Varun'}
            />
          )}

          {activeTab === 'decor-studio' && isTabAllowed('decor-studio') && (
            <DecorStudioTab onNotify={notify} />
          )}

          {activeTab === 'activity-log' && isTabAllowed('activity-log') && (
            <ActivityLogTab />
          )}

          {activeTab === 'team' && isTabAllowed('team') && (
            <TeamAccessTab
              currentUserId={session.user.id}
              onNotify={notify}
              onTeamMembersLoaded={handleTeamMembersLoaded}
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

      {/* Operating As Staff Switcher Modal */}
      <AnimatePresence>
        {showStaffModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!needsInitialStaffSelection) setStaffModalOpen(false);
            }}
            className="fixed inset-0 z-[90] bg-[#1E1614]/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Who is working right now?"
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FBF7F0] border border-[#C59B27]/60 rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Team Accountability</span>
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                    Who is working right now?
                  </h2>
                  <p className="text-xs text-[#5C4F47] leading-relaxed">
                    Select your team profile or enter your name so every CMS &amp;
                    CRM change is accurately attributed in the Activity Log.
                  </p>
                </div>

                {!needsInitialStaffSelection && (
                  <button
                    type="button"
                    onClick={() => setStaffModalOpen(false)}
                    aria-label="Close staff switcher"
                    className="w-8 h-8 rounded-xl border border-[#C59B27]/40 bg-[#FFFDF9] flex items-center justify-center text-[#5C4F47] hover:text-[#7A1620] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium">
                  Quick Select
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {STAFF_QUICK_CHIPS.map((chip) => {
                    const isCurrent = staffName === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleSelectStaff(chip)}
                        className={`h-11 px-3.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614] hover:border-[#7A1620] hover:text-[#7A1620]'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSelectStaff(customStaffDraft);
                }}
                className="space-y-3 pt-3 border-t border-[#C59B27]/25"
              >
                <label
                  htmlFor="custom-staff-name"
                  className="block text-[11px] uppercase tracking-[0.12em] text-[#5C4F47] font-medium"
                >
                  Or Enter Custom Name
                </label>
                <div className="flex gap-2">
                  <input
                    id="custom-staff-name"
                    type="text"
                    value={customStaffDraft}
                    onChange={(e) => setCustomStaffDraft(e.target.value)}
                    placeholder="Enter your name"
                    className="flex-1 h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                  <button
                    type="submit"
                    disabled={!customStaffDraft.trim()}
                    className="h-10 px-4 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-45 text-[#FBF7F0] text-xs font-medium cursor-pointer disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    Continue
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
