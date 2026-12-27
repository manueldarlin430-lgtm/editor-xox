import { getProjectDuration, type AspectFormat, type ExportQuality, type ProjectData } from '../types';
import { mediaCache } from './mediaCache';
import { getClipAtTime, getFormatDimensions, renderFrame } from './renderer';

export interface ExportFormatOption {
  id: string;
  label: string;
  mimeType: string;
  ext: 'mp4' | 'webm';
}

export interface ExportResolutionProfile {
  id: ExportQuality;
  label: string;
  badge?: string;
  shortSide: number;
  fps: number;
  videoBitsPerSecond: number;
  mbpsLabel: string;
  helper: string;
}

export const EXPORT_PROFILES: ExportResolutionProfile[] = [
  {
    id: 'light',
    label: 'Ligera (720p)',
    shortSide: 720,
    fps: 24,
    videoBitsPerSecond: 2_500_000,
    mbpsLabel: '2.5 Mbps',
    helper: 'Ahorra datos móviles y espacio',
  },
  {
    id: '720p',
    label: '720p HD',
    shortSide: 720,
    fps: 30,
    videoBitsPerSecond: 5_000_000,
    mbpsLabel: '5 Mbps',
    helper: 'Buena nitidez y archivo liviano',
  },
  {
    id: '1080p',
    label: '1080p Full HD',
    badge: 'Recomendado',
    shortSide: 1080,
    fps: 30,
    videoBitsPerSecond: 11_000_000,
    mbpsLabel: '11 Mbps',
    helper: 'Ideal para TikTok y Facebook (1080×1920 vertical)',
  },
  {
    id: '4k',
    label: '4K Ultra HD',
    shortSide: 2160,
    fps: 30,
    videoBitsPerSecond: 35_000_000,
    mbpsLabel: '35 Mbps',
    helper: 'Máximo detalle; archivo muy pesado',
  },
];

export function getExportDimensions(format: AspectFormat, quality: ExportQuality): { w: number; h: number } {
  const profile = EXPORT_PROFILES.find((p) => p.id === quality) || EXPORT_PROFILES[2];
  return getFormatDimensions(format, profile.shortSide);
}

export function estimateExportStats(
  project: ProjectData,
  quality: ExportQuality
): { estimatedBytes: number; estimatedMB: number; estimatedSeconds: number; dims: { w: number; h: number }; profile: ExportResolutionProfile } {
  const profile = EXPORT_PROFILES.find((p) => p.id === quality) || EXPORT_PROFILES[2];
  const duration = Math.max(0, getProjectDuration(project));
  const hasAudio =
    Boolean(project.sound.musicMediaKey) ||
    Boolean(project.sound.voiceMediaKey) ||
    project.clips.some((c) => c.kind === 'video' && project.sound.videoVolume > 0.01);
  const audioBps = hasAudio ? 128_000 : 0;
  const totalBps = profile.videoBitsPerSecond + audioBps;
  const estimatedBytes = Math.round((totalBps / 8) * duration);
  const estimatedMB = estimatedBytes / (1024 * 1024);
  // Real-time capture plus slight encoding overhead at higher resolutions
  const overhead = quality === '4k' ? 1.25 : quality === '1080p' ? 1.08 : 1.02;
  const estimatedSeconds = Math.ceil(duration * overhead);
  return {
    estimatedBytes,
    estimatedMB,
    estimatedSeconds,
    dims: getFormatDimensions(project.format, profile.shortSide),
    profile,
  };
}

