import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clapperboard,
  Download,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Maximize2,
  Music,
  Scissors,
  Subtitles,
  Type,
  Volume2,
  Wand2,
} from 'lucide-react';
import { CanvasPreview, type CanvasPreviewHandle } from './components/CanvasPreview';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AyudaTab } from './components/tabs/AyudaTab';
import { EditarTab } from './components/tabs/EditarTab';
import { ExportarTab } from './components/tabs/ExportarTab';
import { ImagenIATab } from './components/tabs/ImagenIATab';
import { ImagenTab } from './components/tabs/ImagenTab';
import { InicioTab } from './components/tabs/InicioTab';
import { PeliculaTab } from './components/tabs/PeliculaTab';
import { SonidoTab } from './components/tabs/SonidoTab';
import { SubtitulosTab } from './components/tabs/SubtitulosTab';
import { TextoTab } from './components/tabs/TextoTab';
import { mediaCache, probeMediaDuration } from './engine/mediaCache';
import { generateTemplateMusicWav } from './engine/musicSynth';
import { downloadCoverPNG, getClipAtTime } from './engine/renderer';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  deleteProject,
  loadActiveProjectId,
  loadProjects,
  saveMediaBlob,
  saveProject,
  setActiveProjectId,
} from './storage';
import { generateTestSceneBlob } from './testScene';
import {
  DEFAULT_SUBTITLE_STYLE,
  createEmptyProject,
  createId,
  getClipEffectiveDuration,
  getProjectDuration,
  type AspectFormat,
  type ExtraTextOverlay,
  type ImageSettings,
  type MediaClip,
  type ProjectData,
  type SoundSettings,
  type SubtitleItem,
  type SubtitleStyle,
  type TabId,
  type TitleCoverSettings,
  type VideoTemplate,
} from './types';

