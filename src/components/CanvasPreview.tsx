import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { Film, Music, Pause, Play, RotateCcw, Subtitles } from 'lucide-react';
import { mediaCache } from '../engine/mediaCache';
import { getClipAtTime, getFormatDimensions, renderFrame } from '../engine/renderer';
import { formatTime, getClipEffectiveDuration, getProjectDuration, type ProjectData } from '../types';

export interface CanvasPreviewHandle {
  getCanvas: () => HTMLCanvasElement | null;
}

interface CanvasPreviewProps {
  project: ProjectData;
  currentTime: number;
  isPlaying: boolean;
  mediaVersion: number;
  onTimeChange: (t: number) => void;
  onTogglePlay: () => void;
  onStopAtEnd: () => void;
  onSelectClip?: (id: string) => void;
}

export const CanvasPreview = React.forwardRef<CanvasPreviewHandle, CanvasPreviewProps>(
  (
    { project, currentTime, isPlaying, mediaVersion, onTimeChange, onTogglePlay, onStopAtEnd, onSelectClip },
    ref
  ) => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const timeRef = useRef(currentTime);
    const projectRef = useRef(project);
    const activeVideoIdRef = useRef<string | null>(null);
    const musicAudioRef = useRef<HTMLAudioElement | null>(null);
    const voiceAudioRef = useRef<HTMLAudioElement | null>(null);

    timeRef.current = currentTime;
    projectRef.current = project;

    useImperativeHandle(ref, () => ({
      getCanvas: () => canvasRef.current,
    }));

    const totalDuration = getProjectDuration(project);
    const safeTotal = Math.max(0.1, totalDuration);
    const playheadPct = Math.min(100, Math.max(0, (currentTime / safeTotal) * 100));
    const { w, h } = getFormatDimensions(project.format, 540);

    // Sync canvas drawing when paused or when settings/time change
    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const current = getClipAtTime(project.clips, currentTime);
      if (!isPlaying && current && current.clip.kind === 'video') {
        const el = mediaCache.getClipElement(current.clip);
        if (el instanceof HTMLVideoElement) {
          const target = Math.min(el.duration || current.mediaTime, current.mediaTime);
          if (Math.abs(el.currentTime - target) > 0.08) {
            const onSeeked = () => {
              el.removeEventListener('seeked', onSeeked);
              renderFrame(ctx, w, h, projectRef.current, timeRef.current, getProjectDuration(projectRef.current));
            };
            el.addEventListener('seeked', onSeeked);
            try {
              el.currentTime = target;
            } catch {
              el.removeEventListener('seeked', onSeeked);
            }
          }
        }
      }

      renderFrame(ctx, w, h, project, currentTime, totalDuration);
    }, [project, currentTime, isPlaying, mediaVersion, w, h, totalDuration]);

    // Playback loop with video, music and recorded voice sync
    useEffect(() => {
      if (!isPlaying) {
        projectRef.current.clips.forEach((c) => {
          if (c.kind === 'video') {
            const el = mediaCache.getClipElement(c);
            if (el instanceof HTMLVideoElement) el.pause();
          }
        });
        musicAudioRef.current?.pause();
        voiceAudioRef.current?.pause();
        activeVideoIdRef.current = null;
        return;
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      const dur = getProjectDuration(projectRef.current);
      if (dur <= 0.05) {
        onStopAtEnd();
        return;
      }

      const musicUrl = projectRef.current.sound.musicMediaKey
        ? mediaCache.getAudioBlobUrl(projectRef.current.sound.musicMediaKey)
        : null;
      if (musicUrl) {
        if (!musicAudioRef.current || musicAudioRef.current.src !== musicUrl) {
          musicAudioRef.current = new Audio(musicUrl);
        }
        musicAudioRef.current.loop = true;
        musicAudioRef.current.volume = projectRef.current.sound.musicVolume;
        musicAudioRef.current.currentTime = timeRef.current % (musicAudioRef.current.duration || 999);
        musicAudioRef.current.play().catch(() => undefined);
      }

      const voiceUrl = projectRef.current.sound.voiceMediaKey
        ? mediaCache.getAudioBlobUrl(projectRef.current.sound.voiceMediaKey)
        : null;
      if (voiceUrl) {
        if (!voiceAudioRef.current || voiceAudioRef.current.src !== voiceUrl) {
          voiceAudioRef.current = new Audio(voiceUrl);
        }
        voiceAudioRef.current.volume = projectRef.current.sound.voiceVolume;
        if (timeRef.current < (voiceAudioRef.current.duration || 999)) {
          voiceAudioRef.current.currentTime = timeRef.current;
          voiceAudioRef.current.play().catch(() => undefined);
        }
      }

      let rafId = 0;
      let lastWall = performance.now();
      let playCursor = timeRef.current >= dur - 0.05 ? 0 : timeRef.current;

      const loop = (now: number) => {
        const dt = Math.min(0.1, (now - lastWall) / 1000);
        lastWall = now;
        playCursor += dt;

        const proj = projectRef.current;
        const projDur = getProjectDuration(proj);
        const current = getClipAtTime(proj.clips, playCursor);

        if (current && current.clip.kind === 'video') {
          const el = mediaCache.getClipElement(current.clip);
          if (el instanceof HTMLVideoElement) {
            if (activeVideoIdRef.current !== current.clip.id) {
              proj.clips.forEach((c) => {
                if (c.id !== current.clip.id && c.kind === 'video') {
                  const other = mediaCache.getClipElement(c);
                  if (other instanceof HTMLVideoElement) other.pause();
                }
              });
              activeVideoIdRef.current = current.clip.id;
              try {
                el.currentTime = current.mediaTime;
              } catch {
                // ignore
              }
              el.playbackRate = current.clip.speed || 1;
              el.volume = Math.max(0, Math.min(1, proj.sound.videoVolume * (current.clip.volume ?? 1)));
              el.play().catch(() => undefined);
            } else {
              el.volume = Math.max(0, Math.min(1, proj.sound.videoVolume * (current.clip.volume ?? 1)));
            }
          }
        } else {
          activeVideoIdRef.current = null;
        }

        if (musicAudioRef.current) {
          musicAudioRef.current.volume = proj.sound.musicVolume;
        }
        if (voiceAudioRef.current) {
          voiceAudioRef.current.volume = proj.sound.voiceVolume;
        }

        if (playCursor >= projDur) {
          renderFrame(ctx, w, h, proj, projDur, projDur);
          onTimeChange(projDur);
          onStopAtEnd();
          return;
        }

        renderFrame(ctx, w, h, proj, playCursor, projDur);
        onTimeChange(playCursor);
        rafId = requestAnimationFrame(loop);
      };

      rafId = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(rafId);
    }, [isPlaying, w, h, onTimeChange, onStopAtEnd]);

    const aspectClass =
      project.format === '16:9'
        ? 'aspect-video max-w-full'
        : project.format === '1:1'
          ? 'aspect-square max-w-[330px] sm:max-w-[360px]'
          : 'aspect-[9/16] max-h-[390px] sm:max-h-[460px] lg:max-h-[520px]';

    const clipBlocks: Array<{ id: string; label: string; startPct: number; widthPct: number; startTime: number }> = [];
    let cursor = 0;
    for (let i = 0; i < project.clips.length; i++) {
      const c = project.clips[i];
      const eff = getClipEffectiveDuration(c);
      clipBlocks.push({
        id: c.id,
        label: `${i + 1}`,
        startPct: (cursor / safeTotal) * 100,
        widthPct: Math.max(4, (eff / safeTotal) * 100),
        startTime: cursor,
      });
      cursor += eff;
    }

    const hasAudioTrack = Boolean(project.sound.musicMediaKey || project.sound.voiceMediaKey);

    return (
      <div className="rounded-3xl border border-[#222735] bg-[#10131B] p-3.5 sm:p-4 space-y-3.5 shadow-xl shadow-black/40">
        {/* Live canvas stage */}
        <div className="flex items-center justify-center w-full rounded-2xl bg-[#07080B] border border-[#1B202C] py-2.5 px-2 overflow-hidden">
          <canvas
            ref={canvasRef}
            width={w}
            height={h}
            className={`${aspectClass} w-auto h-auto rounded-xl shadow-2xl shadow-black/60 bg-black ring-1 ring-[#F5C542]/20`}
          />
        </div>

        {/* Playback controls & total time scrubber */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={project.clips.length === 0}
            aria-label={isPlaying ? 'Pausar vista previa' : 'Reproducir vista previa'}
            className="min-h-[46px] min-w-[46px] shrink-0 flex items-center justify-center rounded-2xl bg-[#19D3C5] text-[#090B0F] hover:bg-[#3CE4D7] active:scale-[0.97] transition disabled:opacity-35 shadow-sm"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="h-5 w-5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onTimeChange(0)}
            disabled={project.clips.length === 0}
            aria-label="Volver al inicio"
            className="min-h-[46px] min-w-[42px] shrink-0 flex items-center justify-center rounded-2xl border border-[#262C3C] bg-[#161A25] text-[#E6E2D8] hover:border-[#F5C542]/50 transition disabled:opacity-35"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <div className="flex-1 min-w-0 flex flex-col gap-1">
            <input
              type="range"
              min={0}
              max={safeTotal}
              step={0.05}
              value={Math.min(currentTime, safeTotal)}
              disabled={project.clips.length === 0}
              onChange={(e) => onTimeChange(Number(e.target.value))}
              aria-label="Barra de tiempo total"
              className="xox-slider w-full"
            />
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#AEB5C4]">
              <span className="text-[#F5C542]">{formatTime(currentTime)}</span>
              <span>
                {project.format} · {formatTime(totalDuration)}
              </span>
            </div>
          </div>
        </div>

        {/* Visual 3-track timeline: Video / Música / Subtítulos */}
        <div className="rounded-2xl border border-[#1E2330] bg-[#0B0D12] p-2.5 space-y-2">
          {/* Video Track */}
          <div className="flex items-center gap-2">
            <div className="w-[74px] shrink-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#F5C542]">
              <Film className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Video</span>
            </div>
            <div className="relative h-7 flex-1 rounded-lg bg-[#151924] overflow-hidden border border-[#222838]">
              {clipBlocks.length === 0 ? (
                <div className="h-full flex items-center px-2 text-[10px] text-[#6B7387]">
                  Sin clips aún
                </div>
              ) : (
                clipBlocks.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      onTimeChange(b.startTime);
                      onSelectClip?.(b.id);
                    }}
                    style={{ left: `${b.startPct}%`, width: `${b.widthPct}%` }}
                    className="absolute top-0.5 bottom-0.5 rounded-md bg-gradient-to-r from-[#F5C542]/85 to-[#D9A72A]/85 text-[#090B0F] text-[10px] font-bold flex items-center justify-center border border-[#0B0D12] overflow-hidden px-1"
                    title={`Ir a parte ${b.label}`}
                  >
                    {b.label}
                  </button>
                ))
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow"
                style={{ left: `${playheadPct}%` }}
              />
            </div>
          </div>

          {/* Música Track */}
          <div className="flex items-center gap-2">
            <div className="w-[74px] shrink-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#19D3C5]">
              <Music className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Música</span>
            </div>
            <div className="relative h-6 flex-1 rounded-lg bg-[#151924] overflow-hidden border border-[#222838]">
              {hasAudioTrack ? (
                <div className="h-full w-full flex items-center px-2 bg-[#19D3C5]/25 border border-[#19D3C5]/40 rounded-lg text-[10px] font-medium text-[#7EF0E6] truncate">
                  {project.sound.musicName || project.sound.voiceName}
                </div>
              ) : (
                <div className="h-full flex items-center px-2 text-[10px] text-[#6B7387]">
                  Sin pista de audio
                </div>
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white/80"
                style={{ left: `${playheadPct}%` }}
              />
            </div>
          </div>

          {/* Subtítulos Track */}
          <div className="flex items-center gap-2">
            <div className="w-[74px] shrink-0 flex items-center gap-1.5 text-[11px] font-semibold text-[#E5E2D9]">
              <Subtitles className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Subtítulos</span>
            </div>
            <div className="relative h-6 flex-1 rounded-lg bg-[#151924] overflow-hidden border border-[#222838]">
              {project.subtitles.length === 0 ? (
                <div className="h-full flex items-center px-2 text-[10px] text-[#6B7387]">
                  Sin subtítulos aún
                </div>
              ) : (
                project.subtitles.map((sub) => {
                  const left = Math.min(98, (sub.start / safeTotal) * 100);
                  const width = Math.max(4, Math.min(100 - left, ((sub.end - sub.start) / safeTotal) * 100));
                  const mode = sub.color === 'inherit' ? project.subtitleStyle?.colorMode || 'white' : sub.color;
                  const bgStyle =
                    mode === 'rainbow'
                      ? 'linear-gradient(90deg, #FFE14D, #19D3C5, #FF70B8, #4ADE80)'
                      : mode === 'goldTurq'
                        ? 'linear-gradient(90deg, #F5C542, #19D3C5)'
                        : mode === 'yellow'
                          ? '#FFE14D'
                          : mode === 'turquoise'
                            ? '#19D3C5'
                            : mode === 'gold'
                              ? '#F5C542'
                              : mode === 'pink'
                                ? '#FF70B8'
                                : mode === 'green'
                                  ? '#4ADE80'
                                  : mode === 'red'
                                    ? '#FF5C5C'
                                    : mode === 'purple'
                                      ? '#C084FC'
                                      : mode === 'orange'
                                        ? '#FF9233'
                                        : mode === 'sky'
                                          ? '#56CCF2'
                                          : '#F4F1EA';
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => onTimeChange(sub.start)}
                      style={{ left: `${left}%`, width: `${width}%`, background: bgStyle }}
                      className="absolute top-0.5 bottom-0.5 rounded-sm border border-[#0B0D12] overflow-hidden"
                      title={sub.text}
                    />
                  );
                })
              )}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white/80"
                style={{ left: `${playheadPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
);

CanvasPreview.displayName = 'CanvasPreview';