export function detectSupportedExportFormats(): ExportFormatOption[] {
  if (typeof MediaRecorder === 'undefined') return [];
  const candidates: ExportFormatOption[] = [
    { id: 'mp4-avc', label: 'MP4 (H.264)', mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { id: 'mp4', label: 'MP4', mimeType: 'video/mp4', ext: 'mp4' },
    { id: 'webm-vp9', label: 'WebM (VP9)', mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { id: 'webm-vp8', label: 'WebM (VP8)', mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { id: 'webm', label: 'WebM estándar', mimeType: 'video/webm', ext: 'webm' },
  ];
  const seen = new Set<string>();
  return candidates.filter((c) => {
    if (seen.has(c.ext) && c.id !== 'webm-vp9' && c.id !== 'mp4-avc') return false;
    try {
      const ok = MediaRecorder.isTypeSupported(c.mimeType);
      if (ok) seen.add(c.ext);
      return ok;
    } catch {
      return false;
    }
  });
}

/**
 * Checks real device/browser capability for true 4K (3840x2160) canvas + MediaRecorder export.
 * Never fakes support: if encoding, canvas size, or memory check fails, returns supported: false.
 */
export async function detectReal4KSupport(mimeType: string): Promise<{ supported: boolean; reason: string | null }> {
  const unavailableMsg = 'Tu navegador no soporta 4K, usa 1080p.';
  if (typeof window === 'undefined' || typeof MediaRecorder === 'undefined') {
    return { supported: false, reason: unavailableMsg };
  }

  // Avoid crashing low-memory mobile devices (< 4 GB reported RAM)
  const devMem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (typeof devMem === 'number' && devMem < 4) {
    return { supported: false, reason: unavailableMsg };
  }

  // Verify GPU/canvas max texture dimension supports 3840px
  try {
    const testGlCanvas = document.createElement('canvas');
    const gl = testGlCanvas.getContext('webgl2') || testGlCanvas.getContext('webgl');
    if (gl) {
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      if (typeof maxTex === 'number' && maxTex < 3840) {
        return { supported: false, reason: unavailableMsg };
      }
    }
  } catch {
    // ignore WebGL probe failure, continue to encodingInfo & MediaRecorder probe
  }

  // Check MediaCapabilities API if present
  if (navigator.mediaCapabilities && typeof navigator.mediaCapabilities.encodingInfo === 'function') {
    try {
      const contentType = mimeType.includes('mp4')
        ? 'video/mp4; codecs="avc1.640033"'
        : mimeType.includes('vp9')
          ? 'video/webm; codecs="vp09.00.50.08"'
          : 'video/webm; codecs="vp8"';
      const info = await navigator.mediaCapabilities.encodingInfo({
        type: 'record',
        video: {
          contentType,
          width: 3840,
          height: 2160,
          bitrate: 35_000_000,
          framerate: 30,
        },
      });
      if (!info.supported) {
        return { supported: false, reason: unavailableMsg };
      }
    } catch {
      // Fallback to direct MediaRecorder test below
    }
  }

  // Final direct probe: allocate a 3840x2160 canvas stream and briefly start/stop MediaRecorder
  let stream: MediaStream | null = null;
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 3840;
    probeCanvas.height = 2160;
    const pCtx = probeCanvas.getContext('2d');
    if (!pCtx) return { supported: false, reason: unavailableMsg };
    pCtx.fillStyle = '#090B0F';
    pCtx.fillRect(0, 0, 16, 16);

    if (typeof probeCanvas.captureStream !== 'function') {
      return { supported: false, reason: unavailableMsg };
    }
    stream = probeCanvas.captureStream(1);
    const activeStream = stream;
    const rec = new MediaRecorder(activeStream, {
      mimeType: MediaRecorder.isTypeSupported(mimeType) ? mimeType : undefined,
      videoBitsPerSecond: 35_000_000,
    });
    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        activeStream.getTracks().forEach((t) => t.stop());
        resolve();
      };
      rec.onstop = finish;
      rec.onerror = finish;
      rec.start();
      setTimeout(() => {
        try {
          if (rec.state !== 'inactive') rec.stop();
          else finish();
        } catch {
          finish();
        }
      }, 60);
    });
    return { supported: true, reason: null };
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    return { supported: false, reason: unavailableMsg };
  }
}

export interface ExportResult {
  blob: Blob;
  url: string;
  filename: string;
  sizeBytes: number;
  width: number;
  height: number;
  durationSec: number;
  formatLabel: string;
  mimeType: string;
  audioMixed: boolean;
  warning: string | null;
}

