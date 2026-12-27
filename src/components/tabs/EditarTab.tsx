import React, { useRef } from 'react';
import {
  ArrowDown,
  ArrowUp,
  FlipHorizontal2,
  ImagePlus,
  RotateCw,
  Scissors,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  formatTime,
  getClipEffectiveDuration,
  type AspectFormat,
  type ClipSpeed,
  type MediaClip,
  type ProjectData,
} from '../../types';

interface EditarTabProps {
  project: ProjectData;
  selectedClipId: string | null;
  currentTime: number;
  isBusy: boolean;
  onSelectClip: (id: string) => void;
  onUploadFiles: (files: FileList) => void;
  onCreateTestImage: () => void;
  onChangeFormat: (format: AspectFormat) => void;
  onUpdateClip: (id: string, patch: Partial<MediaClip>) => void;
  onMoveClip: (id: string, dir: -1 | 1) => void;
  onDeleteClip: (id: string) => void;
  onSplitAtCurrentTime: () => void;
  onRenameProject: (name: string) => void;
}

const FORMATS: Array<{ id: AspectFormat; label: string }> = [
  { id: '9:16', label: 'Vertical' },
  { id: '16:9', label: 'Horizontal' },
  { id: '1:1', label: 'Cuadrado' },
];

const SPEEDS: ClipSpeed[] = [0.5, 1, 1.5, 2];

