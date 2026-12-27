export type TabId =
  | 'inicio'
  | 'pelicula'
  | 'editar'
  | 'subtitulos'
  | 'texto'
  | 'imagen'
  | 'imagenIA'
  | 'sonido'
  | 'ayuda'
  | 'exportar';

export type AspectFormat = '9:16' | '16:9' | '1:1';

export type FilterId = 'none' | 'warm' | 'cool' | 'bw' | 'vivid';

export type ClipSpeed = 0.5 | 1 | 1.5 | 2;

export type TextAnimation = 'none' | 'fade' | 'slideUp';

export type SubtitleColor =
  | 'white'
  | 'yellow'
  | 'turquoise'
  | 'gold'
  | 'pink'
  | 'green'
  | 'red'
  | 'purple'
  | 'orange'
  | 'sky'
  | 'rainbow'
  | 'goldTurq';

export type SubtitleSizePreset = 'sm' | 'md' | 'lg' | 'xl';

export type SubtitleBgMode = 'none' | 'black' | 'color';

export type SubtitlePosition = 'top' | 'center' | 'bottom';

export type MusicMood =
  | 'cinema'
  | 'drama'
  | 'peace'
  | 'warm'
  | 'fresh'
  | 'upbeat'
  | 'hype'
  | 'tension'
  | 'romance'
  | 'playful'
  | 'festive';

export interface SubtitleStyle {
  colorMode: SubtitleColor;
  sizePreset: SubtitleSizePreset;
  sizePx: number; // 30..96 relative to 1080 base
  bgMode: SubtitleBgMode;
  bgColor: string;
  bgOpacity: number; // 0.2..0.95
  outlineWidth: number; // 0..20
  outlineColor: string;
  shadow: boolean;
  position: SubtitlePosition;
  bold: boolean;
  uppercase: boolean;
  karaoke: boolean;
  karaokeColor: string;
  presetId: string | null;
}

export const DEFAULT_SUBTITLE_STYLE: SubtitleStyle = {
  colorMode: 'white',
  sizePreset: 'lg',
  sizePx: 60,
  bgMode: 'none',
  bgColor: '#090B0F',
  bgOpacity: 0.72,
  outlineWidth: 12,
  outlineColor: '#000000',
  shadow: true,
  position: 'bottom',
  bold: true,
  uppercase: false,
  karaoke: false,
  karaokeColor: '#FFE14D',
  presetId: null,
};

