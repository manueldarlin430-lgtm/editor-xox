import type { AspectFormat } from '../types';

export type AIImageStyle = 'realista' | 'anime' | 'producto' | 'cristiana' | 'pelicula';

export interface AIStyleOption {
  id: AIImageStyle;
  label: string;
  promptCue: string;
}

export const AI_STYLE_OPTIONS: AIStyleOption[] = [
  {
    id: 'realista',
    label: 'Realista',
    promptCue: 'photorealistic photography, natural lighting, 35mm lens depth of field, sharp crisp focus',
  },
  {
    id: 'anime',
    label: 'Anime',
    promptCue: 'high quality Japanese anime illustration, clean lineart, vibrant cel shading, detailed art',
  },
  {
    id: 'producto',
    label: 'Producto',
    promptCue: 'commercial studio product photography, still life, soft diffused lighting, clean editorial backdrop, macro product detail',
  },
  {
    id: 'cristiana',
    label: 'Cristiana',
    promptCue: 'peaceful spiritual landscape, warm golden sunlight rays, serene inspiring atmosphere, cinematic photography',
  },
  {
    id: 'pelicula',
    label: 'Película',
    promptCue: 'cinematic film still, dramatic movie lighting, rich teal and gold color grading, anamorphic lens, atmospheric depth',
  },
];

export interface AIQuickExample {
  id: string;
  label: string;
  prompt: string;
  titleText: string;
  style: AIImageStyle;
  format: AspectFormat;
}

export const AI_QUICK_EXAMPLES: AIQuickExample[] = [
  {
    id: 'jabones',
    label: 'Jabones artesanales',
    prompt: 'Jabones artesanales naturales con lavanda, miel y avena sobre madera rústica con luz cálida suave',
    titleText: 'Hecho a mano',
    style: 'producto',
    format: '9:16',
  },
  {
    id: 'velas',
    label: 'Velas',
    prompt: 'Velas aromáticas artesanales encendidas con flores secas y frascos ámbar, luz dorada acogedora',
    titleText: 'Aroma natural',
    style: 'producto',
    format: '9:16',
  },
  {
    id: 'limpieza',
    label: 'Limpieza',
    prompt: 'Cocina moderna reluciente y limpia con encimera brillante, toallas blancas dobladas y luz fresca de mañana',
    titleText: 'Brillo en 3 pasos',
    style: 'producto',
    format: '9:16',
  },
  {
    id: 'cristiana',
    label: 'Cristiana',
    prompt: 'Amanecer hermoso sobre montañas tranquilas con rayos de sol dorados atravesando las nubes, paz y esperanza',
    titleText: 'Fe y esperanza',
    style: 'cristiana',
    format: '9:16',
  },
  {
    id: 'cocina',
    label: 'Cocina',
    prompt: 'Plato de comida casera deliciosa humeante sobre mesa de madera con ingredientes frescos alrededor, luz apetitosa',
    titleText: 'Receta rápida',
    style: 'producto',
    format: '9:16',
  },
  {
    id: 'serie',
    label: 'Serie',
    prompt: 'Escena nocturna dramática de ciudad bajo la lluvia con luces doradas y turquesas reflejadas en el pavimento',
    titleText: 'Nuevo capítulo',
    style: 'pelicula',
    format: '16:9',
  },
];

export function getAIFormatDimensions(format: AspectFormat): { w: number; h: number; approxMB: string } {
  if (format === '16:9') return { w: 1920, h: 1080, approxMB: '0.4 – 1.2 MB' };
  if (format === '1:1') return { w: 1080, h: 1080, approxMB: '0.3 – 0.9 MB' };
  return { w: 1080, h: 1920, approxMB: '0.4 – 1.1 MB' };
}

/**
 * Local Spanish -> English visual phrase map so image servers understand objects/scenes cleanly.
 * Ordered from longest multi-word phrases to single nouns.
 */
