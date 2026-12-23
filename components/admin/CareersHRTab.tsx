'use client';

import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Briefcase,
  CheckCircle2,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import {
  JOB_APPLICATION_STATUSES,
  JOB_DEPARTMENTS,
  JOB_EMPLOYMENT_TYPES,
  JobApplication,
  JobApplicationStatus,
  JobOpening,
} from '@/lib/twd-types';
import { isSafeExternalHttpUrl } from '@/lib/cloud-media';
import {
  formatBytesHuman,
  getMediaObjectUrl,
  isIdbMediaUrl,
  revokeMediaObjectUrl,
} from '@/lib/mediaDB';
import { ConfirmDialog } from '@/components/admin/ConfirmDialog';
import {
  AdminCardGridSkeleton,
  AdminListRowsSkeleton,
} from '@/components/ui/LuxurySkeletons';

interface CareersHRTabProps {
  onNotify: (msg: string) => void;
  onOnboardApplicant?: (applicant: {
    fullName: string;
    email: string;
    roleTitle?: string;
  }) => void;
}

type CareersSubTab = 'openings' | 'applications';

interface JobFormState {
  title: string;
  department: string;
  location: string;
  employmentType: string;
  experience: string;
  description: string;
  responsibilitiesText: string;
  isActive: boolean;
}

const EMPTY_JOB_FORM: JobFormState = {
  title: '',
  department: JOB_DEPARTMENTS[0],
  location: 'New Delhi / Destination Sites',
  employmentType: JOB_EMPLOYMENT_TYPES[0],
  experience: '3 – 6 Years',
  description: '',
  responsibilitiesText: '',
  isActive: true,
};

const STATUS_BADGE_STYLES: Record<JobApplicationStatus, string> = {
  New: 'bg-[#9E1B24]/10 border-[#9E1B24]/50 text-[#9E1B24] font-medium',
  Shortlisted: 'bg-[#F3EBE0] border-[#C59B27] text-[#1E1614] font-medium',
  Interview: 'bg-[#FFFDF9] border-[#C59B27]/80 text-[#9A7412] font-medium',
  Hired: 'bg-[#1E1614] border-[#1E1614] text-[#F3DF99] font-medium',
  Rejected: 'bg-[#FBF7F0] border-[#5C4F47]/35 text-[#5C4F47]',
};