export const EditarTab: React.FC<EditarTabProps> = ({
  project,
  selectedClipId,
  currentTime,
  isBusy,
  onSelectClip,
  onUploadFiles,
  onCreateTestImage,
  onChangeFormat,
  onUpdateClip,
  onMoveClip,
  onDeleteClip,
  onSplitAtCurrentTime,
  onRenameProject,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const selectedClip = project.clips.find((c) => c.id === selectedClipId) || project.clips[0] || null;

  return (
    <div className="space-y-6">
      {/* Project name */}
      <div className="space-y-1.5">
        <label htmlFor="project-name-input" className="block text-xs font-semibold text-[#9CA3B5]">
          Nombre del video
        </label>
        <input
          id="project-name-input"
          type="text"
          value={project.name}
          onChange={(e) => onRenameProject(e.target.value)}
          placeholder="Escribe un nombre corto"
          className="w-full min-h-[48px] rounded-xl border border-[#262C3C] bg-[#11151E] px-4 text-base text-[#F4F1EA] placeholder:text-[#6B7387] focus:border-[#19D3C5] focus:outline-none focus:ring-2 focus:ring-[#19D3C5]/20"
        />
      </div>

      {/* Add media buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          ref={fileRef}
          type="file"
          accept="video/*,image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              onUploadFiles(e.target.files);
              e.target.value = '';
            }
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={isBusy}
          className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl bg-[#F5C542] px-4 py-3 text-sm font-bold text-[#090B0F] hover:bg-[#FFD35C] active:scale-[0.99] transition whitespace-nowrap disabled:opacity-50"
        >
          <Upload className="h-5 w-5 shrink-0" />
          <span>Subir videos o fotos</span>
        </button>

        <button
          type="button"
          onClick={onCreateTestImage}
          disabled={isBusy}
          className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl border border-[#19D3C5]/50 bg-[#12161F] px-4 py-3 text-sm font-semibold text-[#19D3C5] hover:bg-[#18202C] active:scale-[0.99] transition whitespace-nowrap disabled:opacity-50"
        >
          <ImagePlus className="h-5 w-5 shrink-0" />
          <span>Añadir imagen de prueba</span>
        </button>
      </div>

      {/* Format selector */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#9CA3B5]">Formato del video</div>
        <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-[#10131B] border border-[#222735]">
          {FORMATS.map((f) => {
            const active = project.format === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onChangeFormat(f.id)}
                className={`min-h-[48px] px-2 py-2 rounded-xl text-center transition ${
                  active
                    ? 'bg-[#19D3C5] text-[#090B0F] font-bold shadow-sm'
                    : 'text-[#9CA3B5] hover:text-white'
                }`}
              >
                <div className="text-xs sm:text-sm whitespace-nowrap">{f.label}</div>
                <div className={`text-[11px] font-mono tabular-nums ${active ? 'text-[#090B0F]/80' : 'text-[#737C91]'}`}>
                  {f.id}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Timeline list */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Partes en orden
          </h3>
          <button
            type="button"
            onClick={onSplitAtCurrentTime}
            disabled={project.clips.length === 0}
            className="min-h-[44px] flex items-center gap-1.5 rounded-xl border border-[#F5C542]/45 bg-[#151822] px-3.5 text-xs font-semibold text-[#F5C542] hover:bg-[#1E222F] disabled:opacity-35 whitespace-nowrap"
          >
            <Scissors className="h-4 w-4" />
            <span>Dividir en {formatTime(currentTime)}</span>
          </button>
        </div>

        {project.clips.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2A3142] bg-[#10131B] p-6 text-center text-sm text-[#8C94A8]">
            Todavía no hay partes. Toca &ldquo;Subir videos o fotos&rdquo; o &ldquo;Añadir imagen de prueba&rdquo;.
          </div>
        ) : (
          <div className="space-y-2">
            {project.clips.map((clip, idx) => {
              const isSelected = selectedClip?.id === clip.id;
              const eff = getClipEffectiveDuration(clip);
              return (
                <div
                  key={clip.id}
                  className={`rounded-2xl border p-3 transition flex items-center gap-2 ${
                    isSelected
                      ? 'border-[#F5C542] bg-[#1A1C24]'
                      : 'border-[#222735] bg-[#11151E]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectClip(clip.id)}
                    className="flex-1 min-w-0 text-left flex items-center gap-3 min-h-[44px]"
                  >
                    <span
                      className={`h-9 w-9 shrink-0 rounded-xl flex items-center justify-center font-mono text-sm font-bold tabular-nums ${
                        isSelected
                          ? 'bg-[#F5C542] text-[#090B0F]'
                          : 'bg-[#1D2230] text-[#C9CED9]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F4F1EA] truncate">
                        {clip.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#8C94A8] font-mono tabular-nums">
                        <span className="font-sans">{clip.kind === 'video' ? 'Video' : 'Foto'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTime(eff)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{clip.speed}x</span>
                        {clip.rotation > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{clip.rotation}°</span>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMoveClip(clip.id, -1)}
                      disabled={idx === 0}
                      aria-label="Subir parte"
                      className="min-h-[42px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#2A3142] bg-[#161A25] text-[#F4F1EA] disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoveClip(clip.id, 1)}
                      disabled={idx === project.clips.length - 1}
                      aria-label="Bajar parte"
                      className="min-h-[42px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#2A3142] bg-[#161A25] text-[#F4F1EA] disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteClip(clip.id)}
                      aria-label="Borrar parte"
                      className="min-h-[42px] min-w-[38px] flex items-center justify-center rounded-xl border border-[#472529] bg-[#211316] text-[#F08A7E]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected clip controls */}
      {selectedClip && (
        <div className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 sm:p-5 space-y-5">
          <div className="space-y-0.5">
            <h4 className="font-display text-base font-bold text-[#F4F1EA] truncate">
              Ajustar parte seleccionada: {selectedClip.name}
            </h4>
            <p className="text-xs text-[#8C94A8] font-mono tabular-nums">
              Duración original: {formatTime(selectedClip.duration)} · Final: {formatTime(getClipEffectiveDuration(selectedClip))}
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
                <span>Cortar inicio</span>
                <span className="font-mono tabular-nums text-[#F5C542]">{formatTime(selectedClip.trimStart)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0.2, selectedClip.trimEnd - 0.2)}
                step={0.1}
                value={selectedClip.trimStart}
                onChange={(e) =>
                  onUpdateClip(selectedClip.id, { trimStart: Number(e.target.value) })
                }
                className="xox-slider w-full"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
                <span>Cortar final</span>
                <span className="font-mono tabular-nums text-[#F5C542]">{formatTime(selectedClip.trimEnd)}</span>
              </div>
              <input
                type="range"
                min={Math.min(selectedClip.duration, selectedClip.trimStart + 0.2)}
                max={selectedClip.kind === 'image' ? Math.max(selectedClip.duration, 15) : selectedClip.duration}
                step={0.1}
                value={selectedClip.trimEnd}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateClip(selectedClip.id, {
                    trimEnd: val,
                    duration: selectedClip.kind === 'image' ? Math.max(selectedClip.duration, val) : selectedClip.duration,
                  });
                }}
                className="xox-slider w-full"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#9CA3B5]">Velocidad</div>
            <div className="grid grid-cols-4 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
              {SPEEDS.map((sp) => (
                <button
                  key={sp}
                  type="button"
                  onClick={() => onUpdateClip(selectedClip.id, { speed: sp })}
                  className={`min-h-[44px] rounded-lg font-mono text-sm tabular-nums transition ${
                    selectedClip.speed === sp
                      ? 'bg-[#F5C542] text-[#090B0F] font-bold'
                      : 'text-[#9CA3B5]'
                  }`}
                >
                  {sp}x
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateClip(selectedClip.id, {
                  rotation: (((selectedClip.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                })
              }
              className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl border border-[#2A3142] bg-[#161A25] px-3 text-xs font-semibold text-[#F4F1EA] hover:border-[#F5C542]/50 whitespace-nowrap"
            >
              <RotateCw className="h-4 w-4 text-[#F5C542]" />
              <span>Girar 90°</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateClip(selectedClip.id, { flipX: !selectedClip.flipX })}
              className={`min-h-[48px] flex items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${
                selectedClip.flipX
                  ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-[#19D3C5]'
                  : 'border-[#2A3142] bg-[#161A25] text-[#F4F1EA]'
              }`}
            >
              <FlipHorizontal2 className="h-4 w-4" />
              <span>Voltear</span>
            </button>

            {selectedClip.kind === 'image' && (
              <button
                type="button"
                onClick={() => onUpdateClip(selectedClip.id, { kenBurns: !selectedClip.kenBurns })}
                className={`col-span-2 sm:col-span-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap ${
                  selectedClip.kenBurns
                    ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-[#19D3C5]'
                    : 'border-[#2A3142] bg-[#161A25] text-[#F4F1EA]'
                }`}
              >
                <span>Zoom suave: {selectedClip.kenBurns ? 'Sí' : 'No'}</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
