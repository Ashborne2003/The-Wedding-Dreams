'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BedDouble,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Heart,
  ImagePlus,
  Loader2,
  MapPin,
  MessageSquare,
  Plane,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { supabase, SUPABASE_STORAGE_BUCKET } from '@/lib/supabaseClient';
import {
  AdminClientWorkspaceItem,
  ClientMessage,
  ClientShortlistRecord,
  EventChecklistItem,
  EventDecorUpdate,
  EventGuestRecord,
  EventProposal,
  GuestSummaryStats,
} from '@/lib/clientPortalTypes';
import { AdminClientBudgetTab } from '@/components/admin/AdminClientBudgetTab';
import { AdminClientRunsheetTab } from '@/components/admin/AdminClientRunsheetTab';

export interface BookingConversionPrefill {
  leadId: string;
  coupleName: string;
  email: string;
  phone: string;
  city: string;
}

interface ClientsChatTabProps {
  onNotify: (msg: string) => void;
  prefillBooking?: BookingConversionPrefill | null;
  onClearPrefill?: () => void;
  currentPlannerName?: string;
}

type WorkspaceSubTab =
  | 'chat'
  | 'decor'
  | 'guests'
  | 'budget'
  | 'runsheet'
  | 'checklist'
  | 'proposals';

const DECOR_FUNCTION_OPTIONS = [
  'General',
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
];

const FUNCTION_OPTIONS = [
  'Venue',
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
  'Hospitality',
];

const PROPOSAL_CATEGORIES = [
  'Venue',
  'Decor & Scenography',
  'Photography & Cinema',
  'Catering & Bar',
  'Entertainment',
  'Bridal & Groom Styling',
];

