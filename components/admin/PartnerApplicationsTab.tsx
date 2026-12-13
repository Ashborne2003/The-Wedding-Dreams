'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileSignature,
  Film,
  Handshake,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  PARTNER_APPLICATION_STATUSES,
  PartnerApplication,
  PartnerApplicationStatus,
} from '@/lib/twd-types';
import { LuxuryImage } from '@/components/ui/LuxuryImage';
import { LuxuryVideoPlayer } from '@/components/ui/LuxuryVideoPlayer';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import { AdminCardGridSkeleton } from '@/components/ui/LuxurySkeletons';
import { Pagination } from '@/components/ui/Pagination';

const ADMIN_ITEMS_PER_PAGE = 10;

interface PartnerApplicationsTabProps {
  onNotify: (msg: string) => void;
}

export function PartnerApplicationsTab({
  onNotify,
}: PartnerApplicationsTabProps) {
  const {
    data,
    cloudStatus,
    approvePartnerApplication,
    rejectPartnerApplication,
    deletePartnerApplication,
    navigateTo,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';

  const [statusFilter, setStatusFilter] = useState<
    'All' | PartnerApplicationStatus
  >('All');
  const [typeFilter, setTypeFilter] = useState<'all' | 'venue' | 'vendor'>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [adminNoteDraft, setAdminNoteDraft] = useState('');
  const [pendingDelete, setPendingDelete] = useState<PartnerApplication | null>(
    null
  );

  const selectedApp = useMemo(
    () =>
      data.partnerApplications.find((app) => app.id === selectedId) ?? null,
    [data.partnerApplications, selectedId]
  );

  const counts = useMemo(() => {
    const pending = data.partnerApplications.filter(
      (a) => a.status === 'Pending Review'
    ).length;
    const approved = data.partnerApplications.filter(
      (a) => a.status === 'Approved'
    ).length;
    const rejected = data.partnerApplications.filter(
      (a) => a.status === 'Rejected'
    ).length;
    return {
      total: data.partnerApplications.length,
      pending,
      approved,
      rejected,
    };
  }, [data.partnerApplications]);

  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, typeFilter, searchQuery]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.partnerApplications.filter((app) => {
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      if (typeFilter !== 'all' && app.partnerType !== typeFilter) return false;
      if (!q) return true;
      return `${app.businessName} ${app.ownerName} ${app.category} ${app.location} ${app.email} ${app.phone}`
        .toLowerCase()
        .includes(q);
    });
  }, [data.partnerApplications, statusFilter, typeFilter, searchQuery]);

  const paginatedApps = useMemo(() => {
    const start = (currentPage - 1) * ADMIN_ITEMS_PER_PAGE;
    return filteredApps.slice(start, start + ADMIN_ITEMS_PER_PAGE);
  }, [filteredApps, currentPage]);

  const openInspector = (app: PartnerApplication) => {
    setSelectedId(app.id);
    setAdminNoteDraft(app.adminNote || '');
  };

  const handleApprove = (app: PartnerApplication) => {
    const result = approvePartnerApplication(app.id, adminNoteDraft);
    if (result.ok) {
      onNotify(
        `Verified & Approved "${app.businessName}" — published live to ${
          app.partnerType === 'venue' ? 'Venues' : 'Vendors'
        } directory!`
      );
    } else {
      onNotify(`"${app.businessName}" is already verified and published.`);
    }
  };

  const handleReject = (app: PartnerApplication) => {
    rejectPartnerApplication(app.id, adminNoteDraft);
    onNotify(`Marked "${app.businessName}" application as Rejected.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Partner Verification &amp; Publishing Desk
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Partner Applications
          </h2>
          <p className="text-xs sm:text-sm text-[#5C4F47] mt-1 tabular-nums">
            {counts.pending} pending verification · {counts.approved} approved
            &amp; live · {counts.rejected} declined
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigateTo('partner')}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/50 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Handshake className="w-4 h-4 text-[#C59B27]" />
          <span>View Public Partner Form</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Filters Bar */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(['All', ...PARTNER_APPLICATION_STATUSES] as const).map((status) => {
            const active = statusFilter === status;
            const count =
              status === 'All'
                ? counts.total
                : status === 'Pending Review'
                ? counts.pending
                : status === 'Approved'
                ? counts.approved
                : counts.rejected;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                    : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#9E1B24]'
                }`}
              >
                <span>{status}</span>
                <span
                  className={`px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active
                      ? 'bg-[#FFFDF9]/20 text-[#FFFDF9]'
                      : 'bg-[#F3EBE0] text-[#5C4F47]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="inline-flex border border-[#C59B27]/40 bg-[#FBF7F0]">
            {(['all', 'venue', 'vendor'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1.5 text-xs capitalize transition-colors cursor-pointer ${
                  typeFilter === t
                    ? 'bg-[#F3EBE0] text-[#9E1B24] font-medium'
                    : 'text-[#5C4F47] hover:text-[#1E1614]'
                }`}
              >
                {t === 'all' ? 'All Types' : `${t}s`}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#C59B27] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brand, owner, city..."
              className="w-full h-9 pl-8 pr-3 bg-[#FBF7F0] border border-[#C59B27]/35 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
            />
          </div>
        </div>
      </div>

      {/* Applications Grid */}
      {isFetchingCloud ? (
        <AdminCardGridSkeleton
          count={4}
          colsClass="grid-cols-1 xl:grid-cols-2 gap-5"
          variant="partner"
          label="Loading partner applications"
        />
      ) : filteredApps.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-12 text-center space-y-2">
          <Handshake className="w-8 h-8 text-[#C59B27] mx-auto" strokeWidth={1.4} />
          <p className="font-serif text-2xl text-[#1E1614]">
            No partner applications match this view
          </p>
          <p className="text-xs text-[#5C4F47]">
            New venue and vendor registrations submitted at /partner appear here
            instantly for verification.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {paginatedApps.map((app) => {
            const videoCount = app.mediaGallery.filter(
              (m) => m.type === 'video'
            ).length;
            const photoCount = app.mediaGallery.filter(
              (m) => m.type === 'image'
            ).length;

            return (
              <article
                key={app.id}
                className="bg-[#FFFDF9] border border-[#C59B27]/35 hover:border-[#9E1B24]/55 transition-colors flex flex-col justify-between"
              >
                <div className="p-5 space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="relative w-24 h-20 shrink-0 bg-[#F3EBE0] border border-[#C59B27]/40 overflow-hidden">
                      <LuxuryImage
                        src={
                          app.coverImageUrl ||
                          app.logoUrl ||
                          '/images/hero-destination-palace.jpg'
                        }
                        alt={app.businessName}
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/40 text-[10px] uppercase tracking-[0.1em] font-medium text-[#1E1614]">
                          {app.partnerType === 'venue' ? (
                            <Building2 className="w-3 h-3 text-[#9E1B24]" />
                          ) : (
                            <Sparkles className="w-3 h-3 text-[#9E1B24]" />
                          )}
                          <span>{app.partnerType}</span>
                        </span>

                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-medium border ${
                            app.status === 'Pending Review'
                              ? 'border-[#9E1B24]/50 bg-[#9E1B24]/10 text-[#9E1B24]'
                              : app.status === 'Approved'
                              ? 'border-[#C59B27] bg-[#F3EBE0] text-[#1E1614]'
                              : 'border-[#5C4F47]/40 bg-[#FBF7F0] text-[#5C4F47]'
                          }`}
                        >
                          {app.status === 'Pending Review' ? (
                            <Clock className="w-3 h-3" />
                          ) : app.status === 'Approved' ? (
                            <CheckCircle2 className="w-3 h-3 text-[#9E1B24]" />
                          ) : (
                            <XCircle className="w-3 h-3" />
                          )}
                          <span>{app.status}</span>
                        </span>
                      </div>

                      <h3 className="font-serif text-2xl text-[#1E1614] leading-snug truncate">
                        {app.businessName}
                      </h3>
                      <p className="text-xs text-[#5C4F47] truncate">
                        {app.category} · {app.location}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#5C4F47] line-clamp-2 leading-relaxed">
                    {app.description}
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-[#C59B27]/20 text-[11px]">
                    <div>
                      <span className="text-[#5C4F47] block">Representative</span>
                      <span className="font-medium text-[#1E1614] truncate block">
                        {app.ownerName}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#5C4F47] block">Starting Price</span>
                      <span className="font-medium text-[#9E1B24] tabular-nums">
                        {app.partnerType === 'venue'
                          ? `₹${app.startingPrice} Lakhs`
                          : `₹${app.startingPrice.toLocaleString('en-IN')}`}
                      </span>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <span className="text-[#5C4F47] block">Digital Consent</span>
                      <span className="font-medium text-[#1E1614] inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Signed · {photoCount}P / {videoCount}V</span>
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="px-5 py-3.5 border-t border-[#C59B27]/25 bg-[#FBF7F0]/75 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openInspector(app)}
                    className="px-3.5 py-2 border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] hover:text-[#9E1B24] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Inspect Dossier &amp; Media</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {app.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => handleApprove(app)}
                        className="px-3.5 py-2 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer rounded-lg"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#F3DF99]" />
                        <span>Approve &amp; Publish</span>
                      </button>
                    )}

                    {app.status === 'Approved' && (
                      <button
                        type="button"
                        onClick={() =>
                          navigateTo(
                            app.partnerType === 'venue' ? 'venues' : 'vendors'
                          )
                        }
                        className="px-3 py-2 border border-[#C59B27]/50 bg-[#FFFDF9] hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 transition-colors cursor-pointer rounded-lg"
                      >
                        <ExternalLink className="w-3.5 h-3.5 text-[#9E1B24]" />
                        <span>View Live Listing</span>
                      </button>
                    )}

                    {app.status === 'Pending Review' && (
                      <button
                        type="button"
                        onClick={() => handleReject(app)}
                        className="px-3 py-2 border border-[#9E1B24]/35 bg-[#FFFDF9] hover:bg-[#9E1B24]/10 text-[#9E1B24] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer rounded-lg"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPendingDelete(app)}
                      aria-label={`Delete ${app.businessName} application`}
                      className="p-2 border border-[#9E1B24]/35 bg-[#FFFDF9] hover:bg-[#9E1B24] text-[#9E1B24] hover:text-[#FFFDF9] transition-colors cursor-pointer rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          <div className="xl:col-span-2 bg-[#FFFDF9] border border-[#C59B27]/35">
            <Pagination
              currentPage={currentPage}
              totalItems={filteredApps.length}
              itemsPerPage={ADMIN_ITEMS_PER_PAGE}
              onPageChange={setCurrentPage}
              itemLabel="Applications"
              compact
            />
          </div>
        </div>
      )}

      {/* Partner Dossier Review Drawer */}
      <AnimatePresence>
        {selectedApp && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedId(null)}
            className="fixed inset-0 z-[70] bg-[#1E1614]/55 backdrop-blur-xs flex justify-end"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl h-full bg-[#FFFDF9] border-l border-[#C59B27]/50 overflow-y-auto flex flex-col justify-between"
            >
              <div>
                {/* Sticky Drawer Header */}
                <div className="sticky top-0 z-20 bg-[#F3EBE0] border-b border-[#C59B27]/40 px-6 py-5 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                        {selectedApp.partnerType === 'venue'
                          ? 'Venue Partner Application'
                          : 'Vendor Partner Application'}
                      </span>
                      <span className="px-2 py-0.5 bg-[#FFFDF9] border border-[#C59B27]/50 text-[10px] font-medium text-[#1E1614]">
                        {selectedApp.status}
                      </span>
                    </div>
                    <h3 className="font-serif text-3xl text-[#1E1614] truncate">
                      {selectedApp.businessName}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    aria-label="Close review drawer"
                    className="w-9 h-9 border border-[#C59B27]/45 bg-[#FFFDF9] flex items-center justify-center text-[#1E1614] hover:text-[#9E1B24] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-6 sm:p-8 space-y-8">
                  {/* Brand Logo & Cover Hero */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-stretch">
                    <div className="sm:col-span-8 relative aspect-[16/10] bg-[#F3EBE0] border border-[#C59B27]/35 overflow-hidden">
                      <LuxuryImage
                        src={
                          selectedApp.coverImageUrl ||
                          '/images/hero-destination-palace.jpg'
                        }
                        alt={selectedApp.businessName}
                        sizes="(max-width: 768px) 100vw, 500px"
                        className="object-cover"
                      />
                    </div>
                    <div className="sm:col-span-4 bg-[#FBF7F0] border border-[#C59B27]/35 p-4 flex flex-col items-center justify-center text-center gap-2">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[#5C4F47]">
                        Brand Logo
                      </p>
                      {selectedApp.logoUrl ? (
                        <div className="relative w-full h-24">
                          <LuxuryImage
                            src={selectedApp.logoUrl}
                            alt={`${selectedApp.businessName} logo`}
                            sizes="180px"
                            className="object-contain"
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-16 border border-[#C59B27]/50 bg-[#FFFDF9] flex items-center justify-center font-serif text-xl text-[#9E1B24]">
                          {selectedApp.businessName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Contact & Commercial Metadata */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FBF7F0] border border-[#C59B27]/35 p-5 text-xs">
                    <div className="space-y-1">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[#5C4F47]">
                        Authorized Representative
                      </p>
                      <p className="font-medium text-sm text-[#1E1614]">
                        {selectedApp.ownerName}
                      </p>
                      <p className="text-[#5C4F47] inline-flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>{selectedApp.phone}</span>
                      </p>
                      <p className="text-[#5C4F47] flex items-center gap-1.5 break-all">
                        <Mail className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                        <span>{selectedApp.email}</span>
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-[#5C4F47]">
                        Classification &amp; Pricing
                      </p>
                      <p className="font-medium text-sm text-[#1E1614]">
                        {selectedApp.category}
                      </p>
                      <p className="text-[#5C4F47] inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#9E1B24]" />
                        <span>{selectedApp.location}</span>
                      </p>
                      <p className="font-medium text-[#9E1B24] tabular-nums">
                        {selectedApp.partnerType === 'venue'
                          ? `Starting ₹${selectedApp.startingPrice} Lakhs · ${
                              selectedApp.guestCapacity || 'Custom Capacity'
                            }`
                          : `Starting ₹${selectedApp.startingPrice.toLocaleString(
                              'en-IN'
                            )} ${selectedApp.priceUnit || ''}`}
                      </p>
                    </div>
                  </div>

                  {/* Description & Tags */}
                  <div className="space-y-3">
                    <h4 className="font-serif text-xl text-[#1E1614]">
                      Submitted Profile Description
                    </h4>
                    <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed">
                      {selectedApp.description}
                    </p>

                    {selectedApp.subCategories.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedApp.subCategories.map((sub) => (
                          <span
                            key={sub}
                            className="px-2.5 py-1 bg-[#F3EBE0] border border-[#C59B27]/35 text-[11px] text-[#1E1614]"
                          >
                            {sub}
                          </span>
                        ))}
                      </div>
                    )}

                    {selectedApp.specifications.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {selectedApp.specifications.map((spec) => (
                          <span
                            key={spec}
                            className="px-2.5 py-1 bg-[#FBF7F0] border border-[#C59B27]/35 text-[11px] text-[#5C4F47]"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Portfolio Photos & Playable Videos */}
                  <div className="space-y-3">
                    <h4 className="font-serif text-xl text-[#1E1614] flex items-center gap-2">
                      <span>Portfolio Photos &amp; Videos</span>
                      <span className="text-xs font-sans text-[#5C4F47] tabular-nums">
                        ({selectedApp.mediaGallery.length} assets)
                      </span>
                    </h4>

                    {selectedApp.mediaGallery.length === 0 ? (
                      <p className="text-xs text-[#5C4F47] bg-[#FBF7F0] border border-[#C59B27]/25 p-4">
                        No additional gallery photos or videos uploaded beyond
                        the cover image.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {selectedApp.mediaGallery.map((media) => (
                          <div
                            key={media.id}
                            className="bg-[#FBF7F0] border border-[#C59B27]/35 overflow-hidden"
                          >
                            <div className="relative aspect-video bg-[#1E1614]">
                              {media.type === 'video' ? (
                                <LuxuryVideoPlayer
                                  src={media.url}
                                  posterUrl={
                                    media.posterUrl ||
                                    selectedApp.coverImageUrl ||
                                    '/images/hero-destination-palace.jpg'
                                  }
                                  title={
                                    media.caption ||
                                    media.fileName ||
                                    'Partner Film'
                                  }
                                />
                              ) : (
                                <LuxuryImage
                                  src={media.url}
                                  alt={media.caption || selectedApp.businessName}
                                  sizes="(max-width: 768px) 100vw, 340px"
                                  className="object-cover"
                                />
                              )}
                            </div>
                            <div className="px-3 py-2 flex items-center justify-between text-[11px] text-[#5C4F47]">
                              <span className="truncate">
                                {media.caption ||
                                  media.fileName ||
                                  (media.type === 'video'
                                    ? 'Portfolio Video'
                                    : 'Portfolio Photo')}
                              </span>
                              {media.type === 'video' && (
                                <Film className="w-3.5 h-3.5 text-[#9E1B24] shrink-0" />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Signed Legal Brand Authorization Certificate */}
                  <div className="bg-[#F3EBE0]/65 border border-[#C59B27]/55 p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[#9E1B24] font-medium">
                        <FileSignature className="w-4 h-4 text-[#C59B27]" />
                        <span>Brand Authorization &amp; Digital Signature</span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FFFDF9] border border-[#C59B27]/50 text-[11px] font-medium text-[#1E1614]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#9E1B24]" />
                        <span>
                          {selectedApp.consentAccepted
                            ? 'Consent Accepted'
                            : 'Consent Missing'}
                        </span>
                      </span>
                    </div>

                    <p className="text-xs text-[#5C4F47] leading-relaxed">
                      Authorized The Wedding Dreams® to verify, list, and
                      showcase brand logo, photos, walkthrough videos, and
                      pricing across public directories and curated client
                      proposals.
                    </p>

                    <div className="bg-[#FFFDF9] border border-[#C59B27]/45 p-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-[0.12em] text-[#5C4F47]">
                          Typed Digital Signature
                        </p>
                        <p className="font-signature text-4xl text-[#1E1614] leading-none mt-1">
                          {selectedApp.digitalSignature}
                        </p>
                      </div>
                      <div className="text-[11px] text-[#5C4F47] tabular-nums sm:text-right">
                        <p className="font-medium text-[#1E1614]">
                          Signed Timestamp
                        </p>
                        <p>
                          {new Date(selectedApp.signedAt).toLocaleString(
                            'en-IN',
                            {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            }
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Internal Admin Note */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="partner-admin-note"
                      className="block text-xs font-medium text-[#1E1614]"
                    >
                      Internal Curation / Rejection Note (Optional)
                    </label>
                    <textarea
                      id="partner-admin-note"
                      rows={2}
                      value={adminNoteDraft}
                      onChange={(e) => setAdminNoteDraft(e.target.value)}
                      placeholder="Add internal verification note, pricing confirmation, or reason if declining..."
                      className="w-full p-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#9E1B24]"
                    />
                  </div>
                </div>
              </div>

              {/* Sticky Action Footer */}
              <div className="sticky bottom-0 z-20 bg-[#F3EBE0] border-t border-[#C59B27]/40 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                {selectedApp.status === 'Approved' ? (
                  <div className="flex items-center gap-2 text-xs font-medium text-[#1E1614]">
                    <CheckCircle2 className="w-4 h-4 text-[#9E1B24]" />
                    <span>
                      Approved &amp; Live (Listing ID:{' '}
                      {selectedApp.publishedListingId || 'Published'})
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleReject(selectedApp)}
                    className="px-4 py-2.5 border border-[#9E1B24]/45 bg-[#FFFDF9] hover:bg-[#9E1B24] text-xs font-medium text-[#9E1B24] hover:text-[#FFFDF9] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Reject Application</span>
                  </button>
                )}

                <div className="flex items-center gap-2.5">
                  {selectedApp.status === 'Approved' ? (
                    <button
                      type="button"
                      onClick={() =>
                        navigateTo(
                          selectedApp.partnerType === 'venue'
                            ? 'venues'
                            : 'vendors'
                        )
                      }
                      className="px-5 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
                    >
                      <span>
                        View Live in{' '}
                        {selectedApp.partnerType === 'venue'
                          ? 'Venues'
                          : 'Vendors'}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 text-[#F3DF99]" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleApprove(selectedApp)}
                      className="px-6 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#F3DF99]" />
                      <span>Verify &amp; Approve (Publish Live)</span>
                    </button>
                  )}
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete Partner Application?"
        description={`Remove the onboarding submission from "${pendingDelete?.businessName ?? ''}"? Already published venue/vendor listings will not be deleted.`}
        confirmLabel="Delete Application"
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) {
            if (selectedId === pendingDelete.id) setSelectedId(null);
            deletePartnerApplication(pendingDelete.id);
            onNotify(
              `Removed partner application for "${pendingDelete.businessName}".`
            );
          }
          setPendingDelete(null);
        }}
      />
    </div>
  );
}
