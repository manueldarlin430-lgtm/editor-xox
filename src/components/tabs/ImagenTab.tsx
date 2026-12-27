import React from 'react';
import { RotateCcw } from 'lucide-react';
import type { FilterId, ImageSettings, ProjectData } from '../../types';

interface ImagenTabProps {
  project: ProjectData;
  onUpdateImage: (patch: Partial<ImageSettings>) => void;
}

const FILTERS: Array<{ id: FilterId; label: string; swatch: string }> = [
  { id: 'none', label: 'Ninguno', swatch: 'linear-gradient(135deg, #9EA4B2, #4A5161)' },
  { id: 'warm', label: 'Cálido', swatch: 'linear-gradient(135deg, #F5C542, #C96A32)' },
  { id: 'cool', label: 'Frío', swatch: 'linear-gradient(135deg, #19D3C5, #1F5B78)' },
  { id: 'bw', label: 'Blanco y negro', swatch: 'linear-gradient(135deg, #E5E5E5, #2E2E2E)' },
  { id: 'vivid', label: 'Vivo', swatch: 'linear-gradient(135deg, #FF8E53, #19D3C5)' },
];

export const ImagenTab: React.FC<ImagenTabProps> = ({ project, onUpdateImage }) => {
  const { image } = project;

  const resetAdjustments = () => {
    onUpdateImage({
      filter: 'none',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      sharpness: 0,
    });
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">Filtros</h3>
          <button
            type="button"
            onClick={resetAdjustments}
            className="min-h-[40px] flex items-center gap-1.5 rounded-xl border border-[#2A3142] bg-[#161A25] px-3 text-xs font-semibold text-[#F4F1EA] hover:border-[#F5C542]/50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#F5C542]" />
            <span>Restablecer</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {FILTERS.map((f) => {
            const active = image.filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onUpdateImage({ filter: f.id })}
                className={`min-h-[60px] rounded-2xl border p-3 flex items-center gap-2.5 text-left transition ${
                  active
                    ? 'border-[#F5C542] bg-[#1B1D26]'
                    : 'border-[#222735] bg-[#11151E] hover:border-[#19D3C5]/50'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-8 w-8 shrink-0 rounded-lg"
                  style={{ background: f.swatch }}
                />
                <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] leading-tight">
                  {f.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-5">
        <h3 className="font-display text-lg font-bold text-[#F4F1EA]">Ajustes de luz y color</h3>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Brillo</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{image.brightness}%</span>
          </div>
          <input
            type="range"
            min={50}
            max={150}
            step={1}
            value={image.brightness}
            onChange={(e) => onUpdateImage({ brightness: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Contraste</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{image.contrast}%</span>
          </div>
          <input
            type="range"
            min={50}
            max={150}
            step={1}
            value={image.contrast}
            onChange={(e) => onUpdateImage({ contrast: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Saturación</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{image.saturation}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={200}
            step={1}
            value={image.saturation}
            onChange={(e) => onUpdateImage({ saturation: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Nitidez aproximada</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{image.sharpness}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={image.sharpness}
            onChange={(e) => onUpdateImage({ sharpness: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>
      </section>

      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#F4F1EA]">Fondo y transición</h3>

        <label className="flex items-start justify-between gap-3 min-h-[48px] cursor-pointer">
          <div>
            <div className="text-sm font-semibold text-[#F4F1EA]">Fondo borroso para llenar vertical</div>
            <div className="text-xs text-[#9CA3B5]">
              Evita barras negras cuando una foto horizontal está en formato 9:16.
            </div>
          </div>
          <input
            type="checkbox"
            checked={image.blurBackground}
            onChange={(e) => onUpdateImage({ blurBackground: e.target.checked })}
            className="mt-1 h-5 w-5 shrink-0 accent-[#19D3C5]"
          />
        </label>

        <div className="border-t border-[#1E2330] pt-4 space-y-3">
          <label className="flex items-start justify-between gap-3 min-h-[48px] cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-[#F4F1EA]">Transición suave fundido</div>
              <div className="text-xs text-[#9CA3B5]">
                Mezcla suavemente el final de una parte con el inicio de la siguiente.
              </div>
            </div>
            <input
              type="checkbox"
              checked={image.fadeTransition}
              onChange={(e) => onUpdateImage({ fadeTransition: e.target.checked })}
              className="mt-1 h-5 w-5 shrink-0 accent-[#19D3C5]"
            />
          </label>

          {image.fadeTransition && (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
                <span>Duración del fundido</span>
                <span className="font-mono tabular-nums text-[#F5C542]">{image.fadeDuration.toFixed(2)} s</span>
              </div>
              <input
                type="range"
                min={0.25}
                max={1.0}
                step={0.05}
                value={image.fadeDuration}
                onChange={(e) => onUpdateImage({ fadeDuration: Number(e.target.value) })}
                className="xox-slider w-full"
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
