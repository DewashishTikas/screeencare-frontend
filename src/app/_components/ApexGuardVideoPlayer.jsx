'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence } from 'motion/react'
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Volume1,
  VolumeX,
  Maximize,
  Minimize,
  PictureInPicture2,
  Settings,
  Captions,
  Loader2,
  AlertCircle,
  Check,
} from 'lucide-react'

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2]

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const hrs = Math.floor(seconds / 3600)
  const mins = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)
  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function ApexGuardVideoPlayer({
  src,
  poster = '',
  title = 'ApexGuard',
  subtitles = [],
  storageKey = 'apexguard_video_position',
  className = '',
}) {
  const containerRef = useRef(null)
  const videoRef = useRef(null)
  const progressBarRef = useRef(null)
  const hideTimerRef = useRef(null)
  const lastSavedTimeRef = useRef(0)

  const [isPlaying, setIsPlaying] = useState(false)
  const [hasEnded, setHasEnded] = useState(false)
  const [isBuffering, setIsBuffering] = useState(false)
  const [hasError, setHasError] = useState(false)

  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [bufferedPct, setBufferedPct] = useState(0)

  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [playbackRate, setPlaybackRate] = useState(1)

  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isPipSupported, setIsPipSupported] = useState(false)
  const [isPipActive, setIsPipActive] = useState(false)

  const [showControls, setShowControls] = useState(true)
  const [showSettings, setShowSettings] = useState(false)
  const [activeCaptionIdx, setActiveCaptionIdx] = useState(-1) // -1 = Off

  const [isDraggingSeek, setIsDraggingSeek] = useState(false)
  const [hoverTime, setHoverTime] = useState(null)
  const [hoverPct, setHoverPct] = useState(0)

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
  }, [])

  const scheduleHideControls = useCallback(() => {
    clearHideTimer()
    if (!isPlaying || showSettings || isDraggingSeek) return
    hideTimerRef.current = setTimeout(() => {
      setShowControls(false)
    }, 2500)
  }, [clearHideTimer, isPlaying, showSettings, isDraggingSeek])

  const revealControls = useCallback(() => {
    setShowControls(true)
    scheduleHideControls()
  }, [scheduleHideControls])

  useEffect(() => {
    const t = setTimeout(() => {
      setIsPipSupported(
        typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled)
      )
    }, 0)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return
    const onEnterPip = () => setIsPipActive(true)
    const onLeavePip = () => setIsPipActive(false)
    vid.addEventListener('enterpictureinpicture', onEnterPip)
    vid.addEventListener('leavepictureinpicture', onLeavePip)
    return () => {
      vid.removeEventListener('enterpictureinpicture', onEnterPip)
      vid.removeEventListener('leavepictureinpicture', onLeavePip)
    }
  }, [])

  useEffect(() => {
    if (isPlaying && !showSettings && !isDraggingSeek) {
      scheduleHideControls()
    } else {
      clearHideTimer()
      const t = setTimeout(() => setShowControls(true), 0)
      return () => clearTimeout(t)
    }
    return clearHideTimer
  }, [isPlaying, showSettings, isDraggingSeek, scheduleHideControls, clearHideTimer])

  const togglePlay = useCallback(() => {
    const vid = videoRef.current
    if (!vid || hasError) return
    if (vid.ended) {
      vid.currentTime = 0
      setHasEnded(false)
      vid.play().catch(() => {})
      return
    }
    if (vid.paused) {
      vid.play().catch(() => {})
    } else {
      vid.pause()
    }
    revealControls()
  }, [hasError, revealControls])

  const toggleMute = useCallback(() => {
    const vid = videoRef.current
    if (!vid) return
    const nextMuted = !vid.muted
    vid.muted = nextMuted
    setIsMuted(nextMuted)
    revealControls()
  }, [revealControls])

  const adjustVolume = useCallback(
    (nextVal) => {
      const vid = videoRef.current
      if (!vid) return
      const clamped = Math.min(1, Math.max(0, nextVal))
      vid.volume = clamped
      vid.muted = clamped === 0
      setVolume(clamped)
      setIsMuted(clamped === 0)
      revealControls()
    },
    [revealControls]
  )

  const seekBy = useCallback(
    (deltaSec) => {
      const vid = videoRef.current
      if (!vid || !duration) return
      const next = Math.min(duration, Math.max(0, vid.currentTime + deltaSec))
      vid.currentTime = next
      setCurrentTime(next)
      if (hasEnded && next < duration) setHasEnded(false)
      revealControls()
    },
    [duration, hasEnded, revealControls]
  )

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
    revealControls()
  }, [revealControls])

  const togglePip = useCallback(async () => {
    const vid = videoRef.current
    if (!vid || !isPipSupported) return
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture()
      } else {
        await vid.requestPictureInPicture()
      }
    } catch {
      // Ignore PiP errors if browser blocks uninitiated request
    }
    revealControls()
  }, [isPipSupported, revealControls])

  const selectCaptionTrack = useCallback(
    (index) => {
      const vid = videoRef.current
      if (!vid || !vid.textTracks) return
      for (let i = 0; i < vid.textTracks.length; i++) {
        vid.textTracks[i].mode = i === index ? 'showing' : 'disabled'
      }
      setActiveCaptionIdx(index)
      revealControls()
    },
    [revealControls]
  )

  const changePlaybackSpeed = useCallback(
    (speed) => {
      if (videoRef.current) {
        videoRef.current.playbackRate = speed
      }
      setPlaybackRate(speed)
      revealControls()
    },
    [revealControls]
  )

  // Draggable seek bar handlers
  const seekToClientX = useCallback(
    (clientX) => {
      const bar = progressBarRef.current
      const vid = videoRef.current
      if (!bar || !vid || !duration) return
      const rect = bar.getBoundingClientRect()
      const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
      const targetTime = pct * duration
      vid.currentTime = targetTime
      setCurrentTime(targetTime)
      if (hasEnded && targetTime < duration) setHasEnded(false)
    },
    [duration, hasEnded]
  )

  useEffect(() => {
    if (!isDraggingSeek) return
    const handlePointerMove = (e) => seekToClientX(e.clientX)
    const handlePointerUp = () => {
      setIsDraggingSeek(false)
      scheduleHideControls()
    }
    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('pointerup', handlePointerUp)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('pointerup', handlePointerUp)
    }
  }, [isDraggingSeek, seekToClientX, scheduleHideControls])

  // Keyboard shortcuts
  const handleKeyDown = (e) => {
    const tag = e.target?.tagName?.toLowerCase()
    if (tag === 'input' || tag === 'textarea') return

    switch (e.key.toLowerCase()) {
      case ' ':
      case 'k':
        e.preventDefault()
        togglePlay()
        break
      case 'arrowleft':
      case 'j':
        e.preventDefault()
        seekBy(-5)
        break
      case 'arrowright':
      case 'l':
        e.preventDefault()
        seekBy(5)
        break
      case 'arrowup':
        e.preventDefault()
        adjustVolume(volume + 0.1)
        break
      case 'arrowdown':
        e.preventDefault()
        adjustVolume(volume - 0.1)
        break
      case 'm':
        e.preventDefault()
        toggleMute()
        break
      case 'f':
        e.preventDefault()
        toggleFullscreen()
        break
      case 'p':
        e.preventDefault()
        togglePip()
        break
      case 'c':
        if (subtitles.length > 0) {
          e.preventDefault()
          selectCaptionTrack(activeCaptionIdx === -1 ? 0 : -1)
        }
        break
      case 'escape':
        if (showSettings) {
          setShowSettings(false)
        }
        break
      default:
        break
    }
  }

  const handleLoadedMetadata = (e) => {
    const vid = e.currentTarget
    const dur = vid.duration || 0
    setDuration(dur)
    try {
      const saved = Number(sessionStorage.getItem(storageKey))
      if (Number.isFinite(saved) && saved > 0 && saved < dur - 1) {
        vid.currentTime = saved
        setCurrentTime(saved)
      }
    } catch {}
  }

  const handleTimeUpdate = (e) => {
    const vid = e.currentTarget
    const t = vid.currentTime || 0
    setCurrentTime(t)
    if (vid.buffered && vid.buffered.length > 0 && vid.duration > 0) {
      const end = vid.buffered.end(vid.buffered.length - 1)
      setBufferedPct(Math.min(100, (end / vid.duration) * 100))
    }
    if (Math.abs(t - lastSavedTimeRef.current) >= 1) {
      lastSavedTimeRef.current = t
      try {
        sessionStorage.setItem(storageKey, String(t))
      } catch {}
    }
  }

  const handleRetry = () => {
    setHasError(false)
    setIsBuffering(true)
    const vid = videoRef.current
    if (vid) {
      vid.load()
      vid.play().catch(() => setIsBuffering(false))
    }
  }

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="region"
      aria-label={`${title} video player`}
      onKeyDown={handleKeyDown}
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      onMouseLeave={() => {
        if (isPlaying && !showSettings && !isDraggingSeek) {
          setShowControls(false)
        }
      }}
      className={`relative aspect-video w-full rounded-2xl overflow-hidden bg-[#0c0d10] border border-white/10 shadow-[0_28px_80px_rgba(0,0,0,0.55)] select-none outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${className}`}
    >
      {!hasError ? (
        <>
          <video
            ref={videoRef}
            src={src}
            playsInline
            preload="metadata"
            onClick={() => {
              if (showSettings) {
                setShowSettings(false)
                return
              }
              togglePlay()
            }}
            onDoubleClick={toggleFullscreen}
            onPlay={() => {
              setIsPlaying(true)
              setHasEnded(false)
              setIsBuffering(false)
            }}
            onPause={() => {
              setIsPlaying(false)
              setShowControls(true)
            }}
            onEnded={() => {
              setIsPlaying(false)
              setHasEnded(true)
              setShowControls(true)
              try {
                sessionStorage.removeItem(storageKey)
              } catch {}
            }}
            onWaiting={() => setIsBuffering(true)}
            onSeeking={() => setIsBuffering(true)}
            onSeeked={() => setIsBuffering(false)}
            onCanPlay={() => setIsBuffering(false)}
            onPlaying={() => setIsBuffering(false)}
            onLoadedMetadata={handleLoadedMetadata}
            onTimeUpdate={handleTimeUpdate}
            onError={() => {
              setIsBuffering(false)
              setHasError(true)
            }}
            className="w-full h-full object-contain bg-[#0c0d10] cursor-pointer"
          >
            {subtitles.map((track, idx) => (
              <track
                key={track.src || idx}
                kind="subtitles"
                src={track.src}
                srcLang={track.srclang || 'en'}
                label={track.label || 'English'}
              />
            ))}
            Your browser does not support HTML5 video playback.
          </video>

          {poster && !isPlaying && currentTime === 0 && !hasEnded && (
            <Image
              src={poster}
              alt={title}
              fill
              sizes="(max-width: 768px) 100vw, 560px"
              quality={70}
              className="object-contain bg-[#0c0d10] pointer-events-none"
            />
          )}

          {/* Subtle Top Ambient Title Pill (fades with controls) */}
          <AnimatePresence>
            {(showControls || !isPlaying) && title && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-none absolute top-0 inset-x-0 p-4 sm:p-5 bg-gradient-to-b from-black/70 via-black/25 to-transparent flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-200" />
                  <span className="text-xs sm:text-sm font-medium tracking-wide text-zinc-100/90">
                    {title}
                  </span>
                </div>
                <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                  ApexGuard
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Buffering Spinner */}
          <AnimatePresence>
            {isBuffering && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25"
              >
                <div className="w-14 h-14 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center text-zinc-100">
                  <Loader2 className="w-7 h-7 animate-spin" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Center Play / Replay Button */}
          <AnimatePresence>
            {(!isPlaying || hasEnded) && !isBuffering && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={togglePlay}
                aria-label={hasEnded ? 'Replay video' : 'Play video'}
                className="absolute inset-0 m-auto w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-zinc-900/75 hover:bg-zinc-800/90 text-white backdrop-blur-xl border border-white/25 shadow-[0_12px_40px_rgba(0,0,0,0.65)] flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
              >
                {hasEnded ? (
                  <RotateCcw className="w-7 h-7 sm:w-8 sm:h-8 text-zinc-100" />
                ) : (
                  <Play className="w-7 h-7 sm:w-8 sm:h-8 text-zinc-100 fill-zinc-100 ml-1" />
                )}
              </motion.button>
            )}
          </AnimatePresence>

          {/* Settings Popover */}
          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-20 right-3 sm:right-5 z-30 w-56 rounded-xl bg-[#111318]/92 backdrop-blur-xl border border-white/15 shadow-2xl p-3 text-zinc-100 space-y-3"
              >
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 px-1.5 mb-1.5">
                    Playback Speed
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {PLAYBACK_SPEEDS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => changePlaybackSpeed(sp)}
                        className={`py-1.5 rounded-lg text-xs font-medium border-none cursor-pointer transition-colors ${
                          playbackRate === sp
                            ? 'bg-zinc-100 text-zinc-950 font-semibold'
                            : 'bg-white/5 text-zinc-300 hover:bg-white/15'
                        }`}
                      >
                        {sp}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="border-t border-white/10 pt-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-widest text-zinc-400 px-1.5 mb-1.5">
                    Subtitles / Captions
                  </div>
                  {subtitles.length === 0 ? (
                    <p className="text-[11px] text-zinc-500 px-1.5 m-0">
                      No captions available
                    </p>
                  ) : (
                    <div className="space-y-1">
                      <button
                        type="button"
                        onClick={() => selectCaptionTrack(-1)}
                        className="w-full px-2 py-1.5 rounded-lg text-xs text-left flex items-center justify-between bg-transparent hover:bg-white/10 text-zinc-200 border-none cursor-pointer"
                      >
                        <span>Off</span>
                        {activeCaptionIdx === -1 && <Check className="w-3.5 h-3.5 text-zinc-100" />}
                      </button>
                      {subtitles.map((track, idx) => (
                        <button
                          key={track.src || idx}
                          type="button"
                          onClick={() => selectCaptionTrack(idx)}
                          className="w-full px-2 py-1.5 rounded-lg text-xs text-left flex items-center justify-between bg-transparent hover:bg-white/10 text-zinc-200 border-none cursor-pointer"
                        >
                          <span>{track.label || `Track ${idx + 1}`}</span>
                          {activeCaptionIdx === idx && <Check className="w-3.5 h-3.5 text-zinc-100" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Gradient + Glassmorphic Control Bar */}
          <AnimatePresence>
            {(showControls || !isPlaying || showSettings) && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 12 }}
                transition={{ duration: 0.22 }}
                onClick={(e) => e.stopPropagation()}
                className="absolute inset-x-0 bottom-0 pt-10 pb-3 px-3 sm:px-5 bg-gradient-to-t from-black/90 via-black/55 to-transparent"
              >
                <div className="rounded-xl bg-black/55 backdrop-blur-xl border border-white/10 px-3 sm:px-4 py-2.5 space-y-2">
                  {/* Seekable / Draggable Progress Bar */}
                  <div
                    ref={progressBarRef}
                    role="slider"
                    tabIndex={0}
                    aria-label="Seek video progress"
                    aria-valuemin={0}
                    aria-valuemax={Math.round(duration)}
                    aria-valuenow={Math.round(currentTime)}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      setIsDraggingSeek(true)
                      seekToClientX(e.clientX)
                    }}
                    onMouseMove={(e) => {
                      if (!progressBarRef.current || !duration) return
                      const rect = progressBarRef.current.getBoundingClientRect()
                      const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
                      setHoverPct(pct * 100)
                      setHoverTime(pct * duration)
                    }}
                    onMouseLeave={() => setHoverTime(null)}
                    className="relative h-2 flex items-center cursor-pointer group/seek touch-none"
                  >
                    {/* Hover Time Preview */}
                    {hoverTime !== null && (
                      <div
                        className="pointer-events-none absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-zinc-900/95 border border-white/15 text-[10px] font-mono text-zinc-100 shadow-md"
                        style={{ left: `${hoverPct}%` }}
                      >
                        {formatTime(hoverTime)}
                      </div>
                    )}

                    <div className="relative h-1 group-hover/seek:h-1.5 w-full rounded-full bg-white/20 overflow-hidden transition-all">
                      {/* Buffered Track */}
                      <div
                        className="absolute inset-y-0 left-0 bg-white/25"
                        style={{ width: `${bufferedPct}%` }}
                      />
                      {/* Played Track (Metallic Silver/White) */}
                      <div
                        className="relative h-full bg-gradient-to-r from-zinc-200 via-white to-zinc-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>

                    {/* Draggable Thumb */}
                    <div
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.6)] transition-transform ${
                        isDraggingSeek ? 'scale-110' : 'scale-0 group-hover/seek:scale-100'
                      }`}
                      style={{ left: `${progressPct}%` }}
                    />
                  </div>

                  {/* Buttons & Timestamps Row */}
                  <div className="flex items-center justify-between gap-2 text-zinc-100">
                    {/* Left Controls */}
                    <div className="flex items-center gap-1.5 sm:gap-2.5">
                      <button
                        type="button"
                        onClick={togglePlay}
                        aria-label={hasEnded ? 'Replay' : isPlaying ? 'Pause' : 'Play'}
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-100 flex items-center justify-center border-none cursor-pointer transition-colors"
                      >
                        {hasEnded ? (
                          <RotateCcw className="w-4 h-4" />
                        ) : isPlaying ? (
                          <Pause className="w-4 h-4 fill-current" />
                        ) : (
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        )}
                      </button>

                      {/* Volume Controls */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
                          className="w-8 h-8 rounded-lg bg-transparent hover:bg-white/15 text-zinc-200 flex items-center justify-center border-none cursor-pointer transition-colors"
                        >
                          {isMuted || volume === 0 ? (
                            <VolumeX className="w-4 h-4" />
                          ) : volume < 0.5 ? (
                            <Volume1 className="w-4 h-4" />
                          ) : (
                            <Volume2 className="w-4 h-4" />
                          )}
                        </button>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={isMuted ? 0 : volume}
                          onChange={(e) => adjustVolume(Number(e.target.value))}
                          aria-label="Volume"
                          className="hidden sm:block w-16 h-1 accent-zinc-100 cursor-pointer"
                        />
                      </div>

                      {/* Timestamp */}
                      <span className="font-mono text-[11px] sm:text-xs text-zinc-300 tabular-nums pl-1">
                        {formatTime(currentTime)} <span className="text-zinc-500">/</span>{' '}
                        <span className="text-zinc-400">{formatTime(duration)}</span>
                      </span>
                    </div>

                    {/* Right Controls */}
                    <div className="flex items-center gap-1 sm:gap-1.5">
                      {subtitles.length > 0 && (
                        <button
                          type="button"
                          onClick={() => selectCaptionTrack(activeCaptionIdx === -1 ? 0 : -1)}
                          aria-label="Toggle captions"
                          className={`w-8 h-8 rounded-lg flex items-center justify-center border-none cursor-pointer transition-colors ${
                            activeCaptionIdx !== -1
                              ? 'bg-white text-zinc-950'
                              : 'bg-transparent hover:bg-white/15 text-zinc-200'
                          }`}
                        >
                          <Captions className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowSettings((prev) => !prev)}
                        aria-label="Video settings"
                        aria-expanded={showSettings}
                        className={`h-8 px-2 rounded-lg flex items-center gap-1 border-none cursor-pointer transition-colors text-xs font-mono ${
                          showSettings
                            ? 'bg-white text-zinc-950'
                            : 'bg-white/10 hover:bg-white/20 text-zinc-200'
                        }`}
                      >
                        <Settings className={`w-3.5 h-3.5 transition-transform ${showSettings ? 'rotate-45' : ''}`} />
                        <span className="hidden xs:inline">{playbackRate}x</span>
                      </button>

                      {isPipSupported && (
                        <button
                          type="button"
                          onClick={togglePip}
                          aria-label={isPipActive ? 'Exit Picture-in-Picture' : 'Picture-in-Picture'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center border-none cursor-pointer transition-colors ${
                            isPipActive
                              ? 'bg-white text-zinc-950'
                              : 'bg-white/10 hover:bg-white/20 text-zinc-200'
                          }`}
                        >
                          <PictureInPicture2 className="w-4 h-4" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-100 flex items-center justify-center border-none cursor-pointer transition-colors"
                      >
                        {isFullscreen ? (
                          <Minimize className="w-4 h-4" />
                        ) : (
                          <Maximize className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 bg-gradient-to-br from-[#0c0d10] via-[#15171e] to-[#0c0d10] text-zinc-100 space-y-3">
          <div className="w-12 h-12 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-zinc-200">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold m-0">Unable to load video</h3>
          <p className="text-xs sm:text-sm text-zinc-400 max-w-md m-0">
            Please check your connection or verify the video source is available.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="px-4 py-2 rounded-lg bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold border-none cursor-pointer transition-colors"
          >
            Retry Playback
          </button>
        </div>
      )}
    </div>
  )
}
