import {
  DEFAULT_SUBTITLE_STYLE,
  createEmptyProject,
  createId,
  type AspectFormat,
  type ClipMotion,
  type FilterId,
  type MediaClip,
  type MusicMood,
  type ProjectData,
  type SubtitleItem,
  type SubtitleStyle,
} from '../types';
import type { VoicePresetId } from './voiceGallery';
import { SUBTITLE_THEME_PRESETS } from '../templates';
import {
  AI_SERVERS,
  getAIFormatDimensions,
  promptRequestsPerson,
  translateSpanishPromptToEnglish,
  type AIImageStyle,
} from './aiImageGenerator';

export type MovieTemplateId =
  | 'jabones'
  | 'limpieza'
  | 'cocina'
  | 'anime'
  | 'realista'
  | 'documental'
  | 'cristiana'
  | 'serie'
  | 'infantil'
  | 'terror'
  | 'romance';

export interface MovieCharacterSheet {
  enabled: boolean;
  name: string;
  description: string;
  seed: number;
}

export interface MovieScene {
  id: string;
  order: number;
  title: string;
  visualDescription: string;
  narration: string;
  subtitle: string;
  duration: number; // seconds
  motion: ClipMotion;
  approved: boolean;
  imageBlob: Blob | null;
  imageUrl: string | null;
  sourceLabel: string; // e.g. 'Pollinations flux', 'Escena local', 'Foto propia'
  serverIndex: number;
  seed: number;
  isOfflineFallback: boolean;
  errorMsg: string | null;
  voicePresetId?: VoicePresetId;
}

export interface MovieTemplate {
  id: MovieTemplateId;
  name: string;
  category: 'dinero' | 'historia';
  tagline: string;
  accentHex: string;
  secondaryHex: string;
  highlightHex: string;
  aiStyle: AIImageStyle;
  stylePromptCue: string;
  format: AspectFormat;
  filter: FilterId;
  musicMood: MusicMood;
  musicLabel: string;
  subtitlePresetId: string | null;
  subtitleOverride: Partial<SubtitleStyle>;
  defaultCharacterEnabled: boolean;
  defaultCharacterName: string;
  defaultCharacterDesc: string;
  sampleIdea: string;
  movieTitle: string;
  beats: Array<{
    title: string;
    visualEn: string;
    narration: string;
    subtitle: string;
    duration: number;
    motion: ClipMotion;
  }>;
}

/**
 * Money-making templates ALWAYS come first per user request:
 * Jabones / ventas, Limpieza, Cocina -> then Anime, Película realista, Documental, Cristiana, Serie, Infantil, Terror, Romance.
 */
