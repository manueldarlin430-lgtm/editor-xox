import React, { useEffect, useMemo, useState } from 'react';
import { Check, Info, Play, Square, Volume2 } from 'lucide-react';
import {
  VOICE_PRESETS,
  buildVoiceCountMessage,
  getSpanishVoices,
  getVoicePreset,
  isSpeechSynthesisAvailable,
  matchVoiceForPreset,
  type VoicePreset,
  type VoicePresetId,
} from '../engine/voiceGallery';

interface VoiceGalleryProps {
  selectedPresetId: string;
  selectedVoiceURI: string;
  pitch: number;
  rate: number;
  volume?: number;
  compact?: boolean;
  onSelectPreset: (preset: VoicePreset, matchedVoiceURI: string) => void;
  onChangeVoiceURI: (uri: string) => void;
  onChangePitch: (pitch: number) => void;
  onChangeRate: (rate: number) => void;
}

export const VoiceGallery: React.FC<VoiceGalleryProps> = ({
  selectedPresetId,
  selectedVoiceURI,
  pitch,
  rate,
  volume = 1,
  compact = false,
  onSelectPreset,
  onChangeVoiceURI,
  onChangePitch,
  onChangeRate,
}) => {
  const ttsSupported = isSpeechSynthesisAvailable();
  const [allVoices, setAllVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [previewingId, setPreviewingId] = useState<VoicePresetId | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!ttsSupported) return;
    const load = () => {
      setAllVoices(window.speechSynthesis.getVoices() || []);
    };
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', load);
    };
  }, [ttsSupported]);

  useEffect(() => {
    return () => {
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  const spanishVoices = useMemo(() => getSpanishVoices(allVoices), [allVoices]);
  const voiceCountInfo = useMemo(
    () => buildVoiceCountMessage(spanishVoices.length),
    [spanishVoices.length]
  );
  const activePreset = getVoicePreset(selectedPresetId);

  const handleListenSample = (preset: VoicePreset) => {
    if (!ttsSupported) {
      setStatusMsg('Este navegador no incluye síntesis de voz (speechSynthesis).');
      return;
    }

    if (previewingId === preset.id) {
      window.speechSynthesis.cancel();
      setPreviewingId(null);
      setStatusMsg(null);
      return;
    }

    window.speechSynthesis.cancel();
    const list = window.speechSynthesis.getVoices() || allVoices;
    const matched = matchVoiceForPreset(list, preset);
    const usePitch = preset.id === selectedPresetId ? pitch : preset.pitch;
    const useRate = preset.id === selectedPresetId ? rate : preset.rate;

    try {
      const utter = new SpeechSynthesisUtterance(preset.sampleText);
      utter.lang = matched?.lang || 'es-ES';
      if (matched) utter.voice = matched;
      utter.pitch = Math.max(0.5, Math.min(2, usePitch));
      utter.rate = Math.max(0.7, Math.min(1.35, useRate));
      utter.volume = Math.max(0.1, Math.min(1, volume));
      utter.onend = () => {
        setPreviewingId(null);
      };
      utter.onerror = () => {
        setPreviewingId(null);
        setStatusMsg('No se pudo reproducir la muestra en este navegador.');
      };
      setPreviewingId(preset.id);
      setStatusMsg(
        matched
          ? `Muestra "${preset.label}" usando: ${matched.name} (tono ${usePitch.toFixed(2)}, vel ${useRate.toFixed(2)}×)`
          : `Muestra "${preset.label}" con voz en español del aparato (tono ${usePitch.toFixed(2)}, vel ${useRate.toFixed(2)}×)`
      );
      window.speechSynthesis.speak(utter);
    } catch {
      setPreviewingId(null);
      setStatusMsg('No se pudo iniciar la voz de prueba en este aparato.');
    }
  };

  const handleUsePreset = (preset: VoicePreset) => {
    const list = ttsSupported ? window.speechSynthesis.getVoices() || allVoices : [];
    const matched = matchVoiceForPreset(list, preset);
    onSelectPreset(preset, matched?.voiceURI || '');
    setStatusMsg(`Voz elegida: ${preset.label} (tono ${preset.pitch.toFixed(2)}, vel ${preset.rate.toFixed(2)}×).`);
  };

  return (
    <div className="space-y-4">
      {/* Real browser Spanish voice count notice */}
      <div
        className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 text-xs leading-relaxed ${
          voiceCountInfo.isFew
            ? 'border-[#F5C542]/45 bg-[#191610] text-[#FFE9A8]'
            : 'border-[#19D3C5]/35 bg-[#0E1A1E] text-[#9EF3EC]'
        }`}
      >
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <span>{voiceCountInfo.message}</span>
      </div>

      {/* 9 Spanish voiceover cards */}
      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 xl:grid-cols-3'} gap-2.5`}>
        {VOICE_PRESETS.map((preset) => {
          const isSelected = preset.id === selectedPresetId;
          const isPreviewing = previewingId === preset.id;
          return (
            <div
              key={preset.id}
              className={`rounded-2xl border p-3 flex flex-col justify-between gap-2.5 transition ${
                isSelected
                  ? 'border-[#F5C542] bg-[#191712]'
                  : 'border-[#252B3B] bg-[#0B0D12] hover:border-[#19D3C5]/45'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 rounded-full shrink-0"
                      style={{ backgroundColor: preset.accentHex }}
                    />
                    <span className="text-sm font-bold text-[#F4F1EA] truncate">{preset.label}</span>
                  </div>
                  {isSelected && (
                    <span className="text-[10px] font-bold text-[#F5C542] shrink-0">Activa</span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#9CA3B5]">
                  <span className="truncate">{preset.emotion}</span>
                  <span className="font-mono tabular-nums text-[10px] shrink-0 ml-1">
                    T {preset.pitch.toFixed(2)} · V {preset.rate.toFixed(2)}×
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleListenSample(preset)}
                  className={`min-h-[38px] px-2 rounded-xl text-[11px] font-semibold border flex items-center justify-center gap-1 transition ${
                    isPreviewing
                      ? 'bg-[#D64B4B] border-[#D64B4B] text-white'
                      : 'bg-[#131823] border-[#2A3142] text-[#E5E2D9] hover:border-[#19D3C5]/60'
                  }`}
                >
                  {isPreviewing ? (
                    <Square className="h-3 w-3 fill-current shrink-0" />
                  ) : (
                    <Play className="h-3 w-3 fill-current shrink-0" />
                  )}
                  <span className="truncate">{isPreviewing ? 'Detener' : 'Escuchar'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleUsePreset(preset)}
                  className={`min-h-[38px] px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition ${
                    isSelected
                      ? 'bg-[#F5C542] text-[#090B0F]'
                      : 'bg-[#19D3C5]/15 text-[#7EF0E6] border border-[#19D3C5]/35 hover:bg-[#19D3C5]/25'
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                  <span className="truncate">{isSelected ? 'En uso' : 'Usar voz'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {statusMsg && (
        <p className="text-xs text-[#D8DCE6] bg-[#161A25] border border-[#252B3B] rounded-xl px-3 py-2 flex items-center gap-2">
          <Volume2 className="h-3.5 w-3.5 text-[#19D3C5] shrink-0" />
          <span>{statusMsg}</span>
        </p>
      )}

      {/* Fine pitch / rate sliders + base device voice selector */}
      <div className="rounded-2xl border border-[#222735] bg-[#0B0D12] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-[#F4F1EA]">
            Ajuste fino: {activePreset.label}
          </span>
          <button
            type="button"
            onClick={() => {
              onChangePitch(activePreset.pitch);
              onChangeRate(activePreset.rate);
            }}
            className="text-[11px] font-semibold text-[#19D3C5] hover:underline"
          >
            Restablecer
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#C9CED9]">
              <span>Tono (grave ↔ agudo)</span>
              <span className="font-mono tabular-nums text-[#F5C542]">{pitch.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.02}
              value={pitch}
              onChange={(e) => onChangePitch(Number(e.target.value))}
              className="xox-slider w-full"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-[#C9CED9]">
              <span>Velocidad</span>
              <span className="font-mono tabular-nums text-[#19D3C5]">{rate.toFixed(2)}×</span>
            </div>
            <input
              type="range"
              min={0.7}
              max={1.35}
              step={0.02}
              value={rate}
              onChange={(e) => onChangeRate(Number(e.target.value))}
              className="xox-slider w-full"
            />
          </div>
        </div>

        {spanishVoices.length > 0 && (
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-[#9CA3B5]">
              Voz base del aparato ({spanishVoices.length} en español)
            </label>
            <select
              value={selectedVoiceURI}
              onChange={(e) => onChangeVoiceURI(e.target.value)}
              className="w-full min-h-[42px] rounded-xl border border-[#262C3C] bg-[#141822] px-3 text-xs text-[#F4F1EA]"
            >
              {spanishVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
};