const TABS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'inicio', label: 'Inicio', icon: Home },
  { id: 'pelicula', label: 'Película', icon: Clapperboard },
  { id: 'editar', label: 'Editar', icon: Scissors },
  { id: 'subtitulos', label: 'Subtítulos', icon: Subtitles },
  { id: 'texto', label: 'Texto', icon: Type },
  { id: 'imagen', label: 'Imagen', icon: ImageIcon },
  { id: 'imagenIA', label: 'Imagen IA', icon: Wand2 },
  { id: 'sonido', label: 'Sonido', icon: Volume2 },
  { id: 'ayuda', label: 'Ayuda', icon: HelpCircle },
  { id: 'exportar', label: 'Exportar', icon: Download },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('editar');
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [project, setProject] = useState<ProjectData>(() => createEmptyProject('Mi primer video'));
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [mediaVersion, setMediaVersion] = useState(0);
  const [isBusy, setIsBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  const previewRef = useRef<CanvasPreviewHandle>(null);
  const toastTimerRef = useRef<number | null>(null);
  const { isOnline } = usePWAInstall();

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  // Load saved projects on boot, or create a ready-to-play sample with a Canvas test scene
  useEffect(() => {
    let cancelled = false;
    async function boot() {
      const saved = loadProjects();
      if (saved.length > 0) {
        const activeId = loadActiveProjectId();
        const chosen = saved.find((p) => p.id === activeId) || saved[0];
        if (!cancelled) {
          setProjects(saved);
          setProject(chosen);
          setSelectedClipId(chosen.clips[0]?.id || null);
        }
        await mediaCache.ensureProjectMedia(
          chosen.clips,
          chosen.sound.musicMediaKey,
          chosen.sound.voiceMediaKey
        );
        if (!cancelled) {
          setMediaVersion((v) => v + 1);
          setInitialized(true);
        }
        return;
      }

      const starter = createEmptyProject('Video de prueba');
      starter.format = '9:16';
      starter.titleCover = {
        enabled: true,
        text: 'Tu historia aquí',
        subtitle: 'Listo para editar en EDITOR XOX',
        color: '#FFE9A8',
        bgColor: '#0B0D12',
        duration: 3,
      };
      starter.subtitles = [
        {
          id: createId('sub'),
          start: 0.2,
          end: 2.8,
          text: 'Toca Reproducir para ver la vista previa',
          color: 'inherit',
        },
        {
          id: createId('sub'),
          start: 2.9,
          end: 4.9,
          text: 'Sube tus videos o usa una plantilla',
          color: 'inherit',
        },
      ];
      try {
        const blob = await generateTestSceneBlob(null, 0);
        const key = createId('media');
        await saveMediaBlob(key, blob);
        const clip: MediaClip = {
          id: createId('clip'),
          name: 'Imagen de prueba 1',
          kind: 'image',
          mediaKey: key,
          duration: 5,
          trimStart: 0,
          trimEnd: 5,
          speed: 1,
          rotation: 0,
          flipX: false,
          kenBurns: true,
          volume: 1,
        };
        starter.clips = [clip];
        await mediaCache.load(key, 'image');
      } catch (err) {
        console.warn('No se pudo crear la escena inicial:', err);
      }

      if (!cancelled) {
        const list = saveProject(starter);
        setProjects(list);
        setProject(starter);
        setSelectedClipId(starter.clips[0]?.id || null);
        setMediaVersion((v) => v + 1);
        setInitialized(true);
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!initialized) return;
    const timer = window.setTimeout(() => {
      const updated = saveProject(project);
      setProjects(updated);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [project, initialized]);

  const mutateProject = useCallback((updater: (prev: ProjectData) => ProjectData) => {
    setProject((prev) => updater(prev));
  }, []);

  const handleStopAtEnd = useCallback(() => {
    setIsPlaying(false);
  }, []);

  const handleNewProject = async () => {
    setIsPlaying(false);
    const fresh = createEmptyProject(`Video ${projects.length + 1}`);
    const list = saveProject(fresh);
    setProjects(list);
    setProject(fresh);
    setSelectedClipId(null);
    setCurrentTime(0);
    setActiveTab('editar');
    notify('Nuevo video creado. Sube archivos o añade una imagen de prueba.');
  };

  const handleOpenProject = async (id: string) => {
    const found = projects.find((p) => p.id === id);
    if (!found) return;
    setIsPlaying(false);
    setIsBusy(true);
    setActiveProjectId(id);
    await mediaCache.ensureProjectMedia(
      found.clips,
      found.sound.musicMediaKey,
      found.sound.voiceMediaKey
    );
    setProject(found);
    setSelectedClipId(found.clips[0]?.id || null);
    setCurrentTime(0);
    setMediaVersion((v) => v + 1);
    setIsBusy(false);
    setActiveTab('editar');
    notify(`Proyecto abierto: ${found.name}`);
  };

  const handleDeleteProject = async (id: string) => {
    setIsPlaying(false);
    const nextList = await deleteProject(id);
    setProjects(nextList);
    if (project.id === id) {
      if (nextList.length > 0) {
        const next = nextList[0];
        await mediaCache.ensureProjectMedia(
          next.clips,
          next.sound.musicMediaKey,
          next.sound.voiceMediaKey
        );
        setProject(next);
        setSelectedClipId(next.clips[0]?.id || null);
        setMediaVersion((v) => v + 1);
      } else {
        const blank = createEmptyProject('Mi nuevo video');
        setProject(blank);
        setSelectedClipId(null);
      }
      setCurrentTime(0);
    }
    notify('Proyecto borrado del aparato.');
  };

  const handleCreateTestImage = async () => {
    setIsBusy(true);
    try {
      const blob = await generateTestSceneBlob(project.templateId, project.clips.length);
      const key = createId('media');
      await saveMediaBlob(key, blob);
      await mediaCache.load(key, 'image');
      const clip: MediaClip = {
        id: createId('clip'),
        name: `Imagen de prueba ${project.clips.length + 1}`,
        kind: 'image',
        mediaKey: key,
        duration: 4.5,
        trimStart: 0,
        trimEnd: 4.5,
        speed: 1,
        rotation: 0,
        flipX: false,
        kenBurns: true,
        volume: 1,
      };
      mutateProject((prev) => ({ ...prev, clips: [...prev.clips, clip] }));
      setSelectedClipId(clip.id);
      setMediaVersion((v) => v + 1);
      if (activeTab === 'inicio') setActiveTab('editar');
      notify('Imagen de prueba creada en el lienzo.');
    } catch {
      notify('No se pudo generar la imagen de prueba.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleApplyTemplate = async (tpl: VideoTemplate) => {
    setIsPlaying(false);
    setIsBusy(true);
    try {
      const blob = await generateTestSceneBlob(tpl.id, 0);
      const key = createId('media');
      await saveMediaBlob(key, blob);
      await mediaCache.load(key, 'image');

      const clip: MediaClip = {
        id: createId('clip'),
        name: `Escena · ${tpl.name}`,
        kind: 'image',
        mediaKey: key,
        duration: 5,
        trimStart: 0,
        trimEnd: 5,
        speed: 1,
        rotation: 0,
        flipX: false,
        kenBurns: true,
        volume: 1,
      };

      const fresh = createEmptyProject(tpl.name);
      fresh.templateId = tpl.id;
      fresh.format = tpl.format;
      fresh.clips = [clip];
      fresh.image.filter = tpl.filter;
      fresh.image.fadeTransition = tpl.fadeTransition;
      fresh.image.fadeDuration = tpl.fadeDuration;
      fresh.subtitleStyle = {
        ...DEFAULT_SUBTITLE_STYLE,
        ...tpl.subtitleStyle,
        presetId: tpl.id,
      };
      fresh.titleCover = {
        enabled: true,
        text: tpl.titleText,
        subtitle: tpl.titleSubtitle,
        color: tpl.titleColor,
        bgColor: tpl.titleBg,
        duration: 3,
      };
      fresh.extraText = {
        enabled: true,
        text: tpl.extraText,
        color: tpl.extraColor,
        shadow: true,
        animation: 'slideUp',
        positionY: 0.16,
        size: 38,
        start: 0.6,
        end: 0,
      };
      fresh.subtitles = tpl.subtitlesSample.map((s) => ({ ...s, id: createId('sub') }));
      fresh.sound.ttsText = tpl.narrationSample;

      // Generate matching local WAV music (zero external files)
      try {
        const wavBlob = generateTemplateMusicWav(tpl.musicMood, 8);
        const musicKey = createId('music');
        await saveMediaBlob(musicKey, wavBlob);
        await mediaCache.load(musicKey, 'audio');
        fresh.sound.musicMediaKey = musicKey;
        fresh.sound.musicName = tpl.musicLabel;
        fresh.sound.musicVolume = 0.35;
      } catch (err) {
        console.warn('No se pudo sintetizar la música de la plantilla:', err);
      }

      const list = saveProject(fresh);
      setProjects(list);
      setProject(fresh);
      setSelectedClipId(clip.id);
      setCurrentTime(0.4);
      setMediaVersion((v) => v + 1);
      setActiveTab('editar');
      notify(`Plantilla "${tpl.name}" aplicada con subtítulos y música local.`);
    } catch {
      notify('No se pudo cargar la plantilla.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleUploadFiles = async (files: FileList) => {
    setIsBusy(true);
    setIsPlaying(false);
    const added: MediaClip[] = [];
    try {
      for (const file of Array.from(files)) {
        const isVideo = file.type.startsWith('video/');
        const isImage = file.type.startsWith('image/');
        if (!isVideo && !isImage) continue;

        const key = createId('media');
        await saveMediaBlob(key, file);
        const kind = isVideo ? 'video' : 'image';
        const dur = isVideo ? await probeMediaDuration(file, 'video') : 4;
        await mediaCache.load(key, kind);

        added.push({
          id: createId('clip'),
          name: file.name.replace(/\.[^.]+$/, ''),
          kind,
          mediaKey: key,
          duration: Math.max(0.5, Number(dur.toFixed(1))),
          trimStart: 0,
          trimEnd: Math.max(0.5, Number(dur.toFixed(1))),
          speed: 1,
          rotation: 0,
          flipX: false,
          kenBurns: kind === 'image',
          volume: 1,
        });
      }

      if (added.length > 0) {
        mutateProject((prev) => ({ ...prev, clips: [...prev.clips, ...added] }));
        setSelectedClipId(added[added.length - 1].id);
        setMediaVersion((v) => v + 1);
        notify(`Se agregaron ${added.length} archivo(s) a la línea de tiempo.`);
      } else {
        notify('Selecciona archivos de video o imagen válidos.');
      }
    } catch {
      notify('No se pudieron cargar algunos archivos.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateClip = (id: string, patch: Partial<MediaClip>) => {
    mutateProject((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const handleMoveClip = (id: string, dir: -1 | 1) => {
    mutateProject((prev) => {
      const idx = prev.clips.findIndex((c) => c.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.clips.length) return prev;
      const copy = [...prev.clips];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...prev, clips: copy };
    });
  };

  const handleDeleteClip = (id: string) => {
    mutateProject((prev) => {
      const next = prev.clips.filter((c) => c.id !== id);
      if (selectedClipId === id) {
        setSelectedClipId(next[0]?.id || null);
      }
      return { ...prev, clips: next };
    });
    setCurrentTime(0);
    setIsPlaying(false);
  };

  const handleSplitAtCurrentTime = () => {
    const info = getClipAtTime(project.clips, currentTime);
    if (!info) return;
    const { clip, index, localElapsed, duration } = info;
    if (localElapsed < 0.25 || duration - localElapsed < 0.25) {
      notify('Mueve la barra de tiempo un poco hacia el centro de la parte para dividirla.');
      return;
    }
    const splitMediaTime = Number(
      Math.min(clip.trimEnd - 0.15, Math.max(clip.trimStart + 0.15, clip.trimStart + localElapsed * clip.speed)).toFixed(2)
    );
    const firstPart: MediaClip = { ...clip, trimEnd: splitMediaTime };
    const secondPart: MediaClip = {
      ...clip,
      id: createId('clip'),
      name: `${clip.name} (2)`,
      trimStart: splitMediaTime,
    };
    mutateProject((prev) => {
      const copy = [...prev.clips];
      copy.splice(index, 1, firstPart, secondPart);
      return { ...prev, clips: copy };
    });
    setSelectedClipId(secondPart.id);
    notify('Parte dividida en dos justo en el tiempo actual.');
  };

  const handleDownloadCover = () => {
    const canvas = previewRef.current?.getCanvas();
    if (!canvas) return;
    downloadCoverPNG(canvas, `portada-${project.name.toLowerCase().replace(/\s+/g, '-') || 'editor-xox'}.png`);
    notify('Portada PNG descargada del cuadro actual.');
  };

  const handleUploadMusic = async (file: File) => {
    const key = createId('music');
    await saveMediaBlob(key, file);
    await mediaCache.load(key, 'audio');
    mutateProject((prev) => ({
      ...prev,
      sound: { ...prev.sound, musicMediaKey: key, musicName: file.name },
    }));
    notify(`Música añadida: ${file.name}`);
  };

  const handleSaveRecordedVoice = async (blob: Blob, name: string) => {
    const key = createId('voice');
    await saveMediaBlob(key, blob);
    await mediaCache.load(key, 'audio');
    mutateProject((prev) => ({
      ...prev,
      sound: { ...prev.sound, voiceMediaKey: key, voiceName: name },
    }));
    notify('Voz grabada y añadida al proyecto.');
  };

  const handleUseAIImageInVideo = async (
    blob: Blob,
    label: string,
    targetFormat: AspectFormat,
    titleText: string
  ) => {
    setIsBusy(true);
    setIsPlaying(false);
    try {
      const key = createId('aiimg');
      await saveMediaBlob(key, blob);
      await mediaCache.load(key, 'image');
      const clip: MediaClip = {
        id: createId('clip'),
        name: label,
        kind: 'image',
        mediaKey: key,
        duration: 5,
        trimStart: 0,
        trimEnd: 5,
        speed: 1,
        rotation: 0,
        flipX: false,
        kenBurns: true,
        volume: 1,
      };
      mutateProject((prev) => ({
        ...prev,
        format: targetFormat,
        clips: [...prev.clips, clip],
        titleCover:
          prev.clips.length === 0 && titleText
            ? { ...prev.titleCover, enabled: true, text: titleText }
            : prev.titleCover,
      }));
      setSelectedClipId(clip.id);
      setMediaVersion((v) => v + 1);
      setActiveTab('editar');
      notify(`Imagen IA añadida a tu video (${targetFormat}).`);
    } catch {
      notify('No se pudo añadir la imagen IA al proyecto.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleUseMovieAsProject = async (movieProject: ProjectData) => {
    setIsPlaying(false);
    const list = saveProject(movieProject);
    setActiveProjectId(movieProject.id);
    setProjects(list);
    setProject(movieProject);
    setSelectedClipId(movieProject.clips[0]?.id || null);
    setCurrentTime(0);
    setMediaVersion((v) => v + 1);
    setActiveTab('editar');
    notify(`Película "${movieProject.name}" cargada en la línea de tiempo.`);
  };

  const handleCycleFormat = () => {
    const order: AspectFormat[] = ['9:16', '16:9', '1:1'];
    const idx = order.indexOf(project.format);
    const next = order[(idx + 1) % order.length];
    mutateProject((prev) => ({ ...prev, format: next }));
    notify(`Formato cambiado a ${next}`);
  };

  const totalDuration = getProjectDuration(project);
  const showPreviewOnMobile =
    activeTab === 'editar' ||
    activeTab === 'subtitulos' ||
    activeTab === 'texto' ||
    activeTab === 'imagen' ||
    activeTab === 'sonido';

  const handleTogglePlay = () => {
    if (project.clips.length === 0) return;
    if (!isPlaying && currentTime >= totalDuration - 0.05) {
      setCurrentTime(0);
    }
    setIsPlaying((p) => !p);
  };

  const QUICK_ACTIONS = [
    {
      id: 'cortar',
      label: 'Cortar',
      icon: Scissors,
      accent: 'gold' as const,
      onClick: () => {
        setActiveTab('editar');
        if (project.clips.length > 0 && currentTime > 0.25) handleSplitAtCurrentTime();
      },
    },
    {
      id: 'subtitulos',
      label: 'Subtítulos',
      icon: Subtitles,
      accent: 'default' as const,
      onClick: () => setActiveTab('subtitulos'),
    },
    {
      id: 'texto',
      label: 'Texto',
      icon: Type,
      accent: 'default' as const,
      onClick: () => setActiveTab('texto'),
    },
    {
      id: 'musica',
      label: 'Música',
      icon: Music,
      accent: 'default' as const,
      onClick: () => setActiveTab('sonido'),
    },
    {
      id: 'formato',
      label: 'Formato',
      icon: Maximize2,
      accent: 'default' as const,
      onClick: handleCycleFormat,
    },
    {
      id: 'exportar',
      label: 'Exportar',
      icon: Download,
      accent: 'turquoise' as const,
      onClick: () => setActiveTab('exportar'),
    },
  ];

  return (
    <div className="min-h-screen bg-[#090B0F] text-[#F4F1EA] flex flex-col">
      {/* Compact Top Header */}
      <header className="sticky top-0 z-40 h-14 bg-[#0B0D12]/95 backdrop-blur-md border-b border-[#1E2330]">
        <div className="mx-auto max-w-7xl h-full px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('inicio')}
            className="flex items-center gap-2.5 min-w-0 shrink-0 text-left"
          >
            <img
              src="./icon.svg"
              alt="Logo EDITOR XOX"
              width={32}
              height={32}
              className="h-8 w-8 rounded-lg shrink-0 shadow-sm"
            />
            <span className="font-display text-base sm:text-lg font-extrabold tracking-tight whitespace-nowrap shrink-0">
              <span className="text-[#F4F1EA]">EDITOR </span>
              <span className="bg-gradient-to-r from-[#F5C542] to-[#19D3C5] bg-clip-text text-transparent">
                XOX
              </span>
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="text-[11px] font-medium text-[#F5C542] whitespace-nowrap">
                Sin conexión
              </span>
            )}
            <PWAInstallButton />
            {activeTab !== 'exportar' && (
              <button
                type="button"
                onClick={() => setActiveTab('exportar')}
                className="min-h-[38px] rounded-xl bg-[#19D3C5] px-3 text-xs font-bold text-[#090B0F] hover:bg-[#3CE4D7] transition whitespace-nowrap shrink-0"
              >
                Exportar
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Scrollable 10-Tab Bar */}
      <nav
        aria-label="Pestañas del editor"
        className="sticky top-14 z-30 bg-[#0E1118]/95 backdrop-blur-md border-b border-[#1E2330]"
      >
        <div className="mx-auto max-w-7xl px-2 sm:px-4 overflow-x-auto">
          <div className="flex items-center gap-1.5 min-w-max py-1.5">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              const isMovie = tab.id === 'pelicula';
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition ${
                    active
                      ? 'bg-[#F5C542]/20 text-[#F5C542] border border-[#F5C542]/55'
                      : isMovie
                        ? 'bg-[#19D3C5]/12 text-[#7EF0E6] border border-[#19D3C5]/40 hover:bg-[#19D3C5]/20'
                        : 'text-[#9CA3B5] border border-transparent hover:bg-[#171C28] hover:text-[#F4F1EA]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] rounded-2xl border border-[#F5C542]/40 bg-[#141822] text-[#F4F1EA] px-4 py-3 text-xs sm:text-sm font-medium shadow-2xl text-center">
          {toast}
        </div>
      )}

      {/* Main Responsive Studio Layout */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3.5 sm:px-4 py-4 sm:py-5 pb-safe">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
          {/* Left column: Large vertical 9:16 preview + 3-track timeline + ordered quick buttons */}
          <div
            className={`${
              showPreviewOnMobile ? 'block' : 'hidden'
            } lg:block lg:col-span-5 lg:sticky lg:top-[122px] space-y-3`}
          >
            <CanvasPreview
              ref={previewRef}
              project={project}
              currentTime={currentTime}
              isPlaying={isPlaying}
              mediaVersion={mediaVersion}
              onTimeChange={(t) => setCurrentTime(t)}
              onTogglePlay={handleTogglePlay}
              onStopAtEnd={handleStopAtEnd}
              onSelectClip={(id) => setSelectedClipId(id)}
            />

            {/* Ordered Quick Toolbar: Cortar, Subtítulos, Texto, Música, Formato, Exportar */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {QUICK_ACTIONS.map((btn) => {
                const Icon = btn.icon;
                const isActive =
                  (btn.id === 'cortar' && activeTab === 'editar') ||
                  (btn.id === 'subtitulos' && activeTab === 'subtitulos') ||
                  (btn.id === 'texto' && activeTab === 'texto') ||
                  (btn.id === 'musica' && activeTab === 'sonido') ||
                  (btn.id === 'exportar' && activeTab === 'exportar');

                const colorClass =
                  btn.accent === 'turquoise'
                    ? 'bg-[#19D3C5] text-[#090B0F] border-[#19D3C5] hover:bg-[#3CE4D7] font-bold'
                    : btn.accent === 'gold' && isActive
                      ? 'bg-[#F5C542] text-[#090B0F] border-[#F5C542] font-bold'
                      : isActive
                        ? 'bg-[#1E2332] text-[#F5C542] border-[#F5C542]/55 font-semibold'
                        : 'bg-[#11151E] text-[#E5E2D9] border-[#222735] hover:border-[#19D3C5]/50 font-semibold';

                return (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={btn.onClick}
                    className={`min-h-[54px] px-1.5 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition active:scale-[0.97] ${colorClass}`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-[11px] leading-none whitespace-nowrap truncate max-w-full">
                      {btn.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right column: Active tab controls */}
          <div className="lg:col-span-7 min-w-0">
            {activeTab === 'inicio' && (
              <InicioTab
                projects={projects}
                activeProjectId={project.id}
                onNewProject={handleNewProject}
                onOpenProject={handleOpenProject}
                onDeleteProject={handleDeleteProject}
                onApplyTemplate={handleApplyTemplate}
                onCreateTestImage={handleCreateTestImage}
                onOpenMovieMode={() => setActiveTab('pelicula')}
                isBusy={isBusy}
              />
            )}

            {activeTab === 'pelicula' && (
              <PeliculaTab
                baseSubtitleStyle={project.subtitleStyle}
                isOnline={isOnline}
                onUseAsProject={handleUseMovieAsProject}
              />
            )}

            {activeTab === 'editar' && (
              <EditarTab
                project={project}
                selectedClipId={selectedClipId}
                currentTime={currentTime}
                isBusy={isBusy}
                onSelectClip={(id) => {
                  setSelectedClipId(id);
                  let t = 0;
                  for (const c of project.clips) {
                    if (c.id === id) break;
                    t += getClipEffectiveDuration(c);
                  }
                  setCurrentTime(t);
                }}
                onUploadFiles={handleUploadFiles}
                onCreateTestImage={handleCreateTestImage}
                onChangeFormat={(format: AspectFormat) =>
                  mutateProject((prev) => ({ ...prev, format }))
                }
                onUpdateClip={handleUpdateClip}
                onMoveClip={handleMoveClip}
                onDeleteClip={handleDeleteClip}
                onSplitAtCurrentTime={handleSplitAtCurrentTime}
                onRenameProject={(name) => mutateProject((prev) => ({ ...prev, name }))}
              />
            )}

            {activeTab === 'subtitulos' && (
              <SubtitulosTab
                project={project}
                currentTime={currentTime}
                totalDuration={totalDuration}
                onChangeSubtitles={(subtitles: SubtitleItem[]) =>
                  mutateProject((prev) => ({ ...prev, subtitles }))
                }
                onUpdateStyle={(patch: Partial<SubtitleStyle>) =>
                  mutateProject((prev) => ({
                    ...prev,
                    subtitleStyle: { ...DEFAULT_SUBTITLE_STYLE, ...(prev.subtitleStyle || {}), ...patch },
                  }))
                }
                onSeek={(t) => {
                  setIsPlaying(false);
                  setCurrentTime(t);
                }}
              />
            )}

            {activeTab === 'texto' && (
              <TextoTab
                project={project}
                onUpdateTitle={(patch: Partial<TitleCoverSettings>) =>
                  mutateProject((prev) => ({
                    ...prev,
                    titleCover: { ...prev.titleCover, ...patch },
                  }))
                }
                onUpdateExtra={(patch: Partial<ExtraTextOverlay>) =>
                  mutateProject((prev) => ({
                    ...prev,
                    extraText: { ...prev.extraText, ...patch },
                  }))
                }
                onDownloadCover={handleDownloadCover}
              />
            )}

            {activeTab === 'imagen' && (
              <ImagenTab
                project={project}
                onUpdateImage={(patch: Partial<ImageSettings>) =>
                  mutateProject((prev) => ({
                    ...prev,
                    image: { ...prev.image, ...patch },
                  }))
                }
              />
            )}

            {activeTab === 'imagenIA' && (
              <ImagenIATab
                defaultFormat={project.format}
                onUseInVideo={handleUseAIImageInVideo}
              />
            )}

            {activeTab === 'sonido' && (
              <SonidoTab
                project={project}
                onUpdateSound={(patch: Partial<SoundSettings>) =>
                  mutateProject((prev) => ({
                    ...prev,
                    sound: { ...prev.sound, ...patch },
                  }))
                }
                onUploadMusic={handleUploadMusic}
                onSaveRecordedVoice={handleSaveRecordedVoice}
                onClearMusic={() =>
                  mutateProject((prev) => ({
                    ...prev,
                    sound: { ...prev.sound, musicMediaKey: null, musicName: '' },
                  }))
                }
                onClearVoice={() =>
                  mutateProject((prev) => ({
                    ...prev,
                    sound: { ...prev.sound, voiceMediaKey: null, voiceName: '' },
                  }))
                }
                onSeek={(t) => {
                  setIsPlaying(false);
                  setCurrentTime(t);
                }}
              />
            )}

            {activeTab === 'ayuda' && <AyudaTab />}

            {activeTab === 'exportar' && (
              <ExportarTab
                project={project}
                onBeforeExportPause={() => setIsPlaying(false)}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
