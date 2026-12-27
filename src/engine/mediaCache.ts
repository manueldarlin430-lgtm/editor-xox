import { getMediaBlob } from '../storage';
import type { MediaClip } from '../types';

export interface LoadedMedia {
  key: string;
  kind: 'video' | 'image' | 'audio';
  url: string;
  element: HTMLImageElement | HTMLVideoElement | HTMLAudioElement;
}

class MediaCache {
  private items = new Map<string, LoadedMedia>();
  private loading = new Map<string, Promise<LoadedMedia | null>>();

  async load(key: string, kind: 'video' | 'image' | 'audio'): Promise<LoadedMedia | null> {
    const existing = this.items.get(key);
    if (existing) return existing;

    const inFlight = this.loading.get(key);
    if (inFlight) return inFlight;

    const promise = (async () => {
      const blob = await getMediaBlob(key);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);

      try {
        if (kind === 'image') {
          const img = new Image();
          img.decoding = 'async';
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
            img.src = url;
          });
          const item: LoadedMedia = { key, kind, url, element: img };
          this.items.set(key, item);
          return item;
        }

        if (kind === 'video') {
          const video = document.createElement('video');
          video.playsInline = true;
          video.preload = 'auto';
          video.crossOrigin = 'anonymous';
          await new Promise<void>((resolve, reject) => {
            const onReady = () => {
              cleanup();
              resolve();
            };
            const onError = () => {
              cleanup();
              reject(new Error('No se pudo cargar el video.'));
            };
            const cleanup = () => {
              video.removeEventListener('loadeddata', onReady);
              video.removeEventListener('error', onError);
            };
            video.addEventListener('loadeddata', onReady);
            video.addEventListener('error', onError);
            video.src = url;
          });
          const item: LoadedMedia = { key, kind, url, element: video };
          this.items.set(key, item);
          return item;
        }

        const audio = document.createElement('audio');
        audio.preload = 'auto';
        await new Promise<void>((resolve, reject) => {
          const onReady = () => {
            cleanup();
            resolve();
          };
          const onError = () => {
            cleanup();
            reject(new Error('No se pudo cargar el audio.'));
          };
          const cleanup = () => {
            audio.removeEventListener('canplaythrough', onReady);
            audio.removeEventListener('loadedmetadata', onReady);
            audio.removeEventListener('error', onError);
          };
          audio.addEventListener('canplaythrough', onReady);
          audio.addEventListener('loadedmetadata', onReady);
          audio.addEventListener('error', onError);
          audio.src = url;
        });
        const item: LoadedMedia = { key, kind, url, element: audio };
        this.items.set(key, item);
        return item;
      } catch (err) {
        URL.revokeObjectURL(url);
        console.warn('Error cargando medio:', err);
        return null;
      }
    })();

    this.loading.set(key, promise);
    const result = await promise;
    this.loading.delete(key);
    return result;
  }

  get(key: string): LoadedMedia | undefined {
    return this.items.get(key);
  }

  getClipElement(clip: MediaClip): HTMLImageElement | HTMLVideoElement | null {
    const item = this.items.get(clip.mediaKey);
    if (!item) return null;
    if (clip.kind === 'image' && item.element instanceof HTMLImageElement) return item.element;
    if (clip.kind === 'video' && item.element instanceof HTMLVideoElement) return item.element;
    return null;
  }

  getAudioBlobUrl(key: string): string | null {
    return this.items.get(key)?.url || null;
  }

  async ensureProjectMedia(clips: MediaClip[], musicKey: string | null, voiceKey: string | null) {
    const jobs: Array<Promise<LoadedMedia | null>> = clips.map((c) => this.load(c.mediaKey, c.kind));
    if (musicKey) jobs.push(this.load(musicKey, 'audio'));
    if (voiceKey) jobs.push(this.load(voiceKey, 'audio'));
    await Promise.all(jobs);
  }

  clear() {
    this.items.forEach((item) => URL.revokeObjectURL(item.url));
    this.items.clear();
  }
}

export const mediaCache = new MediaCache();

export async function probeMediaDuration(file: Blob, kind: 'video' | 'audio'): Promise<number> {
  const url = URL.createObjectURL(file);
  try {
    const el = document.createElement(kind);
    el.preload = 'metadata';
    const dur = await new Promise<number>((resolve) => {
      const timer = setTimeout(() => resolve(kind === 'video' ? 5 : 10), 4000);
      el.onloadedmetadata = () => {
        clearTimeout(timer);
        const d = el.duration;
        resolve(Number.isFinite(d) && d > 0.1 ? d : kind === 'video' ? 5 : 10);
      };
      el.onerror = () => {
        clearTimeout(timer);
        resolve(kind === 'video' ? 5 : 10);
      };
      el.src = url;
    });
    return dur;
  } finally {
    URL.revokeObjectURL(url);
  }
}