export function CareersHRTab({
  onNotify,
  onOnboardApplicant,
}: CareersHRTabProps) {
  const {
    data,
    cloudStatus,
    addJobOpening,
    updateJobOpening,
    toggleJobOpeningActive,
    deleteJobOpening,
    updateJobApplicationStatus,
    updateJobApplicationNotes,
    deleteJobApplication,
  } = useTWDData();
  const isFetchingCloud = cloudStatus.connectionState === 'syncing';

  const [subTab, setSubTab] = useState<CareersSubTab>('applications');

  // Job Openings CMS state
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobDrawerOpen, setJobDrawerOpen] = useState(false);
  const [jobForm, setJobForm] = useState<JobFormState>(EMPTY_JOB_FORM);
  const [jobToDelete, setJobToDelete] = useState<JobOpening | null>(null);

  // Job Applications HR state
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState<string>('');
  const [appToDelete, setAppToDelete] = useState<JobApplication | null>(null);
  const [downloadingResume, setDownloadingResume] = useState(false);

  const jobOpenings = useMemo(
    () => data.jobOpenings || [],
    [data.jobOpenings]
  );
  const jobApplications = useMemo(
    () => data.jobApplications || [],
    [data.jobApplications]
  );

  const activeJobsCount = useMemo(
    () => jobOpenings.filter((j) => j.isActive).length,
    [jobOpenings]
  );
  const newAppsCount = useMemo(
    () => jobApplications.filter((a) => a.status === 'New').length,
    [jobApplications]
  );

  const roleOptions = useMemo(() => {
    const titles = new Set<string>();
    jobOpenings.forEach((j) => titles.add(j.title));
    jobApplications.forEach((a) => titles.add(a.jobTitle));
    return ['All', ...Array.from(titles)];
  }, [jobOpenings, jobApplications]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobApplications.filter((app) => {
      if (roleFilter !== 'All' && app.jobTitle !== roleFilter) return false;
      if (statusFilter !== 'All' && app.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${app.fullName} ${app.email} ${app.phone} ${app.jobTitle} ${app.coverNote}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobApplications, roleFilter, statusFilter, searchQuery]);

  const selectedApplication = useMemo(
    () => jobApplications.find((a) => a.id === selectedAppId) || null,
    [jobApplications, selectedAppId]
  );

  // -------- Job Openings CMS Handlers --------
  const openCreateJobDrawer = () => {
    setEditingJobId(null);
    setJobForm(EMPTY_JOB_FORM);
    setJobDrawerOpen(true);
  };

  const openEditJobDrawer = (job: JobOpening) => {
    setEditingJobId(job.id);
    setJobForm({
      title: job.title,
      department: job.department,
      location: job.location,
      employmentType: job.employmentType,
      experience: job.experience,
      description: job.description,
      responsibilitiesText: job.responsibilities.join('\n'),
      isActive: job.isActive,
    });
    setJobDrawerOpen(true);
  };

  const handleSaveJob = (e: React.FormEvent) => {
    e.preventDefault();
    const title = jobForm.title.trim();
    const location = jobForm.location.trim();
    const description = jobForm.description.trim();
    if (!title || !location || !description) {
      onNotify('Please complete Role Title, Location, and Role Description.');
      return;
    }

    const responsibilities = jobForm.responsibilitiesText
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter(Boolean);

    const payload = {
      title,
      department: jobForm.department.trim() || JOB_DEPARTMENTS[0],
      location,
      employmentType: jobForm.employmentType.trim() || JOB_EMPLOYMENT_TYPES[0],
      experience: jobForm.experience.trim() || '2 – 5 Years',
      description,
      responsibilities,
      isActive: jobForm.isActive,
    };

    if (editingJobId) {
      updateJobOpening(editingJobId, payload);
      onNotify(`Updated role "${title}" across /careers and Home.`);
    } else {
      addJobOpening(payload);
      onNotify(`Published new role "${title}" live on /careers.`);
    }

    setJobDrawerOpen(false);
    setEditingJobId(null);
  };

  // -------- Applicant Review Handlers --------
  const openApplicantDrawer = (app: JobApplication) => {
    setSelectedAppId(app.id);
    setNotesDraft(app.hrNotes || '');
  };

  const handleSaveNotes = () => {
    if (!selectedApplication) return;
    updateJobApplicationNotes(selectedApplication.id, notesDraft.trim());
    onNotify(`Saved internal HR notes for ${selectedApplication.fullName}.`);
  };

  const handleDownloadResume = async (app: JobApplication) => {
    if (!app.resumeUrl) {
      onNotify('No resume file attached to this application.');
      return;
    }
    setDownloadingResume(true);
    try {
      if (isIdbMediaUrl(app.resumeUrl)) {
        const objectUrl = await getMediaObjectUrl(app.resumeUrl);
        if (!objectUrl) {
          onNotify(
            'Local browser resume file was cleared from IndexedDB. Ask applicant to re-upload or use Supabase Storage.'
          );
          return;
        }
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = app.resumeFileName || 'resume.pdf';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        window.setTimeout(() => {
          revokeMediaObjectUrl(objectUrl);
        }, 4000);
        onNotify(`Downloading ${app.resumeFileName}.`);
      } else {
        const anchor = document.createElement('a');
        anchor.href = app.resumeUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.download = app.resumeFileName || 'resume.pdf';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        onNotify(`Opening ${app.resumeFileName}.`);
      }
    } catch {
      onNotify('Could not retrieve resume file.');
    } finally {
      setDownloadingResume(false);
    }
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Atelier Talent &amp; Recruitment Suite
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Careers &amp; Hiring
          </h2>
          <p className="text-xs text-[#5C4F47] mt-1">
            Publish open positions to <code className="text-[#9E1B24]">/careers</code> and review incoming candidate resumes &amp; HR notes.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateJobDrawer}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium uppercase tracking-[0.08em] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#F3DF99]" />
          <span>Post New Job</span>
        </button>
      </div>

      {/* Sub-Tab Switcher */}
      <div className="flex flex-wrap items-center gap-3 border-b border-[#C59B27]/30 pb-4">
        <button
          type="button"
          onClick={() => setSubTab('applications')}
          className={`px-4 py-2.5 text-xs font-medium inline-flex items-center gap-2.5 border transition-colors cursor-pointer ${
            subTab === 'applications'
              ? 'bg-[#FFFDF9] border-[#9E1B24] text-[#9E1B24]'
              : 'bg-[#F3EBE0]/60 border-[#C59B27]/35 text-[#1E1614] hover:border-[#9E1B24]/60'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Job Applications (HR Review)</span>
          <span
            className={`px-2 py-0.5 text-[10px] tabular-nums ${
              newAppsCount > 0
                ? 'bg-[#9E1B24] text-[#FFFDF9]'
                : 'bg-[#F3EBE0] text-[#5C4F47]'
            }`}
          >
            {jobApplications.length}
            {newAppsCount > 0 ? ` · ${newAppsCount} New` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('openings')}
          className={`px-4 py-2.5 text-xs font-medium inline-flex items-center gap-2.5 border transition-colors cursor-pointer ${
            subTab === 'openings'
              ? 'bg-[#FFFDF9] border-[#9E1B24] text-[#9E1B24]'
              : 'bg-[#F3EBE0]/60 border-[#C59B27]/35 text-[#1E1614] hover:border-[#9E1B24]/60'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Job Openings CMS</span>
          <span className="px-2 py-0.5 text-[10px] tabular-nums bg-[#F3EBE0] text-[#1E1614]">
            {activeJobsCount} Active / {jobOpenings.length} Total
          </span>
        </button>
      </div>

      {/* SUB-TAB A: JOB OPENINGS CMS */}
      {subTab === 'openings' && (
        <div className="space-y-4">
          {isFetchingCloud ? (
            <AdminCardGridSkeleton
              count={4}
              colsClass="grid-cols-1 xl:grid-cols-2 gap-5"
              variant="job"
              label="Loading job openings"
            />
          ) : jobOpenings.length === 0 ? (
            <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-10 text-center space-y-3">
              <Briefcase className="w-7 h-7 text-[#C59B27] mx-auto" />
              <p className="font-serif text-2xl text-[#1E1614]">
                No job openings posted yet
              </p>
              <button
                type="button"
                onClick={openCreateJobDrawer}
                className="px-5 py-2.5 bg-[#9E1B24] text-[#FFFDF9] text-xs font-medium cursor-pointer"
              >
                + Post Your First Opening
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {jobOpenings.map((job) => {
                const applicantsForRole = jobApplications.filter(
                  (a) => a.jobId === job.id || a.jobTitle === job.title
                ).length;

                return (
                  <div
                    key={job.id}
                    className={`bg-[#FFFDF9] border p-5 sm:p-6 flex flex-col justify-between gap-4 transition-colors ${
                      job.isActive
                        ? 'border-[#C59B27]/45'
                        : 'border-[#5C4F47]/25 opacity-75'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <span className="text-[10px] uppercase tracking-[0.16em] text-[#9A7412] font-medium">
                            {job.department}
                          </span>
                          <h3 className="font-serif text-2xl text-[#1E1614] leading-snug">
                            {job.title}
                          </h3>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            toggleJobOpeningActive(job.id);
                            onNotify(
                              `${job.title} marked ${job.isActive ? 'Closed' : 'Open'}.`
                            );
                          }}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium border cursor-pointer shrink-0 ${
                            job.isActive
                              ? 'bg-[#F3EBE0] border-[#C59B27] text-[#1E1614]'
                              : 'bg-[#FBF7F0] border-[#5C4F47]/35 text-[#5C4F47]'
                          }`}
                        >
                          {job.isActive ? (
                            <ToggleRight className="w-4 h-4 text-[#9E1B24]" />
                          ) : (
                            <ToggleLeft className="w-4 h-4 text-[#5C4F47]" />
                          )}
                          <span>{job.isActive ? 'Open' : 'Closed'}</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#5C4F47]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                          {job.location}
                        </span>
                        <span>· {job.employmentType}</span>
                        <span>· {job.experience}</span>
                      </div>

                      <p className="text-xs text-[#5C4F47] leading-relaxed line-clamp-3">
                        {job.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#C59B27]/25 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setRoleFilter(job.title);
                          setStatusFilter('All');
                          setSubTab('applications');
                        }}
                        className="text-xs font-medium text-[#9E1B24] hover:text-[#1E1614] cursor-pointer tabular-nums"
                      >
                        {applicantsForRole}{' '}
                        {applicantsForRole === 1 ? 'Applicant' : 'Applicants'} →
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditJobDrawer(job)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FBF7F0] border border-[#C59B27]/45 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-[#C59B27]" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setJobToDelete(job)}
                          aria-label={`Delete ${job.title}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#9E1B24]/35 hover:bg-[#9E1B24] text-xs font-medium text-[#9E1B24] hover:text-[#FFFDF9] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB B: JOB APPLICATIONS (HR REVIEW) */}
      {subTab === 'applications' && (
        <div className="space-y-5">
          {/* Filter Bar */}
          <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-6 relative">
                <Search className="w-4 h-4 text-[#C59B27] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search applicants by name, email, phone, or role..."
                  className="w-full pl-10 pr-3.5 py-2.5 bg-[#FBF7F0] border border-[#C59B27]/40 focus:border-[#9E1B24] focus:outline-none text-xs text-[#1E1614]"
                />
              </div>

              <div className="md:col-span-6">
                <select
                  aria-label="Filter by Job Role"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FBF7F0] border border-[#C59B27]/40 focus:border-[#9E1B24] focus:outline-none text-xs text-[#1E1614]"
                >
                  {roleOptions.map((role) => (
                    <option key={role} value={role}>
                      {role === 'All' ? 'All Job Roles' : role}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status Filter Chips */}
            <div className="flex flex-wrap items-center gap-2">
              {(['All', ...JOB_APPLICATION_STATUSES] as const).map((status) => {
                const active = statusFilter === status;
                const count =
                  status === 'All'
                    ? jobApplications.length
                    : jobApplications.filter((a) => a.status === status).length;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer tabular-nums ${
                      active
                        ? 'bg-[#9E1B24] border-[#9E1B24] text-[#FFFDF9] font-medium'
                        : 'bg-[#FBF7F0] border-[#C59B27]/35 text-[#5C4F47] hover:border-[#9E1B24] hover:text-[#1E1614]'
                    }`}
                  >
                    {status} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Applications Table / Cards */}
          {isFetchingCloud ? (
            <AdminListRowsSkeleton
              rows={5}
              label="Loading job applications"
            />
          ) : filteredApplications.length === 0 ? (
            <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-10 text-center space-y-2">
              <UserCheck className="w-7 h-7 text-[#C59B27] mx-auto" />
              <p className="font-serif text-2xl text-[#1E1614]">
                No applications match your filters
              </p>
              <p className="text-xs text-[#5C4F47]">
                Incoming submissions from <code className="text-[#9E1B24]">/careers</code> appear here instantly.
              </p>
            </div>
          ) : (
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 divide-y divide-[#C59B27]/25">
              {filteredApplications.map((app) => (
                <div
                  key={app.id}
                  onClick={() => openApplicantDrawer(app)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openApplicantDrawer(app);
                    }
                  }}
                  className="p-4 sm:p-5 hover:bg-[#FBF7F0] transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="font-serif text-xl text-[#1E1614] leading-none">
                        {app.fullName}
                      </h3>
                      <span
                        className={`px-2.5 py-0.5 text-[11px] border ${STATUS_BADGE_STYLES[app.status]}`}
                      >
                        {app.status}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#9A7412]">
                      {app.jobTitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5C4F47]">
                      <span>{app.email}</span>
                      <span>· {app.phone}</span>
                      <span>
                        · Applied{' '}
                        {new Date(app.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => void handleDownloadResume(app)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#F3EBE0] border border-[#C59B27]/50 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#9E1B24]" />
                      <span>Resume</span>
                    </button>

                    <select
                      aria-label={`Change status for ${app.fullName}`}
                      value={app.status}
                      onChange={(e) => {
                        const nextStatus = e.target
                          .value as JobApplicationStatus;
                        updateJobApplicationStatus(app.id, nextStatus);
                        onNotify(
                          `Updated ${app.fullName} status to ${nextStatus}.`
                        );
                      }}
                      className="px-3 py-2 bg-[#FFFDF9] border border-[#C59B27]/45 text-xs text-[#1E1614] cursor-pointer"
                    >
                      {JOB_APPLICATION_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openApplicantDrawer(app)}
                      className="px-3.5 py-2 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium cursor-pointer"
                    >
                      Review
                    </button>

                    {app.status === 'Hired' && onOnboardApplicant && (
                      <button
                        type="button"
                        onClick={() =>
                          onOnboardApplicant({
                            fullName: app.fullName,
                            email: app.email,
                            roleTitle: app.jobTitle,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1E1614] hover:bg-[#7A1620] border border-[#C59B27]/65 text-[#F3DF99] text-xs font-medium cursor-pointer transition-colors"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Onboard to Team →</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Job Opening Slide-Over Drawer */}
      <AnimatePresence>
        {jobDrawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setJobDrawerOpen(false)}
            className="fixed inset-0 z-[75] bg-[#1E1614]/55 backdrop-blur-sm flex justify-end"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl h-full bg-[#FBF7F0] border-l border-[#C59B27]/50 flex flex-col overflow-hidden"
            >
              <div className="px-6 py-5 bg-[#FFFDF9] border-b border-[#C59B27]/35 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7412] font-medium">
                    Job Openings CMS
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    {editingJobId ? 'Edit Job Opening' : 'Post New Job Opening'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setJobDrawerOpen(false)}
                  aria-label="Close job form"
                  className="p-2 border border-[#C59B27]/40 bg-[#FBF7F0] text-[#5C4F47] hover:text-[#9E1B24] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleSaveJob}
                className="flex-1 overflow-y-auto p-6 space-y-4"
              >
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#1E1614]">
                    Role Title <span className="text-[#9E1B24]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={jobForm.title}
                    onChange={(e) =>
                      setJobForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder="e.g., Senior Wedding Planner"
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-sm text-[#1E1614]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#1E1614]">
                      Department
                    </label>
                    <select
                      value={jobForm.department}
                      onChange={(e) =>
                        setJobForm((prev) => ({
                          ...prev,
                          department: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-sm text-[#1E1614]"
                    >
                      {JOB_DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#1E1614]">
                      Employment Type
                    </label>
                    <select
                      value={jobForm.employmentType}
                      onChange={(e) =>
                        setJobForm((prev) => ({
                          ...prev,
                          employmentType: e.target.value,
                        }))
                      }
                      className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-sm text-[#1E1614]"
                    >
                      {JOB_EMPLOYMENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#1E1614]">
                      Location <span className="text-[#9E1B24]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={jobForm.location}
                      onChange={(e) =>
                        setJobForm((prev) => ({
                          ...prev,
                          location: e.target.value,
                        }))
                      }
                      placeholder="e.g., South Delhi Studio / Udaipur"
                      className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-sm text-[#1E1614]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#1E1614]">
                      Experience Level
                    </label>
                    <input
                      type="text"
                      value={jobForm.experience}
                      onChange={(e) =>
                        setJobForm((prev) => ({
                          ...prev,
                          experience: e.target.value,
                        }))
                      }
                      placeholder="e.g., 3 – 6 Years"
                      className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-sm text-[#1E1614]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#1E1614]">
                    Role Description <span className="text-[#9E1B24]">*</span>
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={jobForm.description}
                    onChange={(e) =>
                      setJobForm((prev) => ({
                        ...prev,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Describe the scope, creative impact, and flagship weddings this role leads..."
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-sm text-[#1E1614]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#1E1614]">
                    Key Responsibilities (one per line)
                  </label>
                  <textarea
                    rows={5}
                    value={jobForm.responsibilitiesText}
                    onChange={(e) =>
                      setJobForm((prev) => ({
                        ...prev,
                        responsibilitiesText: e.target.value,
                      }))
                    }
                    placeholder={`Own production timelines and vendor contracting\nDirect on-site hospitality and decor fabrication teams`}
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-sm text-[#1E1614]"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-[#1E1614] cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={jobForm.isActive}
                    onChange={(e) =>
                      setJobForm((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="accent-[#9E1B24] w-4 h-4"
                  />
                  <span>
                    Active — publish immediately on the public /careers page
                  </span>
                </label>

                <div className="pt-4 flex items-center gap-3">
                  <button
                    type="submit"
                    className="flex-1 py-3 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium uppercase tracking-[0.1em] cursor-pointer"
                  >
                    {editingJobId ? 'Save Role Changes' : 'Publish Opening'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setJobDrawerOpen(false)}
                    className="px-5 py-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-xs font-medium text-[#1E1614] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Applicant HR Review Slide-Over Drawer */}
      <AnimatePresence>
        {selectedApplication && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedAppId(null)}
            className="fixed inset-0 z-[75] bg-[#1E1614]/55 backdrop-blur-sm flex justify-end"
          >
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl h-full bg-[#FBF7F0] border-l border-[#C59B27]/50 flex flex-col overflow-hidden"
            >
              <div className="px-6 py-5 bg-[#FFFDF9] border-b border-[#C59B27]/35 flex items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7412] font-medium">
                    Candidate Review · {selectedApplication.jobTitle}
                  </p>
                  <h3 className="font-serif text-3xl text-[#1E1614] leading-tight">
                    {selectedApplication.fullName}
                  </h3>
                  <p className="text-xs text-[#5C4F47]">
                    Submitted on{' '}
                    {new Date(selectedApplication.createdAt).toLocaleString(
                      'en-IN',
                      {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      }
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedAppId(null)}
                  aria-label="Close applicant review"
                  className="p-2 border border-[#C59B27]/40 bg-[#FBF7F0] text-[#5C4F47] hover:text-[#9E1B24] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Status Control */}
                <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.14em] text-[#5C4F47]">
                      Hiring Stage
                    </p>
                    <p className="text-sm font-medium text-[#1E1614] mt-0.5">
                      Current Status: {selectedApplication.status}
                    </p>
                  </div>
                  <select
                    aria-label="Update hiring stage"
                    value={selectedApplication.status}
                    onChange={(e) => {
                      const next = e.target.value as JobApplicationStatus;
                      updateJobApplicationStatus(selectedApplication.id, next);
                      onNotify(
                        `Moved ${selectedApplication.fullName} to ${next}.`
                      );
                    }}
                    className="px-3.5 py-2 bg-[#FBF7F0] border border-[#C59B27]/55 text-xs font-medium text-[#1E1614] cursor-pointer"
                  >
                    {JOB_APPLICATION_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Contact & Portfolio */}
                <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-5 space-y-3">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7412] font-medium">
                    Contact Information
                  </p>
                  <div className="space-y-2 text-xs text-[#1E1614]">
                    <p className="flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-[#C59B27] shrink-0" />
                      <a
                        href={`mailto:${selectedApplication.email}`}
                        className="hover:text-[#9E1B24] underline decoration-[#C59B27]/50"
                      >
                        {selectedApplication.email}
                      </a>
                    </p>
                    <p className="flex items-center gap-2.5 tabular-nums">
                      <Phone className="w-4 h-4 text-[#C59B27] shrink-0" />
                      <a
                        href={`tel:${selectedApplication.phone}`}
                        className="hover:text-[#9E1B24]"
                      >
                        {selectedApplication.phone}
                      </a>
                    </p>
                    {selectedApplication.portfolioUrl &&
                      isSafeExternalHttpUrl(
                        selectedApplication.portfolioUrl
                      ) && (
                        <p className="flex items-center gap-2.5">
                          <ExternalLink className="w-4 h-4 text-[#C59B27] shrink-0" />
                          <a
                            href={selectedApplication.portfolioUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#9E1B24] hover:underline truncate"
                          >
                            {selectedApplication.portfolioUrl}
                          </a>
                        </p>
                      )}
                  </div>
                </div>

                {/* Resume Download Card */}
                <div className="bg-[#F3EBE0]/80 border border-[#C59B27]/55 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 bg-[#FFFDF9] border border-[#C59B27]/55 flex items-center justify-center text-[#9E1B24] shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#1E1614] truncate">
                        {selectedApplication.resumeFileName}
                      </p>
                      <p className="text-[11px] text-[#5C4F47]">
                        {selectedApplication.resumeSizeBytes
                          ? formatBytesHuman(
                              selectedApplication.resumeSizeBytes
                            )
                          : 'Attached Document'}{' '}
                        ·{' '}
                        {isIdbMediaUrl(selectedApplication.resumeUrl)
                          ? 'IndexedDB Local Vault'
                          : 'Cloud Hosted'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={downloadingResume}
                    onClick={() => void handleDownloadResume(selectedApplication)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#9E1B24] hover:bg-[#82151D] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    <Download className="w-3.5 h-3.5 text-[#F3DF99]" />
                    <span>View / Download Resume</span>
                  </button>
                </div>

                {/* Cover Note */}
                <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-5 space-y-2">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9A7412] font-medium">
                    Candidate Cover Note
                  </p>
                  <p className="text-sm text-[#1E1614] leading-relaxed whitespace-pre-line">
                    {selectedApplication.coverNote}
                  </p>
                </div>

                {/* Internal HR Notes */}
                <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-5 space-y-3">
                  <label
                    htmlFor="hr-notes-field"
                    className="block text-[11px] uppercase tracking-[0.16em] text-[#9A7412] font-medium"
                  >
                    Internal HR Notes
                  </label>
                  <textarea
                    id="hr-notes-field"
                    rows={4}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Record interview availability, portfolio feedback, compensation expectations, or next steps..."
                    className="w-full px-3.5 py-2.5 bg-[#FBF7F0] border border-[#C59B27]/45 focus:border-[#9E1B24] focus:outline-none text-xs text-[#1E1614] leading-relaxed"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={handleSaveNotes}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#1E1614] hover:bg-[#9E1B24] text-[#FFFDF9] text-xs font-medium transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#F3DF99]" />
                      <span>Save HR Notes</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setAppToDelete(selectedApplication)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#9E1B24]/40 text-xs font-medium text-[#9E1B24] hover:bg-[#9E1B24] hover:text-[#FFFDF9] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Application</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Delete Job Opening Confirm */}
      <ConfirmDialog
        open={Boolean(jobToDelete)}
        title="Delete Job Opening?"
        description={`Remove "${jobToDelete?.title || ''}" from the active careers directory? Existing submitted applications for this role will remain archived in HR Review.`}
        confirmLabel="Delete Role"
        onCancel={() => setJobToDelete(null)}
        onConfirm={() => {
          if (jobToDelete) {
            deleteJobOpening(jobToDelete.id);
            onNotify(`Deleted job opening "${jobToDelete.title}".`);
          }
          setJobToDelete(null);
        }}
      />

      {/* Delete Application Confirm */}
      <ConfirmDialog
        open={Boolean(appToDelete)}
        title="Delete Job Application?"
        description={`Permanently remove ${appToDelete?.fullName || ''}'s application for ${appToDelete?.jobTitle || ''}?`}
        confirmLabel="Delete Application"
        onCancel={() => setAppToDelete(null)}
        onConfirm={() => {
          if (appToDelete) {
            deleteJobApplication(appToDelete.id);
            if (selectedAppId === appToDelete.id) {
              setSelectedAppId(null);
            }
            onNotify(`Removed application from ${appToDelete.fullName}.`);
          }
          setAppToDelete(null);
        }}
      />
    </div>
  );
}
