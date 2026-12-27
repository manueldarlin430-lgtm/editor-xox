import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Film, Wifi, XCircle } from 'lucide-react';
import {
  EXPORT_PROFILES,
  detectReal4KSupport,
  detectSupportedExportFormats,
  estimateExportStats,
  exportProjectVideo,
  formatBytes,
  getExportDimensions,
  type ExportResult,
} from '../../engine/exporter';
import { formatTime, getProjectDuration, type ExportQuality, type ProjectData } from '../../types';

interface ExportarTabProps {
  project: ProjectData;
  onBeforeExportPause: () => void;
}

export const ExportarTab: React.FC<ExportarTabProps> = ({ project, onBeforeExportPause }) => {
  const formats = useMemo(() => detectSupportedExportFormats(), []);
  const [selectedFormatId, setSelectedFormatId] = useState<string>(formats[0]?.id || 'webm');
  const [quality, setQuality] = useState<ExportQuality>('1080p');
  const [fourKState, setFourKState] = useState<{ checked: boolean; supported: boolean; reason: string | null }>({
    checked: false,
    supported: false,
    reason: null,
  });
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ExportResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const totalDuration = getProjectDuration(project);

  const selectedFormat =
    formats.find((f) => f.id === selectedFormatId) ||
    formats[0] || { id: 'webm', label: 'WebM estándar', mimeType: 'video/webm', ext: 'webm' as const };

  // Real browser/device 4K probe
  useEffect(() => {
    let active = true;
    setFourKState({ checked: false, supported: false, reason: null });
    detectReal4KSupport(selectedFormat.mimeType).then((res) => {
      if (!active) return;
      setFourKState({ checked: true, supported: res.supported, reason: res.reason });
      if (!res.supported && quality === '4k') {
        setQuality('1080p');
      }
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFormat.mimeType]);

  const stats = useMemo(() => estimateExportStats(project, quality), [project, quality]);

  const warnings = useMemo(() => {
    const list: string[] = [];
    if (!project.titleCover.enabled || !project.titleCover.text.trim()) {
      list.push('Falta el título de portada en los primeros segundos.');
    }
    if (project.subtitles.length === 0) {
      list.push('Todavía no agregaste subtítulos al video.');
    }
    const ttsWords = project.sound.ttsText.trim().split(/\s+/).filter(Boolean).length;
    if (ttsWords > 0) {
      const estSpeechSec = ttsWords / (2.3 * (project.sound.ttsRate || 1));
      if (!project.sound.voiceMediaKey) {
        list.push(
          'Tienes texto de narración escrito, pero la voz sintética del navegador no se incrusta sola en el archivo. Graba tu voz en Sonido si deseas incluirla en el video exportado.'
        );
      } else if (estSpeechSec > totalDuration + 0.5 && totalDuration > 0) {
        list.push(
          `La narración (aprox. ${estSpeechSec.toFixed(1)} s) puede cortarse porque dura más que el video (${formatTime(totalDuration)}).`
        );
      }
    }
    return list;
  }, [project, totalDuration]);

  const handleExport = async () => {
    setErrorMsg(null);
    if (result) {
      URL.revokeObjectURL(result.url);
      setResult(null);
    }
    onBeforeExportPause();
    setExporting(true);
    setProgress(0);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const out = await exportProjectVideo(project, {
        mimeType: selectedFormat.mimeType,
        ext: selectedFormat.ext,
        quality,
        onProgress: setProgress,
        signal: controller.signal,
      });
      setResult(out);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo exportar el video.';
      setErrorMsg(msg);
    } finally {
      setExporting(false);
      abortRef.current = null;
    }
  };

  const handleCancel = () => {
    abortRef.current?.abort();
  };

  const handleDownload = () => {
    if (!result) return;
    const a = document.createElement('a');
    a.href = result.url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F1EA]">
          Exportar en alta resolución
        </h2>
        <p className="text-sm text-[#9CA3B5]">
          Sin marca de agua y a resolución real en el lienzo de tu aparato. Duración:{' '}
          <span className="font-mono tabular-nums font-semibold text-[#F5C542]">
            {formatTime(totalDuration)}
          </span>
          .
        </p>
      </div>

      {/* Automatic Recommendation banner */}
      <div className="rounded-2xl border border-[#19D3C5]/35 bg-[#0F1D22] p-3.5 flex items-start gap-2.5">
        <CheckCircle2 className="h-5 w-5 shrink-0 text-[#19D3C5] mt-0.5" />
        <p className="text-xs leading-relaxed text-[#C6F4EF]">
          <strong className="text-white">Recomendado para TikTok y Facebook:</strong>{' '}
          1080p Full HD vertical (<span className="font-mono tabular-nums">1080×1920</span>) ofrece nitidez profesional sin pesar demasiado.
          {project.format !== '9:16' && (
            <span className="block mt-1 text-[#93DBD5]">
              Formato actual: {project.format} ({stats.dims.w}×{stats.dims.h}). Puedes cambiarlo a 9:16 en Editar o con el botón Formato.
            </span>
          )}
        </p>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-2xl border border-[#F5C542]/40 bg-[#1B1811] p-4 space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#F5C542]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>Revisión rápida antes de exportar</span>
          </div>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[#E7D8AD] list-disc pl-5">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Format & Resolution cards */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-5">
        {/* Format */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#9CA3B5]">Formato compatible en este navegador</div>
          {formats.length === 0 ? (
            <p className="text-xs text-[#F7B5AE] bg-[#361B1F] rounded-xl px-3 py-2.5">
              Este navegador no soporta MediaRecorder para grabar video. Prueba en Chrome, Edge o Firefox actualizado.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {formats.map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => setSelectedFormatId(fmt.id)}
                  className={`min-h-[48px] rounded-xl border px-4 text-sm font-semibold text-left transition ${
                    selectedFormat.id === fmt.id
                      ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-[#7EF0E6]'
                      : 'border-[#2A3142] bg-[#161A25] text-[#F4F1EA]'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Resolution options */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[#9CA3B5]">
            Calidad y resolución real ({project.format})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {EXPORT_PROFILES.map((profile) => {
              const is4k = profile.id === '4k';
              const disabled4k = is4k && (!fourKState.checked || !fourKState.supported);
              const dims = getExportDimensions(project.format, profile.id);
              const active = quality === profile.id;

              return (
                <button
                  key={profile.id}
                  type="button"
                  disabled={disabled4k}
                  onClick={() => setQuality(profile.id)}
                  className={`text-left rounded-2xl border p-3.5 transition space-y-1.5 min-h-[82px] ${
                    disabled4k
                      ? 'border-[#252A38] bg-[#0D1017] opacity-60 cursor-not-allowed'
                      : active
                        ? 'border-[#F5C542] bg-[#1A1C24]'
                        : 'border-[#2A3142] bg-[#151924] hover:border-[#19D3C5]/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#F4F1EA] truncate">
                      {profile.label}
                    </span>
                    {profile.badge && (
                      <span className="text-[10px] font-bold text-[#090B0F] bg-[#19D3C5] px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
                        {profile.badge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#F5C542]">
                    <span>
                      {dims.w}×{dims.h}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.mbpsLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profile.fps} fps</span>
                  </div>

                  <div className="text-[11px] text-[#9CA3B5] leading-snug">
                    {is4k && !fourKState.checked
                      ? 'Comprobando soporte 4K en tu aparato...'
                      : is4k && !fourKState.supported
                        ? 'Tu navegador no soporta 4K, usa 1080p'
                        : profile.helper}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pre-export estimate & mobile data warning */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center divide-x divide-[#222735]">
          <div className="px-1">
            <div className="text-[11px] text-[#9CA3B5]">Peso estimado</div>
            <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-[#F5C542]">
              {stats.estimatedMB < 1
                ? `${Math.max(0.1, stats.estimatedMB).toFixed(1)} MB`
                : `~${stats.estimatedMB.toFixed(1)} MB`}
            </div>
          </div>
          <div className="px-1">
            <div className="text-[11px] text-[#9CA3B5]">Tiempo aprox.</div>
            <div className="font-mono text-sm sm:text-base font-bold tabular-nums text-[#F4F1EA]">
              {stats.estimatedSeconds} s
            </div>
          </div>
          <div className="px-1">
            <div className="text-[11px] text-[#9CA3B5]">Resolución</div>
            <div className="font-mono text-xs sm:text-sm font-bold tabular-nums text-[#19D3C5]">
              {stats.dims.w}×{stats.dims.h}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-[#181D2A] px-3 py-2.5 text-xs leading-relaxed text-[#C9CED9]">
          <Wifi className="h-4 w-4 shrink-0 text-[#F5C542] mt-0.5" />
          <p>
            <strong className="text-white">Aviso de datos móviles:</strong> si subes este video sin WiFi gastarás aproximadamente{' '}
            <strong className="text-[#F5C542] font-mono tabular-nums">
              {stats.estimatedMB.toFixed(1)} MB
            </strong>
            . {quality === '4k' ? 'El formato 4K gasta muchísimo más; usa WiFi si puedes.' : quality === '1080p' ? 'Para ahorrar datos, elige la opción Ligera (720p).' : 'La opción Ligera es la que menos datos consume.'}
          </p>
        </div>
      </section>

      {/* Export trigger or live progress */}
      {!exporting ? (
        <button
          type="button"
          onClick={handleExport}
          disabled={project.clips.length === 0 || formats.length === 0}
          className="min-h-[56px] w-full flex items-center justify-center gap-2.5 rounded-2xl bg-[#19D3C5] px-5 text-base font-bold text-[#090B0F] shadow-sm hover:bg-[#3CE4D7] active:scale-[0.99] transition disabled:opacity-35"
        >
          <Film className="h-5 w-5" />
          <span>Exportar en {stats.profile.label}</span>
        </button>
      ) : (
        <div className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
          <div className="flex items-center justify-between text-sm font-semibold text-[#F4F1EA]">
            <span>
              Exportando {stats.dims.w}×{stats.dims.h} ({stats.profile.mbpsLabel})...
            </span>
            <span className="font-mono tabular-nums text-[#F5C542]">{progress}%</span>
          </div>
          <div className="h-3 w-full rounded-full bg-[#1F2433] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#F5C542] to-[#19D3C5] transition-[width] duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-[#9CA3B5]">
            No cierres esta pestaña mientras termina de grabarse tu video ({formatTime(totalDuration)}).
          </p>
          <button
            type="button"
            onClick={handleCancel}
            className="min-h-[44px] w-full flex items-center justify-center gap-2 rounded-xl border border-[#472529] bg-[#211316] text-sm font-semibold text-[#F08A7E]"
          >
            <XCircle className="h-4 w-4" />
            <span>Cancelar exportación</span>
          </button>
        </div>
      )}

      {errorMsg && (
        <p className="text-sm text-[#F7B5AE] bg-[#361B1F] border border-[#52282D] rounded-2xl px-4 py-3">
          {errorMsg}
        </p>
      )}

      {/* Finished export summary */}
      {result && (
        <div className="rounded-2xl border border-[#19D3C5]/40 bg-[#0F1E22] p-4 space-y-4">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[#19D3C5] mt-0.5" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm font-bold text-[#B8FAF4]">Video listo para descargar</div>
              <div className="text-xs text-[#7EF0E6] font-mono tabular-nums truncate">
                {result.filename}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#C6F4EF] font-mono tabular-nums">
                <span>{result.width}×{result.height}</span>
                <span aria-hidden="true">·</span>
                <span>{result.formatLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{formatBytes(result.sizeBytes)}</span>
                <span aria-hidden="true">·</span>
                <span>{formatTime(result.durationSec)}</span>
              </div>
              <div className="text-xs text-[#A3DCD7]">
                Audio mezclado: {result.audioMixed ? 'Incluido' : 'Solo video (sin pistas de audio)'}
              </div>
            </div>
          </div>

          {result.warning && (
            <p className="text-xs text-[#F5C542] bg-[#1B1811] rounded-xl px-3 py-2">
              {result.warning}
            </p>
          )}

          <video
            src={result.url}
            controls
            playsInline
            className="w-full max-h-64 rounded-xl bg-black"
          />

          <button
            type="button"
            onClick={handleDownload}
            className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl bg-[#F5C542] text-[#090B0F] text-sm font-bold hover:bg-[#FFD35C]"
          >
            <Download className="h-5 w-5" />
            <span>Descargar archivo ({formatBytes(result.sizeBytes)})</span>
          </button>
        </div>
      )}
    </div>
  );
};
