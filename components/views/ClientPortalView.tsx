'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  IndianRupee,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Paperclip,
  Phone,
  RefreshCw,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Trash2,
  User,
  Users,
  Video,
  Wrench,
  XCircle,
} from 'lucide-react';
import { useTWDData } from '@/context/TWDDataContext';
import { useShortlist } from '@/components/ShortlistProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon';
import { ClientGuestsManager } from '@/components/views/ClientGuestsManager';
import { ClientBudgetDocsTab } from '@/components/views/ClientBudgetDocsTab';
import { ClientRunsheetTab } from '@/components/views/ClientRunsheetTab';
import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_STORAGE_BUCKET,
} from '@/lib/supabaseClient';
import {
  buildWhatsAppUrl,
  DEFAULT_CONCIERGE_WHATSAPP,
} from '@/lib/whatsapp-utils';
import type {
  ClientEvent,
  ClientMessage,
  ClientProfile,
  ClientShortlistRecord,
  DecorReaction,
  EventChecklistItem,
  EventDecorUpdate,
  EventProposal,
  ProposalClientStatus,
} from '@/lib/clientPortalTypes';

type PortalTab = 'profile' | 'shortlist' | 'chat' | 'bookings';

const CLIENT_OAUTH_INTENT_KEY = 'twd_client_oauth_intent';
const CORE_FUNCTIONS = ['Haldi', 'Mehendi', 'Sangeet', 'Wedding', 'Reception'];
const DECOR_FILTER_FUNCTIONS = [
  'All',
  'General',
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
];

interface PortalPayload {
  ok?: boolean;
  tableMissing?: boolean;
  profile: ClientProfile | null;
  shortlists: ClientShortlistRecord[];
  event: ClientEvent | null;
  checklist: EventChecklistItem[];
  proposals: EventProposal[];
}

function normalizeClientPhone(raw: string): string {
  return raw.replace(/[^\d+]/g, '').trim();
}

