'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Loader2, Send, Sparkles, X } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { AdminClientWorkspaceItem } from '@/lib/clientPortalTypes';
import { DecorStudioState, getPresetMetaById } from '@/lib/decorStudioTypes';
import {
  getDecorStateSpecsSummary,
  PresentationCardOutput,
} from '@/lib/decorPresentationCard';

const FUNCTION_OPTIONS = [
  'General',
  'Haldi',
  'Mehendi',
  'Sangeet',
  'Wedding',
  'Reception',
] as const;

interface PushToClientModalProps {
  open: boolean;
  studioState: DecorStudioState;
  cardPreview: PresentationCardOutput | null;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

export function PushToClientModal({
  open,
  studioState,
  cardPreview,
  onClose,
  onNotify,
}: PushToClientModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [clients, setClients] = useState<AdminClientWorkspaceItem[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedEventId, setSelectedEventId] = useState('');
  const [functionName, setFunctionName] = useState<string>('Wedding');
  const [title, setTitle] = useState('');
  const [plannerNote, setPlannerNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [publishedCouple, setPublishedCouple] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Light-dismiss & native close sync
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [onClose]);

  // Pre-fill title/note & fetch booked clients whenever opened
  useEffect(() => {
    if (!open) return;

    const presetMeta = getPresetMetaById(studioState.preset);
    const defaultFn =
      studioState.preset === 'royal-mandap'
        ? 'Wedding'
        : studioState.preset === 'arched-stage'
          ? 'Reception'
          : studioState.preset === 'chandelier-darbar'
            ? 'Sangeet'
            : 'Mehendi';

    queueMicrotask(() => {
      setFunctionName(defaultFn);
      setTitle(`3D Concept: ${presetMeta.name}`);
      setPlannerNote(getDecorStateSpecsSummary(studioState));
      setSubmitError(null);
      setPublishedCouple(null);
    });

    let cancelled = false;
    const fetchClients = async () => {
      setLoadingClients(true);
      setLoadError(null);
      try {
        let token = '';
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          token = data.session?.access_token ?? '';
        }
        const res = await fetch('/api/admin/clients', {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          cache: 'no-store',
        });
        const json = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          clients?: AdminClientWorkspaceItem[];
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok || !json.ok) {
          setLoadError(json.error || 'Unable to load booked client workspaces.');
          setClients([]);
          return;
        }
        const activeBooked = (json.clients ?? []).filter((c) =>
          Boolean(c.event?.id)
        );
        setClients(activeBooked);
        if (activeBooked.length > 0) {
          setSelectedEventId((prev) =>
            activeBooked.some((c) => c.event?.id === prev)
              ? prev
              : activeBooked[0].event!.id
          );
        }
      } catch {
        if (!cancelled) {
          setLoadError('Network error while fetching booked clients.');
        }
      } finally {
        if (!cancelled) setLoadingClients(false);
      }
    };

    void fetchClients();
    return () => {
      cancelled = true;
    };
  }, [open, studioState]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEventId || !cardPreview) {
      setSubmitError('Please select a booked client event.');
      return;
    }
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setSubmitError('Please provide a title for the client feed post.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      let token = '';
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        token = data.session?.access_token ?? '';
      }

      const formData = new FormData();
      if (token) formData.append('accessToken', token);
      formData.append('function_name', functionName);
      formData.append('title', cleanTitle);
      formData.append('caption', plannerNote.trim());
      formData.append('uploaded_by_name', '3D Decor Studio');
      formData.append('file', cardPreview.blob, cardPreview.filename);

      const res = await fetch(`/api/admin/clients/${selectedEventId}/decor`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });

      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !json.ok) {
        setSubmitError(
          json.error || 'Could not publish 3D concept to client portal.'
        );
        return;
      }

      const couple =
        clients.find((c) => c.event?.id === selectedEventId)?.event
          ?.couple_name ?? 'Client';
      setPublishedCouple(couple);
      onNotify?.(
        `Published 3D Decor Concept to ${couple}'s Live Decor Feed!`
      );
    } catch {
      setSubmitError('Network error while publishing to client portal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="push-client-title"
      className="twd-dialog m-auto w-[min(95vw,760px)] max-h-[90vh] bg-[#FBF7F0] text-[#1E1614] border border-[#C59B27]/65 rounded-2xl p-0 shadow-2xl overflow-hidden"
    >
      <div className="flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 bg-[#FFFDF9] border-b border-[#C59B27]/35 flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" />
              <span>1-Click Client Sharing</span>
            </p>
            <h1
              id="push-client-title"
              className="font-serif text-2xl text-[#1E1614]"
            >
              Push 3D Look to Client Portal
            </h1>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close push to client dialog"
            className="w-9 h-9 rounded-xl border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#7A1620] flex items-center justify-center text-[#5C4F47] hover:text-[#7A1620] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {cardPreview && (
            <div className="rounded-xl overflow-hidden border border-[#C59B27]/50 bg-[#1E1614]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cardPreview.dataUrl}
                alt="Branded 3D presentation card preview"
                className="w-full max-h-60 object-contain mx-auto"
              />
            </div>
          )}

          {publishedCouple ? (
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-2">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                <span>Published to {publishedCouple}&apos;s Live Decor Feed!</span>
              </div>
              <p className="text-xs text-emerald-900/85 leading-relaxed">
                The branded 3D presentation card is now visible inside{' '}
                <strong>/my-wedding → Live Decor Feed</strong>, where the couple
                can react with <strong>Love It</strong> or{' '}
                <strong>Needs Tweaks</strong> and leave notes.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {loadError && (
                <p className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {loadError}
                </p>
              )}

              {submitError && (
                <p className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                  {submitError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="push-client-select"
                    className="block text-[11px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold"
                  >
                    Active Booked Client
                  </label>
                  {loadingClients ? (
                    <div className="h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/45 flex items-center gap-2 text-xs text-[#5C4F47]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#7A1620]" />
                      <span>Loading booked couples...</span>
                    </div>
                  ) : (
                    <select
                      id="push-client-select"
                      value={selectedEventId}
                      onChange={(e) => setSelectedEventId(e.target.value)}
                      disabled={clients.length === 0}
                      className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/50 text-xs font-medium text-[#1E1614] focus:outline-none focus:border-[#7A1620] disabled:opacity-60"
                    >
                      {clients.length === 0 ? (
                        <option value="">No active booked events found</option>
                      ) : (
                        clients.map((c) => (
                          <option key={c.event!.id} value={c.event!.id}>
                            {c.event!.couple_name}
                            {c.event!.wedding_city
                              ? ` · ${c.event!.wedding_city}`
                              : ''}
                            {c.event!.wedding_date
                              ? ` (${c.event!.wedding_date})`
                              : ''}
                          </option>
                        ))
                      )}
                    </select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="push-function-select"
                    className="block text-[11px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold"
                  >
                    Wedding Function
                  </label>
                  <select
                    id="push-function-select"
                    value={functionName}
                    onChange={(e) => setFunctionName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/50 text-xs font-medium text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                  >
                    {FUNCTION_OPTIONS.map((fn) => (
                      <option key={fn} value={fn}>
                        {fn}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="push-concept-title"
                  className="block text-[11px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold"
                >
                  Concept Title
                </label>
                <input
                  id="push-concept-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Royal 4-Pillar Mandap — Sunset Mockup"
                  className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/50 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="push-planner-note"
                  className="block text-[11px] uppercase tracking-[0.14em] text-[#7A1620] font-semibold"
                >
                  Planner Note &amp; Theme Specs
                </label>
                <textarea
                  id="push-planner-note"
                  rows={3}
                  value={plannerNote}
                  onChange={(e) => setPlannerNote(e.target.value)}
                  placeholder="Include drapes, florals, lighting details for the couple..."
                  className="w-full p-3 rounded-xl bg-[#FFFDF9] border border-[#C59B27]/50 text-xs text-[#1E1614] focus:outline-none focus:border-[#7A1620]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#C59B27]/25">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-xl border border-[#C59B27]/50 bg-[#FFFDF9] text-xs font-medium text-[#1E1614] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={
                    submitting || loadingClients || !selectedEventId || !cardPreview
                  }
                  className="h-10 px-5 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-50 text-[#FBF7F0] text-xs font-medium inline-flex items-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Publishing...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5 text-[#C59B27]" />
                      <span>Publish to Live Decor Feed</span>
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </dialog>
  );
}
