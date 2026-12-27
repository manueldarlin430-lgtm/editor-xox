import {
  DEFAULT_SUBTITLE_STYLE,
  GOLD_TURQ_PALETTE,
  RAINBOW_PALETTE,
  SUBTITLE_COLOR_MAP,
  getClipEffectiveDuration,
  type AspectFormat,
  type FilterId,
  type MediaClip,
  type ProjectData,
  type SubtitleColor,
} from '../types';
import { mediaCache } from './mediaCache';

export function getFormatDimensions(format: AspectFormat, shortSide = 720): { w: number; h: number } {
  if (format === '16:9') {
    const h = shortSide;
    const w = Math.round((shortSide * 16) / 9 / 2) * 2;
    return { w, h };
  }
  if (format === '1:1') {
    return { w: shortSide, h: shortSide };
  }
  const w = shortSide;
  const h = Math.round((shortSide * 16) / 9 / 2) * 2;
  return { w, h };
}

export interface ClipAtTime {
  clip: MediaClip;
  index: number;
  clipStartTime: number;
  localElapsed: number;
  mediaTime: number;
  duration: number;
}

export function getClipAtTime(clips: MediaClip[], time: number): ClipAtTime | null {
  if (clips.length === 0) return null;
  let cursor = 0;
  for (let i = 0; i < clips.length; i++) {
    const clip = clips[i];
    const eff = getClipEffectiveDuration(clip);
    if (time < cursor + eff || i === clips.length - 1) {
      const localElapsed = Math.max(0, Math.min(eff, time - cursor));
      const mediaTime = Math.min(clip.trimEnd, clip.trimStart + localElapsed * (clip.speed || 1));
      return { clip, index: i, clipStartTime: cursor, localElapsed, mediaTime, duration: eff };
    }
    cursor += eff;
  }
  return null;
}

function buildFilterString(project: ProjectData): string {
  const { filter, brightness, contrast, saturation, sharpness } = project.image;
  const sharpBoost = sharpness > 0 ? 1 + (sharpness / 100) * 0.28 : 1;
  const baseB = brightness / 100;
  const baseC = (contrast / 100) * sharpBoost;
  const baseS = saturation / 100;

  let extra = '';
  const preset: Record<FilterId, { b?: number; c?: number; s?: number; extra?: string }> = {
    none: {},
    warm: { b: 1.04, c: 1.05, s: 1.15, extra: 'sepia(0.22)' },
    cool: { b: 1.03, c: 1.06, s: 0.92, extra: 'hue-rotate(12deg)' },
    bw: { b: 1.02, c: 1.18, s: 0, extra: 'grayscale(1)' },
    vivid: { b: 1.05, c: 1.16, s: 1.42 },
  };
  const p = preset[filter] || {};
  const b = Math.round(baseB * (p.b ?? 1) * 100);
  const c = Math.round(baseC * (p.c ?? 1) * 100);
  const s = Math.round(baseS * (p.s ?? 1) * 100);
  if (p.extra) extra = ` ${p.extra}`;
  return `brightness(${b}%) contrast(${c}%) saturate(${s}%)${extra}`;
}

function drawTransformedSource(
  ctx: CanvasRenderingContext2D,
  el: HTMLImageElement | HTMLVideoElement,
  srcW: number,
  srcH: number,
  canvasW: number,
  canvasH: number,
  clip: MediaClip,
  progress: number,
  mode: 'contain' | 'cover'
) {
  const rot = clip.rotation;
  const rotated = rot === 90 || rot === 270;
  const drawSrcW = rotated ? srcH : srcW;
  const drawSrcH = rotated ? srcW : srcH;

  let scale =
    mode === 'cover'
      ? Math.max(canvasW / drawSrcW, canvasH / drawSrcH)
      : Math.min(canvasW / drawSrcW, canvasH / drawSrcH);

  const clampedP = Math.min(1, Math.max(0, progress));
  const ease = 0.5 - 0.5 * Math.cos(clampedP * Math.PI);
  const motion = clip.motion;

  let offsetX = 0;
  let offsetY = 0;

  if (clip.kind === 'image' && mode === 'contain') {
    if (motion === 'kenBurnsIn') {
      scale *= 1 + ease * 0.12;
    } else if (motion === 'kenBurnsOut') {
      scale *= 1.13 - ease * 0.12;
    } else if (motion === 'panLeft') {
      scale *= 1.14;
      offsetX = (0.5 - ease) * canvasW * 0.08;
    } else if (motion === 'panRight') {
      scale *= 1.14;
      offsetX = (ease - 0.5) * canvasW * 0.08;
    } else if (motion === 'parallax') {
      scale *= 1.1 + ease * 0.07;
      offsetX = (ease - 0.5) * canvasW * 0.05;
      offsetY = (0.5 - ease) * canvasH * 0.04;
    } else if (motion !== 'none' && clip.kenBurns) {
      scale *= 1 + ease * 0.11;
    }
  } else if (clip.kind === 'image' && mode === 'cover') {
    if (motion === 'parallax') {
      // Slower opposing background drift creates gentle depth/parallax
      scale *= 1.08 + ease * 0.04;
      offsetX = (0.5 - ease) * canvasW * 0.025;
      offsetY = (ease - 0.5) * canvasH * 0.02;
    } else if (motion !== 'none' && clip.kenBurns) {
      scale *= 1.02 + ease * 0.08;
    }
  }

  ctx.save();
  ctx.translate(canvasW / 2 + offsetX, canvasH / 2 + offsetY);
  ctx.rotate((rot * Math.PI) / 180);
  ctx.scale(clip.flipX ? -scale : scale, scale);
  ctx.drawImage(el, -srcW / 2, -srcH / 2, srcW, srcH);
  ctx.restore();
}

function drawClipLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  clip: MediaClip,
  progress: number,
  project: ProjectData,
  filterStr: string,
  alpha = 1
) {
  const el = mediaCache.getClipElement(clip);
  if (!el) return;

  const srcW = el instanceof HTMLVideoElement ? el.videoWidth || 1080 : el.naturalWidth || 1080;
  const srcH = el instanceof HTMLVideoElement ? el.videoHeight || 1920 : el.naturalHeight || 1920;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

  if (project.image.blurBackground) {
    ctx.save();
    ctx.filter = `blur(${Math.max(12, Math.round(Math.min(w, h) * 0.03))}px) brightness(72%) ${filterStr}`;
    drawTransformedSource(
      ctx,
      el,
      srcW,
      srcH,
      w * 1.12,
      h * 1.12,
      { ...clip, kenBurns: false },
      progress,
      'cover'
    );
    ctx.restore();
  } else {
    ctx.fillStyle = '#090B0F';
    ctx.fillRect(0, 0, w, h);
  }

  ctx.save();
  ctx.filter = filterStr;
  drawTransformedSource(ctx, el, srcW, srcH, w, h, clip, progress, 'contain');
  ctx.restore();

  if (project.image.sharpness > 20) {
    ctx.save();
    ctx.globalAlpha = alpha * (project.image.sharpness / 100) * 0.09;
    ctx.globalCompositeOperation = 'overlay';
    ctx.filter = 'contrast(180%) brightness(105%)';
    drawTransformedSource(ctx, el, srcW, srcH, w, h, clip, progress, 'contain');
    ctx.restore();
  }

  ctx.restore();
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function resolveWordColor(
  mode: SubtitleColor,
  globalWordIdx: number,
  isKaraokeActive: boolean,
  karaokeColor: string
): string {
  if (isKaraokeActive) return karaokeColor || '#FFE14D';
  if (mode === 'rainbow') return RAINBOW_PALETTE[globalWordIdx % RAINBOW_PALETTE.length];
  if (mode === 'goldTurq') return GOLD_TURQ_PALETTE[globalWordIdx % GOLD_TURQ_PALETTE.length];
  return SUBTITLE_COLOR_MAP[mode] || '#FFFFFF';
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  project: ProjectData,
  time: number,
  totalDuration: number
) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#090B0F';
  ctx.fillRect(0, 0, w, h);

  if (project.clips.length === 0) {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#141923');
    g.addColorStop(1, '#07080B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#F5C542';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const base = Math.min(w, h);
    ctx.font = `800 ${Math.round(base * 0.072)}px "Outfit", system-ui, sans-serif`;
    ctx.fillText('EDITOR XOX', w / 2, h * 0.46);
    ctx.fillStyle = 'rgba(244,241,234,0.68)';
    ctx.font = `500 ${Math.round(base * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText('Agrega fotos o una imagen de prueba', w / 2, h * 0.54);
    ctx.restore();
    return;
  }

  const filterStr = buildFilterString(project);
  const current = getClipAtTime(project.clips, time);
  if (current) {
    const progress = current.duration > 0 ? current.localElapsed / current.duration : 0;
    const fadeDur = Math.min(project.image.fadeDuration, current.duration * 0.45);

    drawClipLayer(ctx, w, h, current.clip, progress, project, filterStr, 1);

    if (
      project.image.fadeTransition &&
      current.index > 0 &&
      current.localElapsed < fadeDur &&
      fadeDur > 0.05
    ) {
      const prevClip = project.clips[current.index - 1];
      const prevAlpha = 1 - current.localElapsed / fadeDur;
      drawClipLayer(ctx, w, h, prevClip, 1, project, filterStr, prevAlpha);
    }
  }

  const scaleUnit = Math.min(w, h) / 1080;

  // 1) Title cover overlay during first N seconds
  if (project.titleCover.enabled && project.titleCover.text.trim()) {
    const dur = Math.max(0.5, project.titleCover.duration || 3);
    if (time < dur) {
      const fadeOutStart = Math.max(0, dur - 0.55);
      const alpha =
        time > fadeOutStart ? Math.max(0, (dur - time) / (dur - fadeOutStart || 0.55)) : 1;

      ctx.save();
      ctx.globalAlpha = alpha;
      const scrim = ctx.createLinearGradient(0, h * 0.12, 0, h * 0.56);
      scrim.addColorStop(0, 'rgba(0,0,0,0)');
      scrim.addColorStop(0.25, hexToRgba(project.titleCover.bgColor, 0.72));
      scrim.addColorStop(0.75, hexToRgba(project.titleCover.bgColor, 0.72));
      scrim.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, h * 0.12, w, h * 0.44);

      const titleFontSize = Math.round(92 * scaleUnit);
      ctx.font = `800 ${titleFontSize}px "Outfit", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const maxTitleW = w * 0.84;
      const lines = wrapTextLines(ctx, project.titleCover.text, maxTitleW);
      const lineH = titleFontSize * 1.1;
      const centerY = h * 0.34;
      const startY = centerY - ((lines.length - 1) * lineH) / 2;

      ctx.shadowColor = 'rgba(0,0,0,0.65)';
      ctx.shadowBlur = Math.round(22 * scaleUnit);
      ctx.shadowOffsetY = Math.round(6 * scaleUnit);
      ctx.fillStyle = project.titleCover.color || '#FFFFFF';
      lines.forEach((line, idx) => {
        ctx.fillText(line, w / 2, startY + idx * lineH);
      });

      if (project.titleCover.subtitle.trim()) {
        const subFontSize = Math.round(40 * scaleUnit);
        ctx.font = `600 ${subFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.shadowBlur = Math.round(14 * scaleUnit);
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        const subLines = wrapTextLines(ctx, project.titleCover.subtitle, w * 0.8);
        const subStart = startY + lines.length * lineH + 14 * scaleUnit;
        subLines.forEach((line, idx) => {
          ctx.fillText(line, w / 2, subStart + idx * subFontSize * 1.25);
        });
      }
      ctx.restore();
    }
  }

  // 2) Extra text overlay
  const extra = project.extraText;
  if (extra.enabled && extra.text.trim()) {
    const endT = extra.end > 0 ? extra.end : totalDuration || 999;
    if (time >= extra.start && time <= endT) {
      const localT = time - extra.start;
      const animDur = 0.55;
      const p = Math.min(1, Math.max(0, localT / animDur));
      const ease = 1 - Math.pow(1 - p, 3);

      let alpha = 1;
      let offsetY = 0;
      if (extra.animation === 'fade') {
        alpha = ease;
      } else if (extra.animation === 'slideUp') {
        alpha = ease;
        offsetY = (1 - ease) * 48 * scaleUnit;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      const fontSize = Math.round((extra.size || 40) * scaleUnit * 1.32);
      ctx.font = `700 ${fontSize}px "Outfit", system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (extra.shadow) {
        ctx.shadowColor = 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = Math.round(14 * scaleUnit);
        ctx.shadowOffsetY = Math.round(4 * scaleUnit);
      }
      const lines = wrapTextLines(ctx, extra.text, w * 0.86);
      const lineH = fontSize * 1.2;
      const baseY = h * extra.positionY + offsetY;
      ctx.strokeStyle = 'rgba(0,0,0,0.78)';
      ctx.lineWidth = Math.max(2, Math.round(6 * scaleUnit));
      ctx.lineJoin = 'round';
      ctx.fillStyle = extra.color || '#FFE066';
      lines.forEach((line, i) => {
        const y = baseY + (i - (lines.length - 1) / 2) * lineH;
        if (extra.shadow) ctx.strokeText(line, w / 2, y);
        ctx.fillText(line, w / 2, y);
      });
      ctx.restore();
    }
  }

  // 3) Rich Subtitles Gallery Renderer (colors, rainbow, karaoke, bg, outline, shadow, pos, bold, uppercase)
  const activeSub = project.subtitles.find((s) => time >= s.start && time <= s.end && s.text.trim());
  if (activeSub) {
    const style = { ...DEFAULT_SUBTITLE_STYLE, ...(project.subtitleStyle || {}) };
    const effectiveColor: SubtitleColor =
      activeSub.color && activeSub.color !== 'inherit' ? activeSub.color : style.colorMode;

    const rawText = style.uppercase ? activeSub.text.toUpperCase() : activeSub.text;
    const allWords = rawText.trim().split(/\s+/).filter(Boolean);

    if (allWords.length > 0) {
      ctx.save();
      const subSize = Math.round(Math.max(30, Math.min(96, style.sizePx || 60)) * scaleUnit);
      const weight = style.bold ? 800 : 500;
      ctx.font = `${weight} ${subSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.miterLimit = 2;

      const maxLineW = w * 0.86;
      const spaceW = ctx.measureText(' ').width;

      // Wrap words while keeping each word's global index for rainbow & karaoke
      const wrappedLines: Array<Array<{ word: string; idx: number; width: number }>> = [];
      let currentLine: Array<{ word: string; idx: number; width: number }> = [];
      let lineWidth = 0;

      for (let i = 0; i < allWords.length; i++) {
        const word = allWords[i];
        const wordW = ctx.measureText(word).width;
        const needed = currentLine.length === 0 ? wordW : spaceW + wordW;
        if (currentLine.length > 0 && lineWidth + needed > maxLineW) {
          wrappedLines.push(currentLine);
          currentLine = [{ word, idx: i, width: wordW }];
          lineWidth = wordW;
        } else {
          currentLine.push({ word, idx: i, width: wordW });
          lineWidth += needed;
        }
      }
      if (currentLine.length > 0) wrappedLines.push(currentLine);

      const lineH = subSize * 1.28;
      const anchorY =
        style.position === 'top' ? h * 0.17 : style.position === 'center' ? h * 0.52 : h * 0.78;
      const blockH = wrappedLines.length * lineH;
      const firstLineY = anchorY - blockH / 2 + lineH / 2;

      // Background box if requested
      if (style.bgMode !== 'none') {
        const padX = Math.round(28 * scaleUnit);
        const padY = Math.round(16 * scaleUnit);
        const widest = Math.max(
          ...wrappedLines.map(
            (ln) => ln.reduce((acc, it) => acc + it.width, 0) + Math.max(0, ln.length - 1) * spaceW
          )
        );
        const boxW = Math.min(w * 0.94, widest + padX * 2);
        const boxH = blockH + padY * 2 - Math.round(8 * scaleUnit);
        const bgHex = style.bgMode === 'black' ? '#090B0F' : style.bgColor || '#090B0F';
        ctx.save();
        ctx.fillStyle = hexToRgba(bgHex, Math.max(0.15, Math.min(0.95, style.bgOpacity ?? 0.72)));
        drawRoundedRect(ctx, (w - boxW) / 2, anchorY - boxH / 2, boxW, boxH, Math.round(22 * scaleUnit));
        ctx.fill();
        ctx.restore();
      }

      // Compute active karaoke word index based on current time
      const span = Math.max(0.1, activeSub.end - activeSub.start);
      const frac = Math.max(0, Math.min(0.9999, (time - activeSub.start) / span));
      const activeWordIdx = style.karaoke ? Math.floor(frac * allWords.length) : -1;

      const outlinePx = style.outlineWidth > 0 ? Math.max(1, Math.round(style.outlineWidth * scaleUnit)) : 0;

      wrappedLines.forEach((lineItems, li) => {
        const y = firstLineY + li * lineH;
        const totalLineW =
          lineItems.reduce((acc, it) => acc + it.width, 0) +
          Math.max(0, lineItems.length - 1) * spaceW;
        let xCursor = (w - totalLineW) / 2;

        lineItems.forEach((item) => {
          const isK = style.karaoke && item.idx === activeWordIdx;
          const fillHex = resolveWordColor(effectiveColor, item.idx, isK, style.karaokeColor);

          ctx.save();
          if (style.shadow) {
            ctx.shadowColor = isK ? hexToRgba(fillHex, 0.7) : 'rgba(0,0,0,0.85)';
            ctx.shadowBlur = Math.round((isK ? 18 : 10) * scaleUnit);
            ctx.shadowOffsetY = Math.round(4 * scaleUnit);
          }

          if (outlinePx > 0) {
            ctx.strokeStyle = style.outlineColor || '#000000';
            ctx.lineWidth = outlinePx;
            ctx.strokeText(item.word, xCursor, y);
          }

          ctx.fillStyle = fillHex;
          ctx.fillText(item.word, xCursor, y);
          ctx.restore();

          xCursor += item.width + spaceW;
        });
      });

      ctx.restore();
    }
  }

  ctx.restore();
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(9, 11, 15, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function downloadCoverPNG(canvas: HTMLCanvasElement, filename = 'portada-editor-xox.png') {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, 'image/png');
}
