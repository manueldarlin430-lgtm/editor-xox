import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="min-h-[38px] flex items-center gap-1.5 rounded-xl bg-[#F5C542] px-3 text-xs font-bold text-[#090B0F] hover:bg-[#FFD35C] transition whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>Instalar</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="min-h-[38px] flex items-center gap-1.5 rounded-xl border border-[#F5C542]/45 bg-[#151822] px-3 text-xs font-semibold text-[#F5C542] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4 shrink-0" />
          <span>Instalar</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border border-[#242A38] bg-[#12161F] p-6 space-y-4 shadow-2xl">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
                  Añadir a pantalla de inicio
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl text-[#9CA3B5] hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-sm leading-relaxed text-[#C9CED9]">
                1. Pulsa el botón <strong>Compartir</strong> en Safari.<br />
                2. Baja y elige <strong>Añadir a pantalla de inicio</strong>.<br />
                3. Confirma con <strong>Añadir</strong> para abrir <strong className="text-[#F5C542]">EDITOR XOX</strong> como app.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="min-h-[48px] w-full rounded-2xl bg-[#19D3C5] text-sm font-bold text-[#090B0F]"
              >
                Entendido
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