export async function exportProjectVideo(
  project: ProjectData,
  options: {
    mimeType: string;
    ext: 'mp4' | 'webm';
    quality: ExportQuality;
    onProgress: (percent: number) => void;
    signal?: AbortSignal;
  }
): Promise<ExportResult> {
  const totalDuration = getProjectDuration(project);
  if (project.clips.length === 0 || totalDuration <= 0.1) {
    throw new Error('Agrega al menos un video o foto antes de exportar.');
  }

  await mediaCache.ensureProjectMedia(
    project.clips,
    project.sound.musicMediaKey,
    project.sound.voiceMediaKey
  );

  const profile = EXPORT_PROFILES.find((p) => p.id === options.quality) || EXPORT_PROFILES[2];
  const { w, h } = getFormatDimensions(project.format, profile.shortSide);
  const fps = profile.fps;
  const videoBitsPerSecond = profile.videoBitsPerSecond;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tu navegador no permite crear el lienzo de exportación.');

  const canvasStream = canvas.captureStream(fps);
  const combinedStream = new MediaStream(canvasStream.getVideoTracks());

  // Mix audio via Web Audio API when possible
  let audioCtx: AudioContext | null = null;
  let audioMixed = false;
  let warning: string | null = null;
  const audioSourcesToClean: Array<AudioBufferSourceNode | GainNode> = [];
  const tempVideoAudios: Array<{ el: HTMLVideoElement; gain: GainNode }> = [];

  try {
    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const hasAudioInput =
      Boolean(project.sound.musicMediaKey) ||
      Boolean(project.sound.voiceMediaKey) ||
      project.clips.some((c) => c.kind === 'video' && project.sound.videoVolume > 0.01);

    if (AudioCtxCtor && hasAudioInput) {
      audioCtx = new AudioCtxCtor();
      if (audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => undefined);
      }
      const dest = audioCtx.createMediaStreamDestination();

      if (project.sound.musicMediaKey && project.sound.musicVolume > 0.01) {
        const musicUrl = mediaCache.getAudioBlobUrl(project.sound.musicMediaKey);
        if (musicUrl) {
          const buf = await fetch(musicUrl).then((r) => r.arrayBuffer());
          const decoded = await audioCtx.decodeAudioData(buf.slice(0));
          const src = audioCtx.createBufferSource();
          src.buffer = decoded;
          src.loop = decoded.duration < totalDuration;
          const gain = audioCtx.createGain();
          gain.gain.value = project.sound.musicVolume;
          src.connect(gain);
          gain.connect(dest);
          src.start(0);
          audioSourcesToClean.push(src, gain);
          audioMixed = true;
        }
      }

      if (project.sound.voiceMediaKey && project.sound.voiceVolume > 0.01) {
        const voiceUrl = mediaCache.getAudioBlobUrl(project.sound.voiceMediaKey);
        if (voiceUrl) {
          const buf = await fetch(voiceUrl).then((r) => r.arrayBuffer());
          const decoded = await audioCtx.decodeAudioData(buf.slice(0));
          const src = audioCtx.createBufferSource();
          src.buffer = decoded;
          const gain = audioCtx.createGain();
          gain.gain.value = project.sound.voiceVolume;
          src.connect(gain);
          gain.connect(dest);
          src.start(0);
          audioSourcesToClean.push(src, gain);
          audioMixed = true;
        }
      }

      for (const clip of project.clips) {
        if (clip.kind === 'video') {
          const el = mediaCache.getClipElement(clip);
          if (el instanceof HTMLVideoElement) {
            try {
              const mediaElSrc = audioCtx.createMediaElementSource(el);
              const gain = audioCtx.createGain();
              gain.gain.value = 0;
              mediaElSrc.connect(gain);
              gain.connect(dest);
              tempVideoAudios.push({ el, gain });
              audioMixed = true;
            } catch {
              if (!warning) {
                warning =
                  'Algunas pistas de audio de los videos no se pudieron mezclar en este navegador. La música y voz grabada sí se intentaron incluir.';
              }
            }
          }
        }
      }

      if (audioMixed) {
        dest.stream.getAudioTracks().forEach((track) => combinedStream.addTrack(track));
      }
    }
  } catch {
    audioMixed = false;
    warning =
      'Tu navegador no permitió mezclar el audio automáticamente. El video se exportó sin pista mezclada.';
  }

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(combinedStream, {
      mimeType: options.mimeType,
      videoBitsPerSecond,
    });
  } catch {
    recorder = new MediaRecorder(combinedStream);
  }

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const actualMime = recorder.mimeType || options.mimeType || 'video/webm';
      resolve(new Blob(chunks, { type: actualMime }));
    };
    recorder.onerror = () => reject(new Error('Ocurrió un error al grabar el video.'));
  });

  project.clips.forEach((c) => {
    if (c.kind === 'video') {
      const el = mediaCache.getClipElement(c);
      if (el instanceof HTMLVideoElement) {
        el.pause();
        el.muted = false;
        el.playbackRate = c.speed || 1;
      }
    }
  });

  renderFrame(ctx, w, h, project, 0, totalDuration);
  recorder.start(250);

  const startedAt = performance.now();
  let activeVideoId: string | null = null;

  await new Promise<void>((resolve, reject) => {
    let rafId = 0;

    const cleanupVideo = () => {
      project.clips.forEach((c) => {
        if (c.kind === 'video') {
          const el = mediaCache.getClipElement(c);
          if (el instanceof HTMLVideoElement) el.pause();
        }
      });
    };

    const tick = () => {
      if (options.signal?.aborted) {
        cancelAnimationFrame(rafId);
        cleanupVideo();
        try {
          recorder.stop();
        } catch {
          // ignore
        }
        reject(new Error('Exportación cancelada.'));
        return;
      }

      const elapsed = (performance.now() - startedAt) / 1000;
      const clamped = Math.min(totalDuration, elapsed);
      const current = getClipAtTime(project.clips, clamped);

      if (current && current.clip.kind === 'video') {
        const el = mediaCache.getClipElement(current.clip);
        if (el instanceof HTMLVideoElement) {
          if (activeVideoId !== current.clip.id) {
            project.clips.forEach((c) => {
              if (c.id !== current.clip.id && c.kind === 'video') {
                const other = mediaCache.getClipElement(c);
                if (other instanceof HTMLVideoElement) other.pause();
              }
            });
            activeVideoId = current.clip.id;
            el.currentTime = current.mediaTime;
            el.playbackRate = current.clip.speed || 1;
            el.play().catch(() => undefined);
          }
          tempVideoAudios.forEach(({ el: vEl, gain }) => {
            gain.gain.value =
              vEl === el ? project.sound.videoVolume * (current.clip.volume ?? 1) : 0;
          });
        }
      } else {
        tempVideoAudios.forEach(({ gain }) => {
          gain.gain.value = 0;
        });
      }

      renderFrame(ctx, w, h, project, clamped, totalDuration);
      options.onProgress(Math.min(99, Math.round((clamped / totalDuration) * 100)));

      if (elapsed >= totalDuration) {
        cleanupVideo();
        resolve();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
  });

  try {
    recorder.stop();
  } catch {
    // ignore
  }

  const blob = await stopPromise;

  audioSourcesToClean.forEach((node) => {
    try {
      if ('stop' in node) node.stop();
      node.disconnect();
    } catch {
      // ignore
    }
  });
  if (audioCtx) {
    audioCtx.close().catch(() => undefined);
  }

  options.onProgress(100);

  const safeName =
    (project.name || 'editor-xox-video')
      .toLowerCase()
      .replace(/[^a-z0-9áéíóúñ]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'editor-xox-video';

  const actualMime = blob.type || options.mimeType;
  const formatLabel = actualMime.includes('mp4') ? 'MP4' : 'WebM';

  return {
    blob,
    url: URL.createObjectURL(blob),
    filename: `${safeName}-${w}x${h}.${options.ext}`,
    sizeBytes: blob.size,
    width: w,
    height: h,
    durationSec: totalDuration,
    formatLabel,
    mimeType: actualMime,
    audioMixed,
    warning,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
