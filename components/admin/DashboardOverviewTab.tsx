'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Cloud,
  CloudUpload,
  Database,
  Download,
  Handshake,
  IndianRupee,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { estimateLeadLakhs, formatLakhsOrCrores } from '@/lib/crm-utils';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import {
  AdminDashboardKpiSkeleton,
  AdminListRowsSkeleton,
  SkeletonBar,
} from '@/components/ui/LuxurySkeletons';

interface DashboardOverviewTabProps {
  onOpenTab: (
    tab:
      | 'overview'
      | 'venues'
      | 'vendors'
      | 'partners'
      | 'careers'
      | 'media'
      | 'real-weddings'
      | 'testimonials'
      | 'crm'
  ) => void;
  onInspectLead: (leadId: string) => void;
  onNotify: (msg: string) => void;
}

export function DashboardOverviewTab({
  onOpenTab,
  onInspectLead,
  onNotify,
}: DashboardOverviewTabProps) {
  const {
    data,
    cloudStatus,
    syncFromSupabase,
    seedSupabaseWithCurrentData,
    resetToDefaultData,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const isDevEnvironment = process.env.NODE_ENV !== 'production';

  const handleSeedToSupabase = async () => {
    const res = await seedSupabaseWithCurrentData();
    onNotify(res.message);
  };

  const handleRefreshCloud = async () => {
    await syncFromSupabase(true);
    onNotify('Refreshed live CMS & CRM records from Supabase.');
  };

  const metrics = useMemo(() => {
    const newUncontacted = data.leads.filter(
      (l) => l.status === 'New Lead'
    ).length;
    const bookedCount = data.leads.filter((l) => l.status === 'Booked').length;
    const activePipelineLakhs = data.leads
      .filter((l) => l.status !== 'Lost')
      .reduce((sum, lead) => sum + estimateLeadLakhs(lead), 0);

    const pendingPartners = data.partnerApplications.filter(
      (a) => a.status === 'Pending Review'
    ).length;

    return {
      totalVenues: data.venues.length,
      totalVendors: data.vendors.length,
      totalLeads: data.leads.length,
      newUncontacted,
      bookedCount,
      pendingPartners,
      totalPartnerApps: data.partnerApplications.length,
      pipelineLabel: formatLakhsOrCrores(activePipelineLakhs),
    };
  }, [
    data.venues.length,
    data.vendors.length,
    data.leads,
    data.partnerApplications,
  ]);

  const recentLeads = data.leads.slice(0, 5);
  const featuredVenues = data.venues.filter((v) => v.featured).slice(0, 4);
  const featuredVendors = data.vendors.filter((v) => v.featured).slice(0, 4);

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `twd-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Downloaded full JSON data backup of twd_data_v1.');
  };

  const kpiCards = [
    {
      label: 'Total Venues',
      value: String(metrics.totalVenues),
      sub: `${data.venues.filter((v) => v.featured).length} featured on Home`,
      icon: Building2,
      action: () => onOpenTab('venues'),
    },
    {
      label: 'Total Vendors',
      value: String(metrics.totalVendors),
      sub: 'Across 14 wedding categories',
      icon: Star,
      action: () => onOpenTab('vendors'),
    },
    {
      label: 'Total CRM Leads',
      value: String(metrics.totalLeads),
      sub: 'Contact · Quiz · Calc · Venue · Vendor',
      icon: Users,
      action: () => onOpenTab('crm'),
    },
    {
      label: 'New Uncontacted Leads',
      value: String(metrics.newUncontacted),
      sub: 'Awaiting concierge response',
      icon: Sparkles,
      highlight: metrics.newUncontacted > 0,
      action: () => onOpenTab('crm'),
    },
    {
      label: 'Total Booked Weddings',
      value: String(metrics.bookedCount),
      sub: 'Confirmed celebrations',
      icon: CheckCircle2,
      action: () => onOpenTab('crm'),
    },
    {
      label: 'Estimated Pipeline Value',
      value: metrics.pipelineLabel,
      sub: 'Active non-lost inquiries',
      icon: IndianRupee,
      highlight: true,
      action: () => onOpenTab('crm'),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header + Utility Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Executive Studio Pulse
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Dashboard Overview
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-xs font-medium text-[#1E1614] hover:border-[#9E1B24] hover:text-[#9E1B24] transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Export Data Backup (JSON)</span>
          </button>

          {isDevEnvironment && (
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#FFFDF9] border border-[#9E1B24]/40 text-xs font-medium text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo Data</span>
            </button>
          )}
        </div>
      </div>

      {/* 6 Live KPI Cards */}
      {isFetchingCloud ? (
        <AdminDashboardKpiSkeleton />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.action}
              className="group text-left bg-[#FFFDF9] border border-[#C59B27]/35 hover:border-[#9E1B24]/65 p-6 transition-colors cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-[#5C4F47] tracking-[0.04em]">
                  {card.label}
                </span>
                <Icon
                  className="w-4 h-4 text-[#C59B27] group-hover:text-[#9E1B24] transition-colors"
                  strokeWidth={1.6}
                />
              </div>

              <div className="space-y-1">
                <p
                  className={`font-serif text-4xl font-normal tabular-nums leading-none ${
                    card.highlight ? 'text-[#9E1B24]' : 'text-[#1E1614]'
                  }`}
                >
                  {card.value}
                </p>
                <p className="text-xs text-[#5C4F47]">{card.sub}</p>
              </div>
            </button>
          );
        })}
        </div>
      )}

      {/* Partner Applications Quick Action Strip */}
      <div className="bg-[#F3EBE0]/75 border border-[#C59B27]/45 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="w-10 h-10 border border-[#C59B27]/55 bg-[#FFFDF9] flex items-center justify-center shrink-0">
            <Handshake className="w-4 h-4 text-[#9E1B24]" strokeWidth={1.7} />
          </div>
          <div>
            <p className="text-xs font-medium text-[#1E1614]">
              Partner Onboarding Queue ·{' '}
              <span className="text-[#9E1B24] tabular-nums">
                {metrics.pendingPartners} Pending Verification
              </span>{' '}
              ({metrics.totalPartnerApps} total applications)
            </p>
            <p className="text-[11px] text-[#5C4F47]">
              Inspect signed brand authorizations, review portfolio media, and
              verify &amp; approve listings live into Venues or Vendors.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenTab('partners')}
          className="px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>Review Partner Applications</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-[#F3DF99]" />
        </button>
      </div>

      {/* Supabase Cloud Sync & One-Click Seed Utility */}
      <div
        className={`bg-[#FFFDF9] border p-5 sm:p-6 space-y-4 ${
          cloudStatus.supabaseConfigured &&
          cloudStatus.connectionState === 'connected'
            ? 'border-emerald-700/40'
            : 'border-[#C59B27]/45'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 border flex items-center justify-center shrink-0 ${
                cloudStatus.supabaseConfigured &&
                cloudStatus.connectionState === 'connected'
                  ? 'border-emerald-700/40 bg-emerald-50 text-emerald-700'
                  : 'border-[#C59B27]/45 bg-[#F3EBE0] text-[#9E1B24]'
              }`}
            >
              {cloudStatus.supabaseConfigured &&
              cloudStatus.connectionState === 'connected' ? (
                <CheckCircle2 className="w-4 h-4" strokeWidth={1.8} />
              ) : (
                <Database className="w-4 h-4" strokeWidth={1.6} />
              )}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                  Cloud Database &amp; Media Sync
                </p>
                {cloudStatus.supabaseConfigured &&
                  cloudStatus.connectionState === 'connected' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 border border-emerald-700/35 text-[11px] font-medium text-emerald-800">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      Connected to Supabase
                    </span>
                  )}
                {cloudStatus.supabaseConfigured &&
                  cloudStatus.connectionState === 'syncing' && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/50 text-[11px] font-medium text-[#9A7412]">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Syncing...
                    </span>
                  )}
              </div>
              <p
                className={`text-sm font-medium ${
                  cloudStatus.supabaseConfigured &&
                  cloudStatus.connectionState === 'connected'
                    ? 'text-emerald-800'
                    : cloudStatus.connectionState === 'error'
                      ? 'text-[#9E1B24]'
                      : 'text-[#1E1614]'
                }`}
              >
                {cloudStatus.supabaseConfigured
                  ? cloudStatus.connectionState === 'error'
                    ? 'Supabase connection issue — local cache active'
                    : cloudStatus.connectionState === 'syncing'
                      ? 'Connecting to Supabase...'
                      : cloudStatus.isRemoteEmpty
                        ? 'Connected to Supabase — Live Cloud Ready (seed sample data or start adding records)'
                        : 'Connected to Supabase · Live Cloud Persistence Active'
                  : 'Local Cache Mode · Add NEXT_PUBLIC_SUPABASE_* & NEXT_PUBLIC_CLOUDINARY_* env vars to enable cloud sync'}
              </p>
              <p className="text-xs text-[#5C4F47]">
                Photos &amp; Resumes route to Supabase Storage ({cloudStatus.storageBucket}) ·
                HD Videos route to Cloudinary ({cloudStatus.cloudinaryPreset})
                {cloudStatus.cloudinaryConfigured ? ' (ready)' : ' (fallback vault active)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={
                !cloudStatus.supabaseConfigured ||
                cloudStatus.connectionState === 'syncing'
              }
              onClick={() => void handleRefreshCloud()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#C59B27] ${
                  cloudStatus.connectionState === 'syncing' ? 'animate-spin' : ''
                }`}
              />
              <span>Refresh from Cloud</span>
            </button>

            {isDevEnvironment && (
              <button
                type="button"
                disabled={!cloudStatus.supabaseConfigured || cloudStatus.isSeeding}
                onClick={() => void handleSeedToSupabase()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {cloudStatus.isSeeding ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F3DF99]" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5 text-[#F3DF99]" />
                )}
                <span>
                  {cloudStatus.isSeeding
                    ? 'Seeding to Supabase...'
                    : 'Seed Initial Sample Data to Supabase'}
                </span>
              </button>
            )}
          </div>
        </div>

        {cloudStatus.supabaseConfigured && (
          <div className="pt-3 border-t border-[#C59B27]/25 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C4F47] tabular-nums">
            <span className="inline-flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-[#C59B27]" />
              <span>
                Supabase rows: {cloudStatus.remoteCounts.venues} venues ·{' '}
                {cloudStatus.remoteCounts.vendors} vendors ·{' '}
                {cloudStatus.remoteCounts.realWeddings} real weddings ·{' '}
                {cloudStatus.remoteCounts.testimonials} testimonials ·{' '}
                {cloudStatus.remoteCounts.leads} leads ·{' '}
                {cloudStatus.remoteCounts.partnerApplications} partner apps ·{' '}
                {cloudStatus.remoteCounts.jobOpenings} jobs ·{' '}
                {cloudStatus.remoteCounts.jobApplications} applicants
              </span>
            </span>
            {cloudStatus.lastSyncedAt && (
              <span>
                Last synced:{' '}
                {new Date(cloudStatus.lastSyncedAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
          </div>
        )}

        {cloudStatus.lastError && (
          <p className="text-xs text-[#9E1B24] bg-[#F3EBE0] border border-[#9E1B24]/30 px-3 py-2">
            {cloudStatus.lastError}
          </p>
        )}
      </div>

      {/* Two-Column Quick Lists */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Recent Leads Quick List */}
        <div className="xl:col-span-7 bg-[#FFFDF9] border border-[#C59B27]/35 p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#C59B27]/25">
            <div>
              <h3 className="font-serif text-2xl text-[#1E1614]">
                Recent CRM Inquiries
              </h3>
              <p className="text-xs text-[#5C4F47]">
                Click any inquiry to inspect details, notes, or advance pipeline
                stage.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab('crm')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] cursor-pointer whitespace-nowrap"
            >
              <span>Open Pipeline</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {isFetchingCloud ? (
            <AdminListRowsSkeleton
              rows={5}
              compact
              label="Loading recent CRM inquiries"
            />
          ) : (
            <div className="divide-y divide-[#C59B27]/20">
              {recentLeads.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => onInspectLead(lead.id)}
                  className="w-full py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FBF7F0] px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-sm text-[#1E1614] truncate">
                        {lead.coupleName}
                      </span>
                      <span className="text-[11px] text-[#5C4F47]">
                        · {lead.source}
                      </span>
                    </div>
                    <p className="text-xs text-[#5C4F47] truncate">
                      {lead.location} · {lead.interestedIn}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <span className="text-xs font-medium text-[#1E1614]">
                      {formatLakhsOrCrores(estimateLeadLakhs(lead))}
                    </span>
                    <span
                      className={`px-2.5 py-1 text-[11px] border ${
                        lead.status === 'Booked'
                          ? 'border-[#C59B27] bg-[#F3EBE0] text-[#1E1614] font-medium'
                          : lead.status === 'New Lead'
                          ? 'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24] font-medium'
                          : 'border-[#C59B27]/35 bg-[#FBF7F0] text-[#5C4F47]'
                      }`}
                    >
                      {lead.status}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Featured Listings */}
        <div className="xl:col-span-5 bg-[#FFFDF9] border border-[#C59B27]/35 p-6 space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#C59B27]/25">
              <h3 className="font-serif text-xl text-[#1E1614]">
                Featured Home Venues
              </h3>
              <button
                type="button"
                onClick={() => onOpenTab('venues')}
                className="text-xs text-[#9E1B24] hover:text-[#1E1614] cursor-pointer"
              >
                Manage →
              </button>
            </div>
            <ul className="space-y-2.5">
              {isFetchingCloud
                ? Array.from({ length: 4 }).map((_, idx) => (
                    <li
                      key={`dash-venue-skel-${idx}`}
                      className="flex items-center justify-between gap-3 py-0.5"
                    >
                      <div className="space-y-1.5 flex-1">
                        <SkeletonBar className="h-3.5 w-36 bg-[#E8DBC7]" />
                        <SkeletonBar className="h-2.5 w-24" />
                      </div>
                      <SkeletonBar className="h-3.5 w-10 shrink-0" />
                    </li>
                  ))
                : featuredVenues.map((v) => (
                    <li
                      key={v.id}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#1E1614] truncate">
                          {v.name}
                        </p>
                        <p className="text-[#5C4F47] truncate">{v.location}</p>
                      </div>
                      <span className="text-[#9E1B24] font-medium tabular-nums shrink-0">
                        ₹{v.startingPrice}L
                      </span>
                    </li>
                  ))}
            </ul>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#C59B27]/25">
            <div className="flex items-center justify-between pb-2 border-b border-[#C59B27]/25">
              <h3 className="font-serif text-xl text-[#1E1614]">
                Featured Home Vendors
              </h3>
              <button
                type="button"
                onClick={() => onOpenTab('vendors')}
                className="text-xs text-[#9E1B24] hover:text-[#1E1614] cursor-pointer"
              >
                Manage →
              </button>
            </div>
            <ul className="space-y-2.5">
              {isFetchingCloud
                ? Array.from({ length: 4 }).map((_, idx) => (
                    <li
                      key={`dash-vendor-skel-${idx}`}
                      className="flex items-center justify-between gap-3 py-0.5"
                    >
                      <div className="space-y-1.5 flex-1">
                        <SkeletonBar className="h-3.5 w-40 bg-[#E8DBC7]" />
                        <SkeletonBar className="h-2.5 w-32" />
                      </div>
                      <SkeletonBar className="h-3.5 w-14 shrink-0" />
                    </li>
                  ))
                : featuredVendors.map((v) => (
                    <li
                      key={v.id}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#1E1614] truncate">
                          {v.name}
                        </p>
                        <p className="text-[#5C4F47] truncate">
                          {v.category} · {v.location}
                        </p>
                      </div>
                      <span className="text-[#1E1614] font-medium tabular-nums shrink-0">
                        ₹{v.startingPrice.toLocaleString('en-IN')}
                      </span>
                    </li>
                  ))}
            </ul>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset Demo Data?"
        description="This will restore all default seeded venues, 70 vendors, homepage slides, real wedding stories, and sample CRM leads. Your uploaded brand logo will remain preserved."
        confirmLabel="Restore Demo Dataset"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetToDefaultData(true);
          setConfirmResetOpen(false);
          onNotify('Demo dataset restored while preserving your brand logo.');
        }}
      />
    </div>
  );
}
