export type VoicePresetId =
  | 'mujer_suave'
  | 'mujer_alegre'
  | 'mujer_seria'
  | 'hombre_grave'
  | 'hombre_joven'
  | 'cristiana_calida'
  | 'serie_drama'
  | 'ventas'
  | 'infantil';

export interface VoicePreset {
  id: VoicePresetId;
  label: string;
  emotion: string;
  genderHint: 'female' | 'male' | 'child';
  pitch: number; // 0.5 .. 2.0
  rate: number; // 0.7 .. 1.35
  sampleText: string;
  accentHex: string;
}

export const VOICE_PRESETS: VoicePreset[] = [
  {
    id: 'mujer_suave',
    label: 'Mujer suave',
    emotion: 'Calmada y dulce',
    genderHint: 'female',
    pitch: 1.12,
    rate: 0.92,
    sampleText: 'Hola, qué alegría acompañarte. Hoy te muestro un secreto sencillo para tu día.',
    accentHex: '#FF70B8',
  },
  {
    id: 'mujer_alegre',
    label: 'Mujer alegre',
    emotion: 'Energía positiva',
    genderHint: 'female',
    pitch: 1.24,
    rate: 1.08,
    sampleText: '¡Qué emoción tenerte aquí! Prepárate porque hoy vamos a lograr algo increíble.',
    accentHex: '#FFE14D',
  },
  {
    id: 'mujer_seria',
    label: 'Mujer seria / documental',
    emotion: 'Clara y firme',
    genderHint: 'female',
    pitch: 0.95,
    rate: 0.93,
    sampleText: 'Detrás de cada gran historia existen detalles que casi nadie logra ver a simple vista.',
    accentHex: '#56CCF2',
  },
  {
    id: 'hombre_grave',
    label: 'Hombre grave',
    emotion: 'Profunda y épica',
    genderHint: 'male',
    pitch: 0.72,
    rate: 0.9,
    sampleText: 'En medio del silencio, una sola decisión puede cambiar el rumbo de toda la historia.',
    accentHex: '#F5C542',
  },
  {
    id: 'hombre_joven',
    label: 'Hombre joven',
    emotion: 'Cercana y natural',
    genderHint: 'male',
    pitch: 0.95,
    rate: 1.06,
    sampleText: 'Ey, mira qué fácil es esto. En pocos pasos vas a notar una diferencia enorme.',
    accentHex: '#19D3C5',
  },
  {
    id: 'cristiana_calida',
    label: 'Voz cristiana cálida',
    emotion: 'Paz y esperanza',
    genderHint: 'female',
    pitch: 1.02,
    rate: 0.85,
    sampleText: 'No temas hoy; una luz nueva ya viene en camino para bendecir tu hogar y tu familia.',
    accentHex: '#FFE9A8',
  },
  {
    id: 'serie_drama',
    label: 'Voz de serie / drama',
    emotion: 'Tensión y misterio',
    genderHint: 'male',
    pitch: 0.8,
    rate: 0.9,
    sampleText: 'Eran las doce de la noche cuando apareció aquel mensaje sin nombre en la puerta.',
    accentHex: '#C084FC',
  },
  {
    id: 'ventas',
    label: 'Voz de ventas',
    emotion: 'Convence y anima',
    genderHint: 'female',
    pitch: 1.14,
    rate: 1.1,
    sampleText: 'Hechos a mano con ingredientes naturales. Escríbenos hoy y aparta los tuyos antes que se agoten.',
    accentHex: '#4ADE80',
  },
  {
    id: 'infantil',
    label: 'Voz infantil',
    emotion: 'Tono alto y tierno',
    genderHint: 'child',
    pitch: 1.52,
    rate: 1.08,
    sampleText: '¡Había una vez una estrellita mágica que quería volver a brillar en el cielo!',
    accentHex: '#FF9233',
  },
];

export function getVoicePreset(id?: string | null): VoicePreset {
  return VOICE_PRESETS.find((p) => p.id === id) || VOICE_PRESETS[0];
}

export function isSpeechSynthesisAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

const FEMALE_HINTS =
  /sabina|helena|laura|monica|mónica|paulina|lupe|penelope|sofia|sofía|lucia|lucía|carmen|elena|valentina|female|mujer|femenin|paloma|conchita|mia|marisol|rosa|salome|salomé|ximena|camila|dalia|elvira|isabela|google español/;

const MALE_HINTS =
  /jorge|pablo|diego|carlos|miguel|raul|raúl|enrique|alvaro|álvaro|andres|andrés|fernando|mateo|male|hombre|masculin|tomas|tomás|gerardo|alonso|juan/;

export function getSpanishVoices(allVoices: SpeechSynthesisVoice[]): SpeechSynthesisVoice[] {
  return allVoices.filter((v) => v.lang.toLowerCase().startsWith('es'));
}

export function scoreVoiceForGender(
  voice: SpeechSynthesisVoice,
  gender: 'female' | 'male' | 'child'
): number {
  const lang = voice.lang.toLowerCase();
  if (!lang.startsWith('es')) return -1;
  const hay = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  let score = 10;

  if (gender === 'male') {
    if (MALE_HINTS.test(hay)) score += 50;
    else if (FEMALE_HINTS.test(hay)) score -= 5;
  } else {
    // female or child prefers female base voice for more natural higher tone
    if (FEMALE_HINTS.test(hay)) score += 50;
    else if (MALE_HINTS.test(hay)) score -= 5;
  }

  if (lang === 'es-mx' || lang === 'es-es' || lang === 'es-us' || lang === 'es-419') {
    score += 5;
  }
  return score;
}

export function matchVoiceForPreset(
  allVoices: SpeechSynthesisVoice[],
  preset: VoicePreset,
  explicitURI?: string
): SpeechSynthesisVoice | null {
  const spanish = getSpanishVoices(allVoices);
  if (spanish.length === 0) return null;

  if (explicitURI) {
    const exact = spanish.find((v) => v.voiceURI === explicitURI);
    if (exact) return exact;
  }

  const ranked = spanish
    .map((voice) => ({ voice, score: scoreVoiceForGender(voice, preset.genderHint) }))
    .sort((a, b) => b.score - a.score);

  return ranked[0]?.voice || spanish[0] || null;
}

export function buildVoiceCountMessage(spanishCount: number): {
  isFew: boolean;
  message: string;
} {
  if (spanishCount === 0) {
    return {
      isFew: true,
      message:
        'Tu navegador aún no expone voces en español. Puedes intentar escuchar la muestra o grabar tu propia voz con el micrófono para incluirla en el video.',
    };
  }
  if (spanishCount <= 4) {
    const label = spanishCount === 1 ? '1 voz' : `${spanishCount} voces`;
    return {
      isFew: true,
      message: `Tu aparato ofrece ${label}; la variedad se logra con tono y velocidad. En tu teléfono se verán las voces de tu aparato.`,
    };
  }
  return {
    isFew: false,
    message: `Tu aparato ofrece ${spanishCount} voces en español. Además puedes ajustar tono y velocidad en cada estilo.`,
  };
}