export const SUBTITLE_COLOR_MAP: Record<Exclude<SubtitleColor, 'rainbow' | 'goldTurq'>, string> = {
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

export const RAINBOW_PALETTE = [
  '#FFE14D',
  '#19D3C5',
  '#FF70B8',
  '#4ADE80',
  '#FF9233',
  '#C084FC',
  '#56CCF2',
];

export const GOLD_TURQ_PALETTE = ['#F5C542', '#19D3C5', '#FFFFFF'];

export type ExportQuality = 'light' | '720p' | '1080p' | '4k';

export type ClipMotion =
  | 'kenBurnsIn'
  | 'kenBurnsOut'
  | 'panLeft'
  | 'panRight'
  | 'parallax'
  | 'none';

export interface MediaClip {
  id: string;
  name: string;
  kind: 'video' | 'image';
  mediaKey: string;
  duration: number;
  trimStart: number;
  trimEnd: number;
  speed: ClipSpeed;
  rotation: 0 | 90 | 180 | 270;
  flipX: boolean;
  kenBurns: boolean;
  motion?: ClipMotion;
  volume: number;
}

export interface SubtitleItem {
  id: string;
  start: number;
  end: number;
  text: string;
  color: SubtitleColor | 'inherit';
}

export interface ExtraTextOverlay {
  enabled: boolean;
  text: string;
  color: string;
  shadow: boolean;
  animation: TextAnimation;
  positionY: number;
  size: number;
  start: number;
  end: number;
}

export interface TitleCoverSettings {
  enabled: boolean;
  text: string;
  subtitle: string;
  color: string;
  bgColor: string;
  duration: number;
}

export interface ImageSettings {
  filter: FilterId;
  brightness: number;
  contrast: number;
  saturation: number;
  sharpness: number;
  blurBackground: boolean;
  fadeTransition: boolean;
  fadeDuration: number;
}

export interface SoundSettings {
  videoVolume: number;
  musicMediaKey: string | null;
  musicName: string;
  musicVolume: number;
  voiceMediaKey: string | null;
  voiceName: string;
  voiceVolume: number;
  ttsText: string;
  ttsVoiceURI: string;
  ttsPresetId?: string;
  ttsRate: number;
  ttsPitch?: number;
  ttsAutoPreview: boolean;
}

export interface ProjectData {
  id: string;
  name: string;
  templateId: string | null;
  updatedAt: number;
  format: AspectFormat;
  clips: MediaClip[];
  subtitles: SubtitleItem[];
  subtitleStyle: SubtitleStyle;
  titleCover: TitleCoverSettings;
  extraText: ExtraTextOverlay;
  image: ImageSettings;
  sound: SoundSettings;
}

export interface VideoTemplate {
  id: string;
  name: string;
  tagline: string;
  accentHex: string;
  secondaryHex: string;
  format: AspectFormat;
  filter: FilterId;
  fadeTransition: boolean;
  fadeDuration: number;
  musicMood: MusicMood;
  musicLabel: string;
  titleText: string;
  titleSubtitle: string;
  titleColor: string;
  titleBg: string;
  extraText: string;
  extraColor: string;
  narrationSample: string;
  subtitleStyle: Partial<SubtitleStyle>;
  subtitlesSample: Array<{ start: number; end: number; text: string; color: SubtitleColor | 'inherit' }>;
}

export function normalizeProject(p: ProjectData): ProjectData {
  return {
    ...p,
    subtitleStyle: {
      ...DEFAULT_SUBTITLE_STYLE,
      ...(p.subtitleStyle || {}),
    },
    sound: {
      ...p.sound,
      ttsPresetId: p.sound?.ttsPresetId || 'mujer_suave',
      ttsPitch: typeof p.sound?.ttsPitch === 'number' ? p.sound.ttsPitch : 1.12,
    },
  };
}

export function getClipEffectiveDuration(clip: MediaClip): number {
  const span = Math.max(0.2, clip.trimEnd - clip.trimStart);
  return span / (clip.speed || 1);
}

export function getProjectDuration(project: ProjectData): number {
  if (project.clips.length === 0) return 0;
  return project.clips.reduce((acc, c) => acc + getClipEffectiveDuration(c), 0);
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${tenths}`;
}

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createEmptyProject(name = 'Mi nuevo video'): ProjectData {
  return {
    id: createId('proj'),
    name,
    templateId: null,
    updatedAt: Date.now(),
    format: '9:16',
    clips: [],
    subtitles: [],
    subtitleStyle: { ...DEFAULT_SUBTITLE_STYLE },
    titleCover: {
      enabled: true,
      text: 'Tu título aquí',
      subtitle: '',
      color: '#FFFFFF',
      bgColor: '#0B0D12',
      duration: 3,
    },
    extraText: {
      enabled: false,
      text: '',
      color: '#FFE066',
      shadow: true,
      animation: 'slideUp',
      positionY: 0.18,
      size: 40,
      start: 0,
      end: 0,
    },
    image: {
      filter: 'none',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      sharpness: 0,
      blurBackground: true,
      fadeTransition: true,
      fadeDuration: 0.45,
    },
    sound: {
      videoVolume: 1,
      musicMediaKey: null,
      musicName: '',
      musicVolume: 0.35,
      voiceMediaKey: null,
      voiceName: '',
      voiceVolume: 1,
      ttsText: '',
      ttsVoiceURI: '',
      ttsPresetId: 'mujer_suave',
      ttsRate: 0.92,
      ttsPitch: 1.12,
      ttsAutoPreview: false,
    },
  };
}