const ES_TO_EN_PHRASES: Array<[RegExp, string]> = [
  [/jabones artesanales naturales/gi, 'handmade natural soap bars'],
  [/jabón artesanal natural/gi, 'handmade natural soap bar'],
  [/jabones artesanales/gi, 'handmade artisan soap bars'],
  [/jabón artesanal/gi, 'handmade artisan soap bar'],
  [/jabones naturales/gi, 'natural organic soap bars'],
  [/velas aromáticas artesanales/gi, 'handmade scented artisan candles'],
  [/velas aromáticas/gi, 'scented aromatic candles'],
  [/madera rústica/gi, 'rustic wooden table'],
  [/luz cálida suave/gi, 'soft warm natural sunlight'],
  [/luz dorada acogedora/gi, 'cozy golden hour lighting'],
  [/luz fresca de mañana/gi, 'fresh morning daylight'],
  [/rayos de sol dorados/gi, 'golden sunbeams'],
  [/atravesando las nubes/gi, 'shining through soft clouds'],
  [/flores secas/gi, 'dried flowers'],
  [/frascos ámbar/gi, 'amber glass jars'],
  [/toallas blancas dobladas/gi, 'neatly folded white towels'],
  [/encimera brillante/gi, 'sparkling clean countertop'],
  [/cocina moderna reluciente y limpia/gi, 'spotless sparkling modern kitchen interior'],
  [/comida casera deliciosa humeante/gi, 'steaming delicious homemade meal'],
  [/ingredientes frescos alrededor/gi, 'fresh ingredients arranged around'],
  [/mesa de madera/gi, 'wooden table'],
  [/bajo la lluvia/gi, 'in the rain'],
  [/luces doradas y turquesas/gi, 'golden and turquoise neon reflections'],
  [/reflejadas en el pavimento/gi, 'reflected on wet asphalt street'],
  [/escena nocturna dramática de ciudad/gi, 'dramatic night cityscape'],
  [/paz y esperanza/gi, 'serene peaceful atmosphere'],
  [/amanecer hermoso sobre montañas tranquilas/gi, 'breathtaking sunrise over calm mountains'],
  [/lavanda/gi, 'lavender sprigs'],
  [/miel/gi, 'golden honey'],
  [/avena/gi, 'rolled oats'],
  [/jabones/gi, 'soap bars'],
  [/jabón/gi, 'soap bar'],
  [/velas/gi, 'candles'],
  [/vela/gi, 'candle'],
  [/encendidas/gi, 'lit with glowing flame'],
  [/limpia/gi, 'spotless clean'],
  [/limpieza/gi, 'clean home interior'],
  [/cocina/gi, 'kitchen'],
  [/plato/gi, 'ceramic plate'],
  [/receta/gi, 'gourmet dish'],
  [/comida/gi, 'delicious food'],
  [/café/gi, 'coffee cup'],
  [/pastel/gi, 'cake'],
  [/pan/gi, 'artisan bread'],
  [/frutas/gi, 'fresh fruit'],
  [/flores/gi, 'flowers'],
  [/rosas/gi, 'roses'],
  [/perfume/gi, 'perfume bottle'],
  [/aceite esencial/gi, 'essential oil bottle'],
  [/crema/gi, 'skincare cream jar'],
  [/botella/gi, 'glass bottle'],
  [/frasco/gi, 'glass jar'],
  [/playa/gi, 'tropical beach'],
  [/mar/gi, 'ocean'],
  [/montañas/gi, 'mountains'],
  [/bosque/gi, 'lush forest'],
  [/cielo/gi, 'sky'],
  [/nubes/gi, 'clouds'],
  [/amanecer/gi, 'sunrise'],
  [/atardecer/gi, 'sunset'],
  [/noche/gi, 'night'],
  [/ciudad/gi, 'city'],
  [/casa/gi, 'house'],
  [/iglesia/gi, 'church'],
  [/cruz/gi, 'wooden cross'],
  [/biblia/gi, 'open bible'],
  [/navidad/gi, 'Christmas tree and warm lights'],
  [/regalo/gi, 'gift box'],
  [/corazón/gi, 'heart'],
  [/perro/gi, 'dog'],
  [/gato/gi, 'cat'],
  [/carro/gi, 'car'],
  [/auto/gi, 'car'],
  [/pelota/gi, 'soccer ball'],
  [/estadio/gi, 'stadium'],
  [/mujer/gi, 'woman'],
  [/hombre/gi, 'man'],
  [/persona/gi, 'person'],
  [/personas/gi, 'people'],
  [/niña/gi, 'young girl'],
  [/niño/gi, 'young boy'],
  [/bebé/gi, 'baby'],
  [/familia/gi, 'family'],
  [/pareja/gi, 'couple'],
  [/retrato/gi, 'portrait'],
  [/con/gi, 'with'],
  [/sobre/gi, 'on'],
  [/y/gi, 'and'],
  [/de/gi, 'of'],
  [/en/gi, 'in'],
  [/sin/gi, 'without'],
  [/suave/gi, 'soft'],
  [/cálida/gi, 'warm'],
  [/dorada/gi, 'golden'],
  [/turquesa/gi, 'turquoise'],
  [/blanca/gi, 'white'],
  [/blancas/gi, 'white'],
  [/negro/gi, 'black'],
  [/roja/gi, 'red'],
  [/verde/gi, 'green'],
  [/azul/gi, 'blue'],
];

export function translateSpanishPromptToEnglish(input: string): string {
  let out = input.trim();
  for (const [regex, replacement] of ES_TO_EN_PHRASES) {
    out = out.replace(regex, replacement);
  }
  return out.replace(/\s{2,}/g, ' ').trim();
}