function formatWeddingDate(dateStr?: string | null): string {
  if (!dateStr) return 'Date to be confirmed';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function computeCountdown(dateStr?: string | null): {
  label: string;
  sublabel: string;
} {
  if (!dateStr) {
    return { label: '—', sublabel: 'Date pending' };
  }
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) {
    return { label: dateStr, sublabel: 'Wedding Date' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays > 1) {
    return { label: `${diffDays} Days`, sublabel: 'Until Celebrations' };
  }
  if (diffDays === 1) {
    return { label: 'Tomorrow', sublabel: 'Final Countdown' };
  }
  if (diffDays === 0) {
    return { label: 'Today', sublabel: 'Celebration Day' };
  }
  return { label: 'Celebrated', sublabel: 'Happily Ever After' };
}

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ClientPortalView() {
  const searchParams = useSearchParams();
  const {
    data,
    clientUser,
    signOutClient,
    toggleVenueShortlist,
    toggleVendorShortlist,
    openEntityDetail,
    navigateTo,
    showToast,
  } = useTWDData();
  const { items: localShortlistItems, getShortlistWhatsAppUrl, openCompare } =
    useShortlist();

  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  // Auth form state
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [authFullName, setAuthFullName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [oauthBusy, setOauthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<PortalTab>('bookings');
  const [portalLoading, setPortalLoading] = useState(false);
  const [portalError, setPortalError] = useState<string | null>(null);
  const [portalData, setPortalData] = useState<PortalPayload>({
    profile: null,
    shortlists: [],
    event: null,
    checklist: [],
    proposals: [],
  });

  // Tab 1: Profile form state
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Tab 3: Chat state
  const [messages, setMessages] = useState<ClientMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  // Tab 4: Checklist, Proposals, Live Decor Feed & Family Share state
  const [selectedFunctionFilter, setSelectedFunctionFilter] =
    useState<string>('All');
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>(
    {}
  );
  const [updatingProposalId, setUpdatingProposalId] = useState<string | null>(
    null
  );
  const [decorUpdates, setDecorUpdates] = useState<EventDecorUpdate[]>([]);
  const [decorFunctionFilter, setDecorFunctionFilter] =
    useState<string>('All');
  const [decorCommentDrafts, setDecorCommentDrafts] = useState<
    Record<string, string>
  >({});
  const [updatingDecorId, setUpdatingDecorId] = useState<string | null>(null);
  const [familyShareEnabled, setFamilyShareEnabled] = useState(false);
  const [familyShareToken, setFamilyShareToken] = useState<string | null>(null);
  const [updatingFamilyLink, setUpdatingFamilyLink] = useState(false);
  const [copiedFamilyLink, setCopiedFamilyLink] = useState(false);
  const [bookingsSubTab, setBookingsSubTab] = useState<
    'atelier' | 'guests' | 'budget' | 'runsheet'
  >('atelier');

  // Respect ?tab= query param
  useEffect(() => {
    const requestedTab = searchParams?.get('tab');
    if (
      requestedTab === 'profile' ||
      requestedTab === 'shortlist' ||
      requestedTab === 'chat' ||
      requestedTab === 'bookings'
    ) {
      setActiveTab(requestedTab);
    }
  }, [searchParams]);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (!supabase) return null;
    const { data: sessionRes } = await supabase.auth.getSession();
    return sessionRes.session?.access_token ?? null;
  }, []);

  // Tag Google OAuth sign-ins initiated from /my-wedding with role: 'client'
  useEffect(() => {
    if (!clientUser || !supabase || typeof window === 'undefined') return;
    const hasIntent =
      window.sessionStorage.getItem(CLIENT_OAUTH_INTENT_KEY) === '1';
    if (!hasIntent) return;
    window.sessionStorage.removeItem(CLIENT_OAUTH_INTENT_KEY);

    void (async () => {
      if (!supabase) return;
      const { data: userRes } = await supabase.auth.getUser();
      const meta = userRes.user?.user_metadata || {};
      const existingRole =
        typeof meta.role === 'string' ? meta.role.toLowerCase() : '';
      const emailLower = (userRes.user?.email ?? '').trim().toLowerCase();
      const isStaffOrFounder =
        emailLower === 'itsmevivek2003@gmail.com' ||
        ['admin', 'founder', 'owner', 'manager', 'staff', 'hr', 'sales', 'operations'].includes(
          existingRole
        );
      if (!isStaffOrFounder && existingRole !== 'client') {
        await supabase.auth.updateUser({
          data: {
            role: 'client',
            full_name:
              meta.full_name ||
              meta.name ||
              clientUser.fullName ||
              'Wedding Guest',
          },
        });
      }
    })();
  }, [clientUser]);

  // Fetch unified portal payload + initial chat messages
  const loadPortal = useCallback(async () => {
    if (!clientUser) return;
    setPortalLoading(true);
    setPortalError(null);
    setMessagesLoading(true);

    try {
      const token = await getAccessToken();
      if (!token) {
        setPortalError('Your session has expired. Please sign in again.');
        return;
      }

      const headers = { Authorization: `Bearer ${token}` };
      const [portalRes, msgRes, decorRes] = await Promise.all([
        fetch('/api/client/portal', { headers, cache: 'no-store' }),
        fetch('/api/client/messages', { headers, cache: 'no-store' }),
        fetch('/api/client/portal/decor', { headers, cache: 'no-store' }),
      ]);

      const portalJson = (await portalRes.json()) as PortalPayload & {
        error?: string;
      };
      if (portalRes.ok && portalJson.ok) {
        setPortalData({
          profile: portalJson.profile,
          shortlists: Array.isArray(portalJson.shortlists)
            ? portalJson.shortlists
            : [],
          event: portalJson.event ?? null,
          checklist: Array.isArray(portalJson.checklist)
            ? portalJson.checklist
            : [],
          proposals: Array.isArray(portalJson.proposals)
            ? portalJson.proposals
            : [],
        });
        setProfileName(
          portalJson.profile?.full_name || clientUser.fullName || ''
        );
        setProfilePhone(portalJson.profile?.phone || clientUser.phone || '');
        setFamilyShareEnabled(
          Boolean(portalJson.event?.family_share_enabled)
        );
        setFamilyShareToken(portalJson.event?.family_share_token ?? null);

        const draftMap: Record<string, string> = {};
        for (const p of portalJson.proposals || []) {
          if (p.client_feedback) {
            draftMap[p.id] = p.client_feedback;
          }
        }
        setFeedbackDrafts(draftMap);
      } else {
        setPortalError(
          portalJson.error || 'Unable to load your wedding concierge data.'
        );
      }

      const msgJson = (await msgRes.json()) as {
        ok?: boolean;
        messages?: ClientMessage[];
      };
      if (msgRes.ok && msgJson.ok && Array.isArray(msgJson.messages)) {
        setMessages(msgJson.messages);
      }

      const decorJson = (await decorRes.json().catch(() => ({}))) as {
        ok?: boolean;
        updates?: EventDecorUpdate[];
        familyShareEnabled?: boolean;
        familyShareToken?: string | null;
      };
      if (decorRes.ok && decorJson.ok) {
        const list = Array.isArray(decorJson.updates) ? decorJson.updates : [];
        setDecorUpdates(list);
        const commentDrafts: Record<string, string> = {};
        for (const item of list) {
          if (item.client_comment) {
            commentDrafts[item.id] = item.client_comment;
          }
        }
        setDecorCommentDrafts(commentDrafts);
        if (typeof decorJson.familyShareEnabled === 'boolean') {
          setFamilyShareEnabled(decorJson.familyShareEnabled);
        }
        if (decorJson.familyShareToken !== undefined) {
          setFamilyShareToken(decorJson.familyShareToken);
        }
      }
    } catch {
      setPortalError('Network issue while loading your portal.');
    } finally {
      setPortalLoading(false);
      setMessagesLoading(false);
    }
  }, [clientUser, getAccessToken]);

  useEffect(() => {
    if (!clientUser) return;
    void loadPortal();
  }, [clientUser, loadPortal]);

  // Supabase Realtime subscription for live concierge chat
  useEffect(() => {
    if (!clientUser || !supabase) return;
    const sb = supabase;
    const channel = sb
      .channel(`twd-client-messages-${clientUser.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'client_messages',
          filter: `client_user_id=eq.${clientUser.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            const incoming = payload.new as ClientMessage;
            setMessages((prev) =>
              prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
            );
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            const updated = payload.new as ClientMessage;
            setMessages((prev) =>
              prev.map((m) => (m.id === updated.id ? updated : m))
            );
          }
        }
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [clientUser]);

  // Auto-scroll chat feed on new message
  useEffect(() => {
    if (activeTab !== 'chat' || !chatScrollRef.current) return;
    chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
  }, [messages, activeTab]);

  // Google OAuth Sign In
  const handleGoogleSignIn = async () => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthError('Authentication service is not configured yet.');
      return;
    }
    setAuthError(null);
    setAuthNotice(null);
    setOauthBusy(true);
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage.setItem(CLIENT_OAUTH_INTENT_KEY, '1');
      }
      const hasPendingShortlist =
        typeof window !== 'undefined' &&
        Boolean(window.sessionStorage.getItem('twd_pending_shortlist_item'));
      const redirectTo =
        typeof window !== 'undefined'
          ? hasPendingShortlist
            ? `${window.location.origin}/my-wedding?auth=shortlist`
            : `${window.location.origin}/my-wedding`
          : undefined;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
        },
      });
      if (error) {
        if (typeof window !== 'undefined') {
          window.sessionStorage.removeItem(CLIENT_OAUTH_INTENT_KEY);
        }
        setAuthError(error.message);
        setOauthBusy(false);
      }
    } catch {
      setAuthError('Unable to initiate Google Sign-In. Please try again.');
      setOauthBusy(false);
    }
  };

  // Email & Password Sign In / Sign Up
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !isSupabaseConfigured) {
      setAuthError('Authentication service is not configured yet.');
      return;
    }

    const email = authEmail.trim();
    const password = authPassword;
    const fullName = authFullName.trim();
    const phone = normalizeClientPhone(authPhone);

    if (!email || !password) {
      setAuthError('Please enter your email and password.');
      return;
    }
    if (authMode === 'signup' && !fullName) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (authMode === 'signup' && password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setAuthError(null);
    setAuthNotice(null);
    setAuthBusy(true);

    try {
      if (authMode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        showToast('Welcome back to your Wedding Concierge.');
      } else {
        const { data: signUpData, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo:
              typeof window !== 'undefined'
                ? `${window.location.origin}/my-wedding`
                : undefined,
            data: {
              role: 'client',
              full_name: fullName,
              phone,
            },
          },
        });
        if (error) {
          setAuthError(error.message);
          return;
        }

        if (signUpData.session?.access_token) {
          await fetch('/api/client/portal', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${signUpData.session.access_token}`,
            },
            body: JSON.stringify({ full_name: fullName, phone }),
          }).catch(() => undefined);
          showToast('Your Client Concierge account is ready.');
        } else {
          setAuthNotice(
            'Account created! Please check your email inbox to verify your address, then sign in below.'
          );
          setAuthMode('signin');
          setAuthPassword('');
        }
      }
    } finally {
      setAuthBusy(false);
    }
  };

  // Tab 1: Save Profile Changes
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = profileName.trim();
    const normalizedPhone = normalizeClientPhone(profilePhone);

    if (!trimmedName) {
      showToast('Please enter your full name.');
      return;
    }

    setSavingProfile(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        showToast('Please sign in again to save your profile.');
        return;
      }

      const res = await fetch('/api/client/portal', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          full_name: trimmedName,
          phone: normalizedPhone,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        profile?: ClientProfile;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        showToast(json.error || 'Could not update profile.');
        return;
      }

      if (supabase) {
        await supabase.auth
          .updateUser({
            data: {
              full_name: trimmedName,
              phone: normalizedPhone,
            },
          })
          .catch(() => undefined);
      }

      setPortalData((prev) => ({
        ...prev,
        profile: json.profile ?? {
          id: clientUser?.id || '',
          full_name: trimmedName,
          email: clientUser?.email || '',
          phone: normalizedPhone,
          updated_at: new Date().toISOString(),
        },
      }));
      showToast('Profile saved successfully.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Tab 2: Merge remote DB shortlists + local shortlist items cleanly
  const savedItems = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        type: 'venue' | 'vendor';
        id: string;
        name: string;
        image: string;
        location: string;
        category?: string;
        startingPrice?: string;
      }
    >();

    for (const row of portalData.shortlists) {
      const matchedVenue =
        row.item_type === 'venue'
          ? data.venues.find((v) => v.id === row.item_id)
          : undefined;
      const matchedVendor =
        row.item_type === 'vendor'
          ? data.vendors.find((v) => v.id === row.item_id)
          : undefined;
      const matchedPrice = matchedVenue?.startingPrice
        ? `From ₹${matchedVenue.startingPrice} Lakhs`
        : matchedVendor?.startingPrice
          ? `From ₹${matchedVendor.startingPrice.toLocaleString('en-IN')}${
              matchedVendor.priceUnit ? ` · ${matchedVendor.priceUnit}` : ''
            }`
          : undefined;
      map.set(`${row.item_type}:${row.item_id}`, {
        key: `${row.item_type}:${row.item_id}`,
        type: row.item_type,
        id: row.item_id,
        name: matchedVenue?.name || matchedVendor?.name || row.item_name,
        image:
          matchedVenue?.imageUrl ||
          matchedVendor?.imageUrl ||
          row.item_image ||
          '/images/hero-destination-palace.jpg',
        location:
          matchedVenue?.location ||
          matchedVendor?.location ||
          row.item_location ||
          'India',
        category: matchedVenue?.category || matchedVendor?.category,
        startingPrice: matchedPrice,
      });
    }

    for (const item of localShortlistItems) {
      const k = `${item.type}:${item.id}`;
      if (!map.has(k)) {
        const formattedPrice =
          typeof item.startingPrice === 'number'
            ? item.type === 'venue'
              ? `From ₹${item.startingPrice} Lakhs`
              : `From ₹${item.startingPrice.toLocaleString('en-IN')}`
            : item.startingPrice
              ? String(item.startingPrice)
              : undefined;
        map.set(k, {
          key: k,
          type: item.type,
          id: item.id,
          name: item.name,
          image: item.image || '/images/hero-destination-palace.jpg',
          location: item.location || 'India',
          category: item.category,
          startingPrice: formattedPrice,
        });
      }
    }

    return Array.from(map.values());
  }, [portalData.shortlists, localShortlistItems, data.venues, data.vendors]);

  const savedVenueIds = useMemo(
    () => savedItems.filter((i) => i.type === 'venue').map((i) => i.id),
    [savedItems]
  );

  const handleRemoveSavedItem = async (
    type: 'venue' | 'vendor',
    id: string,
    name: string
  ) => {
    setPortalData((prev) => ({
      ...prev,
      shortlists: prev.shortlists.filter(
        (s) => !(s.item_type === type && s.item_id === id)
      ),
    }));

    if (type === 'venue') {
      if (data.shortlistedVenueIds.includes(id)) {
        toggleVenueShortlist(id);
      } else if (supabase && clientUser) {
        await supabase
          .from('client_shortlists')
          .delete()
          .eq('user_id', clientUser.id)
          .eq('item_type', 'venue')
          .eq('item_id', id);
      }
    } else {
      if (data.shortlistedVendorIds.includes(id)) {
        toggleVendorShortlist(id);
      } else if (supabase && clientUser) {
        await supabase
          .from('client_shortlists')
          .delete()
          .eq('user_id', clientUser.id)
          .eq('item_type', 'vendor')
          .eq('item_id', id);
      }
    }
    showToast(`Removed ${name} from your shortlist.`);
  };

  // Tab 3: Send Chat Message / Media
  const postClientMessage = async (payload: {
    message_text?: string;
    media_url?: string;
    media_type?: 'image' | 'video';
  }) => {
    const token = await getAccessToken();
    if (!token) {
      showToast('Please sign in again to send messages.');
      return false;
    }

    const res = await fetch('/api/client/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });

    const json = (await res.json()) as {
      ok?: boolean;
      message?: ClientMessage;
      error?: string;
    };

    if (!res.ok || !json.ok || !json.message) {
      showToast(json.error || 'Could not send message.');
      return false;
    }

    const created = json.message;
    setMessages((prev) =>
      prev.some((m) => m.id === created.id) ? prev : [...prev, created]
    );
    return true;
  };

  const handleSendTextMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (!trimmed || sendingChat) return;
    setSendingChat(true);
    try {
      const ok = await postClientMessage({ message_text: trimmed });
      if (ok) {
        setChatInput('');
      }
    } finally {
      setSendingChat(false);
    }
  };

  const handleUploadMedia = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !supabase || !clientUser) return;

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      showToast('Please upload a valid photo or video file.');
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      showToast('Media file must be under 30 MB.');
      return;
    }

    setUploadingMedia(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `client-concierge/${clientUser.id}/${Date.now()}-${safeName}`;
      const { error: uploadErr } = await supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .upload(path, file, { upsert: false });

      if (uploadErr) {
        showToast(uploadErr.message || 'Unable to upload file.');
        return;
      }

      const { data: pubData } = supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(path);

      if (!pubData?.publicUrl) {
        showToast('Could not generate file preview link.');
        return;
      }

      await postClientMessage({
        message_text: chatInput.trim() || undefined,
        media_url: pubData.publicUrl,
        media_type: isVideo ? 'video' : 'image',
      });
      setChatInput('');
      showToast(isVideo ? 'Video shared with your concierge.' : 'Photo shared with your concierge.');
    } finally {
      setUploadingMedia(false);
    }
  };

  // Tab 4: Checklist metrics & Proposal response
  const checklistFunctions = useMemo(() => {
    const set = new Set<string>(['All', ...CORE_FUNCTIONS]);
    for (const item of portalData.checklist) {
      if (item.function_name) set.add(item.function_name);
    }
    return Array.from(set);
  }, [portalData.checklist]);

  const filteredChecklist = useMemo(() => {
    if (selectedFunctionFilter === 'All') return portalData.checklist;
    return portalData.checklist.filter(
      (item) =>
        item.function_name.toLowerCase() ===
        selectedFunctionFilter.toLowerCase()
    );
  }, [portalData.checklist, selectedFunctionFilter]);

  const checklistProgress = useMemo(() => {
    const total = portalData.checklist.length;
    if (total === 0) return { completed: 0, total: 0, percent: 0 };
    const completed = portalData.checklist.filter(
      (c) => c.status === 'Completed'
    ).length;
    return {
      completed,
      total,
      percent: Math.round((completed / total) * 100),
    };
  }, [portalData.checklist]);

  const handleProposalAction = async (
    proposalId: string,
    status: ProposalClientStatus
  ) => {
    setUpdatingProposalId(proposalId);
    try {
      const token = await getAccessToken();
      if (!token) {
        showToast('Please sign in again.');
        return;
      }

      const feedback = (feedbackDrafts[proposalId] ?? '').trim();
      const res = await fetch(`/api/client/portal/proposals/${proposalId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          client_status: status,
          client_feedback: feedback,
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        proposal?: EventProposal;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.proposal) {
        showToast(json.error || 'Could not update proposal decision.');
        return;
      }

      setPortalData((prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) =>
          p.id === proposalId ? json.proposal! : p
        ),
      }));
      showToast(`Proposal marked as ${status}.`);
    } finally {
      setUpdatingProposalId(null);
    }
  };

  const displayName =
    portalData.profile?.full_name || clientUser?.fullName || 'Guest';

  const countdown = computeCountdown(portalData.event?.wedding_date);
  const plannerPhone =
    portalData.event?.assigned_planner_phone || DEFAULT_CONCIERGE_WHATSAPP;
  const plannerWhatsAppUrl = buildWhatsAppUrl(
    plannerPhone,
    `Hi ${portalData.event?.assigned_planner_name || 'The Wedding Dreams Concierge'}, this is ${displayName} regarding our wedding portal (${portalData.event?.couple_name || 'My Wedding'}).`
  );

  const shortlistConsultUrl =
    savedItems.length > 0
      ? getShortlistWhatsAppUrl()
      : buildWhatsAppUrl(
          DEFAULT_CONCIERGE_WHATSAPP,
          `Hi The Wedding Dreams, this is ${displayName}. I would love to plan a bespoke wedding consultation.`
        );

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF7F0] text-[#1E1614]">
      <Navbar />

      {/* Top Royal Maroon Atelier Banner (ensures transparent Navbar stays crisp before scroll) */}
      <section className="relative bg-gradient-to-br from-[#3A0A12] via-[#53111C] to-[#24060A] text-[#FBF7F0] pt-28 pb-10 sm:pt-32 sm:pb-12 border-b border-[#C59B27]/35 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_top_right,#C59B27_0%,transparent_55%)]"
        />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-5">
            <div>
              <p className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.26em] text-[#E6C567] mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Private Client Concierge</span>
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal tracking-tight text-[#FBF7F0]">
                {mounted && clientUser
                  ? `Welcome, ${displayName}`
                  : 'Client Concierge Portal'}
              </h1>
              <p className="mt-2 text-sm text-[#FBF7F0]/80 max-w-xl">
                {mounted && clientUser
                  ? 'Manage your curated venues & artisans, message our decor atelier live, and review your wedding blueprint.'
                  : 'Sign in or create your private atelier account to save venues, collaborate with our designers, and unlock your wedding planner.'}
              </p>
            </div>

            {mounted && clientUser && (
              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/venues"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0]/10 hover:bg-[#FBF7F0]/20 text-xs uppercase tracking-[0.14em] text-[#FBF7F0] transition-colors"
                >
                  <span>Explore Venues</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => void signOutClient()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#FBF7F0]/30 bg-black/20 hover:bg-black/35 text-xs uppercase tracking-[0.14em] text-[#FBF7F0] transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {!(mounted && clientUser) ? (
          /* ================= BRANDED SIGN IN / REGISTER SCREEN ================= */
          <div className="max-w-lg mx-auto">
            <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 shadow-[0_24px_60px_-28px_rgba(30,22,20,0.22)] p-6 sm:p-8">
              <div className="text-center mb-6">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3EBE0] border border-[#C59B27]/40 text-[10px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>The Wedding Dreams Atelier</span>
                </span>
                <h2 className="mt-3 font-serif text-2xl sm:text-3xl text-[#1E1614]">
                  Client Concierge Portal — {authMode === 'signin' ? 'Sign In' : 'Register'}
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#5C4F47]">
                  Save your favourite palaces, consult live with our studio, and track every ceremony milestone.
                </p>
              </div>

              {/* Continue with Google */}
              <button
                type="button"
                onClick={() => void handleGoogleSignIn()}
                disabled={oauthBusy || authBusy}
                className="w-full flex items-center justify-center gap-3 h-11 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-sm font-medium text-[#1E1614] transition-colors cursor-pointer disabled:opacity-60"
              >
                {oauthBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#7A1620]" />
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 shrink-0">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                )}
                <span>Continue with Google</span>
              </button>

              <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-[#5C4F47]/70">
                <span className="h-px flex-1 bg-[#C59B27]/30" />
                <span>or with email</span>
                <span className="h-px flex-1 bg-[#C59B27]/30" />
              </div>

              {/* Mode toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F3EBE0] border border-[#C59B27]/30 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signin');
                    setAuthError(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    authMode === 'signin'
                      ? 'bg-[#7A1620] text-[#FBF7F0] shadow-sm'
                      : 'text-[#5C4F47] hover:text-[#1E1614]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError(null);
                  }}
                  className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    authMode === 'signup'
                      ? 'bg-[#7A1620] text-[#FBF7F0] shadow-sm'
                      : 'text-[#5C4F47] hover:text-[#1E1614]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {authError}
                </div>
              )}
              {authNotice && (
                <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                  {authNotice}
                </div>
              )}

              <form onSubmit={(e) => void handleEmailAuth(e)} className="space-y-4">
                {authMode === 'signup' && (
                  <>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-medium mb-1.5">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={authFullName}
                        onChange={(e) => setAuthFullName(e.target.value)}
                        placeholder="e.g. Ananya & Kabir"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-medium mb-1.5">
                        Mobile / WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                        placeholder="e.g. 9871211995"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-medium mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-medium mb-1.5">
                    Password *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authBusy || oauthBusy}
                  className="w-full h-11 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs uppercase tracking-[0.18em] font-semibold transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
                >
                  {authBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {authMode === 'signin'
                      ? 'Enter Concierge Portal'
                      : 'Create Concierge Account'}
                  </span>
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* ================= UNIFIED 4-TAB CLIENT CONCIERGE DASHBOARD ================= */
          <div className="space-y-6">
            {/* 4-Tab Navigation Bar */}
            <nav
              aria-label="Client concierge sections"
              className="flex flex-wrap sm:inline-flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#F3EBE0] border border-[#C59B27]/35 shadow-sm w-full sm:w-auto"
            >
              {(
                [
                  { id: 'profile', label: 'Profile', icon: User },
                  {
                    id: 'shortlist',
                    label: 'Saved',
                    icon: Heart,
                    badge: savedItems.length,
                  },
                  {
                    id: 'chat',
                    label: 'Messages',
                    icon: MessageSquare,
                    badge: messages.length > 0 ? messages.length : undefined,
                  },
                  { id: 'bookings', label: 'My Wedding', icon: Sparkles },
                ] as {
                  id: PortalTab;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                  badge?: number;
                }[]
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium tracking-wide transition-all cursor-pointer ${
                      active
                        ? 'bg-[#7A1620] text-[#FBF7F0] shadow-sm'
                        : 'text-[#5C4F47] hover:text-[#1E1614] hover:bg-[#FBF7F0]/70'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{tab.label}</span>
                    {typeof tab.badge === 'number' && tab.badge > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                          active
                            ? 'bg-[#FBF7F0]/20 text-[#FBF7F0]'
                            : 'bg-[#7A1620]/10 text-[#7A1620]'
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {portalError && (
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-3">
                <span>{portalError}</span>
                <button
                  type="button"
                  onClick={() => void loadPortal()}
                  className="underline font-medium cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {portalLoading && activeTab !== 'chat' ? (
              <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/35 p-12 text-center text-sm text-[#5C4F47] flex flex-col items-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-[#7A1620]" />
                <span>Preparing your private atelier...</span>
              </div>
            ) : null}

            {/* ================= TAB 1: PROFILE ================= */}
            {activeTab === 'profile' && (
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 shadow-[0_18px_45px_-28px_rgba(30,22,20,0.2)] p-6 sm:p-8 max-w-2xl">
                <div className="border-b border-[#C59B27]/25 pb-4 mb-6">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                    Account Details
                  </p>
                  <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-1">
                    Your Concierge Profile
                  </h2>
                  <p className="text-xs sm:text-sm text-[#5C4F47] mt-1">
                    Keep your contact details updated so our planners can coordinate venue walkthroughs and proposals.
                  </p>
                </div>

                <form
                  onSubmit={(e) => void handleSaveProfile(e)}
                  className="space-y-5"
                >
                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-medium mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-11 px-4 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-medium mb-1.5">
                      <Lock className="w-3 h-3 text-[#C59B27]" />
                      <span>Email Address (Verified)</span>
                    </label>
                    <input
                      type="email"
                      readOnly
                      value={portalData.profile?.email || clientUser.email}
                      className="w-full h-11 px-4 rounded-xl bg-[#F3EBE0]/70 border border-[#C59B27]/30 text-sm text-[#5C4F47] cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-[0.16em] text-[#5C4F47] font-medium mb-1.5">
                      Mobile / WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      placeholder="e.g. +91 98712 11995"
                      className="w-full h-11 px-4 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs uppercase tracking-[0.16em] font-semibold transition-colors cursor-pointer disabled:opacity-60"
                    >
                      {savingProfile ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Check className="w-4 h-4" />
                      )}
                      <span>Save Profile Changes</span>
                    </button>
                  </div>
                </form>
              </section>
            )}

            {/* ================= TAB 2: SAVED (SHORTLIST) ================= */}
            {activeTab === 'shortlist' && (
              <section className="space-y-6">
                <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                      Curated Collection
                    </p>
                    <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614] mt-0.5">
                      Saved Venues & Artisans ({savedItems.length})
                    </h2>
                    <p className="text-xs sm:text-sm text-[#5C4F47] mt-1">
                      Compare shortlisted venues side by side or share your collection directly with our planners.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {savedVenueIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => openCompare(savedVenueIds.slice(0, 3))}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F3EBE0] hover:bg-[#EADDCB] border border-[#C59B27]/50 text-xs font-semibold uppercase tracking-[0.12em] text-[#1E1614] transition-colors cursor-pointer"
                      >
                        <Scale className="w-4 h-4 text-[#7A1620]" />
                        <span>Compare Selected</span>
                      </button>
                    )}

                    <a
                      href={shortlistConsultUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold uppercase tracking-[0.12em] transition-colors"
                    >
                      <WhatsAppIcon className="w-4 h-4" />
                      <span>Request Consultation / Share on WhatsApp</span>
                    </a>
                  </div>
                </div>

                {savedItems.length === 0 ? (
                  <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/35 p-10 text-center space-y-4">
                    <Heart className="w-8 h-8 mx-auto text-[#C59B27]" />
                    <h3 className="font-serif text-2xl text-[#1E1614]">
                      Your Shortlist Is Empty
                    </h3>
                    <p className="text-sm text-[#5C4F47] max-w-md mx-auto">
                      Browse our curated palaces, estate farmhouses, and luxury wedding artisans to save favourites here.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <Link
                        href="/venues"
                        className="px-5 py-2.5 rounded-xl bg-[#7A1620] text-[#FBF7F0] text-xs uppercase tracking-[0.14em] font-medium"
                      >
                        Explore Venues
                      </Link>
                      <Link
                        href="/vendors"
                        className="px-5 py-2.5 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] text-[#1E1614] text-xs uppercase tracking-[0.14em] font-medium"
                      >
                        Explore Artisans
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {savedItems.map((item) => (
                      <article
                        key={item.key}
                        className="group rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 overflow-hidden shadow-[0_14px_34px_-24px_rgba(30,22,20,0.28)] flex flex-col"
                      >
                        <div className="relative aspect-[16/10] bg-[#F3EBE0] overflow-hidden">
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1E1614]/80 text-[#FBF7F0] text-[10px] uppercase tracking-[0.14em]">
                            {item.type === 'venue' ? 'Venue' : 'Artisan'}
                          </span>
                        </div>

                        <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                          <div>
                            {item.category && (
                              <p className="text-[10px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold">
                                {item.category}
                              </p>
                            )}
                            <h3 className="font-serif text-xl text-[#1E1614] mt-0.5 line-clamp-1">
                              {item.name}
                            </h3>
                            <p className="text-xs text-[#5C4F47] mt-1 inline-flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                              <span>{item.location}</span>
                            </p>
                            {item.startingPrice && (
                              <p className="text-xs font-medium text-[#1E1614] mt-2">
                                {item.startingPrice}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#C59B27]/20">
                            <button
                              type="button"
                              onClick={() => {
                                openEntityDetail(item.type, item.id);
                                navigateTo(
                                  item.type === 'venue' ? 'venues' : 'vendors'
                                );
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A1620] hover:underline cursor-pointer"
                            >
                              <span>View Details</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                void handleRemoveSavedItem(
                                  item.type,
                                  item.id,
                                  item.name
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-medium cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* ================= TAB 3: MESSAGES (REALTIME CHAT) ================= */}
            {activeTab === 'chat' && (
              <section className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 shadow-[0_18px_45px_-28px_rgba(30,22,20,0.2)] overflow-hidden flex flex-col h-[560px] sm:h-[620px]">
                {/* Chat Header */}
                <div className="px-5 py-4 bg-[#F3EBE0]/80 border-b border-[#C59B27]/30 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <h2 className="font-serif text-xl sm:text-2xl text-[#1E1614]">
                        Concierge & Decor Atelier Chat
                      </h2>
                    </div>
                    <p className="text-xs text-[#5C4F47]">
                      Share moodboard photos, mandap inspiration videos, or questions directly with your planner.
                    </p>
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 rounded-full bg-[#FBF7F0] border border-[#C59B27]/40 text-[#7A1620] font-semibold">
                    Live Sync
                  </span>
                </div>

                {/* Messages Feed */}
                <div
                  ref={chatScrollRef}
                  data-lenis-prevent
                  className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 bg-[#FBF7F0]/60"
                >
                  {messagesLoading ? (
                    <div className="h-full flex items-center justify-center text-xs text-[#5C4F47] gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-[#7A1620]" />
                      <span>Loading conversation...</span>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center max-w-sm mx-auto space-y-2 text-[#5C4F47]">
                      <MessageSquare className="w-8 h-8 text-[#C59B27]" />
                      <p className="font-serif text-xl text-[#1E1614]">
                        Start Your Decor & Venue Conversation
                      </p>
                      <p className="text-xs leading-relaxed">
                        Send a message or attach a reference photo/video below—our concierge team will respond right here in real time.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isClient = msg.sender_role === 'client';
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${
                            isClient ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          <div
                            className={`max-w-[85%] sm:max-w-[70%] rounded-2xl px-4 py-3 space-y-2 text-sm shadow-sm ${
                              isClient
                                ? 'bg-[#7A1620] text-[#FBF7F0] rounded-br-sm'
                                : 'bg-[#FFFDF9] border border-[#C59B27]/35 text-[#1E1614] rounded-bl-sm'
                            }`}
                          >
                            <div
                              className={`flex items-center justify-between gap-4 text-[10px] uppercase tracking-[0.12em] ${
                                isClient
                                  ? 'text-[#FBF7F0]/75'
                                  : 'text-[#7A1620]'
                              }`}
                            >
                              <span className="font-semibold">
                                {msg.sender_name ||
                                  (isClient ? displayName : 'The Wedding Dreams')}
                              </span>
                              <span>{formatMessageTime(msg.created_at)}</span>
                            </div>

                            {msg.media_url && msg.media_type === 'image' && (
                              <a
                                href={msg.media_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block overflow-hidden rounded-xl border border-black/10"
                              >
                                <img
                                  src={msg.media_url}
                                  alt="Shared decor attachment"
                                  className="max-h-64 w-auto object-cover"
                                />
                              </a>
                            )}

                            {msg.media_url && msg.media_type === 'video' && (
                              <video
                                src={msg.media_url}
                                controls
                                playsInline
                                className="max-h-64 w-full rounded-xl bg-black"
                              />
                            )}

                            {msg.message_text && (
                              <p className="whitespace-pre-wrap leading-relaxed text-[13px] sm:text-sm">
                                {msg.message_text}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Chat Composer */}
                <form
                  onSubmit={(e) => void handleSendTextMessage(e)}
                  className="p-3 sm:p-4 bg-[#FFFDF9] border-t border-[#C59B27]/30 flex items-center gap-2 sm:gap-3"
                >
                  <input
                    ref={mediaInputRef}
                    type="file"
                    accept="image/*,video/*"
                    onChange={(e) => void handleUploadMedia(e)}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => mediaInputRef.current?.click()}
                    disabled={uploadingMedia || sendingChat}
                    title="Attach Photo or Video"
                    className="h-11 px-3 rounded-xl border border-[#C59B27]/45 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-[#7A1620] inline-flex items-center gap-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {uploadingMedia ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Paperclip className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">
                      {uploadingMedia ? 'Uploading...' : 'Photo / Video'}
                    </span>
                  </button>

                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Write to your wedding concierge..."
                    className="flex-1 min-w-0 h-11 px-4 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-sm text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  />

                  <button
                    type="submit"
                    disabled={
                      sendingChat || uploadingMedia || !chatInput.trim()
                    }
                    className="h-11 px-4 sm:px-5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    {sendingChat ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>

                <div className="px-4 py-2 bg-[#F3EBE0]/50 border-t border-[#C59B27]/20 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C4F47]">
                  <span className="inline-flex items-center gap-2">
                    <ImageIcon className="w-3.5 h-3.5 text-[#C59B27]" />
                    <Video className="w-3.5 h-3.5 text-[#C59B27]" />
                    <span>Supports moodboard images & walkthrough videos up to 30 MB</span>
                  </span>
                </div>
              </section>
            )}

            {/* ================= TAB 4: MY WEDDING / BOOKINGS ================= */}
            {activeTab === 'bookings' && (
              <section className="space-y-8">
                {!portalData.event ? (
                  /* Graceful Unbooked State */
                  <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 shadow-[0_18px_45px_-28px_rgba(30,22,20,0.2)] p-8 sm:p-12 text-center max-w-2xl mx-auto space-y-5">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F3EBE0] border border-[#C59B27]/40 flex items-center justify-center text-[#7A1620]">
                      <Calendar className="w-7 h-7" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-[#7A1620] font-semibold">
                        Wedding Atelier
                      </p>
                      <h2 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                        Your Private Planning Workspace
                      </h2>
                      <p className="text-sm sm:text-base text-[#5C4F47] leading-relaxed">
                        Once our concierge confirms your booking in the studio portal, your wedding countdown, checklist, and venue/vendor approvals will unlock here.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('chat')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs uppercase tracking-[0.15em] font-semibold transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>Message Your Concierge</span>
                      </button>

                      <a
                        href={shortlistConsultUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#C59B27]/50 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-[#1E1614] text-xs uppercase tracking-[0.15em] font-semibold transition-colors"
                      >
                        <WhatsAppIcon className="w-4 h-4 text-[#1E8E3E]" />
                        <span>Chat on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  /* Confirmed Wedding Atelier */
                  <>
                    {/* Welcome Banner + Countdown + Progress + Dedicated Planner */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      <div className="lg:col-span-2 rounded-2xl bg-gradient-to-br from-[#4A0D16] via-[#661220] to-[#340910] text-[#FBF7F0] p-6 sm:p-8 border border-[#C59B27]/45 shadow-lg flex flex-col justify-between gap-6">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                          <div>
                            <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-[#E6C567]">
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Confirmed Wedding Atelier</span>
                            </span>
                            <h2 className="font-serif text-3xl sm:text-4xl text-[#FBF7F0] mt-1.5">
                              {portalData.event.couple_name}
                            </h2>
                            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs sm:text-sm text-[#FBF7F0]/85">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="w-4 h-4 text-[#E6C567]" />
                                {formatWeddingDate(
                                  portalData.event.wedding_date
                                )}
                              </span>
                              {portalData.event.wedding_city && (
                                <span className="inline-flex items-center gap-1.5">
                                  <MapPin className="w-4 h-4 text-[#E6C567]" />
                                  {portalData.event.wedding_city}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Live Wedding Countdown Badge */}
                          <div className="rounded-2xl bg-[#FBF7F0]/12 border border-[#E6C567]/45 px-5 py-3.5 text-center shrink-0">
                            <p className="font-serif text-2xl sm:text-3xl text-[#E6C567] leading-none">
                              {countdown.label}
                            </p>
                            <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#FBF7F0]/80">
                              {countdown.sublabel}
                            </p>
                          </div>
                        </div>

                        {/* Overall Planning Progress Bar */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="uppercase tracking-[0.16em] text-[#FBF7F0]/80">
                              Overall Planning Progress
                            </span>
                            <span className="font-semibold text-[#E6C567] tabular-nums">
                              {checklistProgress.completed} /{' '}
                              {checklistProgress.total} Completed (
                              {checklistProgress.percent}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-black/30 overflow-hidden border border-[#E6C567]/25">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#C59B27] to-[#F3D77D] transition-all duration-500"
                              style={{ width: `${checklistProgress.percent}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Dedicated Planner Card */}
                      <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 p-6 flex flex-col justify-between gap-5 shadow-[0_14px_34px_-24px_rgba(30,22,20,0.25)]">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                            Dedicated Lead Concierge
                          </p>
                          <h3 className="font-serif text-2xl text-[#1E1614] mt-1">
                            {portalData.event.assigned_planner_name || 'Varun'}
                          </h3>
                          <p className="text-xs text-[#5C4F47] mt-1">
                            Available for venue walkthroughs, decor sign-offs, and timeline coordination.
                          </p>
                        </div>

                        <div className="space-y-2.5">
                          <a
                            href={`tel:${plannerPhone.replace(/\s+/g, '')}`}
                            className="w-full h-10 rounded-xl bg-[#F3EBE0] hover:bg-[#EADDCB] border border-[#C59B27]/45 text-xs font-semibold uppercase tracking-[0.14em] text-[#1E1614] inline-flex items-center justify-center gap-2 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5 text-[#7A1620]" />
                            <span>Call Planner</span>
                          </a>

                          <a
                            href={plannerWhatsAppUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full h-10 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold uppercase tracking-[0.14em] inline-flex items-center justify-center gap-2 transition-colors"
                          >
                            <WhatsAppIcon className="w-4 h-4" />
                            <span>WhatsApp Planner</span>
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Sub-Tab Switcher inside Booked My Wedding */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-[#C59B27]/30 pb-4">
                      <button
                        type="button"
                        onClick={() => setBookingsSubTab('atelier')}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-semibold tracking-wide transition-colors cursor-pointer inline-flex items-center gap-2 ${
                          bookingsSubTab === 'atelier'
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614] hover:bg-[#F3EBE0]'
                        }`}
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Planning, Decor &amp; Proposals</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBookingsSubTab('guests')}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-semibold tracking-wide transition-colors cursor-pointer inline-flex items-center gap-2 ${
                          bookingsSubTab === 'guests'
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614] hover:bg-[#F3EBE0]'
                        }`}
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Guest List &amp; E-Invites</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBookingsSubTab('budget')}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-semibold tracking-wide transition-colors cursor-pointer inline-flex items-center gap-2 ${
                          bookingsSubTab === 'budget'
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614] hover:bg-[#F3EBE0]'
                        }`}
                      >
                        <IndianRupee className="w-3.5 h-3.5" />
                        <span>Budget &amp; Docs</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBookingsSubTab('runsheet')}
                        className={`px-4 py-2.5 rounded-xl border text-xs font-semibold tracking-wide transition-colors cursor-pointer inline-flex items-center gap-2 ${
                          bookingsSubTab === 'runsheet'
                            ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                            : 'bg-[#FFFDF9] border-[#C59B27]/45 text-[#1E1614] hover:bg-[#F3EBE0]'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>Wedding Run-Sheet</span>
                      </button>
                    </div>

                    {bookingsSubTab === 'guests' ? (
                      <ClientGuestsManager
                        coupleName={portalData.event.couple_name}
                        weddingDate={portalData.event.wedding_date}
                        weddingCity={portalData.event.wedding_city}
                        getAccessToken={getAccessToken}
                        onToast={showToast}
                      />
                    ) : bookingsSubTab === 'budget' ? (
                      <ClientBudgetDocsTab getAccessToken={getAccessToken} />
                    ) : bookingsSubTab === 'runsheet' ? (
                      <ClientRunsheetTab
                        eventId={portalData.event.id}
                        getAccessToken={getAccessToken}
                      />
                    ) : (
                      <>
                    {/* Share with Family (Read-Only) Card */}
                    {(() => {
                      const shareOrigin =
                        typeof window !== 'undefined'
                          ? window.location.origin
                          : '';
                      const familyUrl = familyShareToken
                        ? `${shareOrigin}/family-view/${familyShareToken}`
                        : '';
                      const familyWaText = `You're invited to follow our wedding celebrations! View our live schedule, venue highlights, and decor sneak peeks here (read-only): ${familyUrl}`;
                      const familyWaHref = familyUrl
                        ? `https://wa.me/?text=${encodeURIComponent(familyWaText)}`
                        : '#';

                      const updateFamilyShare = async (opts: {
                        enabled: boolean;
                        regenerate?: boolean;
                      }) => {
                        setUpdatingFamilyLink(true);
                        try {
                          const token = await getAccessToken();
                          if (!token) {
                            showToast('Please sign in again.');
                            return;
                          }
                          const res = await fetch('/api/client/portal/family-link', {
                            method: 'POST',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify({
                              family_share_enabled: opts.enabled,
                              regenerate: Boolean(opts.regenerate),
                            }),
                          });
                          const json = (await res.json().catch(() => ({}))) as {
                            ok?: boolean;
                            family_share_enabled?: boolean;
                            family_share_token?: string | null;
                            error?: string;
                          };
                          if (!res.ok || !json.ok) {
                            showToast(
                              json.error || 'Unable to update family share link.'
                            );
                            return;
                          }
                          setFamilyShareEnabled(
                            Boolean(json.family_share_enabled)
                          );
                          setFamilyShareToken(json.family_share_token ?? null);
                          showToast(
                            opts.regenerate
                              ? 'Previous link revoked and new family link created.'
                              : json.family_share_enabled
                                ? 'Family View link enabled!'
                                : 'Family View link disabled.'
                          );
                        } finally {
                          setUpdatingFamilyLink(false);
                        }
                      };

                      const handleCopyFamilyUrl = async () => {
                        if (!familyUrl || typeof navigator === 'undefined') return;
                        try {
                          await navigator.clipboard.writeText(familyUrl);
                          setCopiedFamilyLink(true);
                          showToast('Family preview link copied!');
                          window.setTimeout(
                            () => setCopiedFamilyLink(false),
                            2500
                          );
                        } catch {
                          showToast('Unable to copy link automatically.');
                        }
                      };

                      return (
                        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 p-5 sm:p-6 shadow-[0_14px_34px_-24px_rgba(30,22,20,0.2)] space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[#F3EBE0] border border-[#C59B27]/40 flex items-center justify-center text-[#7A1620] shrink-0">
                                <Users className="w-5 h-5" />
                              </div>
                              <div>
                                <p className="text-[10px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                                  Read-Only Guest Access
                                </p>
                                <h3 className="font-serif text-2xl text-[#1E1614]">
                                  Share with Family
                                </h3>
                                <p className="text-xs text-[#5C4F47] mt-0.5">
                                  Let parents &amp; relatives view your checklist progress, shortlisted venues, and live decor photos without logging in. Private chats &amp; contact details stay hidden.
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              role="switch"
                              aria-checked={familyShareEnabled}
                              disabled={updatingFamilyLink}
                              onClick={() =>
                                void updateFamilyShare({
                                  enabled: !familyShareEnabled,
                                })
                              }
                              className={`inline-flex items-center gap-2.5 px-4 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 shrink-0 self-start sm:self-center ${
                                familyShareEnabled
                                  ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                                  : 'bg-[#FBF7F0] border-[#C59B27]/50 text-[#1E1614] hover:bg-[#F3EBE0]'
                              }`}
                            >
                              {updatingFamilyLink ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <span
                                  className={`w-2.5 h-2.5 rounded-full ${
                                    familyShareEnabled
                                      ? 'bg-emerald-300'
                                      : 'bg-[#5C4F47]/40'
                                  }`}
                                />
                              )}
                              <span>
                                {familyShareEnabled
                                  ? 'Family View Enabled'
                                  : 'Enable Family View'}
                              </span>
                            </button>
                          </div>

                          {familyShareEnabled && familyShareToken && (
                            <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 flex flex-col lg:flex-row lg:items-center gap-3">
                              <input
                                type="text"
                                readOnly
                                value={familyUrl}
                                aria-label="Shareable family preview URL"
                                className="flex-1 min-w-0 h-9 px-3 rounded-lg bg-[#FFFDF9] border border-[#C59B27]/30 text-xs text-[#1E1614] select-all"
                              />
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => void handleCopyFamilyUrl()}
                                  className="h-9 px-3.5 rounded-lg bg-[#F3EBE0] hover:bg-[#EADDCB] border border-[#C59B27]/45 text-xs font-semibold text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer"
                                >
                                  {copiedFamilyLink ? (
                                    <Check className="w-3.5 h-3.5 text-emerald-700" />
                                  ) : (
                                    <Copy className="w-3.5 h-3.5 text-[#7A1620]" />
                                  )}
                                  <span>
                                    {copiedFamilyLink ? 'Copied' : 'Copy Link'}
                                  </span>
                                </button>

                                <a
                                  href={familyWaHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="h-9 px-3.5 rounded-lg bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-xs font-semibold inline-flex items-center gap-1.5"
                                >
                                  <WhatsAppIcon className="w-3.5 h-3.5" />
                                  <span>Share on WhatsApp</span>
                                </a>

                                <button
                                  type="button"
                                  disabled={updatingFamilyLink}
                                  onClick={() =>
                                    void updateFamilyShare({
                                      enabled: true,
                                      regenerate: true,
                                    })
                                  }
                                  className="h-9 px-3 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                  <span>Reset Link</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Live Decor & Site Feed Section */}
                    {(() => {
                      const availableDecorFns = Array.from(
                        new Set([
                          ...DECOR_FILTER_FUNCTIONS,
                          ...decorUpdates
                            .map((u) => u.function_name)
                            .filter(Boolean),
                        ])
                      );
                      const visibleDecorUpdates =
                        decorFunctionFilter === 'All'
                          ? decorUpdates
                          : decorUpdates.filter(
                              (u) =>
                                u.function_name.toLowerCase() ===
                                decorFunctionFilter.toLowerCase()
                            );

                      const submitDecorFeedback = async (
                        updateId: string,
                        reaction?: DecorReaction,
                        includeComment = true
                      ) => {
                        setUpdatingDecorId(updateId);
                        try {
                          const token = await getAccessToken();
                          if (!token) {
                            showToast('Please sign in again.');
                            return;
                          }
                          const payload: {
                            id: string;
                            client_reaction?: DecorReaction;
                            client_comment?: string;
                          } = { id: updateId };
                          if (reaction !== undefined) {
                            payload.client_reaction = reaction;
                          }
                          if (includeComment) {
                            payload.client_comment =
                              (decorCommentDrafts[updateId] ?? '').trim();
                          }
                          const res = await fetch('/api/client/portal/decor', {
                            method: 'PATCH',
                            headers: {
                              'Content-Type': 'application/json',
                              Authorization: `Bearer ${token}`,
                            },
                            body: JSON.stringify(payload),
                          });
                          const json = (await res.json().catch(() => ({}))) as {
                            ok?: boolean;
                            update?: EventDecorUpdate;
                            error?: string;
                          };
                          if (!res.ok || !json.ok || !json.update) {
                            showToast(
                              json.error || 'Could not save decor feedback.'
                            );
                            return;
                          }
                          setDecorUpdates((prev) =>
                            prev.map((u) =>
                              u.id === updateId ? json.update! : u
                            )
                          );
                          showToast('Your decor feedback has been shared!');
                        } finally {
                          setUpdatingDecorId(null);
                        }
                      };

                      return (
                        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-7 space-y-5">
                          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div>
                              <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                                Studio Progress &amp; Mockups
                              </p>
                              <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                                Live Decor &amp; Site Feed
                              </h3>
                              <p className="text-xs sm:text-sm text-[#5C4F47] mt-1">
                                Inspect fresh mandap mockups, lighting tests, and on-site preparations directly from our design team.
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {availableDecorFns.map((fn) => {
                                const selected = decorFunctionFilter === fn;
                                return (
                                  <button
                                    key={fn}
                                    type="button"
                                    onClick={() => setDecorFunctionFilter(fn)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                      selected
                                        ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                                        : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47] hover:text-[#1E1614]'
                                    }`}
                                  >
                                    {fn}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {visibleDecorUpdates.length === 0 ? (
                            <div className="p-8 text-center text-xs sm:text-sm text-[#5C4F47] bg-[#FBF7F0] rounded-xl border border-[#C59B27]/25">
                              {decorUpdates.length === 0
                                ? 'No site or decor progress updates have been posted yet. As your studio team shares floral mockups and site photos, they will appear here.'
                                : `No decor updates under ${decorFunctionFilter} yet.`}
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {visibleDecorUpdates.map((item) => {
                                const isUpdating = updatingDecorId === item.id;
                                return (
                                  <article
                                    key={item.id}
                                    className="rounded-2xl bg-[#FBF7F0]/65 border border-[#C59B27]/45 overflow-hidden shadow-[0_14px_34px_-24px_rgba(30,22,20,0.22)] flex flex-col"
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
                                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#1E1614]/80 text-[#FBF7F0] text-[10px] uppercase tracking-[0.14em]">
                                        {item.function_name}
                                      </span>
                                      {item.client_reaction && (
                                        <span
                                          className={`absolute top-3 right-3 px-3 py-1 rounded-full border text-[11px] font-semibold shadow-sm ${
                                            item.client_reaction === 'Love It'
                                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                              : 'bg-amber-50 border-amber-200 text-amber-800'
                                          }`}
                                        >
                                          {item.client_reaction}
                                        </span>
                                      )}
                                    </div>

                                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                                      <div className="space-y-1.5">
                                        <h4 className="font-serif text-2xl text-[#1E1614]">
                                          {item.title}
                                        </h4>
                                        {item.caption && (
                                          <p className="text-xs sm:text-sm text-[#5C4F47] leading-relaxed">
                                            {item.caption}
                                          </p>
                                        )}
                                        <p className="text-[11px] text-[#5C4F47]/80">
                                          {item.uploaded_by_name || 'Studio Team'} ·{' '}
                                          {formatMessageTime(item.created_at)}
                                        </p>
                                      </div>

                                      <div className="space-y-3 pt-3 border-t border-[#C59B27]/20">
                                        <div className="grid grid-cols-2 gap-2">
                                          <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() =>
                                              void submitDecorFeedback(
                                                item.id,
                                                'Love It',
                                                true
                                              )
                                            }
                                            className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                                              item.client_reaction === 'Love It'
                                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                                : 'bg-[#FFFDF9] border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                                            }`}
                                          >
                                            <ThumbsUp className="w-3.5 h-3.5" />
                                            <span>Love It</span>
                                          </button>

                                          <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() =>
                                              void submitDecorFeedback(
                                                item.id,
                                                'Needs Tweaks',
                                                true
                                              )
                                            }
                                            className={`h-9 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 ${
                                              item.client_reaction ===
                                              'Needs Tweaks'
                                                ? 'bg-amber-600 border-amber-600 text-white'
                                                : 'bg-[#FFFDF9] border-amber-300 text-amber-800 hover:bg-amber-50'
                                            }`}
                                          >
                                            <Wrench className="w-3.5 h-3.5" />
                                            <span>Needs Tweaks</span>
                                          </button>
                                        </div>

                                        <div className="flex items-center gap-2">
                                          <input
                                            type="text"
                                            value={
                                              decorCommentDrafts[item.id] ?? ''
                                            }
                                            onChange={(e) =>
                                              setDecorCommentDrafts((prev) => ({
                                                ...prev,
                                                [item.id]: e.target.value,
                                              }))
                                            }
                                            placeholder="Add a quick note (e.g. warmer florals)..."
                                            className="flex-1 min-w-0 h-9 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                                          />
                                          <button
                                            type="button"
                                            disabled={isUpdating}
                                            onClick={() =>
                                              void submitDecorFeedback(
                                                item.id,
                                                item.client_reaction,
                                                true
                                              )
                                            }
                                            className="h-9 px-3.5 rounded-xl bg-[#7A1620] hover:bg-[#5E1018] text-[#FBF7F0] text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
                                          >
                                            {isUpdating ? (
                                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                            ) : (
                                              <Send className="w-3.5 h-3.5" />
                                            )}
                                            <span>Send Feedback</span>
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  </article>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Event Checklist */}
                    <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/40 p-5 sm:p-7 space-y-5">
                      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                            Function-Wise Roadmap
                          </p>
                          <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                            Event Checklist
                          </h3>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          {checklistFunctions.map((fn) => {
                            const selected = selectedFunctionFilter === fn;
                            return (
                              <button
                                key={fn}
                                type="button"
                                onClick={() => setSelectedFunctionFilter(fn)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0]'
                                    : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#5C4F47] hover:text-[#1E1614]'
                                }`}
                              >
                                {fn}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {filteredChecklist.length === 0 ? (
                        <div className="p-8 text-center text-xs sm:text-sm text-[#5C4F47] bg-[#FBF7F0] rounded-xl border border-[#C59B27]/25">
                          No milestones recorded under{' '}
                          <strong>{selectedFunctionFilter}</strong> yet.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#C59B27]/20 border border-[#C59B27]/30 rounded-xl bg-[#FBF7F0]/50 overflow-hidden">
                          {filteredChecklist.map((item) => {
                            const isDone = item.status === 'Completed';
                            const isClientTurn = item.owner_side === 'Client';
                            return (
                              <div
                                key={item.id}
                                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.12em]">
                                    <span className="px-2.5 py-0.5 rounded-full bg-[#F3EBE0] border border-[#C59B27]/45 text-[#7A1620] font-semibold">
                                      {item.function_name}
                                    </span>
                                    <span
                                      className={`px-2.5 py-0.5 rounded-full border font-semibold ${
                                        isClientTurn
                                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                                          : 'bg-white border-[#C59B27]/35 text-[#5C4F47]'
                                      }`}
                                    >
                                      {isClientTurn ? 'Your Action' : 'Agency'}
                                    </span>
                                    {item.due_date && (
                                      <span className="inline-flex items-center gap-1 text-[#5C4F47]">
                                        <Clock className="w-3 h-3 text-[#C59B27]" />
                                        Due {formatWeddingDate(item.due_date)}
                                      </span>
                                    )}
                                  </div>

                                  <p
                                    className={`font-medium text-sm sm:text-base ${
                                      isDone
                                        ? 'line-through text-[#5C4F47]'
                                        : 'text-[#1E1614]'
                                    }`}
                                  >
                                    {item.title}
                                  </p>
                                  {item.description && (
                                    <p className="text-xs text-[#5C4F47]">
                                      {item.description}
                                    </p>
                                  )}
                                </div>

                                <span
                                  className={`self-start sm:self-center shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-semibold ${
                                    isDone
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                      : item.status === 'In Progress'
                                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                                        : 'bg-[#FFFDF9] border-[#C59B27]/40 text-[#5C4F47]'
                                  }`}
                                >
                                  {isDone ? (
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  ) : (
                                    <Clock className="w-3.5 h-3.5" />
                                  )}
                                  <span>{item.status}</span>
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Venue & Vendor Proposals */}
                    <div className="space-y-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-[#7A1620] font-semibold">
                          Curated Recommendations
                        </p>
                        <h3 className="font-serif text-2xl sm:text-3xl text-[#1E1614]">
                          Venue & Vendor Proposals
                        </h3>
                        <p className="text-xs sm:text-sm text-[#5C4F47] mt-1">
                          Review tailored pricing & planner notes, leave feedback, and approve or request revisions in one click.
                        </p>
                      </div>

                      {portalData.proposals.length === 0 ? (
                        <div className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/35 p-8 text-center text-sm text-[#5C4F47]">
                          Your planner has not published proposals yet. Check back soon or message us in the chat tab.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                          {portalData.proposals.map((prop) => {
                            const isUpdating = updatingProposalId === prop.id;
                            const statusBadgeClass =
                              prop.client_status === 'Approved'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : prop.client_status === 'Rejected'
                                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                                  : prop.client_status === 'Changes Requested'
                                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                                    : 'bg-[#F3EBE0] border-[#C59B27]/45 text-[#1E1614]';

                            return (
                              <article
                                key={prop.id}
                                className="rounded-2xl bg-[#FFFDF9] border border-[#C59B27]/45 overflow-hidden shadow-[0_14px_34px_-24px_rgba(30,22,20,0.28)] flex flex-col"
                              >
                                <div className="relative aspect-[16/9] bg-[#F3EBE0]">
                                  <img
                                    src={
                                      prop.image_url ||
                                      '/images/hero-destination-palace.jpg'
                                    }
                                    alt={prop.title}
                                    className="w-full h-full object-cover"
                                  />
                                  <span
                                    className={`absolute top-3 right-3 px-3 py-1 rounded-full border text-[11px] font-semibold shadow-sm ${statusBadgeClass}`}
                                  >
                                    {prop.client_status}
                                  </span>
                                </div>

                                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                                  <div className="space-y-2.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold">
                                        {prop.category}
                                      </span>
                                      {prop.price_estimate && (
                                        <span className="text-xs font-semibold text-[#7A1620]">
                                          {prop.price_estimate}
                                        </span>
                                      )}
                                    </div>

                                    <h4 className="font-serif text-2xl text-[#1E1614]">
                                      {prop.title}
                                    </h4>

                                    {prop.subtitle && (
                                      <p className="text-xs text-[#5C4F47] inline-flex items-center gap-1">
                                        <MapPin className="w-3.5 h-3.5 text-[#C59B27]" />
                                        <span>{prop.subtitle}</span>
                                      </p>
                                    )}

                                    {prop.planner_notes && (
                                      <div className="p-3 rounded-xl bg-[#F3EBE0]/75 border border-[#C59B27]/30 text-xs text-[#1E1614] leading-relaxed">
                                        <strong className="text-[#7A1620]">
                                          Planner Notes:
                                        </strong>{' '}
                                        {prop.planner_notes}
                                      </div>
                                    )}
                                  </div>

                                  <div className="space-y-3 pt-3 border-t border-[#C59B27]/20">
                                    <textarea
                                      rows={2}
                                      value={feedbackDrafts[prop.id] ?? ''}
                                      onChange={(e) =>
                                        setFeedbackDrafts((prev) => ({
                                          ...prev,
                                          [prop.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="Share optional feedback or customization notes..."
                                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/40 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620] resize-none"
                                    />

                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() =>
                                          void handleProposalAction(
                                            prop.id,
                                            'Approved'
                                          )
                                        }
                                        className="h-9 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                      >
                                        {isUpdating ? (
                                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        ) : (
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                        )}
                                        <span>Approve / Finalize</span>
                                      </button>

                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() =>
                                          void handleProposalAction(
                                            prop.id,
                                            'Changes Requested'
                                          )
                                        }
                                        className="h-9 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                      >
                                        <span>Request Changes</span>
                                      </button>

                                      <button
                                        type="button"
                                        disabled={isUpdating}
                                        onClick={() =>
                                          void handleProposalAction(
                                            prop.id,
                                            'Rejected'
                                          )
                                        }
                                        className="h-9 px-3 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                      >
                                        <XCircle className="w-3.5 h-3.5" />
                                        <span>Reject</span>
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </div>
                      </>
                    )}
                  </>
                )}
              </section>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
