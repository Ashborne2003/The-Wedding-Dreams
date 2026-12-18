'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Film,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { useResponsiveVideoSrc } from '@/hooks/useResponsiveVideoSrc';
import { formatDurationSec } from '@/lib/mediaDB';

interface LuxuryVideoPlayerProps {
  src?: string;
  desktopSrc?: string;
  mobileSrc?: string;
  posterUrl?: string;
  title?: string;
  autoPlayOnMount?: boolean;
  defaultMuted?: boolean;
  loop?: boolean;
  objectFit?: 'cover' | 'contain';
  className?: string;
}

export function LuxuryVideoPlayer({
  src = '',
  desktopSrc,
  mobileSrc,
  posterUrl,
  title = 'Wedding Film',
  autoPlayOnMount = true,
  defaultMuted,
  loop = true,
  objectFit = 'cover',
  className = '',
}: LuxuryVideoPlayerProps) {
  const {
    effectiveSrc,
    isLoading,
  } = useResponsiveVideoSrc({
    desktopSrc: desktopSrc || src,
    mobileSrc,
    quality: 'good',
  });
  const { resolvedUrl: resolvedPoster } = useMediaUrl(posterUrl);
  const initialMuted = defaultMuted ?? autoPlayOnMount;

  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const [isPlaying, setIsPlaying] = useState(autoPlayOnMount);
  const [isMuted, setIsMuted] = useState(initialMuted);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoError, setVideoError] = useState(false);

  // Sync fullscreen state on Esc or native controls
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  // Trigger autoplay reliably when effectiveSrc mounts or changes, and release decoder on unmount
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl || !effectiveSrc) return;

    videoEl.muted = initialMuted;
    if (autoPlayOnMount) {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // If unmuted autoplay was blocked, retry muted so video always starts playing
          videoEl.muted = true;
          setIsMuted(true);
          videoEl.play().catch(() => {
            setIsPlaying(false);
          });
        });
      }
    }

    return () => {
      videoEl.pause();
    };
  }, [effectiveSrc, autoPlayOnMount, initialMuted]);

  const togglePlay = async (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const video = videoRef.current;
    if (!video || !effectiveSrc) return;
    if (video.paused || video.ended) {
      try {
        await video.play();
      } catch {
        video.muted = true;
        setIsMuted(true);
        await video.play().catch(() => undefined);
      }
    } else {
      video.pause();
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    const nextTime = Number(e.target.value);
    if (Number.isFinite(nextTime)) {
      video.currentTime = nextTime;
      setCurrentTime(nextTime);
    }
  };

  const toggleFullscreen = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen API restrictions inside sandboxed frames
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full bg-[#1E1614] overflow-hidden select-none group ${className}`}
    >
      {/* Direct Native Video Stream — poster strictly passed via native poster attribute */}
      {effectiveSrc && !videoError ? (
        <video
          ref={videoRef}
          key={effectiveSrc}
          src={effectiveSrc}
          poster={resolvedPoster || '/images/hero-destination-palace.jpg'}
          autoPlay={autoPlayOnMount}
          muted={isMuted}
          loop={loop}
          playsInline
          preload="metadata"
          onClick={(e) => void togglePlay(e)}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (Number.isFinite(v.duration)) {
              setDuration(v.duration);
            }
          }}
          onLoadedData={(e) => {
            if (autoPlayOnMount && e.currentTarget.paused) {
              e.currentTarget.muted = isMuted;
              e.currentTarget.play().catch(() => {});
            }
          }}
          onCanPlay={(e) => {
            setIsBuffering(false);
            if (autoPlayOnMount && e.currentTarget.paused) {
              e.currentTarget.muted = isMuted;
              e.currentTarget.play().catch(() => {});
            }
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlay={() => {
            setIsPlaying(true);
            setIsBuffering(false);
          }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            if (!loop) setIsPlaying(false);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onError={() => setVideoError(true)}
          className={`relative z-10 w-full h-full cursor-pointer ${
            objectFit === 'contain'
              ? 'object-contain object-center'
              : 'object-cover object-center'
          }`}
        />
      ) : (
        <div className="relative z-10 w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#FFFDF9]/90 bg-[#1E1614]/85">
          {isLoading ? (
            <>
              <Loader2 className="w-7 h-7 text-[#C59B27] animate-spin mb-2" />
              <p className="text-xs tracking-wide">
                Streaming film from cloud media vault...
              </p>
            </>
          ) : (
            <>
              <Film className="w-7 h-7 text-[#C59B27] mb-2" />
              <p className="font-serif text-xl text-[#FFFDF9]">{title}</p>
              <p className="text-xs text-[#FFFDF9]/75 mt-1">
                Video stream unavailable or still processing.
              </p>
            </>
          )}
        </div>
      )}

      {/* Center Play Overlay when Paused or Buffering */}
      {effectiveSrc && !videoError && (!isPlaying || isBuffering) && (
        <button
          type="button"
          onClick={(e) => void togglePlay(e)}
          aria-label={isPlaying ? 'Pause video' : 'Play video'}
          className="absolute inset-0 z-20 flex items-center justify-center bg-[#1E1614]/25 transition-colors hover:bg-[#1E1614]/35 cursor-pointer"
        >
          <span className="w-16 h-16 border border-[#F3DF99]/80 bg-[#FFFDF9]/92 text-[#9E1B24] flex items-center justify-center shadow-[0_12px_36px_-10px_rgba(30,22,20,0.6)] transition-transform duration-300 hover:scale-105">
            {isBuffering ? (
              <Loader2 className="w-6 h-6 animate-spin" />
            ) : (
              <Play className="w-6 h-6 fill-current ml-0.5" />
            )}
          </span>
        </button>
      )}

      {/* Luxury Control Bar (Play/Pause, Scrubber, Time, Mute/Unmute, Fullscreen) */}
      {effectiveSrc && !videoError && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-0 inset-x-0 z-30 bg-gradient-to-t from-[#1E1614]/90 via-[#1E1614]/65 to-transparent px-4 pt-8 pb-3.5 space-y-2"
        >
          {/* Timeline Scrubber */}
          <input
            type="range"
            aria-label="Seek video timeline"
            min={0}
            max={duration > 0 ? duration : 100}
            step={0.1}
            value={Math.min(currentTime, duration > 0 ? duration : 100)}
            onChange={handleSeek}
            className="w-full h-1.5 accent-[#C59B27] bg-[#FFFDF9]/30 cursor-pointer"
          />

          <div className="flex items-center justify-between gap-3 text-[#FFFDF9]">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={(e) => void togglePlay(e)}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className="w-8 h-8 border border-[#FFFDF9]/35 bg-[#FFFDF9]/15 hover:bg-[#9E1B24] hover:border-[#9E1B24] flex items-center justify-center transition-colors cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="w-3.5 h-3.5" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                className="w-8 h-8 border border-[#FFFDF9]/35 bg-[#FFFDF9]/15 hover:bg-[#9E1B24] hover:border-[#9E1B24] flex items-center justify-center transition-colors cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>

              <span className="text-[11px] text-[#FFFDF9]/90 tabular-nums">
                {formatDurationSec(currentTime)} / {formatDurationSec(duration)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-[11px] text-[#F3DF99] truncate max-w-[180px]">
                {title}
              </span>
              <button
                type="button"
                onClick={(e) => void toggleFullscreen(e)}
                aria-label={
                  isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
                }
                className="w-8 h-8 border border-[#FFFDF9]/35 bg-[#FFFDF9]/15 hover:bg-[#9E1B24] hover:border-[#9E1B24] flex items-center justify-center transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
