import React from 'react';

const GUIDE_SECTIONS = [
  {
    title: 'Inicio',
    description:
      'Aquí creas un video nuevo, abres o borras proyectos guardados en tu aparato, eliges una de las 6 plantillas (Jabones y velas, Limpieza, Series, Cristiana, Cocina o Influencer) o generas una imagen de prueba para practicar sin subir archivos.',
  },
  {
    title: 'Editar',
    description:
      'Sube varios videos o fotos de tu galería. Toca una parte para seleccionarla y usa los deslizadores de Cortar inicio y Cortar final. Con Dividir separas una parte justo donde está el tiempo actual. Puedes reordenar con Subir/Bajar, elegir velocidad (0.5x a 2x), girar 90°, voltear, activar el zoom suave Ken Burns en fotos y cambiar el formato entre 9:16, 16:9 y 1:1.',
  },
  {
    title: 'Subtítulos',
    description:
      'Si tu navegador lo permite, pulsa Subtítulos automáticos por voz y habla en español para añadir frases. Si no existe esa función, usa el cuadro manual con inicio, fin y texto. Todas las frases se pueden editar o borrar y se muestran grandes con borde negro.',
  },
  {
    title: 'Texto',
    description:
      'Activa el Título de portada para mostrar letras grandes al inicio (por defecto 3 segundos). También puedes añadir un Texto extra con color, sombra y animación (Aparecer o Subir suave). El botón Descargar portada PNG guarda el cuadro exacto que ves en la vista previa.',
  },
  {
    title: 'Imagen',
    description:
      'Cambia el ambiente con filtros (Cálido, Frío, Blanco y negro, Vivo) y ajusta Brillo, Contraste, Saturación y Nitidez aproximada. Activa Fondo borroso para llenar los espacios de un video vertical y Transición suave fundido para unir una parte con la otra sin cortes bruscos.',
  },
  {
    title: 'Imagen IA',
    description:
      'Escribe en español qué imagen necesitas y elige estilo (Realista, Anime, Producto, Cristiana o Película) y formato. Usa servidores gratuitos sin clave con respaldo automático si alguno falla o tarda. Puedes dibujar un título perfecto encima, guardar la imagen o añadirla directo a tu video.',
  },
  {
    title: 'Sonido',
    description:
      'Añade un archivo de música, graba tu propia voz con el micrófono o escucha una narración de mujer en español leyendo un texto hasta el final. Controla por separado el volumen de video, música y voz.',
  },
  {
    title: 'Exportar',
    description:
      'Revisa los avisos antes de guardar (si falta título, subtítulos o si tu narración escrita puede no quedar grabada o cortarse). Elige WebM o MP4 según soporte tu navegador, selecciona calidad Ligera o Alta y pulsa Exportar. El video se genera sin marca de agua directo en tu aparato.',
  },
];

export const AyudaTab: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#F4F1EA]">
          Guía paso a paso
        </h2>
        <p className="text-sm leading-relaxed text-[#9CA3B5]">
          Explicación sencilla de cada pestaña de <strong className="text-[#F5C542]">EDITOR XOX</strong>.
        </p>
      </div>

      <div className="divide-y divide-[#1E2330] rounded-2xl border border-[#222735] bg-[#11151E] overflow-hidden">
        {GUIDE_SECTIONS.map((item, idx) => (
          <div key={item.title} className="p-4 sm:p-5 space-y-1.5">
            <h3 className="font-display text-base font-bold text-[#F4F1EA]">
              <span className="text-[#19D3C5]">{String(idx + 1).padStart(2, '0')}.</span> {item.title}
            </h3>
            <p className="text-sm leading-relaxed text-[#B6BCCA]">{item.description}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-[#F5C542]/30 bg-[#15171F] p-4 sm:p-5 space-y-2">
        <h3 className="font-display text-base font-bold text-[#F5C542]">
          Notas importantes sobre tu privacidad
        </h3>
        <ul className="space-y-2 text-sm text-[#C9CED9] list-disc pl-5">
          <li>Tus videos, fotos y grabaciones se guardan solo en este dispositivo (IndexedDB y localStorage).</li>
          <li>No se envía ningún archivo a servidores externos y no se pide ninguna clave API ni pago.</li>
          <li>Para instalar <strong className="text-white">EDITOR XOX</strong> en tu teléfono, usa el botón Instalar en la parte superior o la opción &ldquo;Añadir a pantalla de inicio&rdquo; de tu navegador.</li>
          <li>Si borras los datos del navegador o usas modo incógnito, los proyectos locales se borrarán.</li>
        </ul>
      </section>
    </div>
  );
};