export function promptRequestsPerson(userPrompt: string): boolean {
  const lower = userPrompt.toLowerCase();
  return /\b(mujer|mujeres|hombre|hombres|persona|personas|niño|niña|niños|bebé|bebe|chica|chico|familia|pareja|retrato|selfie|modelo|abuela|abuelo|influencer|joven|amigo|amiga|gente|rostro|cara|manos|mano|cuerpo|vestido|woman|women|man|men|person|people|girl|boy|child|baby|family|couple|portrait|face|hands|human|she|he|her|his)\b/.test(
    lower
  );
}

export interface BuiltPromptBundle {
  positivePrompt: string;
  negativePrompt: string;
  hasPeople: boolean;
}

/**
 * Strictly builds the prompt ONLY from the user's own description in the Imagen IA tab.
 * NEVER injects template, project title, subtitle, or Christian/theme words unless the user wrote them.
 * NEVER injects anatomy words (hands, fingers, faces, limbs) for object/product prompts, because
 * diffusion models like Flux misinterpret negated body words inside positive prompts and draw people!
 */
export function buildEnhancedPrompt(
  userPrompt: string,
  style: AIImageStyle,
  titleText: string,
  drawTitleOverlay: boolean
): BuiltPromptBundle {
  const styleCfg = AI_STYLE_OPTIONS.find((s) => s.id === style) || AI_STYLE_OPTIONS[0];
  const translated = translateSpanishPromptToEnglish(userPrompt);
  const wantsPerson = promptRequestsPerson(userPrompt) && style !== 'producto';
  const cleanTitle = titleText.trim();

  if (!wantsPerson) {
    // Object / scenery / product prompt — ZERO body/person words in positive prompt!
    const textPart =
      !drawTitleOverlay && cleanTitle
        ? `, clean legible text reading "${cleanTitle}"`
        : '';
    const positivePrompt = `${translated}, ${styleCfg.promptCue}, still life scene focusing exclusively on the described objects and environment, crisp sharp high resolution detail${textPart}`;
    const negativePrompt =
      'people, person, woman, man, girl, boy, human, figure, silhouette, face, portrait, dress, clothing, hands, fingers, body, deformed, blurry, watermark, logo, signature, low quality';
    return { positivePrompt, negativePrompt, hasPeople: false };
  }

  // User explicitly asked for a person -> include positive anti-deformity guidance
  const textPart =
    !drawTitleOverlay && cleanTitle
      ? `, clean legible text reading "${cleanTitle}"`
      : '';
  const positivePrompt = `${translated}, ${styleCfg.promptCue}, natural human proportions, symmetrical expressive face, well-formed natural hands, consistent high quality sharp detail${textPart}`;
  const negativePrompt =
    'deformed hands, extra fingers, missing fingers, fused fingers, extra limbs, distorted face, asymmetric eyes, bad anatomy, mutated, blurry, watermark, logo, signature, low quality';
  return { positivePrompt, negativePrompt, hasPeople: true };
}

export interface ServerCandidate {
  id: string;
  name: string;
  buildUrl: (encodedPrompt: string, encodedNeg: string, w: number, h: number, seed: number) => string;
}

export const AI_SERVERS: ServerCandidate[] = [
  {
    id: 'flux',
    name: 'Pollinations flux',
    buildUrl: (p, neg, w, h, seed) =>
      `https://image.pollinations.ai/prompt/${p}?width=${w}&height=${h}&model=flux&seed=${seed}&nologo=true&negative=${neg}`,
  },
  {
    id: 'turbo',
    name: 'Pollinations turbo',
    buildUrl: (p, neg, w, h, seed) =>
      `https://image.pollinations.ai/prompt/${p}?width=${w}&height=${h}&model=turbo&seed=${seed}&nologo=true&negative=${neg}`,
  },
  {
    id: 'standard',
    name: 'Pollinations estándar',
    buildUrl: (p, neg, w, h, seed) =>
      `https://image.pollinations.ai/prompt/${p}?width=${w}&height=${h}&seed=${seed}&nologo=true&negative=${neg}`,
  },
];

export interface GeneratedAIImage {
  blob: Blob;
  serverId: string;
  serverName: string;
  serverIndex: number;
  seed: number;
  width: number;
  height: number;
  sentPrompt: string;
}

async function fetchWithTimeout(url: string, timeoutMs: number, signal?: AbortSignal): Promise<Blob> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const onOuterAbort = () => controller.abort();
  signal?.addEventListener('abort', onOuterAbort);

  try {
    const res = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      throw new Error('La respuesta no es una imagen válida.');
    }
    const blob = await res.blob();
    if (blob.size < 1024) {
      throw new Error('Imagen demasiado pequeña o vacía.');
    }
    return blob;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onOuterAbort);
  }
}