export function ClientsChatTab({
  onNotify,
  prefillBooking,
  onClearPrefill,
  currentPlannerName = 'Varun',
}: ClientsChatTabProps) {
  const [clients, setClients] = useState<AdminClientWorkspaceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [missingServiceKey, setMissingServiceKey] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedClientKey, setSelectedClientKey] = useState<string | null>(
    null
  );
  const [subTab, setSubTab] = useState<WorkspaceSubTab>('chat');

  // Booking modal state
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bkUserId, setBkUserId] = useState<string | null>(null);
  const [bkLeadId, setBkLeadId] = useState<string | null>(null);
  const [bkCoupleName, setBkCoupleName] = useState('');
  const [bkEmail, setBkEmail] = useState('');
  const [bkPhone, setBkPhone] = useState('');
  const [bkWeddingDate, setBkWeddingDate] = useState('');
  const [bkCity, setBkCity] = useState('');
  const [bkPlannerName, setBkPlannerName] = useState(currentPlannerName);
  const [bkPlannerPhone, setBkPlannerPhone] = useState('+91 98712 11995');
  const [bkTempPassword, setBkTempPassword] = useState('');
  const [savingBooking, setSavingBooking] = useState(false);

  // Selected client live data
  const [messages, setMessages] = useState<ClientMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messageDraft, setMessageDraft] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const chatFileRef = useRef<HTMLInputElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const [checklist, setChecklist] = useState<EventChecklistItem[]>([]);
  const [loadingChecklist, setLoadingChecklist] = useState(false);
  const [taskFunction, setTaskFunction] = useState('Wedding');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskDue, setTaskDue] = useState('');
  const [taskOwner, setTaskOwner] = useState<'Agency' | 'Client'>('Agency');
  const [addingTask, setAddingTask] = useState(false);

  const [proposals, setProposals] = useState<EventProposal[]>([]);
  const [loadingProposals, setLoadingProposals] = useState(false);
  const [propCategory, setPropCategory] = useState('Venue');
  const [propTitle, setPropTitle] = useState('');
  const [propSubtitle, setPropSubtitle] = useState('');
  const [propPrice, setPropPrice] = useState('');
  const [propImage, setPropImage] = useState('');
  const [propNotes, setPropNotes] = useState('');
  const [addingProposal, setAddingProposal] = useState(false);

  const [decorUpdates, setDecorUpdates] = useState<EventDecorUpdate[]>([]);
  const [loadingDecor, setLoadingDecor] = useState(false);
  const [decorFunction, setDecorFunction] = useState('General');
  const [decorTitle, setDecorTitle] = useState('');
  const [decorCaption, setDecorCaption] = useState('');
  const [decorFile, setDecorFile] = useState<File | null>(null);
  const [uploadingDecor, setUploadingDecor] = useState(false);
  const decorFileInputRef = useRef<HTMLInputElement>(null);

  const [guests, setGuests] = useState<EventGuestRecord[]>([]);
  const [guestStats, setGuestStats] = useState<GuestSummaryStats | null>(null);
  const [loadingGuests, setLoadingGuests] = useState(false);
  const [guestSearch, setGuestSearch] = useState('');
  const [guestFilter, setGuestFilter] = useState<
    'All' | 'Confirmed' | 'Pickups Needed' | 'Outstation' | 'Declined'
  >('All');
  const [roomDrafts, setRoomDrafts] = useState<Record<string, string>>({});
  const [hospNoteDrafts, setHospNoteDrafts] = useState<Record<string, string>>(
    {}
  );
  const [savingGuestId, setSavingGuestId] = useState<string | null>(null);

  const getToken = useCallback(async () => {
    if (!supabase) return '';
    const res = await supabase.auth.getSession().catch(() => null);
    return res?.data?.session?.access_token ?? '';
  }, []);

  const loadClients = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/clients', {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        clients?: AdminClientWorkspaceItem[];
        tableMissing?: boolean;
        missingServiceKey?: boolean;
      };
      if (res.ok && json.ok) {
        setClients(json.clients ?? []);
        setTableMissing(Boolean(json.tableMissing));
        setMissingServiceKey(Boolean(json.missingServiceKey));
      }
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    void loadClients();
  }, [loadClients]);

  // Pre-fill booking modal when triggered from CRM "Convert to Client Portal"
  useEffect(() => {
    if (!prefillBooking) return;
    setBkUserId(null);
    setBkLeadId(prefillBooking.leadId);
    setBkCoupleName(prefillBooking.coupleName);
    setBkEmail(prefillBooking.email);
    setBkPhone(prefillBooking.phone);
    setBkCity(prefillBooking.city);
    setBkWeddingDate('');
    setBkPlannerName(currentPlannerName || 'Varun');
    setBkTempPassword('');
    setBookingModalOpen(true);
    onClearPrefill?.();
  }, [prefillBooking, onClearPrefill, currentPlannerName]);

  const getClientKey = (c: AdminClientWorkspaceItem) =>
    c.userId || `event-${c.event?.id || c.email}`;

  const selectedClient = useMemo(
    () => clients.find((c) => getClientKey(c) === selectedClientKey) ?? null,
    [clients, selectedClientKey]
  );

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) =>
      [
        c.fullName,
        c.email,
        c.phone,
        c.event?.couple_name || '',
        c.event?.wedding_city || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [clients, searchQuery]);

  // Load workspace details when a client is selected
  useEffect(() => {
    if (!selectedClient) return;
    let cancelled = false;

    const loadDetails = async () => {
      const token = await getToken();
      if (!token) return;

      if (selectedClient.userId) {
        setLoadingMessages(true);
        try {
          const mRes = await fetch(
            `/api/admin/clients/${selectedClient.userId}/messages`,
            { headers: { Authorization: `Bearer ${token}` } }
          );
          const mJson = (await mRes.json().catch(() => ({}))) as {
            ok?: boolean;
            messages?: ClientMessage[];
          };
          if (!cancelled && mRes.ok && mJson.ok) {
            setMessages(mJson.messages ?? []);
          }
        } finally {
          if (!cancelled) setLoadingMessages(false);
        }
      } else {
        setMessages([]);
      }

      if (selectedClient.event?.id) {
        setLoadingChecklist(true);
        setLoadingProposals(true);
        setLoadingDecor(true);
        setLoadingGuests(true);
        try {
          const [clRes, prRes, dcRes, gsRes] = await Promise.all([
            fetch(`/api/admin/clients/${selectedClient.event.id}/checklist`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`/api/admin/clients/${selectedClient.event.id}/proposals`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`/api/admin/clients/${selectedClient.event.id}/decor`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
            fetch(`/api/admin/clients/${selectedClient.event.id}/guests`, {
              headers: { Authorization: `Bearer ${token}` },
            }),
          ]);
          const clJson = (await clRes.json().catch(() => ({}))) as {
            ok?: boolean;
            items?: EventChecklistItem[];
          };
          const prJson = (await prRes.json().catch(() => ({}))) as {
            ok?: boolean;
            proposals?: EventProposal[];
          };
          const dcJson = (await dcRes.json().catch(() => ({}))) as {
            ok?: boolean;
            updates?: EventDecorUpdate[];
          };
          const gsJson = (await gsRes.json().catch(() => ({}))) as {
            ok?: boolean;
            guests?: EventGuestRecord[];
            stats?: GuestSummaryStats;
          };
          if (!cancelled) {
            if (clRes.ok && clJson.ok) setChecklist(clJson.items ?? []);
            if (prRes.ok && prJson.ok) setProposals(prJson.proposals ?? []);
            if (dcRes.ok && dcJson.ok) setDecorUpdates(dcJson.updates ?? []);
            if (gsRes.ok && gsJson.ok) {
              const gList = gsJson.guests ?? [];
              setGuests(gList);
              setGuestStats(gsJson.stats ?? null);
              const rooms: Record<string, string> = {};
              const notes: Record<string, string> = {};
              for (const g of gList) {
                rooms[g.id] = g.room_number ?? '';
                notes[g.id] = g.hospitality_notes ?? '';
              }
              setRoomDrafts(rooms);
              setHospNoteDrafts(notes);
            }
          }
        } finally {
          if (!cancelled) {
            setLoadingChecklist(false);
            setLoadingProposals(false);
            setLoadingDecor(false);
            setLoadingGuests(false);
          }
        }
      } else {
        setChecklist([]);
        setProposals([]);
        setDecorUpdates([]);
        setGuests([]);
        setGuestStats(null);
      }
    };

    void loadDetails();
    return () => {
      cancelled = true;
    };
  }, [selectedClient, getToken]);

  // Realtime subscription for selected client's messages
  useEffect(() => {
    const client = supabase;
    const targetUserId = selectedClient?.userId;
    if (!client || !targetUserId) return;

    const channel = client
      .channel(`admin-client-chat-${targetUserId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'client_messages',
          filter: `client_user_id=eq.${targetUserId}`,
        },
        (payload) => {
          const incoming = payload.new as ClientMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [selectedClient?.userId]);

  useEffect(() => {
    if (subTab === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, subTab]);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bkCoupleName.trim() || !bkEmail.trim() || !bkWeddingDate) {
      onNotify('Couple name, client email, and wedding date are required.');
      return;
    }

    setSavingBooking(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/admin/clients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          accessToken: token,
          client_user_id: bkUserId,
          lead_id: bkLeadId,
          couple_name: bkCoupleName.trim(),
          client_email: bkEmail.trim().toLowerCase(),
          client_phone: bkPhone.trim(),
          wedding_date: bkWeddingDate,
          wedding_city: bkCity.trim(),
          assigned_planner_name: bkPlannerName.trim() || 'Varun',
          assigned_planner_phone: bkPlannerPhone.trim() || '+91 98712 11995',
          temporary_password: bkTempPassword.trim() || undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Could not confirm booking.');
        return;
      }
      onNotify(
        `Confirmed booking for ${bkCoupleName.trim()} with 5 starter tasks seeded!`
      );
      setBookingModalOpen(false);
      await loadClients();
    } finally {
      setSavingBooking(false);
    }
  };

  const handleSendAdminMessage = async (
    e?: React.FormEvent,
    media?: { url: string; type: 'image' | 'video' }
  ) => {
    if (e) e.preventDefault();
    if (!selectedClient?.userId) return;
    const text = messageDraft.trim();
    if (!text && !media) return;

    setSendingMsg(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/admin/clients/${selectedClient.userId}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            accessToken: token,
            sender_name: currentPlannerName || 'Atelier Concierge',
            message_text: text,
            media_url: media?.url,
            media_type: media?.type ?? null,
          }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: ClientMessage;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.message) {
        onNotify(json.error || 'Unable to send message.');
        return;
      }
      setMessages((prev) =>
        prev.some((m) => m.id === json.message!.id)
          ? prev
          : [...prev, json.message!]
      );
      if (!media) setMessageDraft('');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleUploadChatMedia = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !supabase || !selectedClient?.userId) return;

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      onNotify('Please select an image or video file.');
      return;
    }

    setUploadingMedia(true);
    try {
      const ext = file.name.split('.').pop() || (isVideo ? 'mp4' : 'jpg');
      const path = `client-chat/${selectedClient.userId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(path, file, { upsert: false });

      if (error) {
        onNotify(error.message || 'Media upload failed.');
        return;
      }
      const { data: pub } = supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(path);
      if (pub?.publicUrl) {
        await handleSendAdminMessage(undefined, {
          url: pub.publicUrl,
          type: isVideo ? 'video' : 'image',
        });
      }
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleAddChecklistTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient?.event?.id || !taskTitle.trim()) return;
    setAddingTask(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/admin/clients/${selectedClient.event.id}/checklist`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            accessToken: token,
            function_name: taskFunction,
            title: taskTitle.trim(),
            description: taskDesc.trim(),
            due_date: taskDue || undefined,
            owner_side: taskOwner,
            status: 'Pending',
          }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        item?: EventChecklistItem;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.item) {
        onNotify(json.error || 'Failed to add task.');
        return;
      }
      setChecklist((prev) => [...prev, json.item!]);
      setTaskTitle('');
      setTaskDesc('');
      setTaskDue('');
      onNotify('Added checklist milestone.');
    } finally {
      setAddingTask(false);
    }
  };

  const handleUpdateTaskStatus = async (taskId: string, nextStatus: string) => {
    if (!selectedClient?.event?.id) return;
    const token = await getToken();
    const res = await fetch(
      `/api/admin/clients/${selectedClient.event.id}/checklist`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ accessToken: token, id: taskId, status: nextStatus }),
      }
    );
    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      item?: EventChecklistItem;
    };
    if (res.ok && json.ok && json.item) {
      setChecklist((prev) =>
        prev.map((t) => (t.id === taskId ? json.item! : t))
      );
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!selectedClient?.event?.id) return;
    const token = await getToken();
    const res = await fetch(
      `/api/admin/clients/${selectedClient.event.id}/checklist`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ accessToken: token, id: taskId }),
      }
    );
    if (res.ok) {
      setChecklist((prev) => prev.filter((t) => t.id !== taskId));
      onNotify('Removed checklist task.');
    }
  };

  const handlePushProposal = async (
    e?: React.FormEvent,
    fromShortlist?: ClientShortlistRecord
  ) => {
    if (e) e.preventDefault();
    if (!selectedClient?.event?.id) return;
    const title = fromShortlist ? fromShortlist.item_name : propTitle.trim();
    if (!title) return;

    setAddingProposal(true);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/admin/clients/${selectedClient.event.id}/proposals`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            accessToken: token,
            category: fromShortlist
              ? fromShortlist.item_type === 'venue'
                ? 'Venue'
                : 'Vendor / Artisan'
              : propCategory,
            title,
            subtitle: fromShortlist
              ? fromShortlist.item_location || ''
              : propSubtitle.trim(),
            price_estimate: fromShortlist ? 'On Proposal' : propPrice.trim(),
            image_url: fromShortlist
              ? fromShortlist.item_image || ''
              : propImage.trim(),
            planner_notes: fromShortlist
              ? 'Curated from your saved website shortlist.'
              : propNotes.trim(),
          }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        proposal?: EventProposal;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.proposal) {
        onNotify(json.error || 'Could not push proposal.');
        return;
      }
      setProposals((prev) => [json.proposal!, ...prev]);
      if (!fromShortlist) {
        setPropTitle('');
        setPropSubtitle('');
        setPropPrice('');
        setPropImage('');
        setPropNotes('');
      }
      onNotify(`Pushed "${title}" to client proposals!`);
    } finally {
      setAddingProposal(false);
    }
  };

  const handleDeleteProposal = async (proposalId: string) => {
    if (!selectedClient?.event?.id) return;
    const token = await getToken();
    const res = await fetch(
      `/api/admin/clients/${selectedClient.event.id}/proposals`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ accessToken: token, id: proposalId }),
      }
    );
    if (res.ok) {
      setProposals((prev) => prev.filter((p) => p.id !== proposalId));
      onNotify('Deleted proposal.');
    }
  };

  const handlePostDecorUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient?.event?.id) return;
    const title = decorTitle.trim();
    if (!title) {
      onNotify('Please enter a title for the decor update.');
      return;
    }
    if (!decorFile) {
      onNotify('Please attach a photo or video file.');
      return;
    }

    setUploadingDecor(true);
    try {
      const token = await getToken();
      const formData = new FormData();
      formData.append('accessToken', token);
      formData.append('function_name', decorFunction);
      formData.append('title', title);
      formData.append('caption', decorCaption.trim());
      formData.append(
        'uploaded_by_name',
        currentPlannerName || 'Studio Team'
      );
      formData.append('file', decorFile);

      const res = await fetch(
        `/api/admin/clients/${selectedClient.event.id}/decor`,
        {
          method: 'POST',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          body: formData,
        }
      );

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        update?: EventDecorUpdate;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.update) {
        onNotify(json.error || 'Unable to upload decor update.');
        return;
      }

      setDecorUpdates((prev) => [json.update!, ...prev]);
      setDecorTitle('');
      setDecorCaption('');
      setDecorFile(null);
      if (decorFileInputRef.current) {
        decorFileInputRef.current.value = '';
      }
      onNotify('Decor update published to client feed!');
    } finally {
      setUploadingDecor(false);
    }
  };

  const handleDeleteDecorUpdate = async (updateId: string) => {
    if (!selectedClient?.event?.id) return;
    const token = await getToken();
    const res = await fetch(
      `/api/admin/clients/${selectedClient.event.id}/decor`,
      {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ accessToken: token, id: updateId }),
      }
    );
    if (res.ok) {
      setDecorUpdates((prev) => prev.filter((u) => u.id !== updateId));
      onNotify('Decor update deleted.');
    } else {
      onNotify('Could not delete decor update.');
    }
  };

  const handleSaveGuestHospitality = async (guestId: string) => {
    if (!selectedClient?.event?.id) return;
    setSavingGuestId(guestId);
    try {
      const token = await getToken();
      const res = await fetch(
        `/api/admin/clients/${selectedClient.event.id}/guests`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            accessToken: token,
            guest_id: guestId,
            room_number: (roomDrafts[guestId] ?? '').trim(),
            hospitality_notes: (hospNoteDrafts[guestId] ?? '').trim(),
          }),
        }
      );
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        guest?: EventGuestRecord;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.guest) {
        onNotify(json.error || 'Could not save hospitality details.');
        return;
      }
      setGuests((prev) =>
        prev.map((g) =>
          g.id === guestId
            ? {
                ...g,
                room_number: json.guest!.room_number,
                hospitality_notes: json.guest!.hospitality_notes,
              }
            : g
        )
      );
      onNotify('Hotel room & hospitality notes saved!');
    } finally {
      setSavingGuestId(null);
    }
  };

  const openNewBookingModal = (client?: AdminClientWorkspaceItem) => {
    setBkUserId(client?.userId ?? null);
    setBkLeadId(null);
    setBkCoupleName(client?.fullName || '');
    setBkEmail(client?.email || '');
    setBkPhone(client?.phone || '');
    setBkWeddingDate('');
    setBkCity('');
    setBkPlannerName(currentPlannerName || 'Varun');
    setBkTempPassword('');
    setBookingModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#C59B27]/30">
        <div>
          <p className="text-xs tracking-[0.14em] text-[#9E1B24] uppercase font-medium">
            Client Concierge Workspace
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#1E1614] mt-1">
            Clients &amp; Live Chat
          </h2>
          <p className="text-xs text-[#5C4F47] mt-1">
            Inspect client shortlists, chat in real time with decor media,
            manage event checklists, and push proposals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadClients()}
            disabled={loading}
            className="px-3.5 py-2 bg-[#FFFDF9] border border-[#C59B27]/55 hover:border-[#9E1B24] text-xs font-medium text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer"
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
            onClick={() => openNewBookingModal()}
            className="px-4 py-2 bg-[#7A1620] hover:bg-[#5F1018] border border-[#C59B27]/65 text-xs font-medium text-[#FBF7F0] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Plus className="w-3.5 h-3.5 text-[#F3DF99]" />
            <span>Create / Confirm Booking</span>
          </button>
        </div>
      </div>

      {tableMissing && (
        <div className="bg-[#FFFDF9] border border-[#C59B27]/45 p-8 text-center space-y-2">
          <Sparkles className="w-7 h-7 text-[#C59B27] mx-auto" />
          <h3 className="font-serif text-2xl text-[#1E1614]">
            Client Portal Tables Pending Setup
          </h3>
          <p className="text-xs text-[#5C4F47] max-w-lg mx-auto">
            Run{' '}
            <code className="px-1.5 py-0.5 bg-[#F3EBE0] text-[#7A1620]">
              supabase/client_portal_phase1.sql
            </code>{' '}
            in the Supabase SQL Editor to activate client accounts, shortlists,
            live chat, and booking checklists.
          </p>
        </div>
      )}

      {missingServiceKey && (
        <div className="bg-amber-50 border border-amber-200 p-4 text-xs text-amber-900">
          Configure <code>SUPABASE_SERVICE_ROLE_KEY</code> on the server to
          manage registered client accounts and bookings.
        </div>
      )}

      {/* Workspace Split: Client List vs Selected Client Detail */}
      {!selectedClient ? (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#C59B27] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client name, email, phone, or city..."
              className="w-full h-10 pl-9 pr-3 bg-[#FFFDF9] border border-[#C59B27]/40 text-xs focus:outline-none focus:border-[#7A1620]"
            />
          </div>

          {loading ? (
            <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-10 flex items-center justify-center gap-3">
              <Loader2 className="w-4 h-4 animate-spin text-[#9E1B24]" />
              <span className="text-xs text-[#5C4F47]">
                Loading registered clients...
              </span>
            </div>
          ) : filteredClients.length === 0 ? (
            <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-10 text-center space-y-2">
              <MessageSquare className="w-8 h-8 text-[#C59B27] mx-auto" />
              <p className="font-serif text-2xl text-[#1E1614]">
                No Client Accounts Yet
              </p>
              <p className="text-xs text-[#5C4F47]">
                Clients who sign up on /my-wedding or are converted from CRM
                Booked leads will appear here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {filteredClients.map((client) => {
                const key = getClientKey(client);
                return (
                  <article
                    key={key}
                    className="bg-[#FFFDF9] border border-[#C59B27]/40 p-5 space-y-4 hover:border-[#7A1620]/60 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-serif text-2xl text-[#1E1614]">
                            {client.event?.couple_name || client.fullName}
                          </h3>
                          {client.event ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800">
                              Booked Event
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/40 text-[10px] text-[#5C4F47]">
                              Registered Client
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#5C4F47] mt-0.5">
                          {client.email}
                          {client.phone ? ` · ${client.phone}` : ''}
                        </p>
                        {client.event && (
                          <p className="text-xs text-[#7A1620] font-medium mt-1 inline-flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>
                              {client.event.wedding_date} ·{' '}
                              {client.event.wedding_city || 'Destination'} ·
                              Planner: {client.event.assigned_planner_name}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Saved Shortlists Preview */}
                    <div className="bg-[#FBF7F0] border border-[#C59B27]/25 p-3 space-y-2">
                      <p className="text-[11px] font-medium text-[#7A1620] inline-flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 fill-[#7A1620]" />
                        <span>
                          Saved Shortlists ({client.shortlists.length})
                        </span>
                      </p>
                      {client.shortlists.length === 0 ? (
                        <p className="text-[11px] text-[#5C4F47]">
                          No items shortlisted yet.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {client.shortlists.slice(0, 5).map((s) => (
                            <span
                              key={s.id}
                              className="px-2 py-0.5 bg-[#FFFDF9] border border-[#C59B27]/40 text-[11px] text-[#1E1614]"
                            >
                              {s.item_name} ({s.item_type})
                            </span>
                          ))}
                          {client.shortlists.length > 5 && (
                            <span className="text-[11px] text-[#5C4F47]">
                              +{client.shortlists.length - 5} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {client.lastMessagePreview && (
                      <p className="text-[11px] text-[#5C4F47] truncate">
                        Latest Chat: &ldquo;{client.lastMessagePreview}&rdquo;
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#C59B27]/20">
                      <span className="text-[11px] text-[#5C4F47]">
                        {client.messageCount} messages
                      </span>
                      <div className="flex items-center gap-2">
                        {!client.event && (
                          <button
                            type="button"
                            onClick={() => openNewBookingModal(client)}
                            className="px-3 py-1.5 border border-[#C59B27]/55 bg-[#FBF7F0] hover:border-[#7A1620] text-xs font-medium text-[#1E1614] cursor-pointer"
                          >
                            + Confirm Booking
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClientKey(key);
                            setSubTab('chat');
                          }}
                          className="px-3.5 py-1.5 bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                        >
                          Open Workspace
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* SELECTED CLIENT WORKSPACE */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F3EBE0] border border-[#C59B27]/40 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedClientKey(null)}
                className="px-3 py-1.5 bg-[#FFFDF9] border border-[#C59B27]/45 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer hover:border-[#7A1620]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Clients</span>
              </button>
              <div>
                <h3 className="font-serif text-2xl text-[#1E1614]">
                  {selectedClient.event?.couple_name || selectedClient.fullName}
                </h3>
                <p className="text-[11px] text-[#5C4F47]">
                  {selectedClient.email}
                  {selectedClient.event
                    ? ` · Wedding: ${selectedClient.event.wedding_date} (${selectedClient.event.wedding_city || 'TBD'})`
                    : ' · No confirmed event booking yet'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!selectedClient.event && (
                <button
                  type="button"
                  onClick={() => openNewBookingModal(selectedClient)}
                  className="px-3.5 py-2 bg-[#7A1620] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                >
                  + Confirm Booking
                </button>
              )}
              {(
                [
                  { id: 'chat', label: 'Live Chat' },
                  {
                    id: 'decor',
                    label: `Live Decor Feed (${decorUpdates.length})`,
                  },
                  {
                    id: 'guests',
                    label: `Guests & Hospitality (${guests.length})`,
                  },
                  { id: 'budget', label: 'Budget & Docs' },
                  { id: 'runsheet', label: 'Wedding Run-Sheet' },
                  { id: 'checklist', label: `Checklist (${checklist.length})` },
                  { id: 'proposals', label: `Proposals (${proposals.length})` },
                ] as { id: WorkspaceSubTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`px-3.5 py-2 border text-xs font-medium cursor-pointer ${
                    subTab === t.id
                      ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                      : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Client Saved Shortlists Bar */}
          {selectedClient.shortlists.length > 0 && (
            <div className="bg-[#FFFDF9] border border-[#C59B27]/35 p-4 space-y-2.5">
              <p className="text-xs font-medium text-[#7A1620] inline-flex items-center gap-1.5">
                <Heart className="w-3.5 h-3.5 fill-[#7A1620]" />
                <span>
                  Client&apos;s Saved Website Shortlists (
                  {selectedClient.shortlists.length})
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedClient.shortlists.map((item) => {
                  const normalizedName = item.item_name.trim().toLowerCase();
                  const alreadyPushed = proposals.some(
                    (p) => p.title.trim().toLowerCase() === normalizedName
                  );
                  return (
                    <div
                      key={item.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs"
                    >
                      <span>
                        <strong>{item.item_name}</strong> ({item.item_type}
                        {item.item_location ? ` · ${item.item_location}` : ''})
                      </span>
                      {selectedClient.event?.id &&
                        (alreadyPushed ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-800 cursor-default"
                          >
                            <span>✓ Proposal Sent</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={addingProposal}
                            onClick={() =>
                              void handlePushProposal(undefined, item)
                            }
                            className="text-[11px] font-medium text-[#7A1620] hover:underline cursor-pointer"
                          >
                            + Push Proposal
                          </button>
                        ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SUB-TAB 1: LIVE CHAT & DECOR UPDATES */}
          {subTab === 'chat' && (
            <div className="bg-[#FFFDF9] border border-[#C59B27]/40 flex flex-col h-[520px]">
              {!selectedClient.userId ? (
                <div className="p-10 text-center text-xs text-[#5C4F47] m-auto space-y-2">
                  <MessageSquare className="w-8 h-8 text-[#C59B27] mx-auto" />
                  <p>
                    Live chat unlocks automatically once this client creates or
                    signs into their /my-wedding account (or you set a temporary
                    password when confirming their booking).
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#FBF7F0]/50">
                    {loadingMessages ? (
                      <div className="flex items-center justify-center h-full gap-2 text-xs text-[#5C4F47]">
                        <Loader2 className="w-4 h-4 animate-spin text-[#7A1620]" />
                        <span>Loading conversation...</span>
                      </div>
                    ) : messages.length === 0 ? (
                      <div className="flex items-center justify-center h-full text-xs text-[#5C4F47]">
                        No messages yet. Send a welcome update or decor image
                        below.
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isAdmin = msg.sender_role === 'admin';
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col max-w-[78%] ${
                              isAdmin
                                ? 'ml-auto items-end'
                                : 'mr-auto items-start'
                            }`}
                          >
                            <span className="text-[10px] text-[#5C4F47] mb-1">
                              {msg.sender_name ||
                                (isAdmin ? 'Atelier Team' : 'Client')}
                            </span>
                            <div
                              className={`rounded-2xl px-4 py-2.5 text-xs space-y-2 ${
                                isAdmin
                                  ? 'bg-[#7A1620] text-[#FBF7F0]'
                                  : 'bg-[#FFFDF9] border border-[#C59B27]/40 text-[#1E1614]'
                              }`}
                            >
                              {msg.media_url &&
                                (msg.media_type === 'video' ? (
                                  <video
                                    src={msg.media_url}
                                    controls
                                    playsInline
                                    className="max-w-xs rounded-xl"
                                  />
                                ) : (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={msg.media_url}
                                    alt="Decor update"
                                    className="max-w-xs rounded-xl object-cover"
                                  />
                                ))}
                              {msg.message_text && (
                                <p className="leading-relaxed whitespace-pre-wrap">
                                  {msg.message_text}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <form
                    onSubmit={(e) => void handleSendAdminMessage(e)}
                    className="p-3.5 bg-[#FFFDF9] border-t border-[#C59B27]/30 flex items-center gap-2"
                  >
                    <input
                      ref={chatFileRef}
                      type="file"
                      accept="image/*,video/*"
                      onChange={(e) => void handleUploadChatMedia(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingMedia}
                      onClick={() => chatFileRef.current?.click()}
                      title="Upload decor photo or video"
                      className="h-10 w-10 border border-[#C59B27]/45 bg-[#FBF7F0] flex items-center justify-center text-[#7A1620] cursor-pointer shrink-0"
                    >
                      {uploadingMedia ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ImagePlus className="w-4 h-4" />
                      )}
                    </button>
                    <input
                      type="text"
                      value={messageDraft}
                      onChange={(e) => setMessageDraft(e.target.value)}
                      placeholder="Send message or decor progress update..."
                      className="flex-1 h-10 px-3 bg-[#FBF7F0] border border-[#C59B27]/40 text-xs focus:outline-none focus:border-[#7A1620]"
                    />
                    <button
                      type="submit"
                      disabled={sendingMsg || !messageDraft.trim()}
                      className="h-10 px-4 bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-45 text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {sendingMsg ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5 text-[#F3DF99]" />
                      )}
                      <span>Send</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {/* SUB-TAB 2: LIVE DECOR & SITE UPDATES FEED */}
          {subTab === 'decor' && (
            <div className="space-y-5">
              {!selectedClient.event ? (
                <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-8 text-center space-y-3">
                  <ImagePlus className="w-8 h-8 text-[#C59B27] mx-auto" />
                  <p className="text-xs text-[#5C4F47]">
                    Confirm this client&apos;s wedding booking first to publish
                    live venue &amp; decor progress updates.
                  </p>
                  <button
                    type="button"
                    onClick={() => openNewBookingModal(selectedClient)}
                    className="px-4 py-2 bg-[#7A1620] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                  >
                    + Confirm Booking
                  </button>
                </div>
              ) : (
                <>
                  <form
                    onSubmit={handlePostDecorUpdate}
                    className="bg-[#FFFDF9] border border-[#C59B27]/40 p-5 space-y-3 text-xs"
                  >
                    <p className="font-serif text-xl text-[#1E1614]">
                      Publish Live Decor / Site Update
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={decorFunction}
                        onChange={(e) => setDecorFunction(e.target.value)}
                        className="h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40"
                      >
                        {DECOR_FUNCTION_OPTIONS.map((fn) => (
                          <option key={fn} value={fn}>
                            Function: {fn}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={decorTitle}
                        onChange={(e) => setDecorTitle(e.target.value)}
                        placeholder="Title (e.g. Mandap Floral Mockup) *"
                        className="sm:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                      <input
                        type="text"
                        value={decorCaption}
                        onChange={(e) => setDecorCaption(e.target.value)}
                        placeholder="Optional caption or site progress note..."
                        className="sm:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                      <input
                        ref={decorFileInputRef}
                        type="file"
                        accept="image/*,video/*"
                        onChange={(e) =>
                          setDecorFile(e.target.files?.[0] ?? null)
                        }
                        className="h-9 text-[11px] file:mr-2.5 file:py-1.5 file:px-3 file:border file:border-[#C59B27]/45 file:bg-[#F3EBE0] file:text-[#1E1614] file:cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#5C4F47]">
                        {decorFile
                          ? `Selected: ${decorFile.name}`
                          : 'Upload a photo or short walkthrough video from site.'}
                      </span>
                      <button
                        type="submit"
                        disabled={
                          uploadingDecor || !decorTitle.trim() || !decorFile
                        }
                        className="h-9 px-5 bg-[#7A1620] text-[#FBF7F0] font-medium cursor-pointer disabled:opacity-50 inline-flex items-center gap-2"
                      >
                        {uploadingDecor ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ImagePlus className="w-3.5 h-3.5 text-[#F3DF99]" />
                        )}
                        <span>
                          {uploadingDecor ? 'Uploading...' : 'Publish Update'}
                        </span>
                      </button>
                    </div>
                  </form>

                  {loadingDecor ? (
                    <div className="p-8 text-center text-xs text-[#5C4F47]">
                      Loading decor updates...
                    </div>
                  ) : decorUpdates.length === 0 ? (
                    <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/40 p-8 text-center text-xs text-[#5C4F47]">
                      No live decor updates uploaded yet. Use the form above to
                      share mandap mockups, lighting tests, or site prep photos.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {decorUpdates.map((item) => (
                        <article
                          key={item.id}
                          className="bg-[#FFFDF9] border border-[#C59B27]/40 overflow-hidden flex flex-col text-xs"
                        >
                          <div className="relative aspect-[16/10] bg-[#F3EBE0]">
                            {item.media_type === 'video' ? (
                              <video
                                src={item.media_url}
                                controls
                                playsInline
                                className="w-full h-full object-cover bg-black"
                              />
                            ) : (
                              <img
                                src={item.media_url}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            )}
                            <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-[#1E1614]/80 text-[#FBF7F0] text-[10px] uppercase tracking-[0.12em]">
                              {item.function_name}
                            </span>
                            {item.client_reaction && (
                              <span
                                className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full border text-[10px] font-semibold shadow-sm ${
                                  item.client_reaction === 'Love It'
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : 'bg-amber-50 border-amber-300 text-amber-800'
                                }`}
                              >
                                {item.client_reaction}
                              </span>
                            )}
                          </div>

                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-1.5">
                              <h4 className="font-serif text-xl text-[#1E1614]">
                                {item.title}
                              </h4>
                              {item.caption && (
                                <p className="text-[#5C4F47] leading-relaxed">
                                  {item.caption}
                                </p>
                              )}
                              <p className="text-[10px] text-[#5C4F47]/80">
                                Uploaded by {item.uploaded_by_name || 'Studio Team'}{' '}
                                ·{' '}
                                {new Date(item.created_at).toLocaleDateString(
                                  'en-IN',
                                  {
                                    day: 'numeric',
                                    month: 'short',
                                    year: 'numeric',
                                  }
                                )}
                              </p>
                              {item.client_comment && (
                                <div className="p-2.5 bg-[#F3EBE0]/80 border border-[#C59B27]/35 text-[#1E1614]">
                                  <strong>Client Comment:</strong>{' '}
                                  {item.client_comment}
                                </div>
                              )}
                            </div>

                            <div className="flex justify-end pt-2 border-t border-[#C59B27]/20">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleDeleteDecorUpdate(item.id)
                                }
                                className="text-[11px] text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* SUB-TAB 3: GUESTS & HOSPITALITY DESK */}
          {subTab === 'guests' && (
            <div className="space-y-5">
              {!selectedClient.event ? (
                <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-8 text-center space-y-3">
                  <Users className="w-8 h-8 text-[#C59B27] mx-auto" />
                  <p className="text-xs text-[#5C4F47]">
                    Confirm this client&apos;s wedding booking first to unlock
                    their Smart Guest List, Digital RSVPs, and Hospitality Desk.
                  </p>
                  <button
                    type="button"
                    onClick={() => openNewBookingModal(selectedClient)}
                    className="px-4 py-2 bg-[#7A1620] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                  >
                    + Confirm Booking
                  </button>
                </div>
              ) : (
                <>
                  {/* Top Hospitality & Catering Summary Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                    <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-1">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Confirmed Headcount</span>
                      </p>
                      <p className="font-serif text-3xl text-[#1E1614]">
                        {guestStats?.confirmedHeadcount ?? 0}
                      </p>
                      <p className="text-[11px] text-[#5C4F47]">
                        {guestStats?.confirmedAdults ?? 0} Adults ·{' '}
                        {guestStats?.confirmedKids ?? 0} Kids (
                        {guestStats?.confirmedFamilies ?? 0}/
                        {guestStats?.totalGuests ?? 0} families)
                      </p>
                    </div>

                    <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-1.5">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold">
                        Function-Wise Catering
                      </p>
                      {guestStats &&
                      Object.keys(guestStats.functionCounts).length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {Object.entries(guestStats.functionCounts).map(
                            ([fn, count]) => (
                              <span
                                key={fn}
                                className="px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/35 text-[11px] text-[#1E1614]"
                              >
                                {fn}: <strong>{count}</strong>
                              </span>
                            )
                          )}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#5C4F47]">
                          Awaiting confirmed RSVPs
                        </p>
                      )}
                    </div>

                    <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-1.5">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
                        <Utensils className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Dietary Breakdown</span>
                      </p>
                      <div className="grid grid-cols-2 gap-1 text-[11px]">
                        <span>
                          Veg:{' '}
                          <strong>{guestStats?.dietaryCounts.Veg ?? 0}</strong>
                        </span>
                        <span>
                          Non-Veg:{' '}
                          <strong>
                            {guestStats?.dietaryCounts['Non-Veg'] ?? 0}
                          </strong>
                        </span>
                        <span>
                          Jain:{' '}
                          <strong>{guestStats?.dietaryCounts.Jain ?? 0}</strong>
                        </span>
                        <span>
                          Mixed:{' '}
                          <strong>
                            {guestStats?.dietaryCounts.Mixed ?? 0}
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-1">
                      <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
                        <Plane className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span>Outstation Pickups Needed</span>
                      </p>
                      <p className="font-serif text-3xl text-[#1E1614]">
                        {guestStats?.outstationPickupsNeeded ?? 0}
                      </p>
                      <p className="text-[11px] text-[#5C4F47]">
                        Airport / station transfers requested
                      </p>
                    </div>
                  </div>

                  {/* Search & Filter Toolbar */}
                  <div className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-3.5 h-3.5 text-[#5C4F47] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={guestSearch}
                        onChange={(e) => setGuestSearch(e.target.value)}
                        placeholder="Search by guest name, phone, room, or flight/train..."
                        className="w-full h-9 pl-9 pr-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          'All',
                          'Confirmed',
                          'Pickups Needed',
                          'Outstation',
                          'Declined',
                        ] as const
                      ).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setGuestFilter(f)}
                          className={`px-3 py-1.5 border text-[11px] font-medium cursor-pointer ${
                            guestFilter === f
                              ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                              : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47]'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Searchable Hospitality Table */}
                  {loadingGuests ? (
                    <div className="p-8 text-center text-xs text-[#5C4F47]">
                      Loading guest &amp; hospitality list...
                    </div>
                  ) : (
                    (() => {
                      // Normalize room strings & detect duplicate room conflicts across ALL guests of this client
                      interface ParsedRoom {
                        guestId: string;
                        guestName: string;
                        display: string;
                        key: string;
                        roomNum?: string;
                        hotelPrefix: string;
                      }

                      const parseRoomAllocation = (
                        guestId: string,
                        guestName: string,
                        raw: string
                      ): ParsedRoom | null => {
                        const normalized = raw
                          .trim()
                          .toLowerCase()
                          .replace(/\s+/g, ' ');
                        if (!normalized) return null;
                        const numMatch = normalized.match(/\b(\d{2,5}[a-z]?)\b/);
                        if (!numMatch) {
                          return {
                            guestId,
                            guestName,
                            display: raw.trim(),
                            key: normalized,
                            hotelPrefix: '',
                          };
                        }
                        const roomNum = numMatch[1];
                        const hotelPrefix = normalized
                          .replace(numMatch[0], ' ')
                          .replace(
                            /\b(room|rm|no|number|suite|villa|floor|wing|block|tower)\b/g,
                            ' '
                          )
                          .replace(/[^a-z0-9]+/g, ' ')
                          .trim();
                        return {
                          guestId,
                          guestName,
                          display: raw.trim(),
                          key: hotelPrefix
                            ? `${hotelPrefix}::${roomNum}`
                            : `room::${roomNum}`,
                          roomNum,
                          hotelPrefix,
                        };
                      };

                      const assignedRooms: ParsedRoom[] = [];
                      for (const g of guests) {
                        const rawVal = roomDrafts[g.id] ?? g.room_number ?? '';
                        const parsed = parseRoomAllocation(
                          g.id,
                          g.guest_name,
                          rawVal
                        );
                        if (parsed) assignedRooms.push(parsed);
                      }

                      const conflictMap = new Map<string, string[]>();
                      for (let i = 0; i < assignedRooms.length; i++) {
                        for (let j = i + 1; j < assignedRooms.length; j++) {
                          const a = assignedRooms[i];
                          const b = assignedRooms[j];
                          const exactSameKey = a.key === b.key;
                          const sameNumberGenericHotel =
                            Boolean(a.roomNum) &&
                            a.roomNum === b.roomNum &&
                            (!a.hotelPrefix || !b.hotelPrefix);
                          if (exactSameKey || sameNumberGenericHotel) {
                            const listA = conflictMap.get(a.guestId) ?? [];
                            if (!listA.includes(b.guestName)) {
                              listA.push(b.guestName);
                            }
                            conflictMap.set(a.guestId, listA);

                            const listB = conflictMap.get(b.guestId) ?? [];
                            if (!listB.includes(a.guestName)) {
                              listB.push(a.guestName);
                            }
                            conflictMap.set(b.guestId, listB);
                          }
                        }
                      }

                      const conflictingGuestCount = conflictMap.size;

                      const q = guestSearch.trim().toLowerCase();
                      const filteredGuests = guests.filter((g) => {
                        if (guestFilter === 'Confirmed') {
                          if (g.rsvp?.attending_status !== 'Yes') return false;
                        } else if (guestFilter === 'Pickups Needed') {
                          if (!g.rsvp?.pickup_needed) return false;
                        } else if (guestFilter === 'Outstation') {
                          if (!g.is_outstation) return false;
                        } else if (guestFilter === 'Declined') {
                          if (
                            g.invite_status !== 'Declined' &&
                            g.rsvp?.attending_status !== 'No'
                          ) {
                            return false;
                          }
                        }

                        if (!q) return true;
                        const haystack = [
                          g.guest_name,
                          g.phone ?? '',
                          g.side,
                          g.category,
                          g.room_number ?? '',
                          g.hospitality_notes ?? '',
                          g.rsvp?.travel_details ?? '',
                        ]
                          .join(' ')
                          .toLowerCase();
                        return haystack.includes(q);
                      });

                      const summaryBar =
                        assignedRooms.length > 0 ? (
                          <div
                            className={`p-3.5 border space-y-2 ${
                              conflictingGuestCount > 0
                                ? 'bg-rose-50/70 border-rose-300'
                                : 'bg-[#FFFDF9] border-[#C59B27]/40'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <p className="font-medium text-[#1E1614] inline-flex items-center gap-1.5">
                                <BedDouble className="w-3.5 h-3.5 text-[#C59B27]" />
                                <span>
                                  Assigned Rooms Summary ({assignedRooms.length}{' '}
                                  occupied)
                                </span>
                              </p>
                              {conflictingGuestCount > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-semibold">
                                  <AlertTriangle className="w-3 h-3" />
                                  {conflictingGuestCount} room conflict
                                  {conflictingGuestCount === 1 ? '' : 's'}{' '}
                                  detected
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {assignedRooms.map((rm) => {
                                const hasConflict = conflictMap.has(rm.guestId);
                                return (
                                  <span
                                    key={rm.guestId}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] tabular-nums ${
                                      hasConflict
                                        ? 'bg-rose-100 border-rose-300 text-rose-900 font-semibold'
                                        : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614]'
                                    }`}
                                  >
                                    {hasConflict && (
                                      <AlertTriangle className="w-3 h-3 text-rose-700 shrink-0" />
                                    )}
                                    <span>{rm.display}</span>
                                    <span className="text-[#5C4F47] font-normal">
                                      — {rm.guestName}
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        ) : null;

                      if (filteredGuests.length === 0) {
                        return (
                          <div className="space-y-3">
                            {summaryBar}
                            <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/40 p-8 text-center text-xs text-[#5C4F47]">
                              {guests.length === 0
                                ? 'No guests added yet. The couple can add guests or import their list from /my-wedding → Guests & Invites.'
                                : 'No guests match the current search or filter.'}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div className="space-y-3">
                          {summaryBar}
                          <div className="bg-[#FFFDF9] border border-[#C59B27]/40 divide-y divide-[#C59B27]/20">
                          {filteredGuests.map((guest) => {
                            const rsvp = guest.rsvp;
                            const isSaving = savingGuestId === guest.id;
                            const conflicts = conflictMap.get(guest.id) ?? [];
                            const hasRoomConflict = conflicts.length > 0;
                            return (
                              <div
                                key={guest.id}
                                className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-xs"
                              >
                                {/* Guest Identity & Invited Functions */}
                                <div className="lg:col-span-4 space-y-1">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-serif text-lg text-[#1E1614]">
                                      {guest.guest_name}
                                    </span>
                                    {guest.is_outstation && (
                                      <span className="px-2 py-0.5 bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-semibold">
                                        Outstation
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-[#5C4F47]">
                                    {guest.side} · {guest.category}
                                    {guest.phone ? ` · ${guest.phone}` : ''}
                                  </p>
                                  <p className="text-[10px] text-[#7A1620]">
                                    Functions:{' '}
                                    {(guest.invited_functions || []).join(', ') ||
                                      'None'}
                                  </p>
                                </div>

                                {/* RSVP & Travel Logistics */}
                                <div className="lg:col-span-4 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                      className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                                        guest.invite_status === 'RSVP Confirmed'
                                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                          : guest.invite_status === 'Declined'
                                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                                            : guest.invite_status === 'Opened'
                                              ? 'bg-amber-50 border-amber-200 text-amber-800'
                                              : 'bg-[#F3EBE0] border-[#C59B27]/40 text-[#1E1614]'
                                      }`}
                                    >
                                      {guest.invite_status}
                                    </span>
                                    {rsvp && (
                                      <span className="text-[11px] text-[#1E1614] font-medium">
                                        {rsvp.attending_status === 'Yes'
                                          ? `${rsvp.confirmed_adults}A + ${rsvp.confirmed_kids}K · ${rsvp.dietary_preference}`
                                          : rsvp.attending_status}
                                      </span>
                                    )}
                                  </div>

                                  {rsvp && (rsvp.arrival_datetime || rsvp.travel_details || rsvp.pickup_needed) && (
                                    <div className="text-[11px] text-[#5C4F47] space-y-0.5">
                                      {rsvp.arrival_datetime && (
                                        <p>Arrival: {rsvp.arrival_datetime}</p>
                                      )}
                                      {rsvp.travel_details && (
                                        <p>Flight/Train: {rsvp.travel_details}</p>
                                      )}
                                      {rsvp.pickup_needed && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 border border-amber-300 text-amber-900 text-[10px] font-semibold">
                                          <Plane className="w-3 h-3" />
                                          Pickup Requested
                                        </span>
                                      )}
                                    </div>
                                  )}

                                  {rsvp?.message_for_couple && (
                                    <p className="italic text-[11px] text-[#5C4F47]">
                                      &ldquo;{rsvp.message_for_couple}&rdquo;
                                    </p>
                                  )}
                                </div>

                                {/* Hotel Room & Hospitality Notes */}
                                <div className="lg:col-span-4 space-y-2">
                                  <div className="flex items-center gap-2">
                                    <BedDouble
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        hasRoomConflict
                                          ? 'text-rose-600'
                                          : 'text-[#C59B27]'
                                      }`}
                                    />
                                    <input
                                      type="text"
                                      value={roomDrafts[guest.id] ?? ''}
                                      onChange={(e) =>
                                        setRoomDrafts((prev) => ({
                                          ...prev,
                                          [guest.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Hotel Room # (e.g. Villa 104)"
                                      className={`flex-1 h-8 px-2.5 text-[11px] border focus:outline-none ${
                                        hasRoomConflict
                                          ? 'bg-rose-50 border-rose-400 text-rose-950 focus:border-rose-600'
                                          : 'bg-[#FBF7F0] border-[#C59B27]/40'
                                      }`}
                                    />
                                  </div>
                                  {hasRoomConflict && (
                                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-semibold">
                                      <AlertTriangle className="w-3 h-3 shrink-0" />
                                      <span>
                                        Room conflict with{' '}
                                        {conflicts.join(', ')}
                                      </span>
                                    </div>
                                  )}
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      value={hospNoteDrafts[guest.id] ?? ''}
                                      onChange={(e) =>
                                        setHospNoteDrafts((prev) => ({
                                          ...prev,
                                          [guest.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Hospitality notes (hamper, chauffeur...)"
                                      className="flex-1 h-8 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40 text-[11px]"
                                    />
                                    <button
                                      type="button"
                                      disabled={isSaving}
                                      onClick={() =>
                                        void handleSaveGuestHospitality(guest.id)
                                      }
                                      className="h-8 px-3 bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                                    >
                                      {isSaving ? (
                                        <Loader2 className="w-3 h-3 animate-spin" />
                                      ) : (
                                        <Save className="w-3 h-3" />
                                      )}
                                      <span>Save</span>
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                          </div>
                        </div>
                      );
                    })()
                  )}
                </>
              )}
            </div>
          )}

          {/* SUB-TAB: BUDGET & DOCS */}
          {subTab === 'budget' && (
            <div>
              {!selectedClient.event ? (
                <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-8 text-center space-y-3">
                  <Sparkles className="w-8 h-8 text-[#C59B27] mx-auto" />
                  <p className="text-xs text-[#5C4F47]">
                    Confirm this client&apos;s wedding booking first to unlock
                    their Budget Tracker &amp; Contracts Vault.
                  </p>
                  <button
                    type="button"
                    onClick={() => openNewBookingModal(selectedClient)}
                    className="px-4 py-2 bg-[#7A1620] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                  >
                    + Confirm Booking
                  </button>
                </div>
              ) : (
                <AdminClientBudgetTab
                  eventId={selectedClient.event.id}
                  plannerName={currentPlannerName || 'Studio Team'}
                  getToken={getToken}
                  onNotify={onNotify}
                />
              )}
            </div>
          )}

          {/* SUB-TAB: WEDDING RUN-SHEET */}
          {subTab === 'runsheet' && (
            <div>
              {!selectedClient.event ? (
                <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-8 text-center space-y-3">
                  <Calendar className="w-8 h-8 text-[#C59B27] mx-auto" />
                  <p className="text-xs text-[#5C4F47]">
                    Confirm this client&apos;s wedding booking first to build
                    their live wedding day run-sheet.
                  </p>
                  <button
                    type="button"
                    onClick={() => openNewBookingModal(selectedClient)}
                    className="px-4 py-2 bg-[#7A1620] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                  >
                    + Confirm Booking
                  </button>
                </div>
              ) : (
                <AdminClientRunsheetTab
                  eventId={selectedClient.event.id}
                  getToken={getToken}
                  onNotify={onNotify}
                />
              )}
            </div>
          )}

          {/* SUB-TAB 4: CHECKLIST MANAGER */}
          {subTab === 'checklist' && (
            <div className="space-y-5">
              {!selectedClient.event ? (
                <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-8 text-center space-y-3">
                  <ClipboardCheck className="w-8 h-8 text-[#C59B27] mx-auto" />
                  <p className="text-xs text-[#5C4F47]">
                    Confirm this client&apos;s wedding booking first to auto-seed
                    and manage their function-wise checklist.
                  </p>
                  <button
                    type="button"
                    onClick={() => openNewBookingModal(selectedClient)}
                    className="px-4 py-2 bg-[#7A1620] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                  >
                    + Confirm Booking
                  </button>
                </div>
              ) : (
                <>
                  <form
                    onSubmit={handleAddChecklistTask}
                    className="bg-[#FFFDF9] border border-[#C59B27]/40 p-5 space-y-3 text-xs"
                  >
                    <p className="font-serif text-xl text-[#1E1614]">
                      Add Function Task
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <select
                        value={taskFunction}
                        onChange={(e) => setTaskFunction(e.target.value)}
                        className="h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40"
                      >
                        {FUNCTION_OPTIONS.map((fn) => (
                          <option key={fn} value={fn}>
                            {fn}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={taskTitle}
                        onChange={(e) => setTaskTitle(e.target.value)}
                        placeholder="Task title *"
                        className="sm:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                      <select
                        value={taskOwner}
                        onChange={(e) =>
                          setTaskOwner(e.target.value as 'Agency' | 'Client')
                        }
                        className="h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40"
                      >
                        <option value="Agency">Owner: Agency</option>
                        <option value="Client">Owner: Client</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <input
                        type="text"
                        value={taskDesc}
                        onChange={(e) => setTaskDesc(e.target.value)}
                        placeholder="Optional instructions or notes..."
                        className="sm:col-span-2 h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                      <input
                        type="date"
                        value={taskDue}
                        onChange={(e) => setTaskDue(e.target.value)}
                        className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                      <button
                        type="submit"
                        disabled={addingTask || !taskTitle.trim()}
                        className="h-9 px-4 bg-[#7A1620] text-[#FBF7F0] font-medium cursor-pointer disabled:opacity-50"
                      >
                        {addingTask ? 'Adding...' : 'Add Task'}
                      </button>
                    </div>
                  </form>

                  <div className="bg-[#FFFDF9] border border-[#C59B27]/35 divide-y divide-[#C59B27]/20">
                    {loadingChecklist ? (
                      <div className="p-8 text-center text-xs text-[#5C4F47]">
                        Loading checklist...
                      </div>
                    ) : checklist.length === 0 ? (
                      <div className="p-8 text-center text-xs text-[#5C4F47]">
                        No checklist tasks yet.
                      </div>
                    ) : (
                      checklist.map((task) => (
                        <div
                          key={task.id}
                          className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.1em]">
                              <span className="px-2 py-0.5 bg-[#F3EBE0] border border-[#C59B27]/40 text-[#7A1620] font-semibold">
                                {task.function_name}
                              </span>
                              <span className="text-[#5C4F47]">
                                {task.owner_side}
                              </span>
                              {task.due_date && (
                                <span className="text-[#5C4F47]">
                                  Due: {task.due_date}
                                </span>
                              )}
                            </div>
                            <p className="font-medium text-sm text-[#1E1614]">
                              {task.title}
                            </p>
                            {task.description && (
                              <p className="text-[#5C4F47]">
                                {task.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <select
                              value={task.status}
                              onChange={(e) =>
                                void handleUpdateTaskStatus(
                                  task.id,
                                  e.target.value
                                )
                              }
                              className="h-8 px-2 bg-[#FBF7F0] border border-[#C59B27]/45 text-[11px]"
                            >
                              <option value="Pending">Pending</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => void handleDeleteTask(task.id)}
                              className="p-1.5 border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* SUB-TAB 3: VENUE & VENDOR PROPOSALS */}
          {subTab === 'proposals' && (
            <div className="space-y-5">
              {!selectedClient.event ? (
                <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/45 p-8 text-center space-y-3">
                  <Sparkles className="w-8 h-8 text-[#C59B27] mx-auto" />
                  <p className="text-xs text-[#5C4F47]">
                    Confirm this client&apos;s wedding booking first to push
                    curated Venue &amp; Vendor proposals for client approval.
                  </p>
                  <button
                    type="button"
                    onClick={() => openNewBookingModal(selectedClient)}
                    className="px-4 py-2 bg-[#7A1620] text-[#FBF7F0] text-xs font-medium cursor-pointer"
                  >
                    + Confirm Booking
                  </button>
                </div>
              ) : (
                <>
                  <form
                    onSubmit={(e) => void handlePushProposal(e)}
                    className="bg-[#FFFDF9] border border-[#C59B27]/40 p-5 space-y-3 text-xs"
                  >
                    <p className="font-serif text-xl text-[#1E1614]">
                      Push Curated Venue / Vendor Proposal
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={propCategory}
                        onChange={(e) => setPropCategory(e.target.value)}
                        className="h-9 px-2.5 bg-[#FBF7F0] border border-[#C59B27]/40"
                      >
                        {PROPOSAL_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        value={propTitle}
                        onChange={(e) => setPropTitle(e.target.value)}
                        placeholder="Option Title * (e.g., Taj Lake Palace)"
                        className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                      <input
                        type="text"
                        value={propSubtitle}
                        onChange={(e) => setPropSubtitle(e.target.value)}
                        placeholder="City / Sub-category"
                        className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={propPrice}
                        onChange={(e) => setPropPrice(e.target.value)}
                        placeholder="Price Estimate (e.g., ₹65 Lakhs)"
                        className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                      <input
                        type="url"
                        value={propImage}
                        onChange={(e) => setPropImage(e.target.value)}
                        placeholder="Image URL (optional)"
                        className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                      <input
                        type="text"
                        value={propNotes}
                        onChange={(e) => setPropNotes(e.target.value)}
                        placeholder="Planner notes for client..."
                        className="h-9 px-3 bg-[#FBF7F0] border border-[#C59B27]/40"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={addingProposal || !propTitle.trim()}
                      className="h-9 px-5 bg-[#7A1620] text-[#FBF7F0] font-medium cursor-pointer disabled:opacity-50"
                    >
                      {addingProposal ? 'Pushing...' : 'Push to Client Portal'}
                    </button>
                  </form>

                  {loadingProposals ? (
                    <div className="p-8 text-center text-xs text-[#5C4F47]">
                      Loading proposals...
                    </div>
                  ) : proposals.length === 0 ? (
                    <div className="bg-[#FFFDF9] border border-dashed border-[#C59B27]/40 p-8 text-center text-xs text-[#5C4F47]">
                      No proposals pushed yet. Use the form above or push from
                      the client&apos;s Saved Shortlists strip!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {proposals.map((prop) => (
                        <article
                          key={prop.id}
                          className="bg-[#FFFDF9] border border-[#C59B27]/40 p-4 space-y-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className="text-[10px] uppercase tracking-[0.12em] text-[#7A1620] font-semibold">
                                {prop.category}
                              </span>
                              <h4 className="font-serif text-xl text-[#1E1614]">
                                {prop.title}
                              </h4>
                              {prop.subtitle && (
                                <p className="text-[#5C4F47] inline-flex items-center gap-1">
                                  <MapPin className="w-3 h-3 text-[#C59B27]" />
                                  {prop.subtitle}
                                </p>
                              )}
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full border text-[10px] font-semibold ${
                                prop.client_status === 'Approved'
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                  : prop.client_status === 'Rejected'
                                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                                    : prop.client_status === 'Changes Requested'
                                      ? 'bg-amber-50 border-amber-200 text-amber-800'
                                      : 'bg-[#F3EBE0] border-[#C59B27]/45 text-[#1E1614]'
                              }`}
                            >
                              {prop.client_status}
                            </span>
                          </div>
                          {prop.price_estimate && (
                            <p className="font-semibold text-[#7A1620]">
                              {prop.price_estimate}
                            </p>
                          )}
                          {prop.client_feedback && (
                            <p className="p-2.5 bg-[#F3EBE0]/80 border border-[#C59B27]/35 text-[#1E1614]">
                              <strong>Client Feedback:</strong>{' '}
                              {prop.client_feedback}
                            </p>
                          )}
                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => void handleDeleteProposal(prop.id)}
                              className="text-[11px] text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* CREATE / CONFIRM BOOKING MODAL */}
      <AnimatePresence>
        {bookingModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setBookingModalOpen(false)}
            className="fixed inset-0 z-[85] bg-[#1E1614]/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleConfirmBooking}
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#FBF7F0] border border-[#C59B27]/60 rounded-2xl p-6 sm:p-7 space-y-4 shadow-2xl text-xs"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#C59B27]/30">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#9E1B24] font-medium">
                    Confirm Wedding Portal
                  </p>
                  <h3 className="font-serif text-2xl text-[#1E1614]">
                    Create / Confirm Booked Event
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  className="p-1.5 text-[#5C4F47] hover:text-[#1E1614] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Couple / Family Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={bkCoupleName}
                    onChange={(e) => setBkCoupleName(e.target.value)}
                    placeholder="e.g., Kabir & Meera"
                    className="w-full h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/45"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Client Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={bkEmail}
                    onChange={(e) => setBkEmail(e.target.value)}
                    placeholder="couple@example.com"
                    className="w-full h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/45"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Client Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={bkPhone}
                    onChange={(e) => setBkPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/45"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Wedding Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={bkWeddingDate}
                    onChange={(e) => setBkWeddingDate(e.target.value)}
                    className="w-full h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/45"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Wedding City / Destination
                  </label>
                  <input
                    type="text"
                    value={bkCity}
                    onChange={(e) => setBkCity(e.target.value)}
                    placeholder="Udaipur / Delhi NCR"
                    className="w-full h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/45"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Assigned Planner
                  </label>
                  <input
                    type="text"
                    value={bkPlannerName}
                    onChange={(e) => setBkPlannerName(e.target.value)}
                    className="w-full h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/45"
                  />
                </div>
              </div>

              {!bkUserId && (
                <div>
                  <label className="block text-[11px] font-medium text-[#5C4F47] mb-1">
                    Optional Temporary Password (auto-creates client login if not
                    registered yet)
                  </label>
                  <input
                    type="password"
                    minLength={8}
                    value={bkTempPassword}
                    onChange={(e) => setBkTempPassword(e.target.value)}
                    placeholder="Leave blank to auto-link when client signs up"
                    className="w-full h-9 px-3 bg-[#FFFDF9] border border-[#C59B27]/45"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#C59B27]/30">
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  className="px-4 py-2 border border-[#C59B27]/50 text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingBooking}
                  className="px-5 py-2 bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-55 text-[#FBF7F0] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {savingBooking ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#F3DF99]" />
                  )}
                  <span>Confirm Booking &amp; Seed 5 Tasks</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
