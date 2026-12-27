import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Download,
  FolderPlus,
  ImagePlus,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Volume2,
  WifiOff,
} from 'lucide-react';
import {
  buildProjectFromMovie,
  generateLocalMovieScript,
  generateMovieSceneImage,
  generateOfflineSceneBlob,
  generateRandomSeed,
  getDevice1080pWarning,
  getMovieSubtitleStyle,
  getMovieTemplate,
  MOVIE_TEMPLATES,
  pickPreferredSpanishVoice,
  type MovieCharacterSheet,
  type MovieScene,
  type MovieTemplateId,
} from '../../engine/movieEngine';
import { AI_SERVERS } from '../../engine/aiImageGenerator';
import { VoiceGallery } from '../VoiceGallery';
import {
  VOICE_PRESETS,
  getVoicePreset,
  matchVoiceForPreset,
  type VoicePresetId,
} from '../../engine/voiceGallery';
import {
  detectSupportedExportFormats,
  estimateExportStats,
  exportProjectVideo,
  formatBytes,
  type ExportResult,
} from '../../engine/exporter';
import { mediaCache } from '../../engine/mediaCache';
import { generateTemplateMusicWav } from '../../engine/musicSynth';
import { getFormatDimensions } from '../../engine/renderer';
import { saveMediaBlob } from '../../storage';
import { SUBTITLE_THEME_PRESETS } from '../../templates';
import {
  createId,
  DEFAULT_SUBTITLE_STYLE,
  formatTime,
  type AspectFormat,
  type ClipMotion,
  type ExportQuality,
  type ProjectData,
  type SubtitleStyle,
} from '../../types';

interface PeliculaTabProps {
  baseSubtitleStyle: SubtitleStyle;
  isOnline: boolean;
  onUseAsProject: (project: ProjectData) => Promise<void>;
}

const MOTION_OPTIONS: Array<{ id: ClipMotion; label: string }> = [
  { id: 'kenBurnsIn', label: 'Zoom suave' },
  { id: 'kenBurnsOut', label: 'Alejar suave' },
  { id: 'panRight', label: 'Paneo der.' },
  { id: 'panLeft', label: 'Paneo izq.' },
  { id: 'parallax', label: 'Parallax' },
  { id: 'none', label: 'Fija' },
];

const SCENE_COUNTS = [3, 4, 5, 6, 7, 8];

