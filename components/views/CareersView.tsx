'use client';

import React, { useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Landmark,
  Link as LinkIcon,
  Loader2,
  MapPin,
  Sparkles,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { JobOpening } from '@/lib/twd-types';
import {
  isSafeExternalHttpUrl,
  MAX_RESUME_UPLOAD_BYTES,
  uploadResumeToCloud,
} from '@/lib/cloud-media';
import { formatBytesHuman } from '@/lib/mediaDB';
import {
  AmbientFloralVideo,
  FLORAL_VIDEOS,
} from '@/components/ui/AmbientFloralVideo';
import { CareersOpeningSkeletonGrid } from '@/components/ui/LuxurySkeletons';

interface ApplicationFormState {
  fullName: string;
  email: string;
  phone: string;
  portfolioUrl: string;
  coverNote: string;
  resumeUrl: string;
  resumeFileName: string;
  resumeSizeBytes: number;
  resumeStorageLabel: string;
}

const INITIAL_APP_FORM: ApplicationFormState = {
  fullName: '',
  email: '',
  phone: '',
  portfolioUrl: '',
  coverNote: '',
  resumeUrl: '',
  resumeFileName: '',
  resumeSizeBytes: 0,
  resumeStorageLabel: '',
};

const ATELIER_PILLARS = [
  {
    icon: Landmark,
    title: 'Iconic Heritage Venues',
    body: 'Work inside Rajasthan’s royal palaces, South Delhi estates, and Himalayan sanctuaries.',
  },
  {
    icon: Sparkles,
    title: 'Creative Autonomy',
    body: 'Own spatial storytelling, floral couture direction, and white-glove hospitality experiences.',
  },
  {
    icon: TrendingUp,
    title: 'Fast-Track Growth',
    body: 'Rapid progression from associate producer to flagship destination wedding director.',
  },
];

export function CareersView() {
  const { data, cloudStatus, addJobApplication, showToast, navigateTo } =
    useTWDData();
  const isFetchingOpenings = cloudStatus.connectionState === 'syncing';
  const prefersReducedMotion = useReducedMotion();

  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [applyingJob, setApplyingJob] = useState<JobOpening | null>(null);
  const [form, setForm] = useState<ApplicationFormState>(INITIAL_APP_FORM);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedApplicant, setSubmittedApplicant] = useState<{
    name: string;
    jobTitle: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeJobs = useMemo(
    () => (data.jobOpenings || []).filter((job) => job.isActive),
    [data.jobOpenings]
  );

  const departments = useMemo(() => {
    const set = new Set<string>();
    activeJobs.forEach((j) => {
      if (j.department) set.add(j.department);
    });
    return ['All', ...Array.from(set)];
  }, [activeJobs]);

  const filteredJobs = useMemo(() => {
    if (selectedDepartment === 'All') return activeJobs;
    return activeJobs.filter((j) => j.department === selectedDepartment);
  }, [activeJobs, selectedDepartment]);

  const openApplyDrawer = (job: JobOpening) => {
    setApplyingJob(job);
    setForm(INITIAL_APP_FORM);
    setUploadError(null);
    setFormError(null);
    setSubmittedApplicant(null);
  };

  const closeApplyDrawer = () => {
    setApplyingJob(null);
    setUploadError(null);
    setFormError(null);
    setSubmittedApplicant(null);
  };

  const handleResumeSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setFormError(null);

    if (file.size > MAX_RESUME_UPLOAD_BYTES) {
      setUploadError(
        `Resume exceeds the 5 MB limit (${formatBytesHuman(file.size)}). Please upload a smaller PDF or Word document.`
      );
      return;
    }

    setUploadingResume(true);
    try {
      const result = await uploadResumeToCloud(file);
      setForm((prev) => ({
        ...prev,
        resumeUrl: result.url,
        resumeFileName: result.fileName,
        resumeSizeBytes: result.sizeBytes,
        resumeStorageLabel:
          result.storage === 'supabase'
            ? 'Uploaded to Supabase Cloud'
            : 'Saved securely in local vault',
      }));
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Could not upload resume. Please upload a PDF, DOC, or DOCX file under 5 MB.'
      );
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSubmitApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingJob) return;
    setFormError(null);

    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const portfolioUrl = form.portfolioUrl.trim();
    const coverNote = form.coverNote.trim();

    if (!fullName || !email || !phone) {
      setFormError('Please provide your full name, email address, and phone number.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }

    const phoneDigits = phone.replace(/\D/g, '');
    const normalized10 =
      phoneDigits.length === 12 && phoneDigits.startsWith('91')
        ? phoneDigits.slice(2)
        : phoneDigits;
    if (!/^[6-9]\d{9}$/.test(normalized10)) {
      setFormError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    if (portfolioUrl && !isSafeExternalHttpUrl(portfolioUrl)) {
      setFormError(
        'Please enter a valid LinkedIn or portfolio link starting with https:// or http://.'
      );
      return;
    }

    if (!coverNote) {
      setFormError('Please share a short cover note about your experience and craft.');
      return;
    }

    if (!form.resumeUrl || !form.resumeFileName) {
      setFormError('Please upload your resume (.pdf, .doc, or .docx up to 5 MB).');
      return;
    }

    addJobApplication({
      jobId: applyingJob.id,
      jobTitle: applyingJob.title,
      fullName,
      email,
      phone,
      portfolioUrl: portfolioUrl || undefined,
      coverNote,
      resumeUrl: form.resumeUrl,
      resumeFileName: form.resumeFileName,
      resumeSizeBytes: form.resumeSizeBytes || undefined,
    });

    setSubmittedApplicant({
      name: fullName,
      jobTitle: applyingJob.title,
    });
    showToast(
      `Application received for ${applyingJob.title}. Our HR & Studio team will review your profile shortly.`
    );
  };

  return (
    <div className="min-h-screen bg-[#FBF7F0] text-[#1E1614] pt-24 sm:pt-28">
      {/* Luxury Editorial Careers Hero (Ivory #FBF7F0) */}
      <section className="relative overflow-hidden bg-[#FBF7F0] border-b border-[#C59B27]/35">
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.topLeft}
          className="hidden sm:block absolute top-0 left-0 z-0 w-44 md:w-56 lg:w-64 opacity-90"
        />
        <AmbientFloralVideo
          src={FLORAL_VIDEOS.topRight}
          className="hidden sm:block absolute top-0 right-0 z-0 w-44 md:w-56 lg:w-64 opacity-90"
        />

        <div className="relative z-10 max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 sm:py-20 lg:py-24">
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="max-w-3xl mx-auto text-center space-y-5"
          >
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-[11px] font-medium uppercase tracking-[0.2em] text-[#9A7412] rounded-2xl">
              <Briefcase className="w-3.5 h-3.5 text-[#9E1B24]" />
              <span>Careers at The Wedding Dreams®</span>
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl leading-[1.08] font-normal text-[#1E1614]">
              Join With Us —{' '}
              <span className="italic text-[#9E1B24]">
                Craft Timeless Celebrations
              </span>
            </h1>

            <p className="text-sm sm:text-base text-[#5C4F47] leading-relaxed max-w-2xl mx-auto">
              We are a design-led luxury wedding atelier orchestrating iconic
              palace celebrations across 22+ Indian destinations. Explore our
              active studio openings and apply directly to our leadership team.
            </p>
          </motion.div>

          {/* 3 Atelier Culture Pillars */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl mx-auto">
            {ATELIER_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="bg-[#FFFDF9]/95 border border-[#C59B27]/35 p-5 sm:p-6 flex items-start gap-4 rounded-2xl"
                >
                  <div className="w-10 h-10 shrink-0 bg-[#FBF7F0] border border-[#C59B27]/45 flex items-center justify-center text-[#9E1B24]">
                    <Icon className="w-4 h-4" strokeWidth={1.7} />
                  </div>
                  <div className="space-y-1">
                    <h2 className="font-serif text-xl text-[#1E1614]">
                      {pillar.title}
                    </h2>
                    <p className="text-xs text-[#5C4F47] leading-relaxed">
                      {pillar.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Open Roles Directory */}
      <section className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-14 sm:py-18 lg:py-20 space-y-10">
        {/* Header + Department Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#C59B27]/30">
          <div className="space-y-2">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#9A7412]">
              CURRENT OPENINGS · {activeJobs.length}{' '}
              {activeJobs.length === 1 ? 'ACTIVE ROLE' : 'ACTIVE ROLES'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614]">
              Open Positions Across Our Atelier
            </h2>
          </div>

          {departments.length > 1 && (
            <div
              role="tablist"
              aria-label="Filter openings by department"
              className="flex flex-wrap items-center gap-2"
            >
              {departments.map((dept) => {
                const active = selectedDepartment === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDepartment(dept)}
                    className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer rounded-xl ${
                      active
                        ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9]'
                        : 'bg-[#FFFDF9] border-[#C59B27]/40 text-[#5C4F47] hover:border-[#9E1B24] hover:text-[#1E1614]'
                    }`}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Job Cards Grid */}
        {isFetchingOpenings ? (
          <CareersOpeningSkeletonGrid count={4} />
        ) : filteredJobs.length === 0 ? (
          <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-10 sm:p-14 text-center space-y-4 rounded-2xl">
            <Briefcase
              className="w-8 h-8 text-[#C59B27] mx-auto"
              strokeWidth={1.5}
            />
            <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
              No active roles match this department right now
            </h3>
            <p className="text-sm text-[#5C4F47] max-w-lg mx-auto">
              We are always delighted to hear from exceptional wedding planners,
              architects, floral artists, and hospitality professionals.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              {selectedDepartment !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedDepartment('All')}
                  className="px-5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/55 text-xs font-medium text-[#1E1614] hover:border-[#9E1B24] cursor-pointer rounded-xl"
                >
                  Show All Open Roles
                </button>
              )}
              <button
                type="button"
                onClick={() => navigateTo('contact')}
                className="px-5 py-2.5 bg-[#9E1B24] text-[#FFFDF9] text-xs font-medium hover:bg-[#82151D] cursor-pointer rounded-xl"
              >
                Reach Out to Our Studio
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-7">
            {filteredJobs.map((job, idx) => (
              <motion.article
                key={job.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.45,
                  delay: prefersReducedMotion ? 0 : idx * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="bg-[#FFFDF9] border border-[#C59B27]/40 hover:border-[#9E1B24]/60 transition-colors p-6 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_14px_34px_-24px_rgba(30,22,20,0.22)]"
              >
                <div className="space-y-5">
                  {/* Department + Employment Type */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#C59B27]/25">
                    <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[#9A7412]">
                      {job.department}
                    </span>
                    <span className="px-2.5 py-1 bg-[#F3EBE0] border border-[#C59B27]/40 text-[11px] font-medium text-[#1E1614]">
                      {job.employmentType}
                    </span>
                  </div>

                  {/* Role Title + Meta */}
                  <div className="space-y-3">
                    <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614] leading-snug">
                      {job.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#5C4F47]">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>{job.location}</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Experience: {job.experience}</span>
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-[#5C4F47] leading-relaxed">
                    {job.description}
                  </p>

                  {/* Key Responsibilities */}
                  {job.responsibilities.length > 0 && (
                    <div className="space-y-2.5 pt-1">
                      <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#1E1614]">
                        Key Responsibilities
                      </p>
                      <ul className="space-y-2">
                        {job.responsibilities.map((item, i) => (
                          <li
                            key={`${job.id}-resp-${i}`}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-[#5C4F47] leading-relaxed"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#C59B27] mt-2 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Card Footer CTA */}
                <div className="pt-5 border-t border-[#C59B27]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-[#5C4F47]">
                    <Building2 className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Direct Atelier HR Review</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => openApplyDrawer(job)}
                    className="group inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium uppercase tracking-[0.1em] transition-colors cursor-pointer rounded-xl"
                  >
                    <span>Apply Now</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#F3DF99] transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </section>

      {/* Apply Now Slide-Over Drawer */}
      <AnimatePresence>
        {applyingJob && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeApplyDrawer}
            className="fixed inset-0 z-[70] bg-[#1E1614]/55 backdrop-blur-sm flex justify-end"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="apply-drawer-heading"
              initial={prefersReducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '100%' }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl h-full bg-[#FBF7F0] border-l border-[#C59B27]/50 shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="px-6 py-5 bg-[#FFFDF9] border-b border-[#C59B27]/35 flex items-start justify-between gap-4 shrink-0 rounded-2xl">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7412] font-medium">
                    Atelier Application
                  </p>
                  <h2
                    id="apply-drawer-heading"
                    className="font-serif text-2xl sm:text-3xl text-[#1E1614] leading-tight"
                  >
                    {applyingJob.title}
                  </h2>
                  <p className="text-xs text-[#5C4F47]">
                    {applyingJob.department} · {applyingJob.location} ·{' '}
                    {applyingJob.employmentType}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeApplyDrawer}
                  aria-label="Close application drawer"
                  className="w-9 h-9 border border-[#C59B27]/40 bg-[#FBF7F0] hover:border-[#9E1B24] text-[#5C4F47] hover:text-[#9E1B24] flex items-center justify-center transition-colors cursor-pointer shrink-0 rounded-xl"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div
                data-lenis-prevent
                className="flex-1 overflow-y-auto overscroll-contain px-6 py-6"
              >
                {submittedApplicant ? (
                  <div className="bg-[#FFFDF9] border border-[#C59B27]/50 p-8 text-center space-y-5 my-4 rounded-2xl">
                    <div className="w-14 h-14 mx-auto bg-[#F3EBE0] border border-[#C59B27] flex items-center justify-center text-[#9E1B24]">
                      <CheckCircle2 className="w-7 h-7" strokeWidth={1.6} />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[11px] uppercase tracking-[0.18em] text-[#9A7412] font-medium">
                        Application Submitted
                      </p>
                      <h3 className="font-serif text-3xl text-[#1E1614]">
                        Thank You, {submittedApplicant.name}
                      </h3>
                      <p className="text-sm text-[#5C4F47] leading-relaxed">
                        Your application and resume for{' '}
                        <strong className="font-medium text-[#1E1614]">
                          {submittedApplicant.jobTitle}
                        </strong>{' '}
                        have been delivered directly to our HR &amp; Creative
                        Leadership desk. Shortlisted candidates typically hear
                        from us within 3–5 business days.
                      </p>
                    </div>
                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={closeApplyDrawer}
                        className="w-full sm:w-auto px-6 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium uppercase tracking-[0.1em] transition-colors cursor-pointer rounded-xl"
                      >
                        Return to Open Roles
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitApplication}
                    className="space-y-5"
                    noValidate
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="app-full-name"
                        className="block text-xs font-medium text-[#1E1614]"
                      >
                        Full Name <span className="text-[#9E1B24]">*</span>
                      </label>
                      <input
                        id="app-full-name"
                        type="text"
                        required
                        value={form.fullName}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            fullName: e.target.value,
                          }))
                        }
                        placeholder="e.g., Meera Singhania"
                        className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 focus:border-[#9E1B24] focus:outline-none text-sm text-[#1E1614] rounded-xl"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="app-email"
                          className="block text-xs font-medium text-[#1E1614]"
                        >
                          Email Address <span className="text-[#9E1B24]">*</span>
                        </label>
                        <input
                          id="app-email"
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              email: e.target.value,
                            }))
                          }
                          placeholder="name@domain.com"
                          className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 focus:border-[#9E1B24] focus:outline-none text-sm text-[#1E1614] rounded-xl"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="app-phone"
                          className="block text-xs font-medium text-[#1E1614]"
                        >
                          Phone Number <span className="text-[#9E1B24]">*</span>
                        </label>
                        <input
                          id="app-phone"
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              phone: e.target.value,
                            }))
                          }
                          placeholder="+91 98712 XXXXX"
                          className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 focus:border-[#9E1B24] focus:outline-none text-sm text-[#1E1614] rounded-xl"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="app-portfolio"
                        className="block text-xs font-medium text-[#1E1614]"
                      >
                        LinkedIn / Portfolio URL{' '}
                        <span className="text-[#5C4F47] font-normal">
                          (Optional)
                        </span>
                      </label>
                      <div className="relative">
                        <LinkIcon className="w-4 h-4 text-[#C59B27] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          id="app-portfolio"
                          type="url"
                          value={form.portfolioUrl}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              portfolioUrl: e.target.value,
                            }))
                          }
                          placeholder="https://linkedin.com/in/yourprofile or Behance / Drive link"
                          className="w-full pl-10 pr-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 focus:border-[#9E1B24] focus:outline-none text-sm text-[#1E1614] rounded-xl"
                        />
                      </div>
                    </div>

                    {/* Resume Upload Field (.pdf, .doc, .docx, max 5 MB) */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="block text-xs font-medium text-[#1E1614]">
                          Resume / CV Upload{' '}
                          <span className="text-[#9E1B24]">*</span>
                        </label>
                        <span className="text-[11px] text-[#5C4F47]">
                          PDF, DOC, DOCX · Max 5 MB
                        </span>
                      </div>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={(e) => void handleResumeSelect(e)}
                        className="hidden rounded-xl"
                      />

                      {form.resumeUrl ? (
                        <div className="bg-[#FFFDF9] border border-[#C59B27] p-4 flex items-center justify-between gap-3 rounded-2xl">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 bg-[#F3EBE0] border border-[#C59B27]/45 flex items-center justify-center text-[#9E1B24] shrink-0">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-[#1E1614] truncate">
                                {form.resumeFileName}
                              </p>
                              <p className="text-[11px] text-[#5C4F47]">
                                {formatBytesHuman(form.resumeSizeBytes)} ·{' '}
                                {form.resumeStorageLabel}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-2.5 py-1.5 bg-[#FBF7F0] border border-[#C59B27]/45 hover:border-[#9E1B24] text-[11px] font-medium text-[#1E1614] cursor-pointer rounded-xl"
                            >
                              Replace
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => ({
                                  ...prev,
                                  resumeUrl: '',
                                  resumeFileName: '',
                                  resumeSizeBytes: 0,
                                  resumeStorageLabel: '',
                                }))
                              }
                              aria-label="Remove resume"
                              className="p-1.5 text-[#5C4F47] hover:text-[#9E1B24] cursor-pointer rounded-xl"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={uploadingResume}
                          onClick={() => fileInputRef.current?.click()}
                          className="w-full p-6 bg-[#FFFDF9] border border-dashed border-[#C59B27]/70 hover:border-[#9E1B24] hover:bg-[#F3EBE0]/40 transition-colors text-center space-y-2 cursor-pointer disabled:opacity-60 rounded-xl"
                        >
                          {uploadingResume ? (
                            <Loader2 className="w-6 h-6 text-[#9E1B24] animate-spin mx-auto" />
                          ) : (
                            <Upload className="w-6 h-6 text-[#C59B27] mx-auto" />
                          )}
                          <p className="text-xs font-medium text-[#1E1614]">
                            {uploadingResume
                              ? 'Uploading resume securely...'
                              : 'Click to upload your Resume / CV'}
                          </p>
                          <p className="text-[11px] text-[#5C4F47]">
                            Accepted formats: .PDF, .DOC, .DOCX (up to 5 MB)
                          </p>
                        </button>
                      )}

                      {uploadError && (
                        <p className="text-xs text-[#9E1B24] bg-[#F3EBE0] border border-[#9E1B24]/35 px-3 py-2">
                          {uploadError}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="app-cover-note"
                        className="block text-xs font-medium text-[#1E1614]"
                      >
                        Short Cover Note <span className="text-[#9E1B24]">*</span>
                      </label>
                      <textarea
                        id="app-cover-note"
                        rows={4}
                        required
                        value={form.coverNote}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            coverNote: e.target.value,
                          }))
                        }
                        placeholder="Share your luxury event/design experience, notable weddings or projects you’ve led, and why The Wedding Dreams® resonates with you..."
                        className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 focus:border-[#9E1B24] focus:outline-none text-sm text-[#1E1614] leading-relaxed rounded-xl"
                      />
                    </div>

                    {formError && (
                      <p className="text-xs text-[#9E1B24] bg-[#FFFDF9] border border-[#9E1B24]/45 px-3.5 py-2.5">
                        {formError}
                      </p>
                    )}

                    <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                      <button
                        type="submit"
                        disabled={uploadingResume}
                        className="w-full sm:flex-1 py-3.5 px-6 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium uppercase tracking-[0.12em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 rounded-xl"
                      >
                        <span>Submit Application</span>
                        <ArrowRight className="w-4 h-4 text-[#F3DF99]" />
                      </button>
                      <button
                        type="button"
                        onClick={closeApplyDrawer}
                        className="w-full sm:w-auto py-3.5 px-5 bg-[#FFFDF9] border border-[#C59B27]/45 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] cursor-pointer rounded-xl"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