export const MOVIE_TEMPLATES: MovieTemplate[] = [
  {
    id: 'jabones',
    name: 'Jabones / ventas',
    category: 'dinero',
    tagline: 'Anuncio cálido de producto artesanal',
    accentHex: '#6E452E',
    secondaryHex: '#231612',
    highlightHex: '#F5C542',
    aiStyle: 'producto',
    stylePromptCue:
      'commercial artisan product photography, warm natural sunlight, rustic wood and linen, soft cream botanical aesthetic, crisp macro detail',
    format: '9:16',
    filter: 'warm',
    musicMood: 'warm',
    musicLabel: 'Acústica cálida',
    subtitlePresetId: 'jabones',
    subtitleOverride: { colorMode: 'gold', karaoke: true, karaokeColor: '#FFFFFF' },
    defaultCharacterEnabled: false,
    defaultCharacterName: '',
    defaultCharacterDesc: '',
    sampleIdea: 'Jabones artesanales de lavanda, miel y avena hechos a mano que cuidan tu piel',
    movieTitle: 'Hecho a mano con amor',
    beats: [
      {
        title: 'Apertura natural',
        visualEn: 'handmade natural soap bars with dried lavender sprigs and golden honey on rustic wood table, soft morning sunlight',
        narration: 'Descubre el cuidado real que tu piel merece desde el primer baño.',
        subtitle: 'Tu piel merece cuidado natural',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Ingredientes puros',
        visualEn: 'close up still life of rolled oats, golden honey jar and fresh lavender flowers next to creamy soap bar, warm studio lighting',
        narration: 'Elaborados con miel pura, avena suave y esencias naturales seleccionadas.',
        subtitle: 'Miel pura, avena y lavanda',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'Proceso artesanal',
        visualEn: 'freshly sliced artisan soap loaf showing creamy swirl texture on marble slab with botanical herbs, shallow depth of field',
        narration: 'Cada barra se prepara a mano en pequeños lotes para cuidar cada detalle.',
        subtitle: 'Hechos a mano en pequeños lotes',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Aroma y calma',
        visualEn: 'lit amber aromatic candle beside stacked handmade soaps and folded beige cotton towel, cozy spa ambiance',
        narration: 'Convierte tu ducha diaria en un momento de paz, suavidad y aroma delicioso.',
        subtitle: 'Paz, suavidad y aroma real',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'Sin químicos fuertes',
        visualEn: 'minimalist flat lay of natural skincare soap bars, eucalyptus leaves and pure water droplets on warm stone surface',
        narration: 'Sin ingredientes agresivos: ideal para piel delicada y para toda la familia.',
        subtitle: 'Ideal para toda la familia',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'Regalo especial',
        visualEn: 'kraft gift box tied with natural twine containing colorful handmade soap bars and dried flowers, boutique product photo',
        narration: 'También listos para regalar en cumpleaños, eventos o recuerdos inolvidables.',
        subtitle: 'Perfectos para regalar',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Calidad garantizada',
        visualEn: 'luxurious stack of artisanal soaps glowing under golden hour backlight, sparkling clean spa tray',
        narration: 'Cientos de clientes ya disfrutan la diferencia de un producto hecho con cariño.',
        subtitle: 'Calidad que se nota desde el día uno',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Haz tu pedido',
        visualEn: 'hero commercial shot of neatly arranged handmade soap collection on wooden shelf with warm bokeh lights',
        narration: 'Escríbenos hoy y aparta tus favoritos antes de que se agoten.',
        subtitle: 'Escríbenos y aparta los tuyos hoy',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'limpieza',
    name: 'Limpieza',
    category: 'dinero',
    tagline: 'Antes, pasos y brillo profesional',
    accentHex: '#0F6B73',
    secondaryHex: '#071B22',
    highlightHex: '#19D3C5',
    aiStyle: 'producto',
    stylePromptCue:
      'bright commercial home interior photography, spotless sparkling clean surfaces, crisp fresh morning light, turquoise and white palette',
    format: '9:16',
    filter: 'cool',
    musicMood: 'fresh',
    musicLabel: 'Ritmo fresco',
    subtitlePresetId: 'limpieza',
    subtitleOverride: { colorMode: 'turquoise', uppercase: true },
    defaultCharacterEnabled: false,
    defaultCharacterName: '',
    defaultCharacterDesc: '',
    sampleIdea: 'Cómo dejar tu cocina y tu baño relucientes en minutos con trucos fáciles',
    movieTitle: 'Brillo total en casa',
    beats: [
      {
        title: 'El problema diario',
        visualEn: 'modern home kitchen countertop in morning light needing organization, realistic interior shot, sharp focus',
        narration: '¿Sientes que limpias todos los días y la casa igual se ve cansada?',
        subtitle: '¿Limpias y no dura el brillo?',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Paso uno: despejar',
        visualEn: 'neat organized minimalist kitchen counter with folded white microfiber towels and glass spray bottle, bright airy light',
        narration: 'Primero despeja la superficie y prepara tus paños limpios y atomizador.',
        subtitle: 'Paso 1: despeja y prepara',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'Fórmula efectiva',
        visualEn: 'clean amber spray bottle with fresh lemon slices, baking soda bowl and mint leaves on spotless white marble',
        narration: 'Una mezcla fresca y práctica ayuda a soltar grasa y manchas sin esfuerzo.',
        subtitle: 'Suelta grasa sin esfuerzo',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Resultado reluciente',
        visualEn: 'sparkling gleaming stainless steel kitchen sink and faucet reflecting bright sunlight, spotless clean detail',
        narration: 'Mira cómo vuelve el brillo espejo en minutos cuando limpias en orden.',
        subtitle: 'Brillo espejo en minutos',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'Baño impecable',
        visualEn: 'fresh luxury clean bathroom with white rolled towels, glass shower gleaming and turquoise plant accent',
        narration: 'Aplica el mismo sistema en el baño para mantener un aroma fresco todo el día.',
        subtitle: 'Aroma fresco todo el día',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'Orden que dura',
        visualEn: 'bright living room sofa neatly arranged with cozy cushions, clean wooden floor shining in afternoon sun',
        narration: 'Pequeños hábitos de diez minutos mantienen tu hogar siempre listo y en paz.',
        subtitle: '10 minutos al día hacen magia',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Confianza total',
        visualEn: 'basket of neat eco cleaning supplies, soft brushes and folded cloths on bright counter, commercial photo',
        narration: 'Menos productos, mejores resultados y más tiempo libre para tu familia.',
        subtitle: 'Más tiempo para tu familia',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Agenda o guarda',
        visualEn: 'wide sunlit spotless modern kitchen sparkling clean with bouquet of white flowers on island',
        narration: 'Guarda este consejo y compártelo con quien ama tener la casa impecable.',
        subtitle: 'Guarda y comparte este truco',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'cocina',
    name: 'Cocina',
    category: 'dinero',
    tagline: 'Receta irresistible y venta de comida',
    accentHex: '#A6461E',
    secondaryHex: '#251109',
    highlightHex: '#FFE14D',
    aiStyle: 'producto',
    stylePromptCue:
      'appetizing editorial food photography, warm golden kitchen lighting, rich steam and textures, wooden table, shallow depth of field',
    format: '9:16',
    filter: 'vivid',
    musicMood: 'upbeat',
    musicLabel: 'Cocina alegre',
    subtitlePresetId: 'cocina',
    subtitleOverride: { colorMode: 'yellow', karaoke: true, karaokeColor: '#FFFFFF' },
    defaultCharacterEnabled: false,
    defaultCharacterName: '',
    defaultCharacterDesc: '',
    sampleIdea: 'Receta casera cremosa y deliciosa lista en 20 minutos para disfrutar o vender',
    movieTitle: 'Sabor que conquista',
    beats: [
      {
        title: 'Antojo inmediato',
        visualEn: 'close up steaming delicious homemade gourmet meal on artisan ceramic plate, golden warm light, melted sauce gleaming',
        narration: 'Hoy preparamos un plato irresistible, cremoso y lleno de sabor casero.',
        subtitle: 'Receta fácil y deliciosa',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Ingredientes frescos',
        visualEn: 'fresh colorful cooking ingredients arranged neatly on wooden cutting board, herbs, garlic, tomatoes, olive oil bottle',
        narration: 'Todo comienza con ingredientes frescos que seguramente ya tienes en casa.',
        subtitle: 'Ingredientes frescos y simples',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'El secreto del sazón',
        visualEn: 'cast iron skillet sizzling with golden sautéed herbs, spices and rich simmering sauce, warm steam rising',
        narration: 'El secreto está en dorar con calma las especias para despertar todo su aroma.',
        subtitle: 'El secreto: dora las especias',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Textura perfecta',
        visualEn: 'overhead shot of creamy golden sauce bubbling softly with fresh green herbs in artisan cooking pot',
        narration: 'Mezclamos despacio hasta lograr una textura suave que abraza cada bocado.',
        subtitle: 'Textura cremosa perfecta',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'Toque final',
        visualEn: 'finished restaurant quality homemade dish garnished with fresh parsley and olive oil drizzle on dark wooden table',
        narration: 'Un toque de hierbas frescas al servir eleva el plato como de restaurante.',
        subtitle: 'Presentación de restaurante',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'Listo para vender',
        visualEn: 'neat gourmet meal prep containers arranged beside fresh ingredients on clean kitchen counter, appetizing lighting',
        narration: 'Ideal para consentir a los tuyos o empezar a ofrecer porciones en tu ciudad.',
        subtitle: 'Ideal para disfrutar o vender',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Aroma inolvidable',
        visualEn: 'cozy rustic dining table set with steaming homemade food, warm bread and glowing evening lights',
        narration: 'Cuando la comida se hace con amor, se nota desde el primer olor.',
        subtitle: 'Hecho con auténtico sabor casero',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Pruébalo hoy',
        visualEn: 'hero vertical food photography of signature dish with golden bokeh background, appetizing studio lighting',
        narration: 'Guarda esta receta y cuéntanos con qué la acompañarías tú.',
        subtitle: '¡Guárdala y prepárala hoy!',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'anime',
    name: 'Anime',
    category: 'historia',
    tagline: 'Aventura ilustrada con personaje fijo',
    accentHex: '#4E2A84',
    secondaryHex: '#0F1024',
    highlightHex: '#19D3C5',
    aiStyle: 'anime',
    stylePromptCue:
      'high quality Japanese anime movie frame, vibrant cel shading, detailed painted sky background, expressive cinematic lighting, clean lineart',
    format: '9:16',
    filter: 'vivid',
    musicMood: 'drama',
    musicLabel: 'Épico anime',
    subtitlePresetId: 'series',
    subtitleOverride: { colorMode: 'goldTurq', karaoke: true, karaokeColor: '#FFFFFF' },
    defaultCharacterEnabled: true,
    defaultCharacterName: 'Ren',
    defaultCharacterDesc:
      'young Japanese anime hero with dark messy hair, turquoise scarf, navy jacket, bright determined eyes',
    sampleIdea: 'Un joven viajero descubre un faro antiguo en las nubes que guarda un poder olvidado',
    movieTitle: 'El faro de las nubes',
    beats: [
      {
        title: 'El comienzo',
        visualEn: 'standing on a breezy green hilltop overlooking a glowing coastal town at golden sunset, dramatic anime clouds',
        narration: 'En lo alto del valle, una brisa antigua anunció que la aventura había comenzado.',
        subtitle: 'El viento anunció su destino',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'La señal',
        visualEn: 'looking up in awe at a mysterious glowing turquoise beam shining from distant floating mountains in twilight sky',
        narration: 'Una luz turquesa cruzó el cielo, llamando a quien se atreviera a seguirla.',
        subtitle: 'Una luz cruzó el horizonte',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'El camino',
        visualEn: 'walking across an ancient stone bridge above misty canyon waterfalls surrounded by glowing fireflies, anime art',
        narration: 'Paso a paso cruzó el puente antiguo sin mirar atrás ni rendirse.',
        subtitle: 'Sin miedo ni vuelta atrás',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'El desafío',
        visualEn: 'facing dramatic swirling storm clouds and golden lightning over a ruined temple courtyard, heroic anime stance',
        narration: 'La tormenta puso a prueba su valentía justo frente a la puerta sagrada.',
        subtitle: 'La tormenta probó su valor',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'El despertar',
        visualEn: 'surrounded by swirling golden and turquoise wind sparks as ancient runes glow brightly around, epic anime climax',
        narration: 'Con el corazón firme, despertó la fuerza que siempre llevó dentro.',
        subtitle: 'Despertó su verdadera fuerza',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Nuevo amanecer',
        visualEn: 'standing calmly on cliff edge as vibrant sunrise breaks over peaceful sea of clouds, hopeful anime ending',
        narration: 'Y cuando salió el sol, supo que esta era solo la primera página de su historia.',
        subtitle: 'Solo el inicio de su leyenda',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'La promesa',
        visualEn: 'looking toward distant sparkling castle above clouds with flying white birds, serene anime vista',
        narration: 'Prometió volver más fuerte para proteger a quienes nunca dejaron de creer.',
        subtitle: 'Proteger a quienes ama',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Continuará',
        visualEn: 'iconic silhouette against giant starry sky and glowing crescent moon, poetic anime finale frame',
        narration: 'Cada gran leyenda empieza con un solo paso valiente.',
        subtitle: '¿Listo para el próximo capítulo?',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'realista',
    name: 'Película realista',
    category: 'historia',
    tagline: 'Escenas cinematográficas con drama',
    accentHex: '#1B3A4B',
    secondaryHex: '#0A0E14',
    highlightHex: '#F5C542',
    aiStyle: 'pelicula',
    stylePromptCue:
      'cinematic 35mm movie still, photorealistic anamorphic photography, rich teal and gold color grading, natural film grain, dramatic depth',
    format: '16:9',
    filter: 'warm',
    musicMood: 'cinema',
    musicLabel: 'Cine orquestal',
    subtitlePresetId: 'series',
    subtitleOverride: { colorMode: 'gold', bgMode: 'black' },
    defaultCharacterEnabled: true,
    defaultCharacterName: 'Mateo',
    defaultCharacterDesc:
      '35 year old Latino man with short dark hair, calm expression, wearing dark olive jacket over charcoal shirt',
    sampleIdea: 'Un padre regresa a su pueblo natal después de diez años para reconstruir su taller familiar',
    movieTitle: 'Regreso a casa',
    beats: [
      {
        title: 'La llegada',
        visualEn: 'standing at a quiet misty countryside train station at dawn carrying a worn leather bag, cinematic movie shot',
        narration: 'Después de diez años lejos, el tren volvió a detenerse frente a su historia.',
        subtitle: 'Diez años después, regresó',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Viejos recuerdos',
        visualEn: 'walking down a cobblestone street with warm golden streetlamps reflecting after rain, atmospheric cinema still',
        narration: 'Las calles seguían intactas, guardando voces y promesas que nunca se borraron.',
        subtitle: 'Las calles recordaban todo',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'La puerta cerrada',
        visualEn: 'looking thoughtfully at an old weathered wooden workshop door in warm afternoon light, dramatic shallow focus',
        narration: 'Frente a la vieja puerta de madera entendió que empezar de nuevo exige coraje.',
        subtitle: 'Empezar exige coraje',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'El primer paso',
        visualEn: 'opening dusty window shutters allowing bright golden sunbeams to flood an old artisan room, hopeful movie frame',
        narration: 'Al abrir las ventanas, la luz volvió a llenar cada rincón olvidado.',
        subtitle: 'La luz volvió a entrar',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'Trabajo con propósito',
        visualEn: 'focused expression standing at clean wooden workbench bathed in warm sunset glow, cinematic portrait',
        narration: 'Lo que un día pareció perdido empezó a tomar forma una vez más.',
        subtitle: 'Todo volvió a tomar forma',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'El horizonte',
        visualEn: 'wide golden hour shot looking out over rolling quiet hills at sunset, uplifting film finale',
        narration: 'Al final, el verdadero hogar siempre es el lugar donde decides volver a creer.',
        subtitle: 'El hogar donde vuelves a creer',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Un nuevo ciclo',
        visualEn: 'warm glowing workshop lights seen from outside at blue hour dusk, calm peaceful movie scene',
        narration: 'Con las manos firmes y el corazón ligero, abrió paso a una nueva vida.',
        subtitle: 'Una nueva vida comienza',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Cierre',
        visualEn: 'dramatic twilight sky glowing gold and deep blue over peaceful valley road, cinema ending',
        narration: 'Nunca es tarde para escribir el capítulo que siempre soñaste.',
        subtitle: 'Nunca es tarde para empezar',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'documental',
    name: 'Documental',
    category: 'historia',
    tagline: 'Narración seria e imágenes nítidas',
    accentHex: '#2C4251',
    secondaryHex: '#0C1116',
    highlightHex: '#56CCF2',
    aiStyle: 'realista',
    stylePromptCue:
      'award winning documentary photography, natural authentic light, National Geographic editorial style, sharp realistic textures',
    format: '16:9',
    filter: 'cool',
    musicMood: 'cinema',
    musicLabel: 'Fondo documental',
    subtitlePresetId: null,
    subtitleOverride: { colorMode: 'white', bgMode: 'black', bgOpacity: 0.78, bold: false },
    defaultCharacterEnabled: false,
    defaultCharacterName: '',
    defaultCharacterDesc: '',
    sampleIdea: 'El increíble viaje del café desde la montaña hasta la taza que despierta tu mañana',
    movieTitle: 'Historias que importan',
    beats: [
      {
        title: 'Contexto',
        visualEn: 'misty green mountain valley at early sunrise, sweeping aerial documentary landscape, authentic natural colors',
        narration: 'Cada mañana millones repiten un ritual sin imaginar el largo viaje que hay detrás.',
        subtitle: 'Un viaje que pocos conocen',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'El origen',
        visualEn: 'macro documentary shot of dewy coffee leaves and red ripe cherries growing on sunlit mountain slope',
        narration: 'En lo alto de la montaña, el clima y el tiempo preparan cada detalle en silencio.',
        subtitle: 'Todo nace en la montaña',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'La transformación',
        visualEn: 'rows of golden beans drying under clear blue sky on rustic wooden trays, documentary realism',
        narration: 'Durante semanas, el sol y la paciencia transforman la materia en pura calidad.',
        subtitle: 'Paciencia y sol natural',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'El detalle invisible',
        visualEn: 'close up artisan ceramic vessels and warm roasted textures in natural workshop light, editorial photography',
        narration: 'El secreto está en los pequeños pasos que casi nadie logra ver.',
        subtitle: 'Detalles que cambian todo',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'Impacto real',
        visualEn: 'calm golden hour view of sunlit village terraces surrounded by lush nature, crisp authentic documentary frame',
        narration: 'Detrás de cada resultado hay dedicación, historia y comunidades enteras.',
        subtitle: 'Dedicación y comunidad',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'Conclusión',
        visualEn: 'steaming ceramic cup resting on weathered wooden balcony overlooking sunrise mountains, quiet final frame',
        narration: 'Cuando conoces la historia, el mundo se mira con otros ojos.',
        subtitle: 'Mira el mundo con otros ojos',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Reflexión',
        visualEn: 'dramatic wide shot of winding road through serene sunlit valley clouds, documentary aesthetic',
        narration: 'La verdadera riqueza está en lo que aprendemos durante el camino.',
        subtitle: 'El valor está en el camino',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Cierre',
        visualEn: 'golden sun breaking across calm horizon ocean and distant hills, timeless documentary frame',
        narration: 'Sigue explorando historias reales cada día.',
        subtitle: 'Historias reales cada día',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'cristiana',
    name: 'Cristiana',
    category: 'historia',
    tagline: 'Reflexión de fe, luz y esperanza',
    accentHex: '#6E5528',
    secondaryHex: '#15120C',
    highlightHex: '#FFE9A8',
    aiStyle: 'cristiana',
    stylePromptCue:
      'serene spiritual landscape photography, warm golden rays of light through clouds, peaceful inspiring atmosphere, crisp cinematic quality',
    format: '9:16',
    filter: 'warm',
    musicMood: 'peace',
    musicLabel: 'Piano de paz',
    subtitlePresetId: 'cristiana',
    subtitleOverride: { colorMode: 'gold', position: 'center', karaoke: true, karaokeColor: '#FFFFFF' },
    defaultCharacterEnabled: false,
    defaultCharacterName: '',
    defaultCharacterDesc: '',
    sampleIdea: 'Una palabra de fe para recordar que Dios abre caminos incluso en medio de la tormenta',
    movieTitle: 'Luz en el camino',
    beats: [
      {
        title: 'Inicio de fe',
        visualEn: 'breathtaking sunrise over calm mountain peaks with warm golden sunbeams piercing soft clouds, peaceful sky',
        narration: 'Aunque hoy el cielo parezca nublado, una nueva luz ya viene en camino.',
        subtitle: 'Una nueva luz viene en camino',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'En la quietud',
        visualEn: 'open bible resting on rustic wooden table by sunlit window with soft golden dust motes, serene spiritual photo',
        narration: 'En el silencio del corazón se escucha la paz que el mundo no puede dar.',
        subtitle: 'Su paz guarda tu corazón',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Fuerza en la prueba',
        visualEn: 'calm wooden path winding through lush green forest toward warm glowing morning clearing, hopeful light',
        narration: 'No caminas solo; cada paso firme está sostenido por una promesa fiel.',
        subtitle: 'No caminas solo hoy',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'Gracia diaria',
        visualEn: 'peaceful calm lake reflecting pastel gold dawn sky and distant mountains, crystal clear mirror water',
        narration: 'Cada amanecer trae fuerzas nuevas y oportunidades llenas de propósito.',
        subtitle: 'Fuerzas nuevas cada mañana',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'Esperanza viva',
        visualEn: 'simple wooden cross silhouetted against magnificent glowing golden and turquoise sunset clouds, inspiring photo',
        narration: 'Confía con todo tu corazón: lo que parece el final es el inicio de un milagro.',
        subtitle: 'Confía en Su propósito fiel',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Bendición',
        visualEn: 'radiant golden light shining across peaceful wheat field under wide serene sky, warm uplifting ending',
        narration: 'Que la paz, la salud y la bendición acompañen hoy a tu hogar y tu familia.',
        subtitle: 'Que Dios bendiga tu hogar',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'Gratitud',
        visualEn: 'delicate wild flowers glowing in morning dew sunlight, gentle serene nature macro',
        narration: 'Agradece hoy incluso lo pequeño, porque ahí comienza lo grande.',
        subtitle: 'Agradece hoy cada detalle',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Comparte fe',
        visualEn: 'warm peaceful horizon glowing with soft gold rays over calm ocean waves at dawn',
        narration: 'Comparte esta palabra con alguien que hoy necesite un abrazo de esperanza.',
        subtitle: 'Comparte paz y esperanza',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'serie',
    name: 'Serie',
    category: 'historia',
    tagline: 'Capítulo corto con gancho dramático',
    accentHex: '#183652',
    secondaryHex: '#0A0D16',
    highlightHex: '#F5C542',
    aiStyle: 'pelicula',
    stylePromptCue:
      'high budget TV drama series still, moody urban lighting, rich teal and amber reflections, cinematic lens bokeh, realistic textures',
    format: '9:16',
    filter: 'cool',
    musicMood: 'drama',
    musicLabel: 'Drama intenso',
    subtitlePresetId: 'series',
    subtitleOverride: { colorMode: 'gold', bgMode: 'black' },
    defaultCharacterEnabled: true,
    defaultCharacterName: 'Elena',
    defaultCharacterDesc:
      '30 year old Latina woman with dark wavy hair, sharp calm eyes, wearing sleek black trench coat',
    sampleIdea: 'Un sobre sin remitente aparece frente a su puerta cambiando todos sus planes en una noche',
    movieTitle: 'Capítulo 1: El mensaje',
    beats: [
      {
        title: 'La noche',
        visualEn: 'walking calmly under glowing streetlamps on a rainy night city sidewalk, dramatic reflections, TV series frame',
        narration: 'Era una noche cualquiera hasta que escuchó tres golpes suaves en la puerta.',
        subtitle: 'Tres golpes en plena noche',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'El hallazgo',
        visualEn: 'close up of a sealed cream envelope resting on wet dark doorstep beside warm hallway light, suspenseful drama',
        narration: 'En el suelo había un sobre sin nombre con una sola dirección escrita.',
        subtitle: 'Un sobre sin remitente',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'La duda',
        visualEn: 'standing by apartment window looking thoughtfully at neon city lights in the rain, moody teal and gold frame',
        narration: 'Sabía que abrirlo significaba dejar atrás su rutina para siempre.',
        subtitle: 'Nada volvería a ser igual',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'La decisión',
        visualEn: 'stepping confidently out into glowing misty avenue at midnight, dramatic backlit cinema shot',
        narration: 'Tomó su abrigo, respiró hondo y salió directo hacia la verdad.',
        subtitle: 'Salió en busca de la verdad',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'El encuentro',
        visualEn: 'quiet empty late night diner glowing warm amber from outside rain-streaked glass, suspense TV still',
        narration: 'En la esquina indicada, una sola luz seguía encendida esperándola.',
        subtitle: 'Alguien ya la esperaba',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'Continuará',
        visualEn: 'dramatic silhouette overlooking glowing skyline before dawn, cliffhanger ending frame',
        narration: 'Y lo que descubrió adentro cambiaría el rumbo del próximo episodio.',
        subtitle: 'Continuará en el capítulo 2',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'La pista',
        visualEn: 'vintage brass key resting on dark rain-speckled wooden table under warm spotlight',
        narration: 'Solo quedaba una pista para resolver el misterio antes del amanecer.',
        subtitle: 'Una pista antes del alba',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Cierre',
        visualEn: 'dramatic night highway lights fading into blue misty horizon, sleek TV series finale',
        narration: '¿Tú habrías abierto ese sobre?',
        subtitle: '¿Tú lo habrías abierto?',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'infantil',
    name: 'Infantil',
    category: 'historia',
    tagline: 'Cuento alegre y tierno para niños',
    accentHex: '#2E8BC0',
    secondaryHex: '#152A42',
    highlightHex: '#FFE14D',
    aiStyle: 'anime',
    stylePromptCue:
      'charming storybook 3D animated illustration, vibrant soft pastel colors, cheerful warm sunlight, cute magical children book aesthetic',
    format: '9:16',
    filter: 'vivid',
    musicMood: 'playful',
    musicLabel: 'Cuento alegre',
    subtitlePresetId: null,
    subtitleOverride: { colorMode: 'rainbow', sizePreset: 'lg', bold: true, bgMode: 'black' },
    defaultCharacterEnabled: true,
    defaultCharacterName: 'Tobi',
    defaultCharacterDesc:
      'cute friendly little orange fox cub wearing a tiny bright blue backpack, joyful expressive cartoon eyes',
    sampleIdea: 'Un pequeño zorrito curioso busca la estrella perdida para devolverla al cielo antes de dormir',
    movieTitle: 'La estrella perdida',
    beats: [
      {
        title: 'Había una vez',
        visualEn: 'cheerful little fox standing in sunny colorful flower meadow with fluffy clouds and tiny wooden cottage, storybook art',
        narration: 'Había una vez un zorrito muy curioso al que le encantaba mirar el cielo.',
        subtitle: 'Un zorrito muy curioso',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Una sorpresa',
        visualEn: 'smiling curiously beside a glowing golden little star resting softly on green mossy grass at dusk, magical glow',
        narration: 'Una tarde encontró una estrellita dormida entre las flores del jardín.',
        subtitle: 'Encontró una estrellita',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'La gran misión',
        visualEn: 'walking happily along sparkling rainbow forest path surrounded by friendly butterflies and lanterns',
        narration: 'Decidió ayudarla a volver a su hogar allá arriba con sus amigas.',
        subtitle: '¡Hora de ayudar a su amiga!',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'La montaña alta',
        visualEn: 'climbing gently up a round hill under twinkling lavender twilight sky with warm lantern light',
        narration: 'Aunque la colina era alta, nunca se rindió y siguió sonriendo.',
        subtitle: 'Nunca se dio por vencido',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'De vuelta al cielo',
        visualEn: 'joyfully watching a bright golden star float upward into sparkling happy starry night sky, heartwarming scene',
        narration: 'Con un saltito mágico, la estrellita subió feliz y brilló más fuerte.',
        subtitle: '¡Brilló más fuerte que nunca!',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Buenas noches',
        visualEn: 'cozy peaceful hilltop under smiling crescent moon and warm golden stars, lullaby storybook ending',
        narration: 'Y esa noche, todo el bosque durmió contento bajo la luz de la amistad.',
        subtitle: 'Colorín colorado, buenas noches',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'El abrazo',
        visualEn: 'magical glowing fireflies swirling around a peaceful wooden treehouse at night',
        narration: 'Ayudar a otros siempre llena el corazón de alegría.',
        subtitle: 'Ayudar llena de alegría',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Fin del cuento',
        visualEn: 'peaceful pastel sunrise over cheerful rolling hills and rainbow clouds, children book finale',
        narration: 'Mañana lo esperaba una nueva aventura maravillosa.',
        subtitle: '¡Hasta la próxima aventura!',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'terror',
    name: 'Terror',
    category: 'historia',
    tagline: 'Suspenso nocturno y neblina',
    accentHex: '#4A1822',
    secondaryHex: '#0A070A',
    highlightHex: '#FF5C5C',
    aiStyle: 'pelicula',
    stylePromptCue:
      'atmospheric dark thriller movie still, eerie misty lighting, high contrast moody shadows, cold blue and dim red accents, suspenseful cinema',
    format: '9:16',
    filter: 'bw',
    musicMood: 'tension',
    musicLabel: 'Suspenso oscuro',
    subtitlePresetId: null,
    subtitleOverride: { colorMode: 'red', uppercase: true, bgMode: 'black', bgOpacity: 0.8 },
    defaultCharacterEnabled: false,
    defaultCharacterName: '',
    defaultCharacterDesc: '',
    sampleIdea: 'Una cabaña antigua en el bosque cuya radio se enciende sola cada medianoche',
    movieTitle: 'La señal de medianoche',
    beats: [
      {
        title: 'El silencio',
        visualEn: 'lonely old wooden cabin surrounded by tall pine trees in dense midnight fog, dim flickering porch light, eerie film still',
        narration: 'En lo profundo del bosque, el silencio se volvió pesado antes de medianoche.',
        subtitle: 'El silencio se volvió pesado',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'La puerta',
        visualEn: 'dark narrow hallway leading to a slightly ajar wooden door with pale blue moonlight spilling across old floorboards',
        narration: 'A pesar de que todo estaba cerrado, la puerta del fondo amaneció entreabierta.',
        subtitle: 'Nadie la dejó abierta',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'El ruido',
        visualEn: 'antique vintage radio glowing softly in dark dusty room, eerie shadows on wallpaper, suspense photography',
        narration: 'Sin electricidad, la vieja radio se encendió sola emitiendo un susurro lejano.',
        subtitle: 'La radio se encendió sola',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'La neblina',
        visualEn: 'misty forest path lit by faint cold lantern glow disappearing into thick shadows, creepy movie atmosphere',
        narration: 'Afuera, entre los árboles, la neblina parecía acercarse un paso cada segundo.',
        subtitle: 'Algo se acercaba en la niebla',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'El reloj',
        visualEn: 'close up antique wall clock stopped at midnight in dim dramatic candlelight shadow, eerie horror still',
        narration: 'El reloj marcó las doce… y justo entonces, todo quedó en calma absoluta.',
        subtitle: 'El reloj se detuvo a las 12',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'Final abierto',
        visualEn: 'solitary candle slowly fading beside foggy window overlooking dark mysterious woods at night',
        narration: 'Al día siguiente, solo quedó una pregunta: ¿quién apagó la radio?',
        subtitle: '¿Quién apagó la radio?',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'La ventana',
        visualEn: 'rain droplets streaming down dark antique window reflecting distant pale lightning, suspense cinema',
        narration: 'A veces las respuestas viven detrás de la ventana más silenciosa.',
        subtitle: 'No mires por la ventana',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Cierre',
        visualEn: 'fading lantern disappearing into dark blue foggy corridor, tense thriller ending frame',
        narration: 'Y dicen que cada noche vuelve a sonar.',
        subtitle: 'Cada noche vuelve a sonar',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
  {
    id: 'romance',
    name: 'Romance',
    category: 'historia',
    tagline: 'Historia tierna bajo luz dorada',
    accentHex: '#8C3355',
    secondaryHex: '#1D0F18',
    highlightHex: '#FF70B8',
    aiStyle: 'pelicula',
    stylePromptCue:
      'romantic cinematic movie still, soft dreamy golden hour bokeh, warm rose and amber lighting, emotional poetic atmosphere, sharp focus',
    format: '9:16',
    filter: 'warm',
    musicMood: 'romance',
    musicLabel: 'Melodía romántica',
    subtitlePresetId: null,
    subtitleOverride: { colorMode: 'pink', shadow: true, bgMode: 'none' },
    defaultCharacterEnabled: true,
    defaultCharacterName: 'Sofía',
    defaultCharacterDesc:
      'young Latina woman with long dark hair, gentle warm smile, wearing soft cream knitted sweater',
    sampleIdea: 'Dos personas que coinciden en la misma cafetería cada tarde hasta animarse a hablar',
    movieTitle: 'Cafetería de las cinco',
    beats: [
      {
        title: 'Coincidencia',
        visualEn: 'sitting peacefully by cozy café window watching warm golden rain bokeh lights outside, romantic movie still',
        narration: 'Todo comenzó en una tarde de lluvia y un café servido junto a la ventana.',
        subtitle: 'Todo empezó un día de lluvia',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'Las miradas',
        visualEn: 'two warm ceramic coffee cups on rustic table beside soft bouquet of blush roses and candlelight bokeh',
        narration: 'Durante semanas, una sonrisa tímida bastaba para iluminar todo el día.',
        subtitle: 'Una sonrisa cambió la tarde',
        duration: 4.5,
        motion: 'panRight',
      },
      {
        title: 'El paseo',
        visualEn: 'walking slowly down tree-lined park avenue glowing with golden autumn leaves and warm sunset sunbeams',
        narration: 'Al fin hablaron sin prisa mientras el atardecer pintaba el parque de oro.',
        subtitle: 'Hablaron sin mirar el reloj',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Instante mágico',
        visualEn: 'smiling softly under sparkling warm fairy string lights in quiet evening terrace, romantic film frame',
        narration: 'Hay personas que llegan sin hacer ruido y lo vuelven todo más bonito.',
        subtitle: 'Todo se volvió más bonito',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
      {
        title: 'Promesa simple',
        visualEn: 'quiet sunset over calm city balcony with two tea cups and glowing pastel rose sky',
        narration: 'No hace falta prometer el mundo, solo elegir cuidarse cada día.',
        subtitle: 'Elegir cuidarse cada día',
        duration: 4.5,
        motion: 'panLeft',
      },
      {
        title: 'Para siempre',
        visualEn: 'dreamy wide golden twilight sky over sparkling harbor lights, uplifting poetic romance finale',
        narration: 'Al final, el mejor amor siempre se siente como volver a casa.',
        subtitle: 'El amor se siente como hogar',
        duration: 4.5,
        motion: 'kenBurnsIn',
      },
      {
        title: 'La carta',
        visualEn: 'delicate handwritten note beside dried rose petal on warm sunlit linen cloth, poetic close up',
        narration: 'Las palabras sinceras guardan el calor de todos los recuerdos.',
        subtitle: 'Palabras que abrazan el alma',
        duration: 4.5,
        motion: 'parallax',
      },
      {
        title: 'Cierre',
        visualEn: 'warm golden lanterns glowing softly along calm evening street, dreamy cinema ending',
        narration: 'Envíaselo a esa persona que alegra tus días.',
        subtitle: 'Envíaselo a alguien especial',
        duration: 4.5,
        motion: 'kenBurnsOut',
      },
    ],
  },
];

export function getMovieTemplate(id: MovieTemplateId): MovieTemplate {
  return MOVIE_TEMPLATES.find((t) => t.id === id) || MOVIE_TEMPLATES[0];
}

export function generateRandomSeed(): number {
  return Math.floor(10000 + Math.random() * 899999);
}

/**
 * Generates a complete scene-by-scene Spanish script 100% locally (zero server/API).
 * Integrates the user's own idea text into scene 1 and key visual cues cleanly.
 */
export function generateLocalMovieScript(
  idea: string,
  templateId: MovieTemplateId,
  sceneCount: number,
  character: MovieCharacterSheet
): MovieScene[] {
  const tpl = getMovieTemplate(templateId);
  const count = Math.max(3, Math.min(8, Math.round(sceneCount)));
  const cleanIdea = idea.trim();
  const translatedIdea = cleanIdea ? translateSpanishPromptToEnglish(cleanIdea) : '';

  // Pick evenly spaced beats across template's 8 beats so start & ending always land nicely
  const pickedIndexes: number[] = [];
  if (count === tpl.beats.length) {
    for (let i = 0; i < count; i++) pickedIndexes.push(i);
  } else {
    for (let i = 0; i < count; i++) {
      const idx = Math.round((i * (tpl.beats.length - 1)) / (count - 1));
      pickedIndexes.push(idx);
    }
  }

  return pickedIndexes.map((beatIdx, i) => {
    const beat = tpl.beats[beatIdx];
    const isFirst = i === 0;
    const isLast = i === count - 1;

    let visual = beat.visualEn;
    let narration = beat.narration;
    let subtitle = beat.subtitle;

    if (cleanIdea && isFirst) {
      visual = `${translatedIdea}, ${beat.visualEn}`;
      const shortIdea = cleanIdea.length > 90 ? `${cleanIdea.slice(0, 87)}...` : cleanIdea;
      narration =
        tpl.category === 'dinero'
          ? `${shortIdea}. ${beat.narration}`
          : `${shortIdea}.`;
      subtitle = shortIdea.length <= 44 ? shortIdea : beat.subtitle;
    } else if (cleanIdea && i === 1 && tpl.category === 'historia') {
      visual = `${beat.visualEn}, inspired by ${translatedIdea.slice(0, 90)}`;
    } else if (character.enabled && character.name.trim() && isLast) {
      narration = `${character.name.trim()}: ${beat.narration}`;
    }

    return {
      id: createId('scene'),
      order: i,
      title: beat.title,
      visualDescription: visual,
      narration,
      subtitle,
      duration: beat.duration,
      motion: beat.motion,
      approved: false,
      imageBlob: null,
      imageUrl: null,
      sourceLabel: 'Pendiente',
      serverIndex: 0,
      seed: character.seed,
      isOfflineFallback: false,
      errorMsg: null,
    };
  });
}

/**
 * Builds the clean English prompt for Pollinations for a single scene.
 * - Strictly NO text inside generated image (titles/subtitles are drawn on Canvas for exact spelling).
 * - Reuses master character description + fixed seed when character.enabled is true.
 * - NEVER injects body/anatomy words on object/product scenes (prevents Flux drawing random people!).
 */
export function buildMovieScenePrompt(
  scene: MovieScene,
  character: MovieCharacterSheet,
  template: MovieTemplate
): { positivePrompt: string; negativePrompt: string; hasPeople: boolean } {
  const translatedScene = translateSpanishPromptToEnglish(scene.visualDescription);
  const useChar =
    character.enabled &&
    character.description.trim().length > 0 &&
    template.aiStyle !== 'producto';
  const sceneAsksPerson = promptRequestsPerson(scene.visualDescription) && template.aiStyle !== 'producto';
  const hasPeople = useChar || sceneAsksPerson;

  const noTextGuard = 'clean image with no text, no letters, no words, no captions, no watermark, no logo';

  if (!hasPeople) {
    const positivePrompt = `${translatedScene}, ${template.stylePromptCue}, still life scene focusing exclusively on the described objects and environment, high resolution crisp focus, ${noTextGuard}`;
    const negativePrompt =
      'text, words, letters, watermark, logo, signature, caption, people, person, woman, man, girl, boy, human, figure, face, portrait, dress, hands, fingers, body, deformed, blurry, low quality';
    return { positivePrompt, negativePrompt, hasPeople: false };
  }

  const charPart = useChar
    ? `consistent main character: ${translateSpanishPromptToEnglish(character.description)}, `
    : '';
  const positivePrompt = `${charPart}${translatedScene}, ${template.stylePromptCue}, natural human proportions, symmetrical expressive face, well-formed natural hands, consistent character design, sharp detailed quality, ${noTextGuard}`;
  const negativePrompt =
    'text, words, letters, watermark, logo, signature, caption, deformed hands, extra fingers, missing fingers, fused fingers, extra limbs, distorted face, asymmetric eyes, bad anatomy, mutated, blurry, low quality';
  return { positivePrompt, negativePrompt, hasPeople: true };
}

async function fetchBlobWithTimeout(url: string, timeoutMs: number, signal?: AbortSignal): Promise<Blob> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);

  try {
    const res = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    if (!ct.startsWith('image/')) throw new Error('Respuesta no válida.');
    const blob = await res.blob();
    if (blob.size < 1024) throw new Error('Imagen vacía.');
    return blob;
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export async function generateMovieSceneImage(options: {
  scene: MovieScene;
  character: MovieCharacterSheet;
  template: MovieTemplate;
  format: AspectFormat;
  seed: number;
  startServerIndex?: number;
  onStatus: (msg: string) => void;
  signal?: AbortSignal;
}): Promise<{ blob: Blob; serverName: string; serverIndex: number; seed: number }> {
  const { w, h } = getAIFormatDimensions(options.format);
  // Slightly lighter request dimensions keep mobile data lower while staying sharp on 720p/1080p
  const reqW = w > 1280 ? Math.round((w * 0.75) / 8) * 8 : w;
  const reqH = h > 1280 ? Math.round((h * 0.75) / 8) * 8 : h;

  const { positivePrompt, negativePrompt } = buildMovieScenePrompt(
    options.scene,
    options.character,
    options.template
  );
  const encodedP = encodeURIComponent(positivePrompt);
  const encodedNeg = encodeURIComponent(negativePrompt);

  const startIdx =
    ((options.startServerIndex ?? 0) % AI_SERVERS.length + AI_SERVERS.length) % AI_SERVERS.length;
  let lastErr: Error | null = null;

  for (let offset = 0; offset < AI_SERVERS.length; offset++) {
    if (options.signal?.aborted) throw new Error('CANCELLED');
    const idx = (startIdx + offset) % AI_SERVERS.length;
    const server = AI_SERVERS[idx];

    if (offset === 0) {
      options.onStatus(`Generando con ${server.name}…`);
    } else {
      options.onStatus(`El servidor anterior falló, probando ${server.name}…`);
    }

    const url = server.buildUrl(encodedP, encodedNeg, reqW, reqH, options.seed);
    try {
      const blob = await fetchBlobWithTimeout(url, 40_000, options.signal);
      return { blob, serverName: server.name, serverIndex: idx, seed: options.seed };
    } catch (err) {
      if (options.signal?.aborted) throw new Error('CANCELLED');
      lastErr = err instanceof Error ? err : new Error('Sin respuesta');
    }
  }

  throw new Error(lastErr?.message || 'Ningún servidor respondió.');
}

/**
 * Generates an attractive, text-free cinematic Canvas scene locally.
 * Used when offline or when free AI servers fail — so the movie creator NEVER blocks!
 */
export async function generateOfflineSceneBlob(
  sceneIndex: number,
  totalScenes: number,
  template: MovieTemplate,
  format: AspectFormat
): Promise<Blob> {
  const { w, h } = getAIFormatDimensions(format);
  const cw = Math.round(w * 0.75);
  const ch = Math.round(h * 0.75);

  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear el lienzo local.');

  // Angle varies per scene for fresh visual rhythm
  const angle = (sceneIndex / Math.max(1, totalScenes)) * 0.4;
  const gx = cw * (0.2 + angle);
  const grad = ctx.createLinearGradient(gx, 0, cw - gx * 0.5, ch);
  grad.addColorStop(0, template.accentHex);
  grad.addColorStop(0.55, template.secondaryHex);
  grad.addColorStop(1, '#07090D');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cw, ch);

  // Soft sunlit / cinematic glow orb
  const orbX = cw * (0.25 + ((sceneIndex * 0.23) % 0.55));
  const orbY = ch * (0.28 + ((sceneIndex * 0.11) % 0.28));
  const orbR = Math.max(cw, ch) * 0.55;
  const glow = ctx.createRadialGradient(orbX, orbY, 10, orbX, orbY, orbR);
  glow.addColorStop(0, hexAlpha(template.highlightHex, 0.36));
  glow.addColorStop(0.45, hexAlpha(template.accentHex, 0.18));
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, cw, ch);

  // Layered distant horizon silhouettes
  const layers = 3;
  for (let l = 0; l < layers; l++) {
    ctx.beginPath();
    const baseY = ch * (0.58 + l * 0.11);
    ctx.moveTo(0, ch);
    for (let x = 0; x <= cw; x += Math.max(20, cw / 14)) {
      const wave =
        Math.sin((x / cw) * Math.PI * (1.8 + l * 0.7) + sceneIndex * 1.4 + l * 2.1) *
        (ch * (0.045 - l * 0.008));
      ctx.lineTo(x, baseY + wave);
    }
    ctx.lineTo(cw, ch);
    ctx.closePath();
    ctx.fillStyle = hexAlpha('#090B0F', 0.28 + l * 0.22);
    ctx.fill();
  }

  // Subtle decorative light rays
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let r = 0; r < 5; r++) {
    const rx = (cw / 5) * r + ((sceneIndex * 70) % 140) - 40;
    const rg = ctx.createLinearGradient(rx, 0, rx + cw * 0.18, ch * 0.75);
    rg.addColorStop(0, hexAlpha(template.highlightHex, 0.12));
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx + cw * 0.14, 0);
    ctx.lineTo(rx + cw * 0.34, ch * 0.75);
    ctx.lineTo(rx + cw * 0.06, ch * 0.75);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Gentle floating bokeh particles
  for (let b = 0; b < 18; b++) {
    const seed = (sceneIndex + 1) * 97 + b * 31;
    const bx = ((Math.sin(seed * 12.9898) * 43758.5453) % 1 + 1) % 1;
    const by = ((Math.sin(seed * 78.233) * 19341.123) % 1 + 1) % 1;
    const br = (0.008 + ((b * 7) % 10) * 0.003) * Math.min(cw, ch);
    ctx.fillStyle = hexAlpha(b % 2 === 0 ? template.highlightHex : '#FFFFFF', 0.16);
    ctx.beginPath();
    ctx.arc(bx * cw, by * ch * 0.75, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle vignette frame
  const vig = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.25, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, cw, ch);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('No se pudo renderizar la escena local.'))),
      'image/jpeg',
      0.9
    );
  });
}

function hexAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(245, 197, 66, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Picks a Spanish voice, preferring a natural female voice when available on the device.
 */
export function pickPreferredSpanishVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const spanish = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
  if (!spanish.length) return null;

  const femaleHints = [
    'sabina',
    'helena',
    'monica',
    'mónica',
    'paulina',
    'laura',
    'paloma',
    'elvira',
    'conchita',
    'dalia',
    'salome',
    'salomé',
    'camila',
    'valentina',
    'sofia',
    'sofía',
    'lucia',
    'lucía',
    'elena',
    'female',
    'mujer',
    'natural',
  ];

  const matchFemale = spanish.find((v) => {
    const hay = `${v.name} ${v.voiceURI}`.toLowerCase();
    return femaleHints.some((hint) => hay.includes(hint));
  });

  return matchFemale || spanish[0];
}

export function getDevice1080pWarning(): { modest: boolean; message: string } {
  if (typeof navigator === 'undefined') {
    return {
      modest: false,
      message: '1080p genera un archivo más pesado y en teléfonos modestos puede tardar o ir a tirones. 720p es la opción segura.',
    };
  }
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const cores = navigator.hardwareConcurrency || 4;
  const isModest = (typeof mem === 'number' && mem < 4) || cores < 4;
  return {
    modest: isModest,
    message: isModest
      ? 'Tu teléfono parece tener recursos limitados: 1080p puede ir lento o cortarse. Te recomendamos 720p seguro.'
      : '1080p ofrece gran nitidez, pero no todos los teléfonos graban fluido en tiempo real. Si notas saltos, usa 720p seguro.',
  };
}

export function getMovieSubtitleStyle(template: MovieTemplate, baseStyle: SubtitleStyle): SubtitleStyle {
  const preset = template.subtitlePresetId
    ? SUBTITLE_THEME_PRESETS.find((p) => p.id === template.subtitlePresetId)
    : undefined;
  return {
    ...DEFAULT_SUBTITLE_STYLE,
    ...baseStyle,
    ...(preset?.style || {}),
    ...template.subtitleOverride,
  };
}

export function buildProjectFromMovie(params: {
  title: string;
  template: MovieTemplate;
  format: AspectFormat;
  scenes: MovieScene[];
  clipMediaPairs: Array<{ scene: MovieScene; mediaKey: string }>;
  subtitleStyle: SubtitleStyle;
  musicMediaKey: string | null;
  musicLabel: string;
  ttsVoiceURI: string;
  ttsPresetId?: string;
  ttsPitch?: number;
  ttsRate?: number;
}): ProjectData {
  const fresh = createEmptyProject(params.title.trim() || params.template.movieTitle);
  fresh.templateId = params.template.id;
  fresh.format = params.format;
  fresh.image.filter = params.template.filter;
  fresh.image.fadeTransition = true;
  fresh.image.fadeDuration = 0.65;
  fresh.image.blurBackground = true;
  fresh.subtitleStyle = { ...DEFAULT_SUBTITLE_STYLE, ...params.subtitleStyle };

  fresh.titleCover = {
    enabled: true,
    text: params.title.trim() || params.template.movieTitle,
    subtitle: '',
    color: params.template.highlightHex,
    bgColor: '#090B0F',
    duration: 2.8,
  };

  const clips: MediaClip[] = [];
  const subtitles: SubtitleItem[] = [];
  let cursor = 0;

  params.clipMediaPairs.forEach(({ scene, mediaKey }, idx) => {
    const dur = Math.max(1.5, Number(scene.duration.toFixed(1)));
    clips.push({
      id: createId('clip'),
      name: `Escena ${idx + 1} · ${scene.title}`,
      kind: 'image',
      mediaKey,
      duration: dur,
      trimStart: 0,
      trimEnd: dur,
      speed: 1,
      rotation: 0,
      flipX: false,
      kenBurns: scene.motion !== 'none',
      motion: scene.motion,
      volume: 1,
    });

    const subText = scene.subtitle.trim() || scene.narration.trim();
    if (subText) {
      subtitles.push({
        id: createId('sub'),
        start: Number((cursor + 0.1).toFixed(2)),
        end: Number((cursor + dur - 0.1).toFixed(2)),
        text: subText,
        color: 'inherit',
      });
    }
    cursor += dur;
  });

  fresh.clips = clips;
  fresh.subtitles = subtitles;
  fresh.sound.musicMediaKey = params.musicMediaKey;
  fresh.sound.musicName = params.musicMediaKey ? params.musicLabel : '';
  fresh.sound.musicVolume = 0.32;
  fresh.sound.ttsText = params.scenes.map((s) => s.narration.trim()).filter(Boolean).join(' ');
  fresh.sound.ttsVoiceURI = params.ttsVoiceURI;
  fresh.sound.ttsPresetId = params.ttsPresetId || 'mujer_suave';
  fresh.sound.ttsPitch = typeof params.ttsPitch === 'number' ? params.ttsPitch : 1.05;
  fresh.sound.ttsRate = typeof params.ttsRate === 'number' ? params.ttsRate : 0.96;

  return fresh;
}