export const PeliculaTab: React.FC<PeliculaTabProps> = ({
  baseSubtitleStyle,
  isOnline,
  onUseAsProject,
}) => {
  const initialTpl = MOVIE_TEMPLATES[0]; // Jabones / ventas (money-making first)
  const [templateId, setTemplateId] = useState<MovieTemplateId>(initialTpl.id);
  const [idea, setIdea] = useState<string>(initialTpl.sampleIdea);
  const [movieTitle, setMovieTitle] = useState<string>(initialTpl.movieTitle);
  const [sceneCount, setSceneCount] = useState<number>(4);
  const [format, setFormat] = useState<AspectFormat>(initialTpl.format);
  const [character, setCharacter] = useState<MovieCharacterSheet>({
    enabled: initialTpl.defaultCharacterEnabled,
    name: initialTpl.defaultCharacterName,
    description: initialTpl.defaultCharacterDesc,
    seed: generateRandomSeed(),
  });
  const [scenes, setScenes] = useState<MovieScene[]>(() =>
    generateLocalMovieScript(initialTpl.sampleIdea, initialTpl.id, 4, {
      enabled: initialTpl.defaultCharacterEnabled,
      name: initialTpl.defaultCharacterName,
      description: initialTpl.defaultCharacterDesc,
      seed: 421583,
    })
  );

  // Subtitle style for movie preview & export (reuses gallery styles)
  const [subtitleStyle, setSubtitleStyle] = useState<SubtitleStyle>(() =>
    getMovieSubtitleStyle(initialTpl, baseSubtitleStyle)
  );
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [musicVolume, setMusicVolume] = useState<number>(0.32);

  // Narration (speechSynthesis + Voiceover Gallery)
  const [narrationEnabled, setNarrationEnabled] = useState<boolean>(true);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [voicePresetId, setVoicePresetId] = useState<VoicePresetId>('ventas');
  const [voicePitch, setVoicePitch] = useState<number>(1.14);
  const [voiceRate, setVoiceRate] = useState<number>(1.1);
  const [showVoiceGallery, setShowVoiceGallery] = useState<boolean>(false);
  const [speechSupported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );

  // Generation state
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [genProgressText, setGenProgressText] = useState<string>('');
  const [genIndexLabel, setGenIndexLabel] = useState<string>('');
  const [busySceneId, setBusySceneId] = useState<string | null>(null);
  const [offlineOffer, setOfflineOffer] = useState<boolean>(false);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const uploadTargetSceneIdRef = useRef<string | null>(null);

  // Preview player state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playTime, setPlayTime] = useState<number>(0);
  const [previewTick, setPreviewTick] = useState<number>(0);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneImgCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const musicAudioRef = useRef<HTMLAudioElement | null>(null);
  const musicUrlRef = useRef<string | null>(null);
  const spokenSceneIdRef = useRef<string | null>(null);
  const playTimeRef = useRef<number>(0);
  playTimeRef.current = playTime;

  // Export state
  const [exportQuality, setExportQuality] = useState<ExportQuality>('720p');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<ExportResult | null>(null);
  const [isSavingProject, setIsSavingProject] = useState<boolean>(false);
  const exportAbortRef = useRef<AbortController | null>(null);

  const template = useMemo(() => getMovieTemplate(templateId), [templateId]);
  const device1080pInfo = useMemo(() => getDevice1080pWarning(), []);
  const totalDuration = useMemo(
    () => scenes.reduce((acc, s) => acc + Math.max(1.5, s.duration), 0),
    [scenes]
  );
  const approxBatchMB = useMemo(() => {
    const pending = scenes.filter((s) => !s.imageBlob).length || scenes.length;
    const perImg = format === '16:9' ? 0.65 : format === '1:1' ? 0.45 : 0.6;
    return (pending * perImg).toFixed(1);
  }, [scenes, format]);

  // Load Spanish voices and prefer female Spanish voice automatically
  useEffect(() => {
    if (!speechSupported) return;
    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      const esList = list.filter((v) => v.lang.toLowerCase().startsWith('es'));
      setVoices(esList.length > 0 ? esList : list);
      if (!selectedVoiceURI && list.length > 0) {
        const best = pickPreferredSpanishVoice(list);
        if (best) setSelectedVoiceURI(best.voiceURI);
      }
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [speechSupported, selectedVoiceURI]);

  // Cleanup blob URLs, speechSynthesis, and music audio on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      exportAbortRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (musicAudioRef.current) {
        musicAudioRef.current.pause();
        musicAudioRef.current = null;
      }
      if (musicUrlRef.current) {
        URL.revokeObjectURL(musicUrlRef.current);
        musicUrlRef.current = null;
      }
    };
  }, []);

  // Build local WAV background music URL when template changes
  useEffect(() => {
    if (musicUrlRef.current) {
      URL.revokeObjectURL(musicUrlRef.current);
      musicUrlRef.current = null;
    }
    try {
      const wavBlob = generateTemplateMusicWav(template.musicMood, 10);
      musicUrlRef.current = URL.createObjectURL(wavBlob);
      if (musicAudioRef.current) {
        musicAudioRef.current.src = musicUrlRef.current;
      }
    } catch {
      // ignore synth failure
    }
  }, [template.musicMood]);

  // Cache HTMLImageElement objects for instant smooth canvas preview
  useEffect(() => {
    let active = true;
    scenes.forEach((scene) => {
      if (scene.imageUrl && !sceneImgCacheRef.current.has(scene.imageUrl)) {
        const img = new Image();
        img.onload = () => {
          if (!active) return;
          sceneImgCacheRef.current.set(scene.imageUrl!, img);
          setPreviewTick((t) => t + 1);
        };
        img.src = scene.imageUrl;
      }
    });
    return () => {
      active = false;
    };
  }, [scenes]);

  const stopPlayback = useCallback(() => {
    setIsPlaying(false);
    spokenSceneIdRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (musicAudioRef.current) {
      musicAudioRef.current.pause();
    }
  }, []);

  const speakSceneNarration = useCallback(
    (scene: MovieScene, forcePlay = false) => {
      if (!speechSupported || (!narrationEnabled && !forcePlay) || !scene.narration.trim()) return;
      try {
        window.speechSynthesis.cancel();
        const preset = getVoicePreset(scene.voicePresetId || voicePresetId);
        const all = window.speechSynthesis.getVoices() || voices;
        const chosen = matchVoiceForPreset(
          all,
          preset,
          scene.voicePresetId ? undefined : selectedVoiceURI
        );
        const utter = new SpeechSynthesisUtterance(scene.narration);
        utter.lang = chosen?.lang || 'es-ES';
        if (chosen) utter.voice = chosen;
        utter.pitch = Math.max(0.5, Math.min(2, scene.voicePresetId ? preset.pitch : voicePitch));
        utter.rate = Math.max(0.7, Math.min(1.35, scene.voicePresetId ? preset.rate : voiceRate));
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore speech failure
      }
    },
    [speechSupported, narrationEnabled, voicePresetId, voices, selectedVoiceURI, voicePitch, voiceRate]
  );

  // Build lightweight ProjectData snapshot for reusing the exact same Canvas renderer
  const getSceneAtTime = useCallback(
    (t: number): { scene: MovieScene; index: number; localElapsed: number; dur: number } | null => {
      if (scenes.length === 0) return null;
      let cursor = 0;
      for (let i = 0; i < scenes.length; i++) {
        const dur = Math.max(1.5, scenes[i].duration);
        if (t < cursor + dur || i === scenes.length - 1) {
          return {
            scene: scenes[i],
            index: i,
            localElapsed: Math.max(0, Math.min(dur, t - cursor)),
            dur,
          };
        }
        cursor += dur;
      }
      return null;
    },
    [scenes]
  );

  // Draw movie preview canvas frame with exact smooth motion, crossfade, safe-zone title & full subtitles
  const drawMovieFrame = useCallback(
    (time: number) => {
      const canvas = previewCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const { w, h } = getFormatDimensions(format, 540);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }

      ctx.save();
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#090B0F';
      ctx.fillRect(0, 0, w, h);

      const info = getSceneAtTime(time);
      if (!info) {
        ctx.restore();
        return;
      }

      const drawSceneBg = (sc: MovieScene, idx: number, progress: number, alpha: number) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
        const img = sc.imageUrl ? sceneImgCacheRef.current.get(sc.imageUrl) : undefined;

        if (img && img.naturalWidth > 0) {
          const clampP = Math.max(0, Math.min(1, progress));
          const ease = 0.5 - 0.5 * Math.cos(clampP * Math.PI);
          let scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
          let ox = 0;
          let oy = 0;

          if (sc.motion === 'kenBurnsIn') {
            scale *= 1 + ease * 0.12;
          } else if (sc.motion === 'kenBurnsOut') {
            scale *= 1.13 - ease * 0.12;
          } else if (sc.motion === 'panLeft') {
            scale *= 1.14;
            ox = (0.5 - ease) * w * 0.08;
          } else if (sc.motion === 'panRight') {
            scale *= 1.14;
            ox = (ease - 0.5) * w * 0.08;
          } else if (sc.motion === 'parallax') {
            scale *= 1.1 + ease * 0.07;
            ox = (ease - 0.5) * w * 0.05;
            oy = (0.5 - ease) * h * 0.04;
          }

          ctx.translate(w / 2 + ox, h / 2 + oy);
          ctx.scale(scale, scale);
          ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        } else {
          // Instant themed gradient placeholder before image is generated
          const g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, template.accentHex);
          g.addColorStop(1, template.secondaryHex);
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);

          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = `700 ${Math.round(Math.min(w, h) * 0.05)}px "Outfit", system-ui, sans-serif`;
          ctx.fillText(`Escena ${idx + 1}`, w / 2, h * 0.43);
          ctx.fillStyle = 'rgba(244,241,234,0.65)';
          ctx.font = `500 ${Math.round(Math.min(w, h) * 0.03)}px "Plus Jakarta Sans", system-ui, sans-serif`;
          ctx.fillText('Sin imagen todavía', w / 2, h * 0.5);
        }
        ctx.restore();
      };

      const progress = info.dur > 0 ? info.localElapsed / info.dur : 0;
      drawSceneBg(info.scene, info.index, progress, 1);

      // Cinematic crossfade from previous scene
      const fadeDur = 0.65;
      if (info.index > 0 && info.localElapsed < fadeDur) {
        const prev = scenes[info.index - 1];
        drawSceneBg(prev, info.index - 1, 1, 1 - info.localElapsed / fadeDur);
      }

      // Draw exact Canvas title cover on scene 1 (since generated images contain NO text)
      const unit = Math.min(w, h) / 1080;
      if (time < 2.8 && movieTitle.trim()) {
        const alpha = time > 2.2 ? Math.max(0, (2.8 - time) / 0.6) : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        const scrim = ctx.createLinearGradient(0, h * 0.1, 0, h * 0.46);
        scrim.addColorStop(0, 'rgba(9,11,15,0)');
        scrim.addColorStop(0.35, 'rgba(9,11,15,0.65)');
        scrim.addColorStop(0.75, 'rgba(9,11,15,0.65)');
        scrim.addColorStop(1, 'rgba(9,11,15,0)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, h * 0.1, w, h * 0.36);

        const fontSize = Math.round(82 * unit);
        ctx.font = `800 ${fontSize}px "Outfit", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';

        const words = movieTitle.trim().split(/\s+/);
        const lines: string[] = [];
        let line = words[0] || '';
        for (let i = 1; i < words.length; i++) {
          const test = `${line} ${words[i]}`;
          if (ctx.measureText(test).width <= w * 0.84) line = test;
          else {
            lines.push(line);
            line = words[i];
          }
        }
        if (line) lines.push(line);

        const lh = fontSize * 1.12;
        const startY = h * 0.28 - ((lines.length - 1) * lh) / 2;
        lines.forEach((ln, li) => {
          const y = startY + li * lh;
          ctx.shadowColor = 'rgba(0,0,0,0.85)';
          ctx.shadowBlur = Math.round(18 * unit);
          ctx.strokeStyle = '#090B0F';
          ctx.lineWidth = Math.max(3, Math.round(12 * unit));
          ctx.strokeText(ln, w / 2, y);
          ctx.fillStyle = template.highlightHex || '#FFE9A8';
          ctx.fillText(ln, w / 2, y);
        });
        ctx.restore();
      }

      // Reuse exact project subtitle style renderer in safe zone
      const subText = info.scene.subtitle.trim() || info.scene.narration.trim();
      if (subText) {
        const fakeProj: ProjectData = {
          id: 'preview',
          name: movieTitle,
          templateId: template.id,
          updatedAt: Date.now(),
          format,
          clips: [],
          subtitles: [
            {
              id: 'sub_now',
              start: 0,
              end: info.dur,
              text: subText,
              color: 'inherit',
            },
          ],
          subtitleStyle,
          titleCover: {
            enabled: false,
            text: '',
            subtitle: '',
            color: '#fff',
            bgColor: '#000',
            duration: 0,
          },
          extraText: {
            enabled: false,
            text: '',
            color: '#fff',
            shadow: false,
            animation: 'none',
            positionY: 0.2,
            size: 36,
            start: 0,
            end: 0,
          },
          image: {
            filter: 'none',
            brightness: 100,
            contrast: 100,
            saturation: 100,
            sharpness: 0,
            blurBackground: false,
            fadeTransition: false,
            fadeDuration: 0,
          },
          sound: {
            videoVolume: 0,
            musicMediaKey: null,
            musicName: '',
            musicVolume: 0,
            voiceMediaKey: null,
            voiceName: '',
            voiceVolume: 0,
            ttsText: '',
            ttsVoiceURI: '',
            ttsRate: 1,
            ttsAutoPreview: false,
          },
        };
        // Render only subtitles overlay onto current frame by drawing to an offscreen overlay?
        // Simpler: draw directly using a helper canvas with transparent background!
        const overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = w;
        overlayCanvas.height = h;
        const oCtx = overlayCanvas.getContext('2d');
        if (oCtx) {
          renderSubtitlesOnly(oCtx, w, h, fakeProj, info.localElapsed);
          ctx.drawImage(overlayCanvas, 0, 0);
        }
      }

      ctx.restore();
    },
    [format, getSceneAtTime, movieTitle, scenes, subtitleStyle, template]
  );

  // Sync canvas whenever paused or scene data changes
  useEffect(() => {
    if (!isPlaying) {
      drawMovieFrame(playTime);
    }
  }, [drawMovieFrame, playTime, isPlaying, previewTick]);

  // Playback loop with auto Spanish narration scene-by-scene + background music
  useEffect(() => {
    if (!isPlaying) return;
    if (scenes.length === 0) {
      stopPlayback();
      return;
    }

    if (musicEnabled && musicUrlRef.current) {
      if (!musicAudioRef.current) {
        musicAudioRef.current = new Audio(musicUrlRef.current);
      } else if (musicAudioRef.current.src !== musicUrlRef.current) {
        musicAudioRef.current.src = musicUrlRef.current;
      }
      musicAudioRef.current.loop = true;
      musicAudioRef.current.volume = musicVolume;
      musicAudioRef.current.play().catch(() => undefined);
    }

    let rafId = 0;
    let last = performance.now();
    let cursor = playTimeRef.current >= totalDuration - 0.1 ? 0 : playTimeRef.current;
    spokenSceneIdRef.current = null;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      cursor += dt;

      if (cursor >= totalDuration) {
        drawMovieFrame(totalDuration);
        setPlayTime(totalDuration);
        stopPlayback();
        return;
      }

      const info = getSceneAtTime(cursor);
      if (info && info.scene.id !== spokenSceneIdRef.current) {
        spokenSceneIdRef.current = info.scene.id;
        speakSceneNarration(info.scene);
      }

      if (musicAudioRef.current) {
        musicAudioRef.current.volume = musicEnabled ? musicVolume : 0;
      }

      drawMovieFrame(cursor);
      setPlayTime(cursor);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    isPlaying,
    scenes.length,
    totalDuration,
    drawMovieFrame,
    getSceneAtTime,
    speakSceneNarration,
    stopPlayback,
    musicEnabled,
    musicVolume,
  ]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback();
    } else {
      if (playTime >= totalDuration - 0.1) setPlayTime(0);
      setIsPlaying(true);
    }
  };

  const handleSelectTemplate = (tplId: MovieTemplateId) => {
    stopPlayback();
    const tpl = getMovieTemplate(tplId);
    const nextChar: MovieCharacterSheet = {
      enabled: tpl.defaultCharacterEnabled,
      name: tpl.defaultCharacterName,
      description: tpl.defaultCharacterDesc,
      seed: generateRandomSeed(),
    };
    setTemplateId(tpl.id);
    setIdea(tpl.sampleIdea);
    setMovieTitle(tpl.movieTitle);
    setFormat(tpl.format);
    setCharacter(nextChar);
    setSubtitleStyle(getMovieSubtitleStyle(tpl, baseSubtitleStyle));
    setScenes(generateLocalMovieScript(tpl.sampleIdea, tpl.id, sceneCount, nextChar));
    setPlayTime(0);
    setOfflineOffer(false);
    setExportResult(null);
    setGenProgressText('');
  };

  const handleCreateScript = () => {
    stopPlayback();
    const nextScenes = generateLocalMovieScript(idea, templateId, sceneCount, character);
    setScenes(nextScenes);
    setPlayTime(0);
    setOfflineOffer(false);
    setExportResult(null);
    setGenProgressText(`Guion listo: ${nextScenes.length} escenas creadas en tu aparato sin internet.`);
  };

  const updateScene = (id: string, patch: Partial<MovieScene>) => {
    setScenes((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleGenerateAllImages = async (onlyPending = true) => {
    stopPlayback();
    setOfflineOffer(false);
    const targets = onlyPending ? scenes.filter((s) => !s.imageBlob) : scenes;
    if (targets.length === 0) {
      setGenProgressText('Todas las escenas ya tienen imagen. Usa «Otra versión» si quieres cambiar alguna.');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsGenerating(true);
    let anyFailed = false;

    for (let i = 0; i < targets.length; i++) {
      if (controller.signal.aborted) break;
      const sc = targets[i];
      setGenIndexLabel(`Escena ${i + 1} de ${targets.length}`);
      setBusySceneId(sc.id);

      try {
        const res = await generateMovieSceneImage({
          scene: sc,
          character,
          template,
          format,
          seed: character.seed,
          startServerIndex: 0,
          signal: controller.signal,
          onStatus: (msg) => setGenProgressText(`Escena ${i + 1} de ${targets.length}: ${msg}`),
        });
        const url = URL.createObjectURL(res.blob);
        updateScene(sc.id, {
          imageBlob: res.blob,
          imageUrl: url,
          sourceLabel: res.serverName,
          serverIndex: res.serverIndex,
          seed: res.seed,
          isOfflineFallback: false,
          errorMsg: null,
        });
        setGenProgressText(`Escena ${i + 1} de ${targets.length} lista (${res.serverName}).`);
      } catch (err) {
        if (err instanceof Error && err.message === 'CANCELLED') {
          setGenProgressText('Generación cancelada.');
          break;
        }
        anyFailed = true;
        updateScene(sc.id, {
          errorMsg: 'Ningún servidor respondió. Puedes usar escena de color sin internet o subir tu foto.',
        });
        setGenProgressText(
          `Escena ${i + 1} de ${targets.length}: los servidores gratuitos fallaron. Puedes usar escenas de color sin internet.`
        );
      }
    }

    setIsGenerating(false);
    setBusySceneId(null);
    setGenIndexLabel('');
    if (anyFailed) setOfflineOffer(true);
  };

  const handleGenerateSingleScene = async (scene: MovieScene, nextServer: boolean, newSeed: boolean) => {
    stopPlayback();
    setBusySceneId(scene.id);
    const seed = newSeed ? generateRandomSeed() : scene.seed || character.seed;
    const startIdx = nextServer ? (scene.serverIndex + 1) % AI_SERVERS.length : 0;

    try {
      const res = await generateMovieSceneImage({
        scene,
        character,
        template,
        format,
        seed,
        startServerIndex: startIdx,
        onStatus: (msg) => setGenProgressText(`${scene.title}: ${msg}`),
      });
      const url = URL.createObjectURL(res.blob);
      updateScene(scene.id, {
        imageBlob: res.blob,
        imageUrl: url,
        sourceLabel: res.serverName,
        serverIndex: res.serverIndex,
        seed: res.seed,
        isOfflineFallback: false,
        errorMsg: null,
      });
      setGenProgressText(`Escena "${scene.title}" actualizada (${res.serverName}).`);
    } catch {
      setOfflineOffer(true);
      updateScene(scene.id, {
        errorMsg: 'Servidor sin respuesta. Prueba de nuevo o usa escena local sin internet.',
      });
      setGenProgressText(`No respondió ningún servidor para "${scene.title}". Puedes usar escena de color sin internet.`);
    } finally {
      setBusySceneId(null);
    }
  };

  const handleFillOfflineScenes = async (onlyMissing = true) => {
    stopPlayback();
    const list = [...scenes];
    let created = 0;
    for (let i = 0; i < list.length; i++) {
      if (onlyMissing && list[i].imageBlob) continue;
      const blob = await generateOfflineSceneBlob(i, list.length, template, format);
      const url = URL.createObjectURL(blob);
      list[i] = {
        ...list[i],
        imageBlob: blob,
        imageUrl: url,
        sourceLabel: 'Escena local',
        isOfflineFallback: true,
        errorMsg: null,
      };
      created++;
    }
    setScenes(list);
    setOfflineOffer(false);
    setGenProgressText(
      created > 0
        ? `Listo: ${created} escena(s) de color creadas en tu aparato (funciona sin internet).`
        : 'Todas las escenas ya tienen imagen.'
    );
  };

  const handleUploadSceneImage = async (file: File) => {
    const targetId = uploadTargetSceneIdRef.current;
    if (!targetId) return;
    const url = URL.createObjectURL(file);
    updateScene(targetId, {
      imageBlob: file,
      imageUrl: url,
      sourceLabel: 'Foto propia',
      isOfflineFallback: false,
      errorMsg: null,
    });
    setGenProgressText('Imagen propia cargada en la escena.');
  };

  const handleMoveScene = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= scenes.length) return;
    const copy = [...scenes];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved);
    setScenes(copy.map((s, i) => ({ ...s, order: i })));
  };

  const handleDeleteScene = (id: string) => {
    if (scenes.length <= 1) return;
    stopPlayback();
    setScenes((prev) => prev.filter((s) => s.id !== id).map((s, i) => ({ ...s, order: i })));
    setPlayTime(0);
  };

  const handleAddScene = () => {
    if (scenes.length >= 8) return;
    const newScene: MovieScene = {
      id: createId('scene'),
      order: scenes.length,
      title: `Escena ${scenes.length + 1}`,
      visualDescription: template.beats[scenes.length % template.beats.length].visualEn,
      narration: 'Escribe aquí lo que dirá la narración en esta escena.',
      subtitle: 'Subtítulo de la nueva escena',
      duration: 4.5,
      motion: 'kenBurnsIn',
      approved: false,
      imageBlob: null,
      imageUrl: null,
      sourceLabel: 'Pendiente',
      serverIndex: 0,
      seed: character.seed,
      isOfflineFallback: false,
      errorMsg: null,
    };
    setScenes((prev) => [...prev, newScene]);
  };

  /** Saves every scene's image (generating local offline Canvas fallback if missing) + music into IndexedDB */
  const materializeMovieProject = async (): Promise<ProjectData> => {
    const pairs: Array<{ scene: MovieScene; mediaKey: string }> = [];
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const blob =
        sc.imageBlob || (await generateOfflineSceneBlob(i, scenes.length, template, format));
      const key = createId('movieimg');
      await saveMediaBlob(key, blob);
      await mediaCache.load(key, 'image');
      pairs.push({ scene: sc, mediaKey: key });
    }

    let musicKey: string | null = null;
    if (musicEnabled) {
      const wavBlob = generateTemplateMusicWav(template.musicMood, 10);
      musicKey = createId('moviemusic');
      await saveMediaBlob(musicKey, wavBlob);
      await mediaCache.load(musicKey, 'audio');
    }

    return buildProjectFromMovie({
      title: movieTitle,
      template,
      format,
      scenes,
      clipMediaPairs: pairs,
      subtitleStyle,
      musicMediaKey: musicKey,
      musicLabel: template.musicLabel,
      ttsVoiceURI: selectedVoiceURI,
      ttsPresetId: voicePresetId,
      ttsPitch: voicePitch,
      ttsRate: voiceRate,
    });
  };

  const handleUseAsProject = async () => {
    stopPlayback();
    setIsSavingProject(true);
    try {
      const proj = await materializeMovieProject();
      await onUseAsProject(proj);
    } finally {
      setIsSavingProject(false);
    }
  };

  const exportEstimate = useMemo(() => {
    const dummyProj: ProjectData = {
      id: 'est',
      name: movieTitle,
      templateId: template.id,
      updatedAt: 0,
      format,
      clips: scenes.map((s) => ({
        id: s.id,
        name: s.title,
        kind: 'image',
        mediaKey: '',
        duration: s.duration,
        trimStart: 0,
        trimEnd: s.duration,
        speed: 1,
        rotation: 0,
        flipX: false,
        kenBurns: true,
        volume: 1,
      })),
      subtitles: [],
      subtitleStyle,
      titleCover: { enabled: false, text: '', subtitle: '', color: '#fff', bgColor: '#000', duration: 0 },
      extraText: { enabled: false, text: '', color: '#fff', shadow: false, animation: 'none', positionY: 0, size: 32, start: 0, end: 0 },
      image: { filter: 'none', brightness: 100, contrast: 100, saturation: 100, sharpness: 0, blurBackground: true, fadeTransition: true, fadeDuration: 0.5 },
      sound: { videoVolume: 0, musicMediaKey: musicEnabled ? 'x' : null, musicName: '', musicVolume: 0.32, voiceMediaKey: null, voiceName: '', voiceVolume: 1, ttsText: '', ttsVoiceURI: '', ttsRate: 1, ttsAutoPreview: false },
    };
    return estimateExportStats(dummyProj, exportQuality);
  }, [movieTitle, template.id, format, scenes, subtitleStyle, musicEnabled, exportQuality]);

  const handleExportMovie = async () => {
    stopPlayback();
    setExportError(null);
    setExportResult(null);
    const formats = detectSupportedExportFormats();
    if (formats.length === 0) {
      setExportError('Tu navegador no permite grabar video con MediaRecorder. Prueba con Chrome o Edge.');
      return;
    }
    const chosenFmt = formats[0];
    const controller = new AbortController();
    exportAbortRef.current = controller;
    setIsExporting(true);
    setExportProgress(0);

    try {
      const proj = await materializeMovieProject();
      const res = await exportProjectVideo(proj, {
        mimeType: chosenFmt.mimeType,
        ext: chosenFmt.ext,
        quality: exportQuality,
        onProgress: (p) => setExportProgress(p),
        signal: controller.signal,
      });
      setExportResult(res);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'No se pudo exportar la película.');
    } finally {
      setIsExporting(false);
    }
  };

  const approvedCount = scenes.filter((s) => s.approved).length;
  const aspectPreviewClass =
    format === '16:9'
      ? 'aspect-video w-full'
      : format === '1:1'
        ? 'aspect-square max-w-[340px] w-full'
        : 'aspect-[9/16] max-h-[430px] w-auto';

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadSceneImage(f);
          e.target.value = '';
        }}
      />

      {/* Honest banner (required truth on screen) */}
      <section className="rounded-2xl border border-[#F5C542]/40 bg-[#171510] p-4 flex items-start gap-3">
        <Clapperboard className="h-5 w-5 text-[#F5C542] shrink-0 mt-0.5" />
        <div className="space-y-1 text-xs sm:text-sm leading-relaxed">
          <p className="font-bold text-[#FFE9A8]">
            Es una película de imágenes con movimiento suave y narración, no video IA de personas moviéndose de verdad.
          </p>
          <p className="text-[#C8BFA6] text-xs">
            El guion se crea en tu aparato sin internet. Las imágenes IA son opcionales (gratis, sin clave, sin marca de agua) y si no tienes WiFi puedes crear la película con escenas de color y voz.
          </p>
        </div>
      </section>

      {/* Step 1: Idea + Templates (money-making first) + Scene Count */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-xl font-bold text-[#F4F1EA]">
            Crear película / anime / documental
          </h2>
          <p className="text-xs text-[#9CA3B5]">
            Escribe tu idea en español o toca una plantilla. Primero aparecen las de negocio y ventas.
          </p>
        </div>

        {/* Templates grid (money-makers first!) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {MOVIE_TEMPLATES.map((tpl) => {
            const active = tpl.id === templateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleSelectTemplate(tpl.id)}
                className={`rounded-2xl border p-2.5 text-left transition min-h-[68px] flex flex-col justify-between ${
                  active
                    ? 'border-[#F5C542] ring-1 ring-[#F5C542]/40'
                    : 'border-[#252B3B] hover:border-[#19D3C5]/50'
                }`}
                style={{
                  background: `linear-gradient(135deg, ${tpl.accentHex} 0%, ${tpl.secondaryHex} 100%)`,
                }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold text-white truncate">{tpl.name}</span>
                  {tpl.category === 'dinero' && (
                    <span className="text-[10px] font-bold text-[#FFE9A8] shrink-0">Ventas</span>
                  )}
                </div>
                <span className="text-[10px] text-white/80 line-clamp-1">{tpl.tagline}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#C9CED9]">
              Título de la película (va con Canvas, sin faltas)
            </label>
            <input
              type="text"
              value={movieTitle}
              onChange={(e) => setMovieTitle(e.target.value)}
              placeholder="Ej: Hecho a mano con amor"
              className="w-full min-h-[46px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7387]"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#C9CED9]">Formato</label>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
              {(['9:16', '16:9', '1:1'] as AspectFormat[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFormat(f)}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold transition ${
                    format === f ? 'bg-[#19D3C5] text-[#090B0F]' : 'text-[#9CA3B5]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[#C9CED9]">
            Tu idea en español
          </label>
          <textarea
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            rows={2}
            placeholder="Describe de qué trata tu video, historia, anime o anuncio..."
            className="w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 py-2.5 text-sm text-[#F4F1EA] placeholder:text-[#6B7387] focus:border-[#19D3C5] focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[#C9CED9]">
            <span>Número de escenas (3 a 8)</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{sceneCount} escenas</span>
          </div>
          <div className="grid grid-cols-6 gap-1.5 p-1 rounded-xl bg-[#0B0D12] border border-[#222735]">
            {SCENE_COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setSceneCount(n)}
                className={`min-h-[40px] rounded-lg text-sm font-bold transition ${
                  sceneCount === n ? 'bg-[#F5C542] text-[#090B0F]' : 'text-[#9CA3B5]'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCreateScript}
          className="min-h-[50px] w-full flex items-center justify-center gap-2 rounded-2xl bg-[#F5C542] text-[#090B0F] text-sm font-bold hover:bg-[#FFD35C] active:scale-[0.99] transition"
        >
          <Sparkles className="h-4 w-4 shrink-0" />
          <span>Crear guion automático (sin internet)</span>
        </button>
      </section>

      {/* Step 2: Master Character Sheet */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#F4F1EA]">
              Ficha maestra de personaje
            </h3>
            <p className="text-xs text-[#9CA3B5]">
              Usa la misma descripción y semilla fija en todas las escenas para consistencia.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCharacter((c) => ({ ...c, enabled: !c.enabled }))}
            className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold border shrink-0 transition ${
              character.enabled
                ? 'border-[#19D3C5] bg-[#19D3C5]/15 text-[#7EF0E6]'
                : 'border-[#2A3142] bg-[#0B0D12] text-[#9CA3B5]'
            }`}
          >
            {character.enabled ? 'Activado' : 'Solo objetos'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="text-xs text-[#9CA3B5] font-mono tabular-nums bg-[#0B0D12] border border-[#222735] rounded-xl px-3 py-2">
            Semilla fija: <span className="text-[#F5C542] font-bold">{character.seed}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              const s = generateRandomSeed();
              setCharacter((c) => ({ ...c, seed: s }));
              setScenes((prev) => prev.map((sc) => ({ ...sc, seed: s })));
            }}
            className="min-h-[38px] px-3 rounded-xl border border-[#2A3142] bg-[#161A25] text-xs font-semibold text-[#E5E2D9] flex items-center gap-1.5 hover:border-[#F5C542]/50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Nueva semilla</span>
          </button>
        </div>

        {character.enabled ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={character.name}
              onChange={(e) => setCharacter((c) => ({ ...c, name: e.target.value }))}
              placeholder="Nombre (ej: Ren)"
              className="min-h-[44px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
            />
            <input
              type="text"
              value={character.description}
              onChange={(e) => setCharacter((c) => ({ ...c, description: e.target.value }))}
              placeholder="Descripción fija (ropa, pelo, ojos...)"
              className="sm:col-span-2 min-h-[44px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
            />
          </div>
        ) : (
          <p className="text-xs text-[#7E879C]">
            Modo solo objetos/paisajes activo: la IA excluye personas, manos y rostros para que tus productos salgan limpios.
          </p>
        )}
      </section>

      {/* Step 3: Batch AI Image Generation + Offline fallback */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#F4F1EA]">
            Imágenes de las escenas (gratis, sin texto)
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#F5C542]">
            {approvedCount}/{scenes.length} aprobadas
          </span>
        </div>

        <p className="text-xs text-[#9CA3B5] leading-relaxed">
          Usa la cadena gratuita <strong className="text-[#F4F1EA]">Pollinations flux → turbo → estándar</strong> sin clave. Consumo aproximado con datos móviles: <strong className="text-[#F5C542]">~{approxBatchMB} MB</strong>. Las imágenes se piden sin letra; el título y subtítulos se dibujan nítidos en Canvas.
        </p>

        {!isOnline && (
          <div className="rounded-xl border border-[#F5C542]/40 bg-[#1B1710] px-3 py-2.5 text-xs text-[#FFE9A8] flex items-center gap-2">
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Sin internet ahora mismo. Pulsa «Escenas de color (sin internet)» para terminar tu película sin esperar.</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {!isGenerating ? (
            <button
              type="button"
              onClick={() => handleGenerateAllImages(true)}
              className="min-h-[50px] rounded-2xl bg-[#19D3C5] text-[#090B0F] text-sm font-bold px-4 flex items-center justify-center gap-2 hover:bg-[#3CE4D7] transition"
            >
              <ImagePlus className="h-4 w-4 shrink-0" />
              <span>Generar imágenes IA</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="min-h-[50px] rounded-2xl bg-[#D64B4B] text-white text-sm font-bold px-4 flex items-center justify-center gap-2"
            >
              <Square className="h-4 w-4 shrink-0 fill-current" />
              <span>Cancelar ({genIndexLabel || 'generando'})</span>
            </button>
          )}

          <button
            type="button"
            disabled={isGenerating}
            onClick={() => handleFillOfflineScenes(false)}
            className="min-h-[50px] rounded-2xl border border-[#F5C542]/50 bg-[#181611] text-[#FFE9A8] text-sm font-semibold px-4 flex items-center justify-center gap-2 hover:bg-[#231F16] disabled:opacity-45"
          >
            <WifiOff className="h-4 w-4 shrink-0" />
            <span>Escenas de color (sin internet)</span>
          </button>
        </div>

        {(genProgressText || isGenerating) && (
          <div className="rounded-xl bg-[#0B0D12] border border-[#222735] px-3.5 py-2.5 text-xs text-[#D8DCE6] flex items-center gap-2.5">
            {isGenerating && <Loader2 className="h-4 w-4 text-[#19D3C5] animate-spin shrink-0" />}
            <span>{genProgressText || 'Preparando generación...'}</span>
          </div>
        )}

        {offlineOffer && !isGenerating && (
          <div className="rounded-xl border border-[#F5C542]/45 bg-[#1B1710] p-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[#FFE9A8]">
              Algunos servidores no respondieron. Completa las escenas faltantes sin internet:
            </span>
            <button
              type="button"
              onClick={() => handleFillOfflineScenes(true)}
              className="min-h-[38px] px-3 rounded-xl bg-[#F5C542] text-[#090B0F] text-xs font-bold"
            >
              Completar con color
            </button>
          </div>
        )}
      </section>

      {/* Step 4: Live Movie Player (Canvas + Auto Narration + Synced Subtitles + Local Music) */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-bold text-[#F4F1EA]">
            Vista previa con narración y subtítulos
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#19D3C5]">
            {formatTime(playTime)} / {formatTime(totalDuration)}
          </span>
        </div>

        <div className="flex items-center justify-center rounded-2xl bg-[#07080B] border border-[#1B202C] p-3">
          <canvas
            ref={previewCanvasRef}
            className={`${aspectPreviewClass} rounded-xl shadow-2xl ring-1 ring-[#F5C542]/20 bg-black`}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="min-h-[48px] px-5 rounded-2xl bg-[#19D3C5] text-[#090B0F] text-sm font-bold flex items-center gap-2 hover:bg-[#3CE4D7]"
          >
            {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
            <span>{isPlaying ? 'Pausar' : 'Reproducir película'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopPlayback();
              setPlayTime(0);
            }}
            aria-label="Reiniciar vista previa"
            className="min-h-[48px] min-w-[48px] rounded-2xl border border-[#2A3142] bg-[#161A25] text-[#F4F1EA] flex items-center justify-center"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={0}
            max={Math.max(0.1, totalDuration)}
            step={0.1}
            value={Math.min(totalDuration, playTime)}
            onChange={(e) => {
              stopPlayback();
              setPlayTime(Number(e.target.value));
            }}
            className="xox-slider flex-1 min-w-0"
          />
        </div>

        {/* Narration + Music + Subtitle Style controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl border border-[#222735] bg-[#0B0D12] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F4F1EA] flex items-center gap-1.5">
                <Volume2 className="h-3.5 w-3.5 text-[#19D3C5]" />
                Voz automática (es)
              </span>
              <button
                type="button"
                onClick={() => setNarrationEnabled((v) => !v)}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                  narrationEnabled ? 'bg-[#19D3C5]/20 text-[#7EF0E6]' : 'bg-[#1E2330] text-[#8C94A8]'
                }`}
              >
                {narrationEnabled ? 'Activa' : 'Apagada'}
              </button>
            </div>
            {speechSupported ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs text-[#C9CED9] bg-[#141822] border border-[#252B3B] rounded-lg px-2.5 py-2">
                  <span className="truncate font-semibold text-[#F4F1EA]">
                    {getVoicePreset(voicePresetId).label}
                  </span>
                  <span className="font-mono text-[10px] text-[#F5C542] shrink-0">
                    T {voicePitch.toFixed(2)} · V {voiceRate.toFixed(2)}×
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVoiceGallery((v) => !v)}
                  className="min-h-[40px] w-full rounded-xl bg-[#F5C542]/15 border border-[#F5C542]/45 text-xs font-bold text-[#F5C542] hover:bg-[#F5C542]/25 transition"
                >
                  {showVoiceGallery ? 'Ocultar galería de voces' : 'Elegir en galería de voces (9)'}
                </button>
              </div>
            ) : (
              <p className="text-[11px] text-[#9CA3B5]">
                Este navegador no incluye síntesis de voz automática. Los subtítulos sí se muestran sincronizados.
              </p>
            )}
          </div>

          <div className="rounded-xl border border-[#222735] bg-[#0B0D12] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#F4F1EA]">
                Música: {template.musicLabel}
              </span>
              <button
                type="button"
                onClick={() => setMusicEnabled((v) => !v)}
                className={`text-[11px] font-bold px-2.5 py-1 rounded-lg ${
                  musicEnabled ? 'bg-[#F5C542]/20 text-[#F5C542]' : 'bg-[#1E2330] text-[#8C94A8]'
                }`}
              >
                {musicEnabled ? 'Activa' : 'Silencio'}
              </button>
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#9CA3B5]">
              <span>Volumen música</span>
              <span className="font-mono text-[#F5C542]">{Math.round(musicVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.05}
              value={musicVolume}
              onChange={(e) => setMusicVolume(Number(e.target.value))}
              className="xox-slider w-full"
            />
            <div className="pt-1">
              <label className="block text-[11px] text-[#9CA3B5] mb-1">
                Estilo de subtítulos (de tu galería)
              </label>
              <select
                value={subtitleStyle.presetId || ''}
                onChange={(e) => {
                  const id = e.target.value;
                  const preset = SUBTITLE_THEME_PRESETS.find((p) => p.id === id);
                  if (preset) {
                    setSubtitleStyle({ ...DEFAULT_SUBTITLE_STYLE, ...preset.style, presetId: id });
                  } else {
                    setSubtitleStyle(getMovieSubtitleStyle(template, baseSubtitleStyle));
                  }
                }}
                className="w-full min-h-[38px] rounded-lg border border-[#2A3142] bg-[#161A25] px-2 text-xs text-[#F4F1EA]"
              >
                <option value="">Automático ({template.name})</option>
                {SUBTITLE_THEME_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label} · {p.sample}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        {showVoiceGallery && (
          <div className="rounded-2xl border border-[#F5C542]/35 bg-[#0E1118] p-3.5 space-y-3">
            <VoiceGallery
              compact
              selectedPresetId={voicePresetId}
              selectedVoiceURI={selectedVoiceURI}
              pitch={voicePitch}
              rate={voiceRate}
              onSelectPreset={(preset, matchedURI) => {
                setVoicePresetId(preset.id);
                setVoicePitch(preset.pitch);
                setVoiceRate(preset.rate);
                if (matchedURI) setSelectedVoiceURI(matchedURI);
              }}
              onChangeVoiceURI={setSelectedVoiceURI}
              onChangePitch={setVoicePitch}
              onChangeRate={setVoiceRate}
            />
            <p className="text-[11px] text-[#C8BFA6]">
              Aviso honesto: la narración automática suena en la vista previa; en el archivo exportado va la música. Si quieres tu voz dentro del archivo, pulsa «Usar como proyecto en el editor» y grábala con micrófono en la pestaña Sonido.
            </p>
          </div>
        )}
      </section>

      {/* Step 5: Scene-by-scene approval & editing */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Escenas ({scenes.length})
          </h3>
          {scenes.length < 8 && (
            <button
              type="button"
              onClick={handleAddScene}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#19D3C5]/50 bg-[#12161F] text-xs font-bold text-[#19D3C5] flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Añadir escena</span>
            </button>
          )}
        </div>

        <div className="space-y-3">
          {scenes.map((sc, idx) => {
            const isBusy = busySceneId === sc.id;
            return (
              <div
                key={sc.id}
                className={`rounded-2xl border p-3.5 space-y-3 transition ${
                  sc.approved
                    ? 'border-[#4ADE80]/55 bg-[#101815]'
                    : 'border-[#222735] bg-[#11151E]'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Scene thumbnail */}
                  <div className="w-20 h-28 rounded-xl overflow-hidden bg-[#090B0F] border border-[#252B3B] shrink-0 flex items-center justify-center relative">
                    {sc.imageUrl ? (
                      <img
                        src={sc.imageUrl}
                        alt={`Escena ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center text-[10px] text-white/80 font-bold text-center px-1"
                        style={{
                          background: `linear-gradient(135deg, ${template.accentHex}, ${template.secondaryHex})`,
                        }}
                      >
                        Esc. {idx + 1}
                      </div>
                    )}
                    {isBusy && (
                      <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
                        <Loader2 className="h-5 w-5 text-[#19D3C5] animate-spin" />
                      </div>
                    )}
                  </div>

                  {/* Header + quick actions */}
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="text-sm font-bold text-[#F4F1EA] truncate">
                        {idx + 1}. {sc.title}
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          sc.approved
                            ? 'bg-[#4ADE80]/20 text-[#4ADE80]'
                            : sc.isOfflineFallback
                              ? 'bg-[#F5C542]/20 text-[#F5C542]'
                              : 'bg-[#1E2330] text-[#9CA3B5]'
                        }`}
                      >
                        {sc.approved ? 'Aprobada' : sc.sourceLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateScene(sc.id, { approved: !sc.approved })}
                        className={`min-h-[38px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 border ${
                          sc.approved
                            ? 'bg-[#4ADE80] text-[#090B0F] border-[#4ADE80]'
                            : 'bg-[#0B0D12] text-[#E5E2D9] border-[#2A3142]'
                        }`}
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>{sc.approved ? 'Lista' : 'Aprobar'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isGenerating || isBusy}
                        onClick={() => handleGenerateSingleScene(sc, false, true)}
                        className="min-h-[38px] rounded-xl text-[11px] font-semibold bg-[#0B0D12] text-[#F5C542] border border-[#F5C542]/40 disabled:opacity-40"
                      >
                        Otra versión
                      </button>
                      <button
                        type="button"
                        disabled={isGenerating || isBusy}
                        onClick={() => handleGenerateSingleScene(sc, true, true)}
                        className="min-h-[38px] rounded-xl text-[11px] font-semibold bg-[#0B0D12] text-[#19D3C5] border border-[#19D3C5]/40 disabled:opacity-40"
                      >
                        Otro servidor
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          uploadTargetSceneIdRef.current = sc.id;
                          fileInputRef.current?.click();
                        }}
                        className="min-h-[38px] rounded-xl text-[11px] font-semibold bg-[#0B0D12] text-[#E5E2D9] border border-[#2A3142] flex items-center justify-center gap-1"
                      >
                        <Upload className="h-3 w-3" />
                        <span>Cambiar</span>
                      </button>
                    </div>
                  </div>
                </div>

                {sc.errorMsg && (
                  <p className="text-[11px] text-[#F5C542] bg-[#1B1710] border border-[#F5C542]/30 rounded-xl px-3 py-2">
                    {sc.errorMsg}
                  </p>
                )}

                <div className="space-y-2">
                  <div>
                    <label className="block text-[11px] text-[#9CA3B5] mb-1">Narración (voz en español)</label>
                    <textarea
                      rows={2}
                      value={sc.narration}
                      onChange={(e) => updateScene(sc.id, { narration: e.target.value })}
                      className="w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 py-2 text-xs text-[#F4F1EA]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#9CA3B5] mb-1">Subtítulo en pantalla</label>
                    <input
                      type="text"
                      value={sc.subtitle}
                      onChange={(e) => updateScene(sc.id, { subtitle: e.target.value })}
                      className="w-full min-h-[40px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 text-xs text-[#F4F1EA]"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
                    <div>
                      <label className="block text-[11px] text-[#9CA3B5] mb-1">Duración (seg)</label>
                      <input
                        type="number"
                        min={2}
                        max={12}
                        step={0.5}
                        value={sc.duration}
                        onChange={(e) =>
                          updateScene(sc.id, {
                            duration: Math.max(2, Math.min(12, Number(e.target.value) || 4)),
                          })
                        }
                        className="w-full min-h-[40px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-2.5 text-xs font-mono text-[#F4F1EA]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#9CA3B5] mb-1">Movimiento suave</label>
                      <select
                        value={sc.motion}
                        onChange={(e) => updateScene(sc.id, { motion: e.target.value as ClipMotion })}
                        className="w-full min-h-[40px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-2 text-xs text-[#F4F1EA]"
                      >
                        {MOTION_OPTIONS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2 flex flex-col gap-1">
                      <label className="block text-[11px] text-[#9CA3B5]">Voz de esta escena</label>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={sc.voicePresetId || ''}
                          onChange={(e) =>
                            updateScene(sc.id, {
                              voicePresetId: (e.target.value || undefined) as VoicePresetId | undefined,
                            })
                          }
                          className="flex-1 min-w-0 min-h-[40px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-2 text-xs text-[#F4F1EA]"
                        >
                          <option value="">Igual que la película ({getVoicePreset(voicePresetId).label})</option>
                          {VOICE_PRESETS.map((vp) => (
                            <option key={vp.id} value={vp.id}>
                              {vp.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => speakSceneNarration(sc, true)}
                          aria-label="Escuchar voz de esta escena"
                          className="min-h-[40px] min-w-[40px] rounded-xl border border-[#19D3C5]/45 bg-[#19D3C5]/12 text-[#7EF0E6] flex items-center justify-center shrink-0"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 col-span-2 justify-end">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveScene(idx, -1)}
                        aria-label="Subir escena"
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-[#2A3142] bg-[#0B0D12] text-[#E5E2D9] flex items-center justify-center disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === scenes.length - 1}
                        onClick={() => handleMoveScene(idx, 1)}
                        aria-label="Bajar escena"
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-[#2A3142] bg-[#0B0D12] text-[#E5E2D9] flex items-center justify-center disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={scenes.length <= 1}
                        onClick={() => handleDeleteScene(sc.id)}
                        aria-label="Borrar escena"
                        className="min-h-[40px] min-w-[40px] rounded-xl border border-[#442327] bg-[#241316] text-[#F08A7E] flex items-center justify-center disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Step 6: Use as Project & Direct Export (720p seguro / 1080p con aviso honesto, sin marca de agua) */}
      <section className="rounded-2xl border border-[#19D3C5]/35 bg-[#11151E] p-4 space-y-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Terminar y exportar película (sin marca de agua)
          </h3>
          <p className="text-xs text-[#9CA3B5]">
            Puedes pasar las escenas a la línea de tiempo principal para editarlas más o exportar el video directo desde aquí.
          </p>
        </div>

        <button
          type="button"
          disabled={isSavingProject || isExporting}
          onClick={handleUseAsProject}
          className="min-h-[52px] w-full rounded-2xl bg-[#F5C542] text-[#090B0F] text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#FFD35C] disabled:opacity-50"
        >
          {isSavingProject ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <FolderPlus className="h-4 w-4" />
          )}
          <span>Usar como proyecto en el editor</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setExportQuality('720p')}
            className={`min-h-[56px] rounded-2xl border p-2.5 text-left transition ${
              exportQuality === '720p'
                ? 'border-[#19D3C5] bg-[#19D3C5]/15'
                : 'border-[#252B3B] bg-[#0B0D12]'
            }`}
          >
            <div className="text-xs font-extrabold text-[#F4F1EA]">720p seguro</div>
            <div className="text-[10px] text-[#7EF0E6]">Recomendado · fluido en teléfono</div>
          </button>
          <button
            type="button"
            onClick={() => setExportQuality('1080p')}
            className={`min-h-[56px] rounded-2xl border p-2.5 text-left transition ${
              exportQuality === '1080p'
                ? 'border-[#F5C542] bg-[#F5C542]/15'
                : 'border-[#252B3B] bg-[#0B0D12]'
            }`}
          >
            <div className="text-xs font-extrabold text-[#F4F1EA]">1080p Full HD</div>
            <div className="text-[10px] text-[#F5C542]">
              {device1080pInfo.modest ? 'Puede ir lento aquí' : 'Más nítido · más pesado'}
            </div>
          </button>
        </div>

        {exportQuality === '1080p' && (
          <p className="text-xs text-[#F5C542] bg-[#1B1710] border border-[#F5C542]/30 rounded-xl px-3 py-2">
            {device1080pInfo.message}
          </p>
        )}

        <div className="rounded-xl bg-[#0B0D12] border border-[#222735] p-3 text-xs text-[#C9CED9] flex flex-wrap gap-x-4 gap-y-1">
          <span>
            Resolución: <strong className="font-mono text-[#F4F1EA]">{exportEstimate.dims.w}×{exportEstimate.dims.h}</strong>
          </span>
          <span>
            Peso aprox.: <strong className="font-mono text-[#F5C542]">{exportEstimate.estimatedMB.toFixed(1)} MB</strong>
          </span>
          <span>
            Tiempo aprox.: <strong className="font-mono text-[#19D3C5]">{exportEstimate.estimatedSeconds} s</strong>
          </span>
          <span className="w-full text-[11px] text-[#8C94A8]">
            Nota: el audio exportado incluye tu música local; la voz automática `speechSynthesis` suena en la vista previa y en la mayoría de navegadores no puede grabarse directo al archivo.
          </span>
        </div>

        {!isExporting ? (
          <button
            type="button"
            onClick={handleExportMovie}
            className="min-h-[52px] w-full rounded-2xl bg-[#19D3C5] text-[#090B0F] text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#3CE4D7]"
          >
            <Download className="h-4 w-4" />
            <span>Exportar película ({exportQuality === '720p' ? '720p seguro' : '1080p'})</span>
          </button>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#D8DCE6]">
              <span>Grabando película en tu aparato...</span>
              <span className="font-mono text-[#19D3C5] font-bold">{exportProgress}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#0B0D12] overflow-hidden border border-[#222735]">
              <div
                className="h-full bg-gradient-to-r from-[#F5C542] to-[#19D3C5] transition-all"
                style={{ width: `${exportProgress}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => exportAbortRef.current?.abort()}
              className="min-h-[40px] w-full rounded-xl border border-[#442327] bg-[#241316] text-xs font-bold text-[#F08A7E]"
            >
              Cancelar exportación
            </button>
          </div>
        )}

        {exportError && (
          <p className="text-xs text-[#F08A7E] bg-[#241316] border border-[#442327] rounded-xl px-3 py-2.5">
            {exportError}
          </p>
        )}

        {exportResult && (
          <div className="rounded-2xl border border-[#4ADE80]/45 bg-[#101815] p-3.5 space-y-3">
            <div className="text-xs font-bold text-[#4ADE80]">
              Película lista sin marca de agua: {exportResult.width}×{exportResult.height} ·{' '}
              {exportResult.formatLabel} · {formatBytes(exportResult.sizeBytes)} ·{' '}
              {formatTime(exportResult.durationSec)}
            </div>
            <video
              src={exportResult.url}
              controls
              playsInline
              className="w-full max-h-[300px] rounded-xl bg-black"
            />
            <a
              href={exportResult.url}
              download={exportResult.filename}
              className="min-h-[48px] w-full rounded-xl bg-[#4ADE80] text-[#090B0F] text-sm font-bold flex items-center justify-center gap-2"
            >
              <Download className="h-4 w-4" />
              <span>Guardar video en mi aparato</span>
            </a>
          </div>
        )}
      </section>
    </div>
  );
};

/**
 * Helper to draw ONLY the active subtitle with the exact gallery style settings
 * over our live Movie preview canvas without clearing the scene behind it.
 */
function renderSubtitlesOnly(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  proj: ProjectData,
  localTime: number
) {
  const sub = proj.subtitles.find((s) => localTime >= s.start && localTime <= s.end && s.text.trim());
  if (!sub) return;
  const style = { ...DEFAULT_SUBTITLE_STYLE, ...(proj.subtitleStyle || {}) };
  const scaleUnit = Math.min(w, h) / 1080;
  const raw = style.uppercase ? sub.text.toUpperCase() : sub.text;
  const words = raw.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return;

  ctx.save();
  const subSize = Math.round(Math.max(30, Math.min(96, style.sizePx || 60)) * scaleUnit);
  ctx.font = `${style.bold ? 800 : 500} ${subSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  const maxLineW = w * 0.86;
  const spaceW = ctx.measureText(' ').width;
  const lines: Array<Array<{ word: string; idx: number; width: number }>> = [];
  let cur: Array<{ word: string; idx: number; width: number }> = [];
  let lw = 0;

  words.forEach((word, i) => {
    const ww = ctx.measureText(word).width;
    const need = cur.length === 0 ? ww : spaceW + ww;
    if (cur.length > 0 && lw + need > maxLineW) {
      lines.push(cur);
      cur = [{ word, idx: i, width: ww }];
      lw = ww;
    } else {
      cur.push({ word, idx: i, width: ww });
      lw += need;
    }
  });
  if (cur.length) lines.push(cur);

  const lineH = subSize * 1.28;
  // Safe zone keeps bottom subtitles comfortably above the bottom edge and clear of UI controls
  const anchorY =
    style.position === 'top' ? h * 0.17 : style.position === 'center' ? h * 0.52 : h * 0.8;
  const blockH = lines.length * lineH;
  const firstY = anchorY - blockH / 2 + lineH / 2;

  if (style.bgMode !== 'none') {
    const padX = Math.round(28 * scaleUnit);
    const padY = Math.round(16 * scaleUnit);
    const widest = Math.max(
      ...lines.map((ln) => ln.reduce((a, b) => a + b.width, 0) + Math.max(0, ln.length - 1) * spaceW)
    );
    const boxW = Math.min(w * 0.94, widest + padX * 2);
    const boxH = blockH + padY * 2 - Math.round(8 * scaleUnit);
    const hex = style.bgMode === 'black' ? '#090B0F' : style.bgColor || '#090B0F';
    ctx.fillStyle = hexAlphaRgba(hex, Math.max(0.2, Math.min(0.95, style.bgOpacity ?? 0.72)));
    const x = (w - boxW) / 2;
    const y = anchorY - boxH / 2;
    const r = Math.min(Math.round(22 * scaleUnit), boxW / 2, boxH / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + boxW, y, x + boxW, y + boxH, r);
    ctx.arcTo(x + boxW, y + boxH, x, y + boxH, r);
    ctx.arcTo(x, y + boxH, x, y, r);
    ctx.arcTo(x, y, x + boxW, y, r);
    ctx.closePath();
    ctx.fill();
  }

  const span = Math.max(0.1, sub.end - sub.start);
  const activeIdx = style.karaoke ? Math.floor(Math.max(0, Math.min(0.999, (localTime - sub.start) / span)) * words.length) : -1;
  const outlinePx = style.outlineWidth > 0 ? Math.max(1, Math.round(style.outlineWidth * scaleUnit)) : 0;

  const paletteRainbow = ['#FFE14D', '#19D3C5', '#FF70B8', '#4ADE80', '#FF9233', '#C084FC', '#56CCF2'];
  const paletteGoldTurq = ['#F5C542', '#19D3C5', '#FFFFFF'];
  const solidMap: Record<string, string> = {
    white: '#FFFFFF',
    yellow: '#FFE14D',
    turquoise: '#19D3C5',
    gold: '#F5C542',
    pink: '#FF70B8',
    green: '#4ADE80',
    red: '#FF5C5C',
    purple: '#C084FC',
    orange: '#FF9233',
    sky: '#56CCF2',
  };

  lines.forEach((ln, li) => {
    const y = firstY + li * lineH;
    const totalW = ln.reduce((a, b) => a + b.width, 0) + Math.max(0, ln.length - 1) * spaceW;
    let x = (w - totalW) / 2;
    ln.forEach((it) => {
      const isK = style.karaoke && it.idx === activeIdx;
      const color = isK
        ? style.karaokeColor || '#FFE14D'
        : style.colorMode === 'rainbow'
          ? paletteRainbow[it.idx % paletteRainbow.length]
          : style.colorMode === 'goldTurq'
            ? paletteGoldTurq[it.idx % paletteGoldTurq.length]
            : solidMap[style.colorMode] || '#FFFFFF';

      ctx.save();
      if (style.shadow) {
        ctx.shadowColor = isK ? hexAlphaRgba(color, 0.7) : 'rgba(0,0,0,0.85)';
        ctx.shadowBlur = Math.round((isK ? 18 : 10) * scaleUnit);
        ctx.shadowOffsetY = Math.round(4 * scaleUnit);
      }
      if (outlinePx > 0) {
        ctx.strokeStyle = style.outlineColor || '#000000';
        ctx.lineWidth = outlinePx;
        ctx.strokeText(it.word, x, y);
      }
      ctx.fillStyle = color;
      ctx.fillText(it.word, x, y);
      ctx.restore();
      x += it.width + spaceW;
    });
  });

  ctx.restore();
}

function hexAlphaRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(9,11,15,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
