'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  BookmarkPlus,
  Check,
  Columns2,
  Compass,
  Download,
  Flame,
  Flower2,
  History,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Moon,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Send,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react';
import {
  ACCENT_COLOR_SWATCHES,
  CAMERA_ANGLE_OPTIONS,
  CameraAnglePreset,
  DECOR_PRESETS,
  DecorPresetId,
  DecorStudioState,
  DEFAULT_DECOR_STUDIO_STATE,
  DRAPE_COLOR_SWATCHES,
  FLOWER_THEME_SWATCHES,
  getAccentSwatchById,
  getFlowerThemeById,
  getPresetMetaById,
  LightingMode,
} from '@/lib/decorStudioTypes';
import type { DecorStudio3DHandle } from '@/components/studio/DecorStudio3D';
import {
  parseDecorVoiceCommand,
  SAMPLE_VOICE_COMMANDS,
} from '@/lib/decorVoiceParser';
import {
  buildBrandedPresentationCard,
  PresentationCardOutput,
} from '@/lib/decorPresentationCard';
import {
  DecorCompareModal,
  SavedDecorLook,
} from '@/components/studio/DecorCompareModal';
import { PushToClientModal } from '@/components/studio/PushToClientModal';

const DecorStudio3D = dynamic(
  () =>
    import('@/components/studio/DecorStudio3D').then(
      (mod) => mod.DecorStudio3D
    ),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full min-h-[460px] bg-[#1E1614] flex flex-col items-center justify-center gap-3 text-[#FBF7F0]">
        <Loader2 className="w-6 h-6 animate-spin text-[#C59B27]" />
        <p className="font-serif text-xl tracking-wide text-[#FBF7F0]">
          Initializing 3D Wedding Atelier...
        </p>
        <p className="text-[11px] text-[#FBF7F0]/65">
          Preparing Three.js WebGL stage, chandeliers &amp; floral lighting
        </p>
      </div>
    ),
  }
);

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  length: number;
  [index: number]: BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent extends Event {
  results: BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

interface DecorStudioTabProps {
  onNotify?: (msg: string) => void;
}

const LIGHTING_OPTIONS: {
  id: LightingMode;
  label: string;
  sublabel: string;
  icon: React.ElementType;
}[] = [
  { id: 'day', label: 'Day', sublabel: 'Sunlit Lawn', icon: Sun },
  { id: 'sunset', label: 'Sunset', sublabel: 'Golden Hour', icon: Sunrise },
  { id: 'night', label: 'Night', sublabel: 'Starry Gala', icon: Moon },
];

function cloneDecorState(s: DecorStudioState): DecorStudioState {
  return {
    ...s,
    elements: {
      chandeliers: { ...s.elements.chandeliers },
      floralUrns: { ...s.elements.floralUrns },
      floorCandles: { ...s.elements.floorCandles },
      fairyLights: { ...s.elements.fairyLights },
      walkwayCarpet: { ...s.elements.walkwayCarpet },
    },
  };
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function DecorStudioTab({ onNotify }: DecorStudioTabProps) {
  const [studioState, setStudioState] = useState<DecorStudioState>(
    DEFAULT_DECOR_STUDIO_STATE
  );
  const [undoStack, setUndoStack] = useState<DecorStudioState[]>([]);
  const [savedLooks, setSavedLooks] = useState<SavedDecorLook[]>([]);

  const [cameraAngle, setCameraAngle] = useState<CameraAnglePreset>('front');
  const [cameraTrigger, setCameraTrigger] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControlsInFullscreen, setShowControlsInFullscreen] =
    useState(true);

  // Voice & Quick Command state
  const [speechSupported, setSpeechSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [commandInput, setCommandInput] = useState('');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);

  // Compare & Push Modals
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [pushModalOpen, setPushModalOpen] = useState(false);
  const [pushCardPreview, setPushCardPreview] =
    useState<PresentationCardOutput | null>(null);
  const [exportingCard, setExportingCard] = useState(false);

  const studioContainerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<DecorStudio3DHandle | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const studioStateRef = useRef<DecorStudioState>(studioState);
  const lastSliderUndoAtRef = useRef<number>(0);
  const voiceFeedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    studioStateRef.current = studioState;
  }, [studioState]);

  useEffect(() => {
    const supported = Boolean(getSpeechRecognitionCtor());
    queueMicrotask(() => setSpeechSupported(supported));

    return () => {
      recognitionRef.current?.abort();
      if (voiceFeedbackTimerRef.current !== null) {
        window.clearTimeout(voiceFeedbackTimerRef.current);
      }
    };
  }, []);

  const showStudioBanner = useCallback(
    (msg: string) => {
      setVoiceFeedback(msg);
      if (voiceFeedbackTimerRef.current !== null) {
        window.clearTimeout(voiceFeedbackTimerRef.current);
      }
      voiceFeedbackTimerRef.current = window.setTimeout(() => {
        setVoiceFeedback(null);
        voiceFeedbackTimerRef.current = null;
      }, 4200);
      onNotify?.(msg);
    },
    [onNotify]
  );

  const handleEngineReady = useCallback(
    (handle: DecorStudio3DHandle | null) => {
      engineRef.current = handle;
    },
    []
  );

  // Sync browser fullscreen changes (e.g., Esc key)
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFsChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    const el = studioContainerRef.current;
    if (!isFullscreen) {
      setIsFullscreen(true);
      if (el && el.requestFullscreen) {
        try {
          await el.requestFullscreen();
        } catch {
          // CSS fixed-overlay fallback remains active cleanly
        }
      }
    } else {
      setIsFullscreen(false);
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          // Ignore
        }
      }
    }
  };

  /**
   * Updates `studioState` while pushing the prior state onto `undoStack`.
   */
  const commitStateChange = useCallback(
    (
      updater: (prev: DecorStudioState) => DecorStudioState,
      options: { coalesceSlider?: boolean } = {}
    ) => {
      setStudioState((prev) => {
        const next = updater(prev);
        const now = Date.now();
        const shouldCoalesce =
          options.coalesceSlider && now - lastSliderUndoAtRef.current < 650;
        if (options.coalesceSlider) {
          lastSliderUndoAtRef.current = now;
        }
        if (!shouldCoalesce) {
          setUndoStack((stack) => [...stack.slice(-29), cloneDecorState(prev)]);
        }
        return next;
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) {
        showStudioBanner('Nothing to undo yet.');
        return stack;
      }
      const previous = stack[stack.length - 1];
      setStudioState(previous);
      showStudioBanner('Restored previous 3D decor state.');
      return stack.slice(0, -1);
    });
  }, [showStudioBanner]);

  const handleSelectPreset = (presetId: DecorPresetId) => {
    const meta = getPresetMetaById(presetId);
    commitStateChange((prev) => ({
      ...prev,
      preset: presetId,
      drapeColor: meta.defaultDrapeColor,
      flowerTheme: meta.defaultFlowerTheme,
      accentColor: meta.defaultAccentColor,
      lightingMode: meta.defaultLightingMode,
    }));
    setCameraAngle('front');
    setCameraTrigger((n) => n + 1);
  };

  const handleResetPreset = useCallback(() => {
    const meta = getPresetMetaById(studioStateRef.current.preset);
    commitStateChange(() => ({
      preset: meta.id,
      drapeColor: meta.defaultDrapeColor,
      flowerTheme: meta.defaultFlowerTheme,
      accentColor: meta.defaultAccentColor,
      lightingMode: meta.defaultLightingMode,
      elements: {
        chandeliers: { enabled: true, scale: 1.0 },
        floralUrns: { enabled: true, scale: 1.0 },
        floorCandles: { enabled: true },
        fairyLights: { enabled: true },
        walkwayCarpet: { enabled: true },
      },
    }));
    setCameraAngle('front');
    setCameraTrigger((n) => n + 1);
    showStudioBanner(`Reset "${meta.name}" to curated signature defaults.`);
  }, [commitStateChange, showStudioBanner]);

  const executeVoiceOrTextCommand = useCallback(
    (rawText: string) => {
      const current = studioStateRef.current;
      const result = parseDecorVoiceCommand(rawText, current);

      if (result.action === 'undo') {
        handleUndo();
        return;
      }
      if (result.action === 'reset') {
        handleResetPreset();
        return;
      }
      if (!result.matched) {
        showStudioBanner(result.toastMessage);
        return;
      }

      const presetChanged = result.nextState.preset !== current.preset;
      commitStateChange(() => result.nextState);
      if (presetChanged) {
        setCameraAngle('front');
        setCameraTrigger((n) => n + 1);
      }
      showStudioBanner(result.toastMessage);
    },
    [commitStateChange, handleResetPreset, handleUndo, showStudioBanner]
  );

  const toggleVoiceListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      showStudioBanner(
        'Speech recognition is unavailable in this browser — use the quick command box beside the mic.'
      );
      return;
    }

    try {
      recognitionRef.current?.abort();
      const recognition = new Ctor();
      recognition.lang = 'en-IN';
      recognition.continuous = false;
      recognition.interimResults = true;

      let finalTranscript = '';

      recognition.onstart = () => {
        setIsListening(true);
        setLiveTranscript('Listening in Hindi / Hinglish / English...');
      };

      recognition.onresult = (event) => {
        let interim = '';
        let committed = '';
        for (let i = 0; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript ?? '';
          if (res.isFinal) {
            committed += `${text} `;
          } else {
            interim += `${text} `;
          }
        }
        const combined = (committed || interim).trim();
        if (combined) {
          setLiveTranscript(combined);
        }
        if (committed.trim()) {
          finalTranscript = committed.trim();
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        if (event.error === 'not-allowed') {
          showStudioBanner(
            'Microphone permission denied. Enable mic access or type in the command box.'
          );
        } else if (event.error !== 'aborted') {
          showStudioBanner(
            `Voice input paused (${event.error}). Try speaking again or typing.`
          );
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (finalTranscript) {
          setCommandInput(finalTranscript);
          executeVoiceOrTextCommand(finalTranscript);
          window.setTimeout(() => setLiveTranscript(''), 2200);
        } else {
          setLiveTranscript('');
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      showStudioBanner('Could not start voice recognition on this browser.');
    }
  };

  const handleSaveLook = () => {
    const thumb = engineRef.current?.captureSnapshot();
    if (!thumb) {
      showStudioBanner('3D viewport is still initializing — please wait a moment.');
      return;
    }
    const lookNumber = savedLooks.length + 1;
    const newLook: SavedDecorLook = {
      id: `look-${Date.now()}`,
      label: `Look #${lookNumber}`,
      thumbnailDataUrl: thumb,
      state: cloneDecorState(studioState),
      savedAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setSavedLooks((prev) => [newLook, ...prev]);
    showStudioBanner(
      `Saved ${newLook.label} (${getPresetMetaById(studioState.preset).name}).`
    );
  };

  const handleRestoreSavedLook = (look: SavedDecorLook) => {
    const presetChanged = look.state.preset !== studioState.preset;
    commitStateChange(() => cloneDecorState(look.state));
    if (presetChanged) {
      setCameraAngle('front');
      setCameraTrigger((n) => n + 1);
    }
    showStudioBanner(
      `Restored ${look.label}: ${getPresetMetaById(look.state.preset).name}.`
    );
  };

  const handleDeleteSavedLook = (id: string) => {
    setSavedLooks((prev) => prev.filter((l) => l.id !== id));
  };

  const handleDownloadPresentationCard = async () => {
    const rawSnapshot = engineRef.current?.captureSnapshot();
    if (!rawSnapshot) {
      showStudioBanner('3D viewport is still initializing — please try again.');
      return;
    }
    setExportingCard(true);
    try {
      const card = await buildBrandedPresentationCard(rawSnapshot, studioState);
      const link = document.createElement('a');
      link.href = card.dataUrl;
      link.download = card.filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showStudioBanner('Downloaded WhatsApp-ready Presentation Card PNG.');
    } catch {
      showStudioBanner('Could not generate branded presentation card.');
    } finally {
      setExportingCard(false);
    }
  };

  const handleOpenPushToClient = async () => {
    const rawSnapshot = engineRef.current?.captureSnapshot();
    if (!rawSnapshot) {
      showStudioBanner('3D viewport is still initializing — please try again.');
      return;
    }
    setExportingCard(true);
    try {
      const card = await buildBrandedPresentationCard(rawSnapshot, studioState);
      setPushCardPreview(card);
      setPushModalOpen(true);
    } catch {
      showStudioBanner('Could not prepare 3D snapshot for client portal.');
    } finally {
      setExportingCard(false);
    }
  };

  const handleCameraClick = (angle: CameraAnglePreset) => {
    setCameraAngle(angle);
    setCameraTrigger((n) => n + 1);
  };

  const activePresetMeta = getPresetMetaById(studioState.preset);
  const chandelierPct =
    ((studioState.elements.chandeliers.scale - 0.75) / (1.35 - 0.75)) * 100;
  const urnPct =
    ((studioState.elements.floralUrns.scale - 0.75) / (1.35 - 0.75)) * 100;

  return (
    <section
      aria-label="3D Wedding Decor Studio"
      className="space-y-5 text-[#1E1614]"
    >
      {/* Top Studio Header */}
      <div className="bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 shadow-[0_14px_38px_-28px_rgba(30,22,20,0.3)]">
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-[0.18em] text-[#7A1620] font-medium inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Atelier Interactive Scenography · Voice &amp; Client Sync</span>
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#1E1614] leading-tight">
            3D Wedding Decor Studio
          </h1>
          <p className="text-xs text-[#5C4F47] max-w-2xl">
            Customize Indian wedding stages via sliders or Hinglish voice
            commands, save &amp; compare looks live, and push branded concepts
            directly to a couple&apos;s portal.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#C59B27]/55 bg-[#FBF7F0] hover:bg-[#F3EBE0] disabled:opacity-45 text-xs font-medium text-[#1E1614] transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            <Undo2 className="w-3.5 h-3.5 text-[#7A1620]" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            onClick={handleResetPreset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#C59B27]/55 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#7A1620]" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSaveLook}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#7A1620]/45 bg-[#FFFDF9] hover:bg-[#F3EBE0] text-xs font-medium text-[#7A1620] transition-colors cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>Save Look</span>
          </button>

          <button
            type="button"
            onClick={() => void handleDownloadPresentationCard()}
            disabled={exportingCard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#C59B27]/65 bg-[#FFFDF9] hover:border-[#7A1620] text-xs font-medium text-[#1E1614] transition-colors cursor-pointer disabled:opacity-55"
          >
            <Download className="w-3.5 h-3.5 text-[#7A1620]" />
            <span>Download Presentation Card</span>
          </button>

          <button
            type="button"
            onClick={() => void handleOpenPushToClient()}
            disabled={exportingCard}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] text-[#FBF7F0] text-xs font-medium transition-colors cursor-pointer shadow-sm disabled:opacity-55"
          >
            <Send className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Push to Client Portal</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1E1614] hover:bg-[#2F2320] text-[#FBF7F0] text-xs font-medium transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5 text-[#C59B27]" />
            <span>Meeting Mode</span>
          </button>
        </div>
      </div>

      {/* Studio Split Workspace (supports Fullscreen Meeting Mode) */}
      <div
        ref={studioContainerRef}
        className={
          isFullscreen
            ? 'fixed inset-0 z-[100] bg-[#120D0C] flex flex-col lg:flex-row overflow-hidden'
            : 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
        }
      >
        {/* Left / Center: Interactive 3D Viewport + Saved Looks Strip */}
        <div
          className={
            isFullscreen
              ? 'flex-1 flex flex-col min-w-0 h-full bg-[#091022]'
              : 'lg:col-span-7 xl:col-span-8 space-y-4'
          }
        >
          {/* 3D Viewport Container */}
          <div
            className={
              isFullscreen
                ? 'relative flex-1 min-h-[380px] bg-[#091022]'
                : 'relative rounded-2xl overflow-hidden border border-[#C59B27]/50 bg-[#091022] shadow-[0_24px_60px_-30px_rgba(30,22,20,0.45)] min-h-[520px] sm:min-h-[580px] lg:h-[calc(100vh-17rem)] lg:min-h-[580px]'
            }
          >
            <DecorStudio3D
              state={studioState}
              cameraAngle={cameraAngle}
              cameraTrigger={cameraTrigger}
              onEngineReady={handleEngineReady}
              className="w-full h-full"
            />

            {/* Top Overlay: Preset Badge (Left) + Camera Angles (Center) + Actions (Right) */}
            <div className="pointer-events-none absolute top-3.5 left-3.5 right-3.5 flex flex-wrap items-start justify-between gap-2.5">
              <div className="pointer-events-auto bg-[#1E1614]/80 backdrop-blur-md border border-[#C59B27]/45 rounded-xl px-3.5 py-2 text-[#FBF7F0] max-w-[260px]">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-[#C59B27]" />
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#C59B27] font-medium">
                    {activePresetMeta.tag} ·{' '}
                    {studioState.lightingMode.toUpperCase()}
                  </p>
                </div>
                <p className="font-serif text-base sm:text-lg leading-snug mt-0.5">
                  {activePresetMeta.name}
                </p>
                <p className="text-[10px] text-[#FBF7F0]/70">
                  Drag to orbit · Scroll to zoom
                </p>
              </div>

              {/* Quick Camera Angles */}
              <div className="pointer-events-auto hidden md:inline-flex items-center gap-1 bg-[#1E1614]/80 backdrop-blur-md border border-[#C59B27]/45 rounded-xl p-1 shadow-lg">
                <span className="inline-flex items-center gap-1 px-2 text-[10px] uppercase tracking-[0.12em] text-[#C59B27] font-medium">
                  <Compass className="w-3 h-3" />
                  <span>Views</span>
                </span>
                {CAMERA_ANGLE_OPTIONS.map((cam) => {
                  const active = cameraAngle === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => handleCameraClick(cam.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#7A1620] text-[#FBF7F0] border border-[#C59B27]/60'
                          : 'text-[#FBF7F0]/85 hover:bg-[#FFFDF9]/10 border border-transparent'
                      }`}
                    >
                      {cam.label}
                    </button>
                  );
                })}
              </div>

              {/* Top-Right Viewport Quick Buttons */}
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSaveLook}
                  title="Save Current Look"
                  className="h-9 px-3 rounded-xl bg-[#1E1614]/82 hover:bg-[#7A1620] backdrop-blur-md border border-[#C59B27]/45 text-[#FBF7F0] text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span className="hidden sm:inline">Save Look</span>
                </button>

                {isFullscreen && (
                  <button
                    type="button"
                    onClick={() => setShowControlsInFullscreen((v) => !v)}
                    className="h-9 px-3 rounded-xl bg-[#1E1614]/82 hover:bg-[#2E221F] backdrop-blur-md border border-[#C59B27]/45 text-[#FBF7F0] text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {showControlsInFullscreen ? (
                      <>
                        <PanelRightClose className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span className="hidden sm:inline">Hide Panel</span>
                      </>
                    ) : (
                      <>
                        <PanelRightOpen className="w-3.5 h-3.5 text-[#C59B27]" />
                        <span className="hidden sm:inline">Customize</span>
                      </>
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={
                    isFullscreen
                      ? 'Exit Fullscreen Meeting Mode'
                      : 'Enter Fullscreen Meeting Mode'
                  }
                  className="h-9 px-3 rounded-xl bg-[#1E1614]/82 hover:bg-[#7A1620] backdrop-blur-md border border-[#C59B27]/45 text-[#FBF7F0] text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 className="w-3.5 h-3.5 text-[#C59B27]" />
                      <span className="hidden sm:inline">Exit</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 className="w-3.5 h-3.5 text-[#C59B27]" />
                      <span className="hidden sm:inline">Fullscreen</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Bottom-Center Voice-to-Edit Dock + Floating Transcript Pill */}
            <div className="pointer-events-none absolute bottom-3.5 inset-x-3.5 flex flex-col items-center gap-2">
              {/* Live Transcript / Voice Feedback Pill */}
              {(liveTranscript || voiceFeedback) && (
                <div className="pointer-events-auto max-w-xl px-4 py-1.5 rounded-full bg-[#1E1614]/90 backdrop-blur-md border border-[#C59B27]/65 text-[#FBF7F0] text-xs font-medium shadow-xl flex items-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-[#C59B27] shrink-0" />
                  <span className="truncate">
                    {liveTranscript || voiceFeedback}
                  </span>
                </div>
              )}

              {/* Compact Mobile Camera Pills */}
              <div className="pointer-events-auto flex md:hidden items-center gap-1 bg-[#1E1614]/80 backdrop-blur-md border border-[#C59B27]/40 rounded-xl p-1">
                {CAMERA_ANGLE_OPTIONS.map((cam) => (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => handleCameraClick(cam.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-medium cursor-pointer ${
                      cameraAngle === cam.id
                        ? 'bg-[#7A1620] text-[#FBF7F0]'
                        : 'text-[#FBF7F0]/80'
                    }`}
                  >
                    {cam.label}
                  </button>
                ))}
              </div>

              {/* Pulsing Speak Command Mic + Quick Command Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!commandInput.trim()) return;
                  executeVoiceOrTextCommand(commandInput);
                }}
                className="pointer-events-auto w-full max-w-2xl bg-[#1E1614]/88 backdrop-blur-md border border-[#C59B27]/55 rounded-2xl p-1.5 sm:p-2 shadow-2xl flex flex-wrap sm:flex-nowrap items-center gap-2"
              >
                <button
                  type="button"
                  onClick={toggleVoiceListening}
                  disabled={!speechSupported}
                  title={
                    speechSupported
                      ? 'Speak Hindi, Hinglish, or English command'
                      : 'SpeechRecognition is unavailable in this browser — type your command in the box beside this button'
                  }
                  className={`relative h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 transition-all shrink-0 ${
                    !speechSupported
                      ? 'bg-[#2B211F] text-[#FBF7F0]/50 border border-[#C59B27]/25 cursor-not-allowed'
                      : isListening
                        ? 'bg-[#C59B27] text-[#1E1614] cursor-pointer shadow-[0_0_24px_rgba(197,155,39,0.75)]'
                        : 'bg-[#7A1620] hover:bg-[#8E1A26] text-[#FBF7F0] border border-[#C59B27]/60 cursor-pointer'
                  }`}
                >
                  {isListening && (
                    <span className="absolute -inset-1 rounded-xl border-2 border-[#C59B27] animate-ping opacity-60 pointer-events-none" />
                  )}
                  {speechSupported ? (
                    <Mic
                      className={`w-4 h-4 ${
                        isListening ? 'animate-pulse text-[#1E1614]' : 'text-[#C59B27]'
                      }`}
                    />
                  ) : (
                    <MicOff className="w-4 h-4 text-[#FBF7F0]/45" />
                  )}
                  <span>
                    {isListening
                      ? 'Listening...'
                      : speechSupported
                        ? 'Speak Command'
                        : 'Mic Unavailable'}
                  </span>
                </button>

                <div className="flex-1 min-w-[180px] flex items-center gap-1.5">
                  <input
                    type="text"
                    value={commandInput}
                    onChange={(e) => setCommandInput(e.target.value)}
                    aria-label="Quick Hinglish or English decor command"
                    placeholder='Type or speak: "Mandap dikhao, parde maroon, night mode"'
                    className="w-full h-10 px-3 rounded-xl bg-[#FFFDF9]/10 border border-[#C59B27]/30 text-xs text-[#FBF7F0] placeholder:text-[#FBF7F0]/55 focus:outline-none focus:border-[#C59B27]"
                  />
                  <button
                    type="submit"
                    disabled={!commandInput.trim()}
                    className="h-10 px-3.5 rounded-xl bg-[#FBF7F0] hover:bg-[#F3EBE0] disabled:opacity-45 text-[#1E1614] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-[#7A1620]" />
                    <span className="hidden sm:inline">Apply</span>
                  </button>
                </div>
              </form>

              {/* Clickable Sample Voice Chips */}
              <div className="pointer-events-auto hidden sm:flex flex-wrap items-center justify-center gap-1.5 max-w-2xl">
                {SAMPLE_VOICE_COMMANDS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setCommandInput(sample);
                      executeVoiceOrTextCommand(sample);
                    }}
                    className="px-2.5 py-1 rounded-full bg-[#1E1614]/75 hover:bg-[#7A1620] backdrop-blur-sm border border-[#C59B27]/40 text-[10px] text-[#FBF7F0]/90 transition-colors cursor-pointer"
                  >
                    “{sample}”
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Version History: Saved Looks Strip below 3D Canvas */}
          <div
            className={
              isFullscreen
                ? 'bg-[#FBF7F0] border-t border-[#C59B27]/45 px-4 py-3 shrink-0'
                : 'bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl p-4 space-y-3 shadow-[0_14px_38px_-28px_rgba(30,22,20,0.3)]'
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#7A1620]" />
                <h2 className="text-xs uppercase tracking-[0.16em] text-[#7A1620] font-semibold">
                  Saved Looks Strip ({savedLooks.length})
                </h2>
                <span className="hidden sm:inline text-[11px] text-[#5C4F47]">
                  1-tap restore in 0 seconds
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveLook}
                  className="px-3 py-1.5 rounded-xl border border-[#C59B27]/55 bg-[#FBF7F0] hover:bg-[#F3EBE0] text-[11px] font-medium text-[#1E1614] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#7A1620]" />
                  <span>Save Current Look</span>
                </button>

                <button
                  type="button"
                  disabled={savedLooks.length < 2}
                  onClick={() => setCompareModalOpen(true)}
                  title={
                    savedLooks.length < 2
                      ? 'Save at least 2 looks to compare side-by-side'
                      : 'Compare 2 saved looks side-by-side'
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#7A1620] hover:bg-[#5F1018] disabled:opacity-45 text-[#FBF7F0] text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <Columns2 className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>Compare 2 Looks</span>
                </button>
              </div>
            </div>

            {savedLooks.length === 0 ? (
              <p className="text-xs text-[#5C4F47] py-2">
                Click <strong>Save Look</strong> above to snapshot concepts as
                you customize — then tap any thumbnail to jump back instantly or
                compare 2 looks side-by-side.
              </p>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {savedLooks.map((look) => {
                  const presetMeta = getPresetMetaById(look.state.preset);
                  const flowerSwatch = getFlowerThemeById(look.state.flowerTheme);
                  const accentSwatch = getAccentSwatchById(look.state.accentColor);
                  return (
                    <div
                      key={look.id}
                      className="group relative w-44 shrink-0 rounded-xl border border-[#C59B27]/45 bg-[#FBF7F0] hover:border-[#7A1620] overflow-hidden transition-all shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() => handleRestoreSavedLook(look)}
                        className="w-full text-left cursor-pointer"
                      >
                        <div className="relative aspect-video bg-[#091022]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={look.thumbnailDataUrl}
                            alt={look.label}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-[#1E1614]/82 text-[9px] font-semibold text-[#FBF7F0] border border-[#C59B27]/45">
                            {look.label}
                          </span>
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-[#1E1614]/75 text-[9px] uppercase text-[#C59B27]">
                            {look.state.lightingMode}
                          </span>
                        </div>

                        <div className="p-2.5 space-y-1">
                          <p className="text-xs font-serif font-semibold text-[#1E1614] truncate">
                            {presetMeta.name}
                          </p>
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              <span
                                className="w-3 h-3 rounded-full border border-[#1E1614]/20"
                                style={{ backgroundColor: look.state.drapeColor }}
                                title="Drapes"
                              />
                              <span
                                className="w-3 h-3 rounded-full border border-[#1E1614]/20"
                                style={{
                                  backgroundColor: flowerSwatch.primaryHex,
                                }}
                                title="Flowers"
                              />
                              <span
                                className="w-3 h-3 rounded-full border border-[#1E1614]/20"
                                style={{ backgroundColor: accentSwatch.hex }}
                                title="Carpet & Sofa"
                              />
                            </div>
                            <span className="text-[10px] text-[#5C4F47]">
                              {look.savedAt}
                            </span>
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSavedLook(look.id)}
                        aria-label={`Delete ${look.label}`}
                        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#1E1614]/85 hover:bg-[#9E1B24] text-[#FBF7F0] flex items-center justify-center transition-opacity cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right / Bottom: Sleek Scrollable Customization Panel */}
        {(!isFullscreen || showControlsInFullscreen) && (
          <aside
            aria-label="Decor Customization Controls"
            className={
              isFullscreen
                ? 'w-full lg:w-[375px] xl:w-[400px] h-[44vh] lg:h-full bg-[#FBF7F0] border-t lg:border-t-0 lg:border-l border-[#C59B27]/45 overflow-y-auto p-5 space-y-6 shrink-0'
                : 'lg:col-span-5 xl:col-span-4 bg-[#FFFDF9] border border-[#C59B27]/45 rounded-2xl p-5 space-y-6 lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto shadow-[0_14px_38px_-28px_rgba(30,22,20,0.3)]'
            }
          >
            {/* 1. Preset Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold">
                  1. Scenography Preset
                </h2>
                <span className="text-[10px] text-[#5C4F47]">4 Templates</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
                {DECOR_PRESETS.map((preset) => {
                  const selected = studioState.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#F3EBE0] border-[#7A1620] shadow-[0_8px_24px_-16px_rgba(122,22,32,0.45)]'
                          : 'bg-[#FBF7F0]/75 border-[#C59B27]/35 hover:border-[#C59B27]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-base font-medium text-[#1E1614]">
                          {preset.name}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9px] uppercase tracking-[0.1em] font-medium shrink-0 ${
                            selected
                              ? 'bg-[#7A1620] text-[#FBF7F0]'
                              : 'bg-[#FFFDF9] border border-[#C59B27]/40 text-[#5C4F47]'
                          }`}
                        >
                          {preset.tag}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5C4F47] mt-1 leading-relaxed">
                        {preset.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Lighting / Ambiance Mode */}
            <div className="space-y-3 pt-4 border-t border-[#C59B27]/25">
              <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold">
                2. Lighting &amp; Ambiance
              </h2>
              <div className="grid grid-cols-3 gap-2">
                {LIGHTING_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = studioState.lightingMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        commitStateChange((prev) => ({
                          ...prev,
                          lightingMode: opt.id,
                        }))
                      }
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center gap-1 ${
                        active
                          ? 'bg-[#7A1620] border-[#7A1620] text-[#FBF7F0] shadow-sm'
                          : 'bg-[#FBF7F0] border-[#C59B27]/40 text-[#1E1614] hover:border-[#7A1620]/60'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 ${
                          active ? 'text-[#C59B27]' : 'text-[#7A1620]'
                        }`}
                      />
                      <span className="text-xs font-medium">{opt.label}</span>
                      <span
                        className={`text-[9px] ${
                          active ? 'text-[#FBF7F0]/80' : 'text-[#5C4F47]'
                        }`}
                      >
                        {opt.sublabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Drapes Color Swatches */}
            <div className="space-y-3 pt-4 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>3. Drapes Fabric</span>
                </h2>
                <span className="text-[11px] font-medium text-[#1E1614]">
                  {DRAPE_COLOR_SWATCHES.find(
                    (s) => s.hex === studioState.drapeColor
                  )?.name ?? 'Custom'}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {DRAPE_COLOR_SWATCHES.map((swatch) => {
                  const active = studioState.drapeColor === swatch.hex;
                  const isLight =
                    swatch.hex === '#F6EFE2' ||
                    swatch.hex === '#F4B89A' ||
                    swatch.hex === '#E8A7B4';
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      onClick={() =>
                        commitStateChange((prev) => ({
                          ...prev,
                          drapeColor: swatch.hex,
                        }))
                      }
                      title={swatch.name}
                      aria-label={`Drapes color: ${swatch.name}`}
                      className={`group flex flex-col items-center gap-1.5 p-1.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F3EBE0] border-[#7A1620]'
                          : 'bg-transparent border-transparent hover:border-[#C59B27]/50'
                      }`}
                    >
                      <span
                        className="w-8 h-8 rounded-full border border-[#1E1614]/20 flex items-center justify-center shadow-inner transition-transform group-hover:scale-105"
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {active && (
                          <Check
                            className={`w-3.5 h-3.5 ${
                              isLight ? 'text-[#7A1620]' : 'text-[#FBF7F0]'
                            }`}
                          />
                        )}
                      </span>
                      <span className="text-[10px] text-[#5C4F47] leading-tight text-center line-clamp-1">
                        {swatch.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Flowers Theme Swatches */}
            <div className="space-y-3 pt-4 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
                  <Flower2 className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>4. Floral Theme</span>
                </h2>
              </div>

              <div className="space-y-2">
                {FLOWER_THEME_SWATCHES.map((theme) => {
                  const active = studioState.flowerTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        commitStateChange((prev) => ({
                          ...prev,
                          flowerTheme: theme.id,
                        }))
                      }
                      className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F3EBE0] border-[#7A1620]'
                          : 'bg-[#FBF7F0]/75 border-[#C59B27]/35 hover:border-[#C59B27]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex -space-x-1.5 shrink-0">
                          <span
                            className="w-5 h-5 rounded-full border border-[#1E1614]/20"
                            style={{ backgroundColor: theme.primaryHex }}
                          />
                          <span
                            className="w-5 h-5 rounded-full border border-[#1E1614]/20"
                            style={{ backgroundColor: theme.secondaryHex }}
                          />
                        </span>
                        <span className="text-xs font-medium text-[#1E1614] truncate">
                          {theme.name}
                        </span>
                      </div>
                      {active && (
                        <Check className="w-4 h-4 text-[#7A1620] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Carpet & Sofa Accent Color */}
            <div className="space-y-3 pt-4 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold">
                  5. Carpet &amp; Sofa Velvet
                </h2>
                <span className="text-[11px] font-medium text-[#1E1614]">
                  {
                    ACCENT_COLOR_SWATCHES.find(
                      (a) => a.id === studioState.accentColor
                    )?.name
                  }
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {ACCENT_COLOR_SWATCHES.map((accent) => {
                  const active = studioState.accentColor === accent.id;
                  const isLight = accent.id === 'ivory';
                  return (
                    <button
                      key={accent.id}
                      type="button"
                      onClick={() =>
                        commitStateChange((prev) => ({
                          ...prev,
                          accentColor: accent.id,
                        }))
                      }
                      title={accent.name}
                      aria-label={`Carpet & Sofa color: ${accent.name}`}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F3EBE0] border-[#7A1620]'
                          : 'bg-transparent border-transparent hover:border-[#C59B27]/50'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-[#1E1614]/25 flex items-center justify-center"
                        style={{ backgroundColor: accent.hex }}
                      >
                        {active && (
                          <Check
                            className={`w-3.5 h-3.5 ${
                              isLight ? 'text-[#7A1620]' : 'text-[#FBF7F0]'
                            }`}
                          />
                        )}
                      </span>
                      <span className="text-[9px] text-[#5C4F47] text-center leading-tight line-clamp-1">
                        {accent.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. Modular Elements Drawer */}
            <div className="space-y-3.5 pt-4 border-t border-[#C59B27]/25">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] uppercase tracking-[0.16em] text-[#7A1620] font-semibold inline-flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[#C59B27]" />
                  <span>6. Modular Decor Elements</span>
                </h2>
              </div>

              <div className="space-y-3">
                {/* Crystal Chandeliers (ON/OFF + Scale) */}
                <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="toggle-chandeliers"
                      className="text-xs font-medium text-[#1E1614] cursor-pointer"
                    >
                      Crystal Chandeliers
                    </label>
                    <input
                      id="toggle-chandeliers"
                      type="checkbox"
                      role="switch"
                      checked={studioState.elements.chandeliers.enabled}
                      onChange={(e) =>
                        commitStateChange((prev) => ({
                          ...prev,
                          elements: {
                            ...prev.elements,
                            chandeliers: {
                              ...prev.elements.chandeliers,
                              enabled: e.target.checked,
                            },
                          },
                        }))
                      }
                      className="twd-switch-input"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#5C4F47]">
                      <label htmlFor="scale-chandeliers">Chandelier Scale</label>
                      <span className="font-medium text-[#7A1620] tabular-nums">
                        {studioState.elements.chandeliers.scale.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      id="scale-chandeliers"
                      type="range"
                      min={0.75}
                      max={1.35}
                      step={0.05}
                      disabled={!studioState.elements.chandeliers.enabled}
                      value={studioState.elements.chandeliers.scale}
                      aria-valuetext={`${studioState.elements.chandeliers.scale.toFixed(2)} times size`}
                      onChange={(e) => {
                        const nextScale = parseFloat(e.target.value);
                        commitStateChange(
                          (prev) => ({
                            ...prev,
                            elements: {
                              ...prev.elements,
                              chandeliers: {
                                ...prev.elements.chandeliers,
                                scale: nextScale,
                              },
                            },
                          }),
                          { coalesceSlider: true }
                        );
                      }}
                      style={
                        {
                          '--slider-progress': `${chandelierPct}%`,
                        } as React.CSSProperties
                      }
                      className="twd-range-slider"
                    />
                  </div>
                </div>

                {/* Floral Urns & Arrangements (ON/OFF + Scale) */}
                <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <label
                      htmlFor="toggle-floral-urns"
                      className="text-xs font-medium text-[#1E1614] cursor-pointer"
                    >
                      Floral Urns &amp; Arrangements
                    </label>
                    <input
                      id="toggle-floral-urns"
                      type="checkbox"
                      role="switch"
                      checked={studioState.elements.floralUrns.enabled}
                      onChange={(e) =>
                        commitStateChange((prev) => ({
                          ...prev,
                          elements: {
                            ...prev.elements,
                            floralUrns: {
                              ...prev.elements.floralUrns,
                              enabled: e.target.checked,
                            },
                          },
                        }))
                      }
                      className="twd-switch-input"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#5C4F47]">
                      <label htmlFor="scale-floral-urns">Urn Scale</label>
                      <span className="font-medium text-[#7A1620] tabular-nums">
                        {studioState.elements.floralUrns.scale.toFixed(2)}x
                      </span>
                    </div>
                    <input
                      id="scale-floral-urns"
                      type="range"
                      min={0.75}
                      max={1.35}
                      step={0.05}
                      disabled={!studioState.elements.floralUrns.enabled}
                      value={studioState.elements.floralUrns.scale}
                      aria-valuetext={`${studioState.elements.floralUrns.scale.toFixed(2)} times size`}
                      onChange={(e) => {
                        const nextScale = parseFloat(e.target.value);
                        commitStateChange(
                          (prev) => ({
                            ...prev,
                            elements: {
                              ...prev.elements,
                              floralUrns: {
                                ...prev.elements.floralUrns,
                                scale: nextScale,
                              },
                            },
                          }),
                          { coalesceSlider: true }
                        );
                      }}
                      style={
                        {
                          '--slider-progress': `${urnPct}%`,
                        } as React.CSSProperties
                      }
                      className="twd-range-slider"
                    />
                  </div>
                </div>

                {/* Simple ON/OFF Toggles */}
                <div className="p-3.5 rounded-xl bg-[#FBF7F0] border border-[#C59B27]/35 divide-y divide-[#C59B27]/20">
                  <div className="pb-2.5 flex items-center justify-between gap-3">
                    <label
                      htmlFor="toggle-floor-candles"
                      className="text-xs font-medium text-[#1E1614] cursor-pointer"
                    >
                      Warm Floor Candles
                    </label>
                    <input
                      id="toggle-floor-candles"
                      type="checkbox"
                      role="switch"
                      checked={studioState.elements.floorCandles.enabled}
                      onChange={(e) =>
                        commitStateChange((prev) => ({
                          ...prev,
                          elements: {
                            ...prev.elements,
                            floorCandles: { enabled: e.target.checked },
                          },
                        }))
                      }
                      className="twd-switch-input"
                    />
                  </div>

                  <div className="py-2.5 flex items-center justify-between gap-3">
                    <label
                      htmlFor="toggle-fairy-lights"
                      className="text-xs font-medium text-[#1E1614] cursor-pointer"
                    >
                      Fairy Light Curtain / Backdrop
                    </label>
                    <input
                      id="toggle-fairy-lights"
                      type="checkbox"
                      role="switch"
                      checked={studioState.elements.fairyLights.enabled}
                      onChange={(e) =>
                        commitStateChange((prev) => ({
                          ...prev,
                          elements: {
                            ...prev.elements,
                            fairyLights: { enabled: e.target.checked },
                          },
                        }))
                      }
                      className="twd-switch-input"
                    />
                  </div>

                  <div className="pt-2.5 flex items-center justify-between gap-3">
                    <label
                      htmlFor="toggle-walkway-carpet"
                      className="text-xs font-medium text-[#1E1614] cursor-pointer"
                    >
                      Grand Walkway Carpet
                    </label>
                    <input
                      id="toggle-walkway-carpet"
                      type="checkbox"
                      role="switch"
                      checked={studioState.elements.walkwayCarpet.enabled}
                      onChange={(e) =>
                        commitStateChange((prev) => ({
                          ...prev,
                          elements: {
                            ...prev.elements,
                            walkwayCarpet: { enabled: e.target.checked },
                          },
                        }))
                      }
                      className="twd-switch-input"
                    />
                  </div>
                </div>
              </div>
            </div>
          </aside>
        )}

        {/* Compare 2 Saved Looks Modal */}
        <DecorCompareModal
          open={compareModalOpen}
          looks={savedLooks}
          onClose={() => setCompareModalOpen(false)}
          onRestoreLook={handleRestoreSavedLook}
        />

        {/* 1-Click Push to Client Portal Modal */}
        <PushToClientModal
          open={pushModalOpen}
          studioState={studioState}
          cardPreview={pushCardPreview}
          onClose={() => setPushModalOpen(false)}
          onNotify={onNotify}
        />
      </div>
    </section>
  );
}
