'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import {
  ADMIN_ROLES,
  AdminPermissions,
  AdminRole,
  AdminUserProfile,
  DEFAULT_PERMISSIONS_BY_ROLE,
} from '@/lib/adminRbac';

export interface TeamMemberOnboardingPrefill {
  fullName: string;
  email: string;
  roleTitle?: string;
}

interface TeamAccessTabProps {
  currentUserId: string;
  currentAdminName?: string;
  onNotify: (msg: string) => void;
  onTeamMembersLoaded?: (members: AdminUserProfile[]) => void;
  prefillEmployee?: TeamMemberOnboardingPrefill | null;
  onClearPrefill?: () => void;
}

const TAB_PERMISSION_ITEMS: { key: keyof AdminPermissions; label: string }[] = [
  { key: 'leads', label: 'CRM Leads' },
  { key: 'venues', label: 'Venues CMS' },
  { key: 'vendors', label: 'Vendors CMS' },
  { key: 'partners', label: 'Partner Applications' },
  { key: 'careers', label: 'Careers & Hiring' },
  { key: 'activity_log', label: 'Activity Log' },
  { key: 'team', label: 'Team & Access' },
];

const SECURITY_PERMISSION_ITEMS: {
  key: keyof AdminPermissions;
  label: string;
  hint: string;
}[] = [
  {
    key: 'can_export_csv',
    label: 'Allow CSV Export & Google Sheet Sync',
    hint: 'Keep OFF to prevent bulk contact downloads.',
  },
  {
    key: 'can_delete',
    label: 'Allow Permanent Delete',
    hint: 'Controls Delete buttons across Leads, Venues, Vendors & Partners.',
  },
  {
    key: 'only_assigned_leads',
    label: 'Only Assigned Leads (Sales Privacy)',
    hint: 'Restricts CRM view to leads assigned to this employee or Unassigned.',
  },
];

const ROLE_BADGE_STYLES: Record<AdminRole, string> = {
  Founder: 'bg-[#7A1620] text-[#FBF7F0] border-[#7A1620]',
  Owner: 'bg-[#7A1620]/90 text-[#FBF7F0] border-[#7A1620]',
  Manager: 'bg-[#C59B27]/20 text-[#1E1614] border-[#C59B27]',
  HR: 'bg-[#F3EBE0] text-[#7A1620] border-[#C59B27]/50',
  Sales: 'bg-[#FFFDF9] text-[#1E1614] border-[#C59B27]/55',
  Operations: 'bg-[#F3EBE0] text-[#1E1614] border-[#C59B27]/45',
  Custom: 'bg-[#FBF7F0] text-[#5C4F47] border-[#C59B27]/40',
};

