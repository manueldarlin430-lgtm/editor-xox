import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Plus, Trash2 } from 'lucide-react';
import { SUBTITLE_THEME_PRESETS } from '../../templates';
import {
  DEFAULT_SUBTITLE_STYLE,
  SUBTITLE_COLOR_MAP,
  createId,
  formatTime,
  type ProjectData,
  type SubtitleBgMode,
  type SubtitleColor,
  type SubtitleItem,
  type SubtitlePosition,
  type SubtitleSizePreset,
  type SubtitleStyle,
} from '../../types';

interface SubtitulosTabProps {
  project: ProjectData;
  currentTime: number;
  totalDuration: number;
  onChangeSubtitles: (subs: SubtitleItem[]) => void;
  onUpdateStyle: (patch: Partial<SubtitleStyle>) => void;
  onSeek: (time: number) => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const COLOR_OPTIONS: Array<{ id: SubtitleColor; label: string; bg: string }> = [
  { id: 'white', label: 'Blanco', bg: '#FFFFFF' },
  { id: 'yellow', label: 'Amarillo', bg: '#FFE14D' },
  { id: 'turquoise', label: 'Turquesa', bg: '#19D3C5' },
  { id: 'gold', label: 'Dorado', bg: '#F5C542' },
  { id: 'pink', label: 'Rosa', bg: '#FF70B8' },
  { id: 'green', label: 'Verde', bg: '#4ADE80' },
  { id: 'red', label: 'Rojo', bg: '#FF5C5C' },
  { id: 'purple', label: 'Morado', bg: '#C084FC' },
  { id: 'orange', label: 'Naranja', bg: '#FF9233' },
  { id: 'sky', label: 'Celeste', bg: '#56CCF2' },
  { id: 'rainbow', label: 'Arcoíris', bg: 'linear-gradient(90deg, #FFE14D, #19D3C5, #FF70B8, #4ADE80)' },
  { id: 'goldTurq', label: 'Oro/Turq.', bg: 'linear-gradient(90deg, #F5C542 0%, #19D3C5 100%)' },
];

const SIZE_PRESETS: Array<{ id: SubtitleSizePreset; label: string; px: number }> = [
  { id: 'sm', label: 'Pequeño', px: 42 },
  { id: 'md', label: 'Mediano', px: 54 },
  { id: 'lg', label: 'Grande', px: 64 },
  { id: 'xl', label: 'Extra', px: 78 },
];

const BG_MODES: Array<{ id: SubtitleBgMode; label: string }> = [
  { id: 'none', label: 'Sin fondo' },
  { id: 'black', label: 'Negro suave' },
  { id: 'color', label: 'De color' },
];

const POSITIONS: Array<{ id: SubtitlePosition; label: string }> = [
  { id: 'top', label: 'Arriba' },
  { id: 'center', label: 'Centro' },
  { id: 'bottom', label: 'Abajo' },
];

const KARAOKE_SWATCHES = ['#FFE14D', '#19D3C5', '#F5C542', '#FF70B8', '#4ADE80', '#FF5C5C', '#FFFFFF'];

export const SubtitulosTab: React.FC<SubtitulosTabProps> = ({
  project,
  currentTime,
  totalDuration,
  onChangeSubtitles,
  onUpdateStyle,
  onSeek,
}) => {
  const style: SubtitleStyle = { ...DEFAULT_SUBTITLE_STYLE, ...(project.subtitleStyle || {}) };

  const [newText, setNewText] = useState('');
  const [newStart, setNewStart] = useState(0);
  const [newEnd, setNewEnd] = useState(2.5);
  const [listening, setListening] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const segStartRef = useRef<number>(0);

  const SpeechCtor =
    typeof window !== 'undefined'
      ? (window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionInstance;
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }).SpeechRecognition ||
        (window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }).webkitSpeechRecognition
      : undefined;

  const speechSupported = Boolean(SpeechCtor);

  useEffect(() => {
    setNewStart(Number(currentTime.toFixed(1)));
    setNewEnd(Number(Math.min(totalDuration || currentTime + 2.5, currentTime + 2.5).toFixed(1)));
  }, [currentTime, totalDuration]);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const ensureSampleVisible = () => {
    const active = project.subtitles.find((s) => currentTime >= s.start && currentTime <= s.end);
    if (!active && project.subtitles.length > 0) {
      onSeek(project.subtitles[0].start + 0.35);
    }
  };

  const applyStyle = (patch: Partial<SubtitleStyle>) => {
    onUpdateStyle(patch);
    ensureSampleVisible();
  };

  const applyThemePreset = (presetId: string, presetStyle: Partial<SubtitleStyle>) => {
    onUpdateStyle({ ...presetStyle, presetId });
    ensureSampleVisible();
  };

  const toggleDictation = () => {
    if (!SpeechCtor) {
      setStatusMsg(
        'Tu navegador no tiene dictado automático de voz (SpeechRecognition). Puedes escribir tus subtítulos manualmente aquí abajo.'
      );
      return;
    }

    if (listening) {
      recRef.current?.stop();
      setListening(false);
      setStatusMsg('Dictado detenido.');
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = 'es-ES';
      rec.continuous = true;
      rec.interimResults = false;
      segStartRef.current = currentTime;

      rec.onresult = (event) => {
        const additions: SubtitleItem[] = [];
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            const phrase = result[0].transcript.trim();
            if (phrase) {
              const start = Number(segStartRef.current.toFixed(1));
              const durationEst = Math.max(1.8, Math.min(5, phrase.split(/\s+/).length * 0.45));
              const end = Number((start + durationEst).toFixed(1));
              segStartRef.current = end;
              additions.push({
                id: createId('sub'),
                start,
                end,
                text: phrase,
                color: 'inherit',
              });
            }
          }
        }
        if (additions.length > 0) {
          const merged = [...project.subtitles, ...additions].sort((a, b) => a.start - b.start);
          onChangeSubtitles(merged);
          setStatusMsg(`Se añadieron ${additions.length} subtítulo(s) con el estilo activo.`);
        }
      };

      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'not-allowed') {
          setStatusMsg('Permiso de micrófono denegado. Actívalo en el navegador para usar subtítulos automáticos.');
        } else {
          setStatusMsg('No se pudo escuchar el micrófono. Prueba de nuevo o añádelo manualmente.');
        }
      };

      rec.onend = () => {
        setListening(false);
      };

      recRef.current = rec;
      rec.start();
      setListening(true);
      setStatusMsg('Escuchando en español (es-ES)... Habla claro y cada frase usará el estilo seleccionado.');
    } catch {
      setListening(false);
      setStatusMsg('No fue posible iniciar el reconocimiento de voz en este navegador.');
    }
  };

  const handleAddManual = () => {
    const clean = newText.trim();
    if (!clean) return;
    const item: SubtitleItem = {
      id: createId('sub'),
      start: Math.max(0, newStart),
      end: Math.max(newStart + 0.5, newEnd),
      text: clean,
      color: 'inherit',
    };
    const next = [...project.subtitles, item].sort((a, b) => a.start - b.start);
    onChangeSubtitles(next);
    setNewText('');
    onSeek(item.start + 0.15);
  };

  const updateItem = (id: string, patch: Partial<SubtitleItem>) => {
    onChangeSubtitles(project.subtitles.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const removeItem = (id: string) => {
    onChangeSubtitles(project.subtitles.filter((s) => s.id !== id));
  };

  const handleResetAllToGalleryColor = () => {
    onChangeSubtitles(project.subtitles.map((s) => ({ ...s, color: 'inherit' })));
    ensureSampleVisible();
  };

  return (
    <div className="space-y-6">
      {/* A) Auto-Subtitle Style Gallery */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
              Galería de estilos de subtítulos
            </h3>
            <p className="text-xs text-[#9CA3B5]">
              Cada cambio se ve en vivo en el canvas y también al exportar.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAllToGalleryColor}
            className="text-xs font-semibold text-[#19D3C5] hover:underline whitespace-nowrap"
          >
            Aplicar a todas las frases
          </button>
        </div>

        {/* Ready-made theme presets */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#C9CED9]">Estilos listos por tema</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {SUBTITLE_THEME_PRESETS.map((preset) => {
              const active = style.presetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyThemePreset(preset.id, preset.style)}
                  className={`rounded-2xl border p-2.5 text-left transition flex flex-col gap-1.5 min-h-[68px] ${
                    active
                      ? 'border-[#F5C542] bg-[#1A1C26]'
                      : 'border-[#252B3B] bg-[#0B0D12] hover:border-[#19D3C5]/55'
                  }`}
                >
                  <div
                    className="w-full rounded-lg px-2 py-1 text-center text-[11px] font-extrabold truncate"
                    style={{
                      backgroundColor: preset.previewBg,
                      color: preset.previewColor,
                    }}
                  >
                    {preset.previewText}
                  </div>
                  <div className="flex items-center justify-between gap-1 px-0.5">
                    <span className="text-xs font-semibold text-[#F4F1EA] truncate">{preset.label}</span>
                    <span className="text-[10px] text-[#8C94A8] truncate">{preset.sample}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Colors grid (10 colors + rainbow + gold/turquoise) */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#C9CED9]">Color de letra</div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {COLOR_OPTIONS.map((c) => {
              const active = style.colorMode === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => applyStyle({ colorMode: c.id, presetId: null })}
                  className={`min-h-[44px] rounded-xl border px-2 py-1.5 flex items-center gap-2 transition ${
                    active
                      ? 'border-[#F5C542] bg-[#1B1D28] text-white font-bold'
                      : 'border-[#252B3B] bg-[#0B0D12] text-[#C9CED9] hover:border-[#19D3C5]/50'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 rounded-full border border-white/25"
                    style={{ background: c.bg }}
                  />
                  <span className="text-[11px] truncate">{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Size presets + fine slider */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#C9CED9]">Tamaño de letra</div>
          <div className="grid grid-cols-4 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
            {SIZE_PRESETS.map((sz) => (
              <button
                key={sz.id}
                type="button"
                onClick={() => applyStyle({ sizePreset: sz.id, sizePx: sz.px, presetId: null })}
                className={`min-h-[42px] rounded-lg text-xs transition ${
                  style.sizePreset === sz.id
                    ? 'bg-[#F5C542] text-[#090B0F] font-bold'
                    : 'text-[#9CA3B5]'
                }`}
              >
                {sz.label}
              </button>
            ))}
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#C9CED9]">
              <span>Ajuste fino de tamaño</span>
              <span className="font-mono tabular-nums text-[#F5C542]">{style.sizePx} px</span>
            </div>
            <input
              type="range"
              min={30}
              max={96}
              step={2}
              value={style.sizePx}
              onChange={(e) => applyStyle({ sizePx: Number(e.target.value), presetId: null })}
              className="xox-slider w-full"
            />
          </div>
        </div>

        {/* Position */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#C9CED9]">Posición en el video</div>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
            {POSITIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyStyle({ position: p.id, presetId: null })}
                className={`min-h-[42px] rounded-lg text-xs transition ${
                  style.position === p.id
                    ? 'bg-[#19D3C5] text-[#090B0F] font-bold'
                    : 'text-[#9CA3B5]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Background box */}
        <div className="space-y-3">
          <div className="text-xs font-semibold text-[#C9CED9]">Fondo detrás de la letra</div>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
            {BG_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => applyStyle({ bgMode: m.id, presetId: null })}
                className={`min-h-[42px] rounded-lg text-xs transition ${
                  style.bgMode === m.id
                    ? 'bg-[#F5C542] text-[#090B0F] font-bold'
                    : 'text-[#9CA3B5]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {style.bgMode === 'color' && (
            <div className="flex items-center gap-3">
              <label className="text-xs text-[#9CA3B5]">Color del fondo</label>
              <input
                type="color"
                value={style.bgColor}
                onChange={(e) => applyStyle({ bgColor: e.target.value, presetId: null })}
                className="h-10 w-20 rounded-lg border border-[#262C3C] bg-[#0B0D12] p-0.5 cursor-pointer"
              />
            </div>
          )}

          {style.bgMode !== 'none' && (
            <div className="space-y-1">
              <div className="flex justify-between text-xs text-[#C9CED9]">
                <span>Oscuridad del fondo</span>
                <span className="font-mono tabular-nums text-[#F5C542]">
                  {Math.round(style.bgOpacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.2}
                max={0.95}
                step={0.05}
                value={style.bgOpacity}
                onChange={(e) => applyStyle({ bgOpacity: Number(e.target.value), presetId: null })}
                className="xox-slider w-full"
              />
            </div>
          )}
        </div>

        {/* Outline & toggles */}
        <div className="space-y-3">
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#C9CED9]">
              <span>Grosor del borde</span>
              <span className="font-mono tabular-nums text-[#F5C542]">{style.outlineWidth} px</span>
            </div>
            <input
              type="range"
              min={0}
              max={20}
              step={1}
              value={style.outlineWidth}
              onChange={(e) => applyStyle({ outlineWidth: Number(e.target.value), presetId: null })}
              className="xox-slider w-full"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => applyStyle({ bold: !style.bold, presetId: null })}
              className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                style.bold
                  ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-[#7EF0E6]'
                  : 'border-[#262C3C] bg-[#0B0D12] text-[#9CA3B5]'
              }`}
            >
              Negrita
            </button>
            <button
              type="button"
              onClick={() => applyStyle({ uppercase: !style.uppercase, presetId: null })}
              className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                style.uppercase
                  ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-[#7EF0E6]'
                  : 'border-[#262C3C] bg-[#0B0D12] text-[#9CA3B5]'
              }`}
            >
              MAYÚSC.
            </button>
            <button
              type="button"
              onClick={() => applyStyle({ shadow: !style.shadow, presetId: null })}
              className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                style.shadow
                  ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-[#7EF0E6]'
                  : 'border-[#262C3C] bg-[#0B0D12] text-[#9CA3B5]'
              }`}
            >
              Sombra
            </button>
            <button
              type="button"
              onClick={() => applyStyle({ karaoke: !style.karaoke, presetId: null })}
              className={`min-h-[44px] rounded-xl border text-xs font-bold transition ${
                style.karaoke
                  ? 'border-[#F5C542] bg-[#F5C542] text-[#090B0F]'
                  : 'border-[#262C3C] bg-[#0B0D12] text-[#9CA3B5]'
              }`}
            >
              Karaoke
            </button>
          </div>

          {style.karaoke && (
            <div className="space-y-2 rounded-xl border border-[#F5C542]/30 bg-[#181611] p-3">
              <div className="text-xs font-medium text-[#F5C542]">
                Color que ilumina la palabra actual (karaoke):
              </div>
              <div className="flex flex-wrap gap-2">
                {KARAOKE_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`Karaoke ${hex}`}
                    onClick={() => applyStyle({ karaokeColor: hex, presetId: null })}
                    className={`h-9 w-9 rounded-lg border-2 ${
                      style.karaokeColor.toUpperCase() === hex
                        ? 'border-white scale-110'
                        : 'border-[#2A3142]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Auto dictation */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Subtítulos automáticos (es-ES)
          </h3>
          <p className="text-xs text-[#9CA3B5]">
            {speechSupported
              ? 'Pulsa el botón y habla para crear subtítulos al instante con el estilo que elegiste.'
              : 'Aviso: este navegador no soporta reconocimiento automático de voz (Web Speech API). Usa el formulario manual abajo.'}
          </p>
        </div>

        <button
          type="button"
          onClick={toggleDictation}
          className={`min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold transition ${
            listening
              ? 'bg-[#D64B4B] text-white'
              : speechSupported
                ? 'bg-[#19D3C5] text-[#090B0F] hover:bg-[#3CE4D7]'
                : 'bg-[#1E2330] text-[#8C94A8]'
          }`}
        >
          {listening ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
          <span>{listening ? 'Detener dictado' : 'Subtítulos automáticos por voz'}</span>
        </button>

        {statusMsg && (
          <p className="text-xs leading-relaxed text-[#D8DCE6] bg-[#181D2A] rounded-xl px-3 py-2.5">
            {statusMsg}
          </p>
        )}
      </section>

      {/* Add manual subtitle */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
          Añadir subtítulo manual
        </h3>

        <textarea
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          rows={2}
          placeholder="Escribe la frase que aparecerá en pantalla..."
          className="w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 py-3 text-base text-[#F4F1EA] placeholder:text-[#6B7387] focus:border-[#19D3C5] focus:outline-none focus:ring-2 focus:ring-[#19D3C5]/20"
        />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#9CA3B5]">Inicio (seg)</label>
            <input
              type="number"
              min={0}
              step={0.1}
              value={newStart}
              onChange={(e) => setNewStart(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[44px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 font-mono text-sm tabular-nums text-[#F4F1EA]"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#9CA3B5]">Fin (seg)</label>
            <input
              type="number"
              min={0.2}
              step={0.1}
              value={newEnd}
              onChange={(e) => setNewEnd(Math.max(0.2, Number(e.target.value)))}
              className="w-full min-h-[44px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 font-mono text-sm tabular-nums text-[#F4F1EA]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleAddManual}
          disabled={!newText.trim()}
          className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl bg-[#F5C542] text-[#090B0F] text-sm font-bold hover:bg-[#FFD35C] disabled:opacity-35"
        >
          <Plus className="h-5 w-5" />
          <span>Añadir subtítulo</span>
        </button>
      </section>

      {/* Editable list */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Lista editable
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#8C94A8]">
            {project.subtitles.length} frases
          </span>
        </div>

        {project.subtitles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2A3142] bg-[#10131B] p-6 text-center text-sm text-[#8C94A8]">
            Aún no hay subtítulos. Se mostrarán con el estilo que elijas en la galería.
          </div>
        ) : (
          <div className="space-y-3">
            {project.subtitles.map((sub) => {
              const chipLabel =
                sub.color === 'inherit'
                  ? 'Usar galería'
                  : COLOR_OPTIONS.find((c) => c.id === sub.color)?.label || 'Color';
              const dotColor =
                sub.color === 'inherit'
                  ? style.colorMode === 'rainbow'
                    ? 'linear-gradient(90deg, #FFE14D, #19D3C5, #FF70B8)'
                    : style.colorMode === 'goldTurq'
                      ? 'linear-gradient(90deg, #F5C542, #19D3C5)'
                      : SUBTITLE_COLOR_MAP[style.colorMode]
                  : sub.color === 'rainbow'
                    ? 'linear-gradient(90deg, #FFE14D, #19D3C5, #FF70B8)'
                    : sub.color === 'goldTurq'
                      ? 'linear-gradient(90deg, #F5C542, #19D3C5)'
                      : SUBTITLE_COLOR_MAP[sub.color];
              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-[#222735] bg-[#11151E] p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSeek(sub.start + 0.2)}
                      className="min-h-[36px] font-mono text-xs tabular-nums text-[#19D3C5] font-semibold hover:underline"
                    >
                      Ver en {formatTime(sub.start)} – {formatTime(sub.end)}
                    </button>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={sub.color}
                        aria-label="Color de esta frase"
                        onChange={(e) =>
                          updateItem(sub.id, { color: e.target.value as SubtitleColor | 'inherit' })
                        }
                        className="min-h-[38px] rounded-lg border border-[#2A3142] bg-[#161A25] px-2 text-[11px] font-semibold text-[#F4F1EA]"
                        title={chipLabel}
                      >
                        <option value="inherit">Galería</option>
                        {COLOR_OPTIONS.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <span
                        aria-hidden="true"
                        className="h-4 w-4 rounded-full border border-white/25 shrink-0"
                        style={{ background: dotColor }}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(sub.id)}
                        aria-label="Borrar subtítulo"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#F08A7E] hover:bg-[#3A1E20]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={sub.text}
                    onChange={(e) => updateItem(sub.id, { text: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      step={0.1}
                      value={sub.start}
                      aria-label="Inicio subtítulo"
                      onChange={(e) =>
                        updateItem(sub.id, { start: Math.max(0, Number(e.target.value)) })
                      }
                      className="min-h-[40px] rounded-lg border border-[#262C3C] bg-[#0B0D12] px-2.5 font-mono text-xs tabular-nums text-[#F4F1EA]"
                    />
                    <input
                      type="number"
                      min={0.2}
                      step={0.1}
                      value={sub.end}
                      aria-label="Fin subtítulo"
                      onChange={(e) =>
                        updateItem(sub.id, { end: Math.max(sub.start + 0.2, Number(e.target.value)) })
                      }
                      className="min-h-[40px] rounded-lg border border-[#262C3C] bg-[#0B0D12] px-2.5 font-mono text-xs tabular-nums text-[#F4F1EA]"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
