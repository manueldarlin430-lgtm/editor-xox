import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, RefreshCw, Shuffle, Video, Wand2, Wifi } from 'lucide-react';
import {
  AI_QUICK_EXAMPLES,
  AI_SERVERS,
  AI_STYLE_OPTIONS,
  compositeImageWithTitle,
  generateAIImageWithFallback,
  getAIFormatDimensions,
  type AIImageStyle,
  type GeneratedAIImage,
} from '../../engine/aiImageGenerator';
import { formatBytes } from '../../engine/exporter';
import type { AspectFormat } from '../../types';

interface ImagenIATabProps {
  defaultFormat: AspectFormat;
  onUseInVideo: (blob: Blob, name: string, format: AspectFormat, titleText: string) => void;
}

const FORMATS: Array<{ id: AspectFormat; label: string }> = [
  { id: '9:16', label: 'Vertical 9:16' },
  { id: '1:1', label: 'Cuadrado 1:1' },
  { id: '16:9', label: 'Horizontal 16:9' },
];

export const ImagenIATab: React.FC<ImagenIATabProps> = ({ defaultFormat, onUseInVideo }) => {
  const [prompt, setPrompt] = useState(AI_QUICK_EXAMPLES[0].prompt);
  const [titleText, setTitleText] = useState(AI_QUICK_EXAMPLES[0].titleText);
  const [drawTitleOverlay, setDrawTitleOverlay] = useState(true);
  const [style, setStyle] = useState<AIImageStyle>('producto');
  const [format, setFormat] = useState<AspectFormat>(defaultFormat);

  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [rawResult, setRawResult] = useState<GeneratedAIImage | null>(null);
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const formatInfo = getAIFormatDimensions(format);

  useEffect(() => {
    let active = true;
    let nextUrl: string | null = null;
    if (!rawResult) {
      setPreviewBlob(null);
      setPreviewUrl(null);
      return;
    }

    compositeImageWithTitle(
      rawResult.blob,
      titleText,
      drawTitleOverlay,
      rawResult.width,
      rawResult.height
    ).then((blob) => {
      if (!active) return;
      nextUrl = URL.createObjectURL(blob);
      setPreviewBlob(blob);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    });

    return () => {
      active = false;
      if (nextUrl && nextUrl !== previewUrl) {
        URL.revokeObjectURL(nextUrl);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rawResult, titleText, drawTitleOverlay]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const runGenerate = async (opts?: { seed?: number; startServerIndex?: number }) => {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      setErrorMsg('Escribe primero en español qué imagen quieres crear.');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setErrorMsg(null);
    const seed = opts?.seed ?? Math.floor(Math.random() * 999_999);
    const startServerIndex = opts?.startServerIndex ?? 0;

    try {
      const result = await generateAIImageWithFallback({
        prompt: cleanPrompt,
        titleText,
        drawTitleOverlay,
        style,
        format,
        seed,
        startServerIndex,
        onStatus: setStatusMsg,
        signal: controller.signal,
      });
      setRawResult(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo generar la imagen.';
      setErrorMsg(msg);
      setStatusMsg(null);
    } finally {
      setLoading(false);
    }
  };

  const handleTryNextServer = () => {
    const currentIdx = rawResult ? rawResult.serverIndex : 0;
    const nextIdx = (currentIdx + 1) % AI_SERVERS.length;
    runGenerate({
      seed: Math.floor(Math.random() * 999_999),
      startServerIndex: nextIdx,
    });
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setLoading(false);
    setStatusMsg('Generación cancelada.');
  };

  const handleSaveImage = () => {
    if (!previewBlob || !previewUrl) return;
    const ext = previewBlob.type === 'image/png' ? 'png' : 'jpg';
    const slug =
      (titleText || prompt)
        .toLowerCase()
        .replace(/[^a-z0-9áéíóúñ]+/gi, '-')
        .slice(0, 28)
        .replace(/^-+|-+$/g, '') || 'imagen-editor-xox';
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `${slug}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleUseInVideo = () => {
    if (!previewBlob) return;
    const label = titleText.trim() || `Imagen IA (${style})`;
    onUseInVideo(previewBlob, label, format, titleText.trim());
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F1EA]">
          Imagen IA gratis
        </h2>
        <p className="text-sm text-[#9CA3B5]">
          Solo usa lo que escribes aquí (sin mezclar textos ni plantillas de tu video). Sin claves API y con servidores gratuitos de respaldo.
        </p>
      </div>

      {/* Quick one-tap examples */}
      <section className="space-y-2.5">
        <div className="text-xs font-semibold text-[#C9CED9]">Ejemplos rápidos con un toque</div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {AI_QUICK_EXAMPLES.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => {
                setPrompt(ex.prompt);
                setTitleText(ex.titleText);
                setStyle(ex.style);
                setFormat(ex.format);
                setErrorMsg(null);
              }}
              className="min-h-[44px] rounded-xl border border-[#252B3B] bg-[#11151E] px-3 text-xs font-semibold text-[#F4F1EA] hover:border-[#F5C542]/60 active:scale-[0.98] transition text-center truncate"
            >
              {ex.label}
            </button>
          ))}
        </div>
      </section>

      {/* Prompt & title inputs */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="ai-prompt-input" className="block text-xs font-semibold text-[#C9CED9]">
            ¿Qué imagen quieres crear? (escribe en español)
          </label>
          <textarea
            id="ai-prompt-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ej: Jabones artesanales naturales con lavanda, miel y avena sobre madera rústica..."
            className="w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 py-3 text-sm text-[#F4F1EA] placeholder:text-[#6B7387] focus:border-[#19D3C5] focus:outline-none focus:ring-2 focus:ring-[#19D3C5]/20"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="ai-title-input" className="block text-xs font-semibold text-[#C9CED9]">
            Letra / título grande en la imagen (opcional)
          </label>
          <input
            id="ai-title-input"
            type="text"
            value={titleText}
            onChange={(e) => setTitleText(e.target.value)}
            placeholder="Ej: Oferta de hoy"
            className="w-full min-h-[46px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7387] focus:border-[#F5C542] focus:outline-none"
          />
          <label className="flex items-center justify-between gap-3 min-h-[40px] rounded-xl bg-[#181D2A] px-3 cursor-pointer">
            <span className="text-xs text-[#C9CED9]">
              Dibujar título perfecto encima en el lienzo (sin letras deformes)
            </span>
            <input
              type="checkbox"
              checked={drawTitleOverlay}
              onChange={(e) => setDrawTitleOverlay(e.target.checked)}
              className="h-5 w-5 shrink-0 accent-[#19D3C5]"
            />
          </label>
        </div>

        {/* Style selector */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#C9CED9]">Estilo</div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {AI_STYLE_OPTIONS.map((opt) => {
              const active = style === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStyle(opt.id)}
                  className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition whitespace-nowrap ${
                    active
                      ? 'border-[#F5C542] bg-[#F5C542] text-[#090B0F] font-bold'
                      : 'border-[#252B3B] bg-[#0B0D12] text-[#C9CED9] hover:border-[#19D3C5]/50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Format selector */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#C9CED9]">Formato</div>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
            {FORMATS.map((f) => {
              const active = format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFormat(f.id)}
                  className={`min-h-[44px] rounded-lg px-2 text-[11px] sm:text-xs font-semibold transition whitespace-nowrap truncate ${
                    active
                      ? 'bg-[#19D3C5] text-[#090B0F] font-bold'
                      : 'text-[#9CA3B5]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile data notice */}
        <div className="flex items-start gap-2 rounded-xl bg-[#181D2A] px-3 py-2.5 text-xs leading-relaxed text-[#C9CED9]">
          <Wifi className="h-4 w-4 shrink-0 text-[#F5C542] mt-0.5" />
          <p>
            Tamaño aproximado:{' '}
            <strong className="text-[#F5C542] font-mono tabular-nums">
              {formatInfo.approxMB}
            </strong>{' '}
            ({formatInfo.w}×{formatInfo.h}). Con datos móviles puede tardar hasta 45 segundos por servidor antes de probar el respaldo automático.
          </p>
        </div>
      </section>

      {/* Main ordered buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        {!loading ? (
          <button
            type="button"
            onClick={() => runGenerate({ startServerIndex: 0 })}
            className="min-h-[54px] flex items-center justify-center gap-2 rounded-2xl bg-[#F5C542] px-4 text-sm font-bold text-[#090B0F] hover:bg-[#FFD35C] active:scale-[0.98] transition"
          >
            <Wand2 className="h-5 w-5 shrink-0" />
            <span>Generar</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCancel}
            className="min-h-[54px] flex items-center justify-center gap-2 rounded-2xl bg-[#D64B4B] px-4 text-sm font-bold text-white"
          >
            <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
            <span>Cancelar</span>
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            runGenerate({
              seed: Math.floor(Math.random() * 999_999),
              startServerIndex: rawResult?.serverIndex ?? 0,
            })
          }
          disabled={loading || !prompt.trim()}
          className="min-h-[54px] flex items-center justify-center gap-2 rounded-2xl border border-[#2A3142] bg-[#151924] px-4 text-sm font-semibold text-[#F4F1EA] hover:border-[#19D3C5]/55 disabled:opacity-40"
        >
          <RefreshCw className="h-4 w-4 shrink-0 text-[#19D3C5]" />
          <span>Otra versión</span>
        </button>
      </div>

      {/* Live status & error */}
      {statusMsg && (
        <p className="rounded-xl border border-[#19D3C5]/35 bg-[#0F1D22] px-3.5 py-2.5 text-xs font-medium text-[#B8FAF4]">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="rounded-xl border border-[#52282D] bg-[#361B1F] px-3.5 py-2.5 text-xs text-[#F7B5AE]">
          {errorMsg}
        </p>
      )}

      {/* Result preview + action buttons */}
      {previewUrl && rawResult && (
        <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9CA3B5] font-mono tabular-nums">
            <span className="text-[#19D3C5] font-sans font-semibold">
              {rawResult.serverName}
            </span>
            <span>
              {rawResult.width}×{rawResult.height} · Semilla {rawResult.seed}
              {previewBlob ? ` · ${formatBytes(previewBlob.size)}` : ''}
            </span>
          </div>

          <div className="flex justify-center rounded-2xl bg-[#07080B] border border-[#1B202C] p-2 overflow-hidden">
            <img
              src={previewUrl}
              alt={titleText || prompt}
              className={`rounded-xl object-contain shadow-lg ${
                format === '16:9'
                  ? 'max-h-[260px] w-full'
                  : format === '1:1'
                    ? 'max-h-[340px]'
                    : 'max-h-[440px]'
              }`}
            />
          </div>

          {/* Retry on next server with new seed */}
          <button
            type="button"
            onClick={handleTryNextServer}
            disabled={loading}
            className="min-h-[48px] w-full flex items-center justify-center gap-2 rounded-xl border border-[#F5C542]/45 bg-[#191710] px-4 text-xs sm:text-sm font-semibold text-[#F5C542] hover:bg-[#232016] disabled:opacity-45"
          >
            <Shuffle className="h-4 w-4 shrink-0" />
            <span>No salió lo que pedí, probar otro servidor</span>
          </button>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleUseInVideo}
              className="min-h-[52px] flex items-center justify-center gap-2 rounded-2xl bg-[#19D3C5] px-4 text-sm font-bold text-[#090B0F] hover:bg-[#3CE4D7] active:scale-[0.98] transition"
            >
              <Video className="h-5 w-5 shrink-0" />
              <span>Usar en mi video</span>
            </button>

            <button
              type="button"
              onClick={handleSaveImage}
              className="min-h-[52px] flex items-center justify-center gap-2 rounded-2xl border border-[#F5C542]/55 bg-[#1A1C24] px-4 text-sm font-bold text-[#F5C542] hover:bg-[#232631] active:scale-[0.98] transition"
            >
              <Download className="h-5 w-5 shrink-0" />
              <span>Guardar imagen</span>
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-[#7E879C] bg-[#0B0D12] rounded-xl px-3 py-2">
            <span className="font-semibold text-[#AEB5C4]">Prompt enviado (inglés): </span>
            {rawResult.sentPrompt}
          </p>
        </section>
      )}
    </div>
  );
};
