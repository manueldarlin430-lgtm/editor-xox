import { VIDEO_TEMPLATES } from './templates';

interface ScenePalette {
  top: string;
  mid: string;
  bottom: string;
  accent: string;
  glow: string;
  label: string;
  sublabel: string;
}

const SCENE_PRESETS: Record<string, ScenePalette> = {
  pelicula: {
    top: '#12151E',
    mid: '#3D3520',
    bottom: '#07080B',
    accent: '#F5C542',
    glow: 'rgba(245, 197, 66, 0.35)',
    label: 'Estreno',
    sublabel: 'Escena de prueba · Película',
  },
  series: {
    top: '#1B2542',
    mid: '#394D80',
    bottom: '#0B0F1E',
    accent: '#FFE14D',
    glow: 'rgba(25, 211, 197, 0.28)',
    label: 'Escena nocturna',
    sublabel: 'Escena de prueba · Serie / drama',
  },
  cristiana: {
    top: '#F4EAD0',
    mid: '#C9A86A',
    bottom: '#3C2D17',
    accent: '#FFFDF5',
    glow: 'rgba(255, 240, 180, 0.65)',
    label: 'Luz de la mañana',
    sublabel: 'Escena de prueba · Cristiana',
  },
  jabones: {
    top: '#EED9CC',
    mid: '#C9967D',
    bottom: '#4F3025',
    accent: '#FFF6EE',
    glow: 'rgba(255, 224, 189, 0.5)',
    label: 'Aroma natural',
    sublabel: 'Escena de prueba · Jabones y velas',
  },
  limpieza: {
    top: '#CBEFF5',
    mid: '#3BA9B8',
    bottom: '#0C353F',
    accent: '#FFFFFF',
    glow: 'rgba(25, 211, 197, 0.45)',
    label: 'Casa reluciente',
    sublabel: 'Escena de prueba · Limpieza',
  },
  cocina: {
    top: '#F5D2BE',
    mid: '#D97343',
    bottom: '#4D1D0E',
    accent: '#FFE9A8',
    glow: 'rgba(255, 210, 150, 0.5)',
    label: 'Sabor casero',
    sublabel: 'Escena de prueba · Cocina',
  },
  influencer: {
    top: '#4A213F',
    mid: '#9C4B80',
    bottom: '#140B16',
    accent: '#FFE14D',
    glow: 'rgba(255, 112, 184, 0.4)',
    label: 'Estudio personal',
    sublabel: 'Escena de prueba · Influencer',
  },
  emprendimiento: {
    top: '#123823',
    mid: '#1E7A46',
    bottom: '#07140C',
    accent: '#F5C542',
    glow: 'rgba(74, 222, 128, 0.35)',
    label: 'Oferta especial',
    sublabel: 'Escena de prueba · Emprendimiento',
  },
  motivacion: {
    top: '#3B2309',
    mid: '#B46914',
    bottom: '#0B0B0F',
    accent: '#FFE14D',
    glow: 'rgba(245, 197, 66, 0.48)',
    label: 'Enfoque total',
    sublabel: 'Escena de prueba · Motivación',
  },
  cumpleanos: {
    top: '#521438',
    mid: '#C43B82',
    bottom: '#1A0B1B',
    accent: '#FFE14D',
    glow: 'rgba(255, 112, 184, 0.5)',
    label: 'Celebración',
    sublabel: 'Escena de prueba · Cumpleaños',
  },
  noticias: {
    top: '#380E12',
    mid: '#8F1D24',
    bottom: '#0A0D14',
    accent: '#FFFFFF',
    glow: 'rgba(255, 92, 92, 0.35)',
    label: 'Última hora',
    sublabel: 'Escena de prueba · Noticias',
  },
  deportes: {
    top: '#08253A',
    mid: '#0D74AD',
    bottom: '#060D17',
    accent: '#56CCF2',
    glow: 'rgba(86, 204, 242, 0.45)',
    label: 'Acción',
    sublabel: 'Escena de prueba · Deportes',
  },
  musica: {
    top: '#241042',
    mid: '#6B2FA8',
    bottom: '#090912',
    accent: '#19D3C5',
    glow: 'rgba(192, 132, 252, 0.45)',
    label: 'En ritmo',
    sublabel: 'Escena de prueba · Música',
  },
  terror: {
    top: '#18181D',
    mid: '#451215',
    bottom: '#050507',
    accent: '#FF5C5C',
    glow: 'rgba(185, 28, 28, 0.35)',
    label: 'Medianoche',
    sublabel: 'Escena de prueba · Terror',
  },
  romance: {
    top: '#4F172B',
    mid: '#B83D69',
    bottom: '#1A0B12',
    accent: '#FFD6E6',
    glow: 'rgba(255, 160, 196, 0.48)',
    label: 'Siempre juntos',
    sublabel: 'Escena de prueba · Romance',
  },
  comedia: {
    top: '#4A1F0A',
    mid: '#DB681A',
    bottom: '#1A0E09',
    accent: '#FFE14D',
    glow: 'rgba(255, 225, 77, 0.45)',
    label: '¡Risas!',
    sublabel: 'Escena de prueba · Comedia',
  },
  navidad: {
    top: '#10331C',
    mid: '#991B1B',
    bottom: '#0B1710',
    accent: '#F5C542',
    glow: 'rgba(245, 197, 66, 0.5)',
    label: 'Navidad',
    sublabel: 'Escena de prueba · Navidad',
  },
  default: {
    top: '#1A202D',
    mid: '#2E3B42',
    bottom: '#0B0D12',
    accent: '#F5C542',
    glow: 'rgba(25, 211, 197, 0.32)',
    label: 'EDITOR XOX',
    sublabel: 'Lista para editar sin subir archivos',
  },
};