export async function generateAIImageWithFallback(options: {
  prompt: string;
  titleText: string;
  drawTitleOverlay: boolean;
  style: AIImageStyle;
  format: AspectFormat;
  seed: number;
  startServerIndex?: number;
  onStatus: (message: string) => void;
  signal?: AbortSignal;
}): Promise<GeneratedAIImage> {
  const { w, h } = getAIFormatDimensions(options.format);
  const { positivePrompt, negativePrompt } = buildEnhancedPrompt(
    options.prompt,
    options.style,
    options.titleText,
    options.drawTitleOverlay
  );
  const encodedPrompt = encodeURIComponent(positivePrompt);
  const encodedNeg = encodeURIComponent(negativePrompt);

  const startIdx = ((options.startServerIndex ?? 0) % AI_SERVERS.length + AI_SERVERS.length) % AI_SERVERS.length;
  let lastError: Error | null = null;

  for (let offset = 0; offset < AI_SERVERS.length; offset++) {
    if (options.signal?.aborted) {
      throw new Error('Generación cancelada.');
    }

    const idx = (startIdx + offset) % AI_SERVERS.length;
    const server = AI_SERVERS[idx];
    if (offset === 0) {
      options.onStatus(`Generando imagen (${server.name})…`);
    } else if (offset === 1) {
      options.onStatus('El primer servidor falló, probando otro…');
    } else {
      options.onStatus('El segundo servidor falló, probando respaldo…');
    }

    const url = server.buildUrl(encodedPrompt, encodedNeg, w, h, options.seed);

    try {
      const blob = await fetchWithTimeout(url, 45_000, options.signal);
      options.onStatus(`Imagen lista (servidor: ${server.name})`);
      return {
        blob,
        serverId: server.id,
        serverName: server.name,
        serverIndex: idx,
        seed: options.seed,
        width: w,
        height: h,
        sentPrompt: positivePrompt,
      };
    } catch (err) {
      if (options.signal?.aborted) {
        throw new Error('Generación cancelada.');
      }
      lastError = err instanceof Error ? err : new Error('Error de red.');
    }
  }

  throw new Error(
    `Ningún servidor gratuito respondió esta vez (${lastError?.message || 'sin conexión'}). Revisa tu internet o inténtalo en unos segundos.`
  );
}

export async function compositeImageWithTitle(
  rawBlob: Blob,
  titleText: string,
  showOverlay: boolean,
  targetW: number,
  targetH: number
): Promise<Blob> {
  const cleanTitle = titleText.trim();
  if (!showOverlay || !cleanTitle) {
    return rawBlob;
  }

  const url = URL.createObjectURL(rawBlob);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('No se pudo leer la imagen generada.'));
      el.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return rawBlob;

    const scale = Math.max(targetW / img.naturalWidth, targetH / img.naturalHeight);
    const drawW = img.naturalWidth * scale;
    const drawH = img.naturalHeight * scale;
    ctx.drawImage(img, (targetW - drawW) / 2, (targetH - drawH) / 2, drawW, drawH);

    const scrim = ctx.createLinearGradient(0, targetH * 0.1, 0, targetH * 0.45);
    scrim.addColorStop(0, 'rgba(9, 11, 15, 0)');
    scrim.addColorStop(0.35, 'rgba(9, 11, 15, 0.58)');
    scrim.addColorStop(0.75, 'rgba(9, 11, 15, 0.58)');
    scrim.addColorStop(1, 'rgba(9, 11, 15, 0)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, targetH * 0.1, targetW, targetH * 0.35);

    const unit = Math.min(targetW, targetH) / 1080;
    const fontSize = Math.round(92 * unit);
    ctx.font = `800 ${fontSize}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';

    const maxW = targetW * 0.84;
    const words = cleanTitle.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let current = words[0] || '';
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxW) current = test;
      else {
        lines.push(current);
        current = words[i];
      }
    }
    if (current) lines.push(current);

    const lineH = fontSize * 1.12;
    const centerY = targetH * 0.27;
    const startY = centerY - ((lines.length - 1) * lineH) / 2;

    lines.forEach((line, idx) => {
      const y = startY + idx * lineH;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = Math.round(20 * unit);
      ctx.shadowOffsetY = Math.round(6 * unit);
      ctx.strokeStyle = '#090B0F';
      ctx.lineWidth = Math.max(4, Math.round(14 * unit));
      ctx.strokeText(line, targetW / 2, y);
      ctx.fillStyle = '#FFE9A8';
      ctx.fillText(line, targetW / 2, y);
      ctx.restore();
    });

    return await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b || rawBlob), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