export function TeamAccessTab({
  currentUserId,
  currentAdminName = '',
  onNotify,
  onTeamMembersLoaded,
  prefillEmployee,
  onClearPrefill,
}: TeamAccessTabProps) {
  const [members, setMembers] = useState<AdminUserProfile[]>([]);
  const [tableMissing, setTableMissing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add Employee Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addFullName, setAddFullName] = useState('');
  const [addEmail, setAddEmail] = useState('');
  const [addPassword, setAddPassword] = useState('');
  const [addRole, setAddRole] = useState<AdminRole>('Sales');
  const [addPermissions, setAddPermissions] = useState<AdminPermissions>({
    ...DEFAULT_PERMISSIONS_BY_ROLE.Sales,
  });
  const [submittingAdd, setSubmittingAdd] = useState(false);

  // Edit Permissions Modal
  const [editingMember, setEditingMember] = useState<AdminUserProfile | null>(
    null
  );
  const [editFullName, setEditFullName] = useState('');
  const [editRole, setEditRole] = useState<AdminRole>('Sales');
  const [editPermissions, setEditPermissions] = useState<AdminPermissions>({
    ...DEFAULT_PERMISSIONS_BY_ROLE.Sales,
  });
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Reset Password Modal
  const [resetMember, setResetMember] = useState<AdminUserProfile | null>(null);
  const [newPasswordDraft, setNewPasswordDraft] = useState('');
  const [submittingReset, setSubmittingReset] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const onTeamMembersLoadedRef = useRef(onTeamMembersLoaded);
  useEffect(() => {
    onTeamMembersLoadedRef.current = onTeamMembersLoaded;
  }, [onTeamMembersLoaded]);

  useEffect(() => {
    if (!prefillEmployee) return;
    queueMicrotask(() => {
      setAddFullName(prefillEmployee.fullName || '');
      setAddEmail(prefillEmployee.email || '');
      setAddPassword('');
      setAddModalOpen(true);
      onClearPrefill?.();
    });
  }, [prefillEmployee, onClearPrefill]);

  const getToken = useCallback(async () => {
    if (!supabase) return '';
    const res = await supabase.auth.getSession().catch(() => null);
    return res?.data?.session?.access_token ?? '';
  }, []);

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/team', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        members?: AdminUserProfile[];
        tableMissing?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error || 'Unable to load team members.');
        return;
      }
      const list = Array.isArray(json.members) ? json.members : [];
      setMembers(list);
      setTableMissing(Boolean(json.tableMissing));
      onTeamMembersLoadedRef.current?.(list);
    } catch {
      setErrorMsg('Unable to load team members.');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    void fetchMembers();
  }, [fetchMembers]);

  const handleAddRoleChange = (nextRole: AdminRole) => {
    setAddRole(nextRole);
    setAddPermissions({ ...DEFAULT_PERMISSIONS_BY_ROLE[nextRole] });
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addFullName.trim() || !addEmail.trim() || addPassword.length < 8) {
      onNotify(
        'Enter full name, valid email, and a password of at least 8 characters.'
      );
      return;
    }

    setSubmittingAdd(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          accessToken: token,
          staffName: currentAdminName,
          full_name: addFullName.trim(),
          email: addEmail.trim().toLowerCase(),
          password: addPassword,
          role: addRole,
          permissions: addPermissions,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        member?: AdminUserProfile;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Failed to create team member.');
        return;
      }

      onNotify(`Created ${addRole} account for ${addFullName.trim()}.`);
      setAddModalOpen(false);
      setAddFullName('');
      setAddEmail('');
      setAddPassword('');
      setAddRole('Sales');
      setAddPermissions({ ...DEFAULT_PERMISSIONS_BY_ROLE.Sales });
      await fetchMembers();
    } finally {
      setSubmittingAdd(false);
    }
  };

  const openEditModal = (member: AdminUserProfile) => {
    setEditingMember(member);
    setEditFullName(member.full_name);
    setEditRole(member.role);
    setEditPermissions({ ...member.permissions });
  };

  const handleEditRoleChange = (nextRole: AdminRole) => {
    setEditRole(nextRole);
    setEditPermissions({ ...DEFAULT_PERMISSIONS_BY_ROLE[nextRole] });
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;
    setSubmittingEdit(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/team', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          accessToken: token,
          staffName: currentAdminName,
          id: editingMember.id,
          full_name: editFullName.trim() || editingMember.full_name,
          role: editRole,
          permissions: editPermissions,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Unable to update permissions.');
        return;
      }
      onNotify(`Updated access permissions for ${editingMember.full_name}.`);
      setEditingMember(null);
      await fetchMembers();
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetMember || newPasswordDraft.length < 8) {
      onNotify('Temporary password must be at least 8 characters.');
      return;
    }
    setSubmittingReset(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/team', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          accessToken: token,
          staffName: currentAdminName,
          id: resetMember.id,
          new_password: newPasswordDraft,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Unable to reset password.');
        return;
      }
      onNotify(`Password reset successfully for ${resetMember.full_name}.`);
      setResetMember(null);
      setNewPasswordDraft('');
    } finally {
      setSubmittingReset(false);
    }
  };

  const handleToggleActive = async (member: AdminUserProfile) => {
    if (member.id === currentUserId) {
      onNotify('You cannot deactivate your own active session.');
      return;
    }
    setTogglingId(member.id);
    try {
      const token = await getToken();
      const nextActive = !member.is_active;
      const res = await fetch('/api/admin/team', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          accessToken: token,
          staffName: currentAdminName,
          id: member.id,
          is_active: nextActive,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Unable to update account status.');
        return;
      }
      onNotify(
        nextActive
          ? `Reactivated ${member.full_name}'s access.`
          : `Deactivated ${member.full_name}. Access revoked.`
      );
      await fetchMembers();
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Role-Based Access Control
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Team &amp; Access
          </h2>
          <p className="text-xs text-[#5C4F47] mt-1">
            Provision studio staff logins, lock CSV exports &amp; deletes, and
            enforce assigned-only CRM privacy.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void fetchMembers()}
            disabled={loading}
            className="px-3.5 py-2 bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9E1B24]" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5 text-[#C59B27]" />
            )}
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2 bg-[#7A1620] hover:bg-[#5F1018] border border-[#C59B27]/65 text-xs font-medium text-[#FBF7F0] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#F3DF99]" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-10 flex items-center justify-center gap-3">
          <Loader2 className="w-4 h-4 animate-spin text-[#9E1B24]" />
          <span className="text-xs text-[#5C4F47]">
            Loading studio team directory...
          </span>
        </div>
      ) : tableMissing ? (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/45 p-8 text-center space-y-2.5">
          <Shield className="w-8 h-8 text-[#C59B27] mx-auto" />
          <h3 className="font-serif text-2xl text-[#1E1614]">
            Team RBAC Table Pending Setup
          </h3>
          <p className="text-xs text-[#5C4F47] max-w-lg mx-auto leading-relaxed">
            Run{' '}
            <code className="px-1.5 py-0.5 bg-[#F3EBE0] text-[#7A1620]">
              supabase/admin_rbac.sql
            </code>{' '}
            in the Supabase SQL Editor to create <code className="px-1 bg-[#F3EBE0]">admin_users</code> and begin adding team members.
          </p>
        </div>
      ) : errorMsg ? (
        <div className="bg-rose-50 border border-rose-200 p-5 text-xs text-rose-800 flex items-center gap-3">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      ) : members.length === 0 ? (
        <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-10 text-center space-y-3">
          <Users className="w-8 h-8 text-[#C59B27] mx-auto" />
          <h3 className="font-serif text-2xl text-[#1E1614]">
            No Team Accounts Provisioned Yet
          </h3>
          <p className="text-xs text-[#5C4F47] max-w-md mx-auto">
            Your primary Admin login stays active with full Founder access. Click{' '}
            <strong>Add Employee</strong> above to create HR, Sales, or
            Operations logins with restricted permissions.
          </p>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2 bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F3DF99]" />
            <span>Add First Team Member</span>
          </button>
        </div>
      ) : (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/35 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[860px]">
            <thead>
              <tr className="bg-[#F3EBE0] border-b border-[#C59B27]/35 text-[11px] uppercase tracking-[0.12em] text-[#7A1620]">
                <th className="py-3 px-4 font-semibold">Team Member</th>
                <th className="py-3 px-4 font-semibold">Email</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Security Locks</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#C59B27]/20 text-xs">
              {members.map((member) => {
                const isSelf = member.id === currentUserId;
                return (
                  <tr
                    key={member.id}
                    className={`transition-colors ${
                      member.is_active
                        ? 'hover:bg-[#FBF7F0]/70'
                        : 'bg-rose-50/45 opacity-80'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-medium text-[#1E1614]">
                      <div className="flex items-center gap-2">
                        <span>{member.full_name}</span>
                        {isSelf && (
                          <span className="px-1.5 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/40 text-[10px] text-[#7A1620]">
                            You
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#5C4F47]">{member.email}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 border text-[11px] font-medium ${ROLE_BADGE_STYLES[member.role]}`}
                      >
                        {member.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5 text-[10px]">
                        <span
                          className={`px-2 py-0.5 border ${
                            member.permissions.can_export_csv
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-[#F3EBE0] border-[#C59B27]/30 text-[#5C4F47]'
                          }`}
                        >
                          CSV: {member.permissions.can_export_csv ? 'Allowed' : 'Locked'}
                        </span>
                        <span
                          className={`px-2 py-0.5 border ${
                            member.permissions.can_delete
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-[#F3EBE0] border-[#C59B27]/30 text-[#5C4F47]'
                          }`}
                        >
                          Delete: {member.permissions.can_delete ? 'Allowed' : 'Locked'}
                        </span>
                        {member.permissions.only_assigned_leads && (
                          <span className="px-2 py-0.5 border bg-amber-50 border-amber-200 text-amber-800">
                            Assigned Leads Only
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${
                          member.is_active
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-rose-100 border-rose-300 text-rose-800'
                        }`}
                      >
                        {member.is_active ? 'Active' : 'Deactivated'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(member)}
                          className="px-2.5 py-1.5 border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-[11px] font-medium text-[#1E1614] cursor-pointer transition-colors"
                        >
                          Edit Permissions
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setResetMember(member);
                            setNewPasswordDraft('');
                          }}
                          className="px-2.5 py-1.5 border border-[#C59B27]/50 bg-[#FBF7F0] hover:border-[#7A1620] text-[11px] font-medium text-[#1E1614] inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <KeyRound className="w-3 h-3 text-[#C59B27]" />
                          <span>Reset Password</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || togglingId === member.id}
                          onClick={() => void handleToggleActive(member)}
                          className={`px-2.5 py-1.5 border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                            member.is_active
                              ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-700 hover:text-white'
                              : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-700 hover:text-white'
                          }`}
                        >
                          {togglingId === member.id ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : member.is_active ? (
                            <UserMinus className="w-3 h-3" />
                          ) : (
                            <UserCheck className="w-3 h-3" />
                          )}
                          <span>
                            {member.is_active ? 'Deactivate' : 'Reactivate'}
                          </span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ADD EMPLOYEE MODAL */}
      <AnimatePresence>
        {addModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setAddModalOpen(false)}
            className="fixed inset-0 z-[85] bg-[#1E1614]/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleCreateEmployee}
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FBF7F0] border border-[#C59B27]/60 rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C59B27]/30">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium">
                    Provision Staff Account
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    Add Team Employee
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={addFullName}
                    onChange={(e) => setAddFullName(e.target.value)}
                    placeholder="e.g., Priya Sharma"
                    className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={addEmail}
                    onChange={(e) => setAddEmail(e.target.value)}
                    placeholder="priya@theweddingdreams.in"
                    className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Temporary Password * (min 8 chars)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={addPassword}
                    onChange={(e) => setAddPassword(e.target.value)}
                    placeholder="Min 8 characters"
                    className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Role Preset
                  </label>
                  <select
                    value={addRole}
                    onChange={(e) =>
                      handleAddRoleChange(e.target.value as AdminRole)
                    }
                    className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  >
                    {ADMIN_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Granular Tab Permissions */}
              <div className="space-y-2.5 pt-2 border-t border-[#C59B27]/25">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold">
                  Allowed Sidebar Tabs
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {TAB_PERMISSION_ITEMS.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 p-2.5 bg-[#FFFDF9] border border-[#C59B27]/35 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(addPermissions[item.key])}
                        onChange={(e) =>
                          setAddPermissions((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="accent-[#7A1620]"
                      />
                      <span className="text-[#1E1614]">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Security Locks */}
              <div className="space-y-2.5 pt-2 border-t border-[#C59B27]/25">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold">
                  Data Theft &amp; Sales Privacy Locks
                </p>
                <div className="space-y-2 text-xs">
                  {SECURITY_PERMISSION_ITEMS.map((sec) => (
                    <label
                      key={sec.key}
                      className="flex items-start gap-2.5 p-3 bg-[#F3EBE0]/75 border border-[#C59B27]/35 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(addPermissions[sec.key])}
                        onChange={(e) =>
                          setAddPermissions((prev) => ({
                            ...prev,
                            [sec.key]: e.target.checked,
                          }))
                        }
                        className="mt-0.5 accent-[#7A1620]"
                      />
                      <div>
                        <p className="font-medium text-[#1E1614]">{sec.label}</p>
                        <p className="text-[11px] text-[#5C4F47]">{sec.hint}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#C59B27]/30">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 border border-[#C59B27]/50 text-xs text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd}
                  className="px-5 py-2 bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-55 text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {submittingAdd ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-[#F3DF99]" />
                  )}
                  <span>Create Team Account</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EDIT PERMISSIONS MODAL */}
      <AnimatePresence>
        {editingMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setEditingMember(null)}
            className="fixed inset-0 z-[85] bg-[#1E1614]/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleSavePermissions}
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FBF7F0] border border-[#C59B27]/60 rounded-2xl p-6 sm:p-7 space-y-5 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C59B27]/30">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium">
                    Modify Access
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    {editingMember.full_name} ({editingMember.email})
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Role Preset
                  </label>
                  <select
                    value={editRole}
                    onChange={(e) =>
                      handleEditRoleChange(e.target.value as AdminRole)
                    }
                    className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  >
                    {ADMIN_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#C59B27]/25">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold">
                  Allowed Sidebar Tabs
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  {TAB_PERMISSION_ITEMS.map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2 p-2.5 bg-[#FFFDF9] border border-[#C59B27]/35 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(editPermissions[item.key])}
                        onChange={(e) =>
                          setEditPermissions((prev) => ({
                            ...prev,
                            [item.key]: e.target.checked,
                          }))
                        }
                        className="accent-[#7A1620]"
                      />
                      <span className="text-[#1E1614]">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#C59B27]/25">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold">
                  Data Theft &amp; Sales Privacy Locks
                </p>
                <div className="space-y-2 text-xs">
                  {SECURITY_PERMISSION_ITEMS.map((sec) => (
                    <label
                      key={sec.key}
                      className="flex items-start gap-2.5 p-3 bg-[#F3EBE0]/75 border border-[#C59B27]/35 cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(editPermissions[sec.key])}
                        onChange={(e) =>
                          setEditPermissions((prev) => ({
                            ...prev,
                            [sec.key]: e.target.checked,
                          }))
                        }
                        className="mt-0.5 accent-[#7A1620]"
                      />
                      <div>
                        <p className="font-medium text-[#1E1614]">{sec.label}</p>
                        <p className="text-[11px] text-[#5C4F47]">{sec.hint}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#C59B27]/30">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 border border-[#C59B27]/50 text-xs text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="px-5 py-2 bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-55 text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {submittingEdit ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5 text-[#F3DF99]" />
                  )}
                  <span>Save Permissions</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* RESET PASSWORD MODAL */}
      <AnimatePresence>
        {resetMember && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setResetMember(null)}
            className="fixed inset-0 z-[85] bg-[#1E1614]/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleResetPassword}
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="w-full max-w-md bg-[#FBF7F0] border border-[#C59B27]/60 rounded-2xl p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#9E1B24] font-medium">
                    Credential Reset
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    Reset Password
                  </h3>
                  <p className="text-xs text-[#5C4F47] mt-0.5">
                    Set a new temporary password for {resetMember.full_name} (
                    {resetMember.email}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setResetMember(null)}
                  className="p-1 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                  New Password * (min 8 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPasswordDraft}
                  onChange={(e) => setNewPasswordDraft(e.target.value)}
                  placeholder="Enter new temporary password"
                  className="w-full h-10 px-3 bg-[#FFFDF9] border border-[#C59B27]/45 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setResetMember(null)}
                  className="px-4 py-2 border border-[#C59B27]/50 text-xs text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReset || newPasswordDraft.length < 8}
                  className="px-5 py-2 bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-45 text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {submittingReset ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <KeyRound className="w-3.5 h-3.5 text-[#F3DF99]" />
                  )}
                  <span>Update Password</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
