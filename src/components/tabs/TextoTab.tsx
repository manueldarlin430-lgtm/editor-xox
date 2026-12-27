import React from 'react';
import { Download } from 'lucide-react';
import type { ExtraTextOverlay, ProjectData, TextAnimation, TitleCoverSettings } from '../../types';

interface TextoTabProps {
  project: ProjectData;
  onUpdateTitle: (patch: Partial<TitleCoverSettings>) => void;
  onUpdateExtra: (patch: Partial<ExtraTextOverlay>) => void;
  onDownloadCover: () => void;
}

const SWATCHES = ['#FFFFFF', '#FFE066', '#19D3C5', '#FFD6BA', '#F9A8D4', '#090B0F'];

const ANIMS: Array<{ id: TextAnimation; label: string }> = [
  { id: 'none', label: 'Sin efecto' },
  { id: 'fade', label: 'Aparecer' },
  { id: 'slideUp', label: 'Subir suave' },
];

export const TextoTab: React.FC<TextoTabProps> = ({
  project,
  onUpdateTitle,
  onUpdateExtra,
  onDownloadCover,
}) => {
  const { titleCover, extraText } = project;

  return (
    <div className="space-y-6">
      {/* Cover download */}
      <button
        type="button"
        onClick={onDownloadCover}
        className="min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl bg-[#19D3C5] px-4 text-sm font-bold text-[#090B0F] hover:bg-[#3CE4D7] active:scale-[0.99] transition"
      >
        <Download className="h-5 w-5" />
        <span>Descargar portada PNG del cuadro actual</span>
      </button>

      {/* Big first-frame title */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
              Título de portada
            </h3>
            <p className="text-xs text-[#9CA3B5]">Se muestra grande en los primeros segundos.</p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={titleCover.enabled}
              onChange={(e) => onUpdateTitle({ enabled: e.target.checked })}
              className="h-5 w-5 accent-[#F5C542]"
            />
            <span className="text-sm font-semibold text-[#F4F1EA]">Activo</span>
          </label>
        </div>

        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#9CA3B5]">Título grande</label>
            <input
              type="text"
              value={titleCover.text}
              onChange={(e) => onUpdateTitle({ text: e.target.value })}
              placeholder="Ej: Receta en 15 minutos"
              className="w-full min-h-[48px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 text-base text-[#F4F1EA]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#9CA3B5]">Subtítulo corto (opcional)</label>
            <input
              type="text"
              value={titleCover.subtitle}
              onChange={(e) => onUpdateTitle({ subtitle: e.target.value })}
              placeholder="Ej: Fácil y económico"
              className="w-full min-h-[44px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
              <span>Duración del título inicial</span>
              <span className="font-mono tabular-nums text-[#F5C542]">{titleCover.duration.toFixed(1)} s</span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              step={0.5}
              value={titleCover.duration}
              onChange={(e) => onUpdateTitle({ duration: Number(e.target.value) })}
              className="xox-slider w-full"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#9CA3B5]">Color de letra</label>
              <input
                type="color"
                value={titleCover.color}
                onChange={(e) => onUpdateTitle({ color: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] p-1 cursor-pointer"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#9CA3B5]">Fondo suave</label>
              <input
                type="color"
                value={titleCover.bgColor}
                onChange={(e) => onUpdateTitle({ bgColor: e.target.value })}
                className="h-11 w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] p-1 cursor-pointer"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Extra animated text */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
              Texto extra animado
            </h3>
            <p className="text-xs text-[#9CA3B5]">Para llamados, recetas o recordatorios.</p>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer min-h-[44px]">
            <input
              type="checkbox"
              checked={extraText.enabled}
              onChange={(e) => onUpdateExtra({ enabled: e.target.checked })}
              className="h-5 w-5 accent-[#F5C542]"
            />
            <span className="text-sm font-semibold text-[#F4F1EA]">Activo</span>
          </label>
        </div>

        <input
          type="text"
          value={extraText.text}
          onChange={(e) => onUpdateExtra({ text: e.target.value })}
          placeholder="Ej: Sígueme para la parte 2"
          className="w-full min-h-[48px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 text-base text-[#F4F1EA]"
        />

        <div className="space-y-2">
          <div className="text-xs font-medium text-[#9CA3B5]">Color rápido</div>
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Color ${hex}`}
                onClick={() => onUpdateExtra({ color: hex })}
                className={`h-11 w-11 rounded-xl border-2 transition ${
                  extraText.color.toUpperCase() === hex
                    ? 'border-[#19D3C5] scale-105'
                    : 'border-[#2A3142]'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-medium text-[#9CA3B5]">Animación de entrada</div>
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
            {ANIMS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onUpdateExtra({ animation: a.id })}
                className={`min-h-[44px] rounded-lg text-xs font-semibold transition ${
                  extraText.animation === a.id
                    ? 'bg-[#F5C542] text-[#090B0F] font-bold'
                    : 'text-[#9CA3B5]'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center justify-between min-h-[44px] rounded-xl bg-[#181D2A] px-3.5 cursor-pointer">
          <span className="text-sm font-medium text-[#F4F1EA]">Sombra y borde legible</span>
          <input
            type="checkbox"
            checked={extraText.shadow}
            onChange={(e) => onUpdateExtra({ shadow: e.target.checked })}
            className="h-5 w-5 accent-[#F5C542]"
          />
        </label>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Altura en pantalla</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{Math.round(extraText.positionY * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.12}
            max={0.88}
            step={0.02}
            value={extraText.positionY}
            onChange={(e) => onUpdateExtra({ positionY: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Tamaño</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{extraText.size} px</span>
          </div>
          <input
            type="range"
            min={24}
            max={68}
            step={2}
            value={extraText.size}
            onChange={(e) => onUpdateExtra({ size: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>
      </section>
    </div>
  );
};
