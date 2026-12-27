import React from 'react';
import { Clapperboard, FolderOpen, ImagePlus, Music, Plus, Trash2 } from 'lucide-react';
import { VIDEO_TEMPLATES } from '../../templates';
import { formatTime, getProjectDuration, type ProjectData, type VideoTemplate } from '../../types';

interface InicioTabProps {
  projects: ProjectData[];
  activeProjectId: string;
  onNewProject: () => void;
  onOpenProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onApplyTemplate: (template: VideoTemplate) => void;
  onCreateTestImage: () => void;
  onOpenMovieMode: () => void;
  isBusy: boolean;
}

export const InicioTab: React.FC<InicioTabProps> = ({
  projects,
  activeProjectId,
  onNewProject,
  onOpenProject,
  onDeleteProject,
  onApplyTemplate,
  onCreateTestImage,
  onOpenMovieMode,
  isBusy,
}) => {
  return (
    <div className="space-y-8">
      {/* Main actions */}
      <section className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F1EA]">
            Empieza tu video
          </h2>
          <p className="text-sm leading-relaxed text-[#9CA3B5]">
            Todo se guarda en tu aparato. Sin cuenta, sin pagos y sin subir archivos a servidores.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenMovieMode}
          disabled={isBusy}
          className="min-h-[60px] w-full flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#19D3C5] px-5 py-3.5 text-base font-extrabold text-[#090B0F] hover:brightness-105 active:scale-[0.99] transition shadow-lg shadow-[#19D3C5]/15 disabled:opacity-50"
        >
          <Clapperboard className="h-5 w-5 shrink-0" />
          <span className="text-center leading-tight">Crear película / anime / documental</span>
        </button>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onNewProject}
            disabled={isBusy}
            className="min-h-[54px] w-full flex items-center justify-center gap-2.5 rounded-2xl bg-[#F5C542] px-5 py-3 text-base font-bold text-[#090B0F] hover:bg-[#FFD35C] active:scale-[0.99] transition whitespace-nowrap disabled:opacity-50"
          >
            <Plus className="h-5 w-5 shrink-0" />
            <span>Nuevo video</span>
          </button>

          <button
            type="button"
            onClick={onCreateTestImage}
            disabled={isBusy}
            className="min-h-[54px] w-full flex items-center justify-center gap-2.5 rounded-2xl border border-[#19D3C5]/50 bg-[#12161F] px-5 py-3 text-base font-semibold text-[#19D3C5] hover:bg-[#18202C] active:scale-[0.99] transition whitespace-nowrap disabled:opacity-50"
          >
            <ImagePlus className="h-5 w-5 shrink-0" />
            <span>Crear imagen de prueba</span>
          </button>
        </div>
      </section>

      {/* B) Wide gallery of 17 ready-to-use templates */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold tracking-tight text-[#F4F1EA]">
              Galería de plantillas listas
            </h3>
            <p className="text-sm text-[#9CA3B5]">
              Un toque para cargar formato, título, estilo de subtítulos, filtro, transición y música generada en tu aparato.
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#F5C542]">
            {VIDEO_TEMPLATES.length} plantillas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {VIDEO_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onApplyTemplate(tpl)}
              disabled={isBusy}
              className="group text-left rounded-2xl border border-[#222735] bg-[#11151E] overflow-hidden hover:border-[#F5C542]/65 active:scale-[0.99] transition disabled:opacity-50 flex flex-col"
            >
              {/* Visual preview header with template colors and example title */}
              <div
                className="relative px-4 py-4 flex flex-col justify-between min-h-[104px]"
                style={{
                  background: `linear-gradient(135deg, ${tpl.accentHex} 0%, ${tpl.secondaryHex} 100%)`,
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-white/85">
                  <span>{tpl.format}</span>
                  <span className="flex items-center gap-1 truncate">
                    <Music className="h-3 w-3 shrink-0" />
                    <span className="truncate font-sans">{tpl.musicLabel}</span>
                  </span>
                </div>
                <div
                  className="font-display text-base font-extrabold leading-tight line-clamp-2 drop-shadow-sm"
                  style={{ color: tpl.titleColor }}
                >
                  {tpl.titleText}
                </div>
              </div>

              {/* Card footer metadata */}
              <div className="p-3.5 space-y-1.5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="font-display text-sm font-bold text-[#F4F1EA] truncate">
                    {tpl.name}
                  </div>
                  <div className="text-xs text-[#9CA3B5] truncate">{tpl.tagline}</div>
                </div>
                <div className="text-[11px] text-[#7E879C] truncate pt-1">
                  Tocar para aplicar e ir a Editar
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Local projects */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-xl font-bold tracking-tight text-[#F4F1EA]">
            Tus proyectos guardados
          </h3>
          <span className="text-xs text-[#8C94A8] font-mono tabular-nums shrink-0">
            {projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}
          </span>
        </div>

        {projects.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2A3142] bg-[#10131B] p-6 text-center text-sm text-[#8C94A8]">
            Aún no hay proyectos guardados. Crea uno nuevo o elige una plantilla arriba.
          </div>
        ) : (
          <div className="divide-y divide-[#1E2330] rounded-2xl border border-[#222735] bg-[#11151E] overflow-hidden">
            {projects.map((proj) => {
              const isCurrent = proj.id === activeProjectId;
              const dur = getProjectDuration(proj);
              const dateStr = new Date(proj.updatedAt).toLocaleDateString('es-ES', {
                day: '2-digit',
                month: 'short',
              });
              return (
                <div
                  key={proj.id}
                  className={`flex items-center justify-between gap-3 p-4 ${
                    isCurrent ? 'bg-[#1A1D26]' : 'bg-[#11151E]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onOpenProject(proj.id)}
                    className="min-w-0 flex-1 text-left flex items-center gap-3 min-h-[44px]"
                  >
                    <FolderOpen
                      className={`h-5 w-5 shrink-0 ${
                        isCurrent ? 'text-[#F5C542]' : 'text-[#7E879C]'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#F4F1EA] truncate">
                        {proj.name}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-[#8C94A8] font-mono tabular-nums">
                        <span>{proj.clips.length} partes</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatTime(dur)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#19D3C5]">{proj.format}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans">{dateStr}</span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj.id)}
                      className={`min-h-[42px] px-3.5 rounded-xl text-xs font-semibold border whitespace-nowrap ${
                        isCurrent
                          ? 'border-[#F5C542]/50 bg-[#F5C542]/15 text-[#F5C542]'
                          : 'border-[#2A3142] bg-[#161A25] text-[#E5E2D9] hover:border-[#19D3C5]/50'
                      }`}
                    >
                      {isCurrent ? 'Abierto' : 'Abrir'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteProject(proj.id)}
                      aria-label={`Borrar ${proj.name}`}
                      className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-[#F08A7E] hover:bg-[#3A1E20] transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