export async function generateTestSceneBlob(
  templateId: string | null,
  variant = 0
): Promise<Blob> {
  const palette = (templateId && SCENE_PRESETS[templateId]) || SCENE_PRESETS.default;
  const tpl = VIDEO_TEMPLATES.find((t) => t.id === templateId);

  const width = 1080;
  const height = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo inicializar el lienzo.');

  const grad = ctx.createLinearGradient(0, 0, width * 0.25, height);
  if (variant % 2 === 1) {
    grad.addColorStop(0, palette.bottom);
    grad.addColorStop(0.55, palette.mid);
    grad.addColorStop(1, palette.top);
  } else {
    grad.addColorStop(0, palette.top);
    grad.addColorStop(0.52, palette.mid);
    grad.addColorStop(1, palette.bottom);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const sunX = variant % 2 === 0 ? width * 0.72 : width * 0.28;
  const sunY = height * 0.34;
  const radial = ctx.createRadialGradient(sunX, sunY, 30, sunX, sunY, 580);
  radial.addColorStop(0, palette.glow);
  radial.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Rolling atmospheric shapes
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.beginPath();
  ctx.arc(width * 0.22, height * 0.48, 220, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(10, 12, 18, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.68);
  ctx.bezierCurveTo(width * 0.32, height * 0.56, width * 0.68, height * 0.78, width, height * 0.62);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(10, 12, 18, 0.34)';
  ctx.beginPath();
  ctx.moveTo(0, height * 0.79);
  ctx.bezierCurveTo(width * 0.35, height * 0.88, width * 0.65, height * 0.7, width, height * 0.8);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Geometric centerpiece
  ctx.save();
  ctx.translate(width / 2, height * 0.5);
  if (templateId === 'navidad' || templateId === 'cumpleanos' || templateId === 'limpieza') {
    const drawSparkle = (x: number, y: number, r: number, col: string) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.18, y - r * 0.18, x + r, y);
      ctx.quadraticCurveTo(x + r * 0.18, y + r * 0.18, x, y + r);
      ctx.quadraticCurveTo(x - r * 0.18, y + r * 0.18, x - r, y);
      ctx.quadraticCurveTo(x - r * 0.18, y - r * 0.18, x, y - r);
      ctx.fill();
    };
    drawSparkle(0, -10, 145, palette.accent);
    drawSparkle(-155, -140, 62, 'rgba(255,255,255,0.8)');
    drawSparkle(145, 115, 76, 'rgba(255,255,255,0.8)');
  } else if (templateId === 'cristiana') {
    ctx.strokeStyle = 'rgba(255, 250, 232, 0.75)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 30, 170, Math.PI, 0, false);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 250, 232, 0.9)';
    ctx.fillRect(-10, -130, 20, 260);
    ctx.fillRect(-85, -55, 170, 20);
  } else if (templateId === 'romance') {
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.moveTo(0, 130);
    ctx.bezierCurveTo(-220, -10, -180, -190, 0, -80);
    ctx.bezierCurveTo(180, -190, 220, -10, 0, 130);
    ctx.fill();
  } else {
    ctx.strokeStyle = palette.accent;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(0, 0, 165, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = '#19D3C5';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, 220, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#19D3C5';
    ctx.beginPath();
    ctx.moveTo(-36, -64);
    ctx.lineTo(76, 0);
    ctx.lineTo(-36, 64);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(245, 197, 66, 0.24)';
  ctx.lineWidth = 4;
  ctx.strokeRect(54, 54, width - 108, height - 108);
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.font = '700 44px "Outfit", system-ui, sans-serif';
  ctx.fillText(tpl ? tpl.name : palette.label, width / 2, height * 0.885);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.font = '500 26px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(palette.sublabel, width / 2, height * 0.92);
  ctx.restore();

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('No se pudo crear la imagen de prueba.'));
      },
      'image/jpeg',
      0.92
    );
  });
}
