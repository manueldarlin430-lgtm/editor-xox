import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Music, Play, Square, Subtitles, Trash2, Upload, Volume2 } from 'lucide-react';
import { VoiceGallery } from '../VoiceGallery';
import {
  getSpanishVoices,
  getVoicePreset,
  isSpeechSynthesisAvailable,
  matchVoiceForPreset,
} from '../../engine/voiceGallery';
import { formatTime, type ProjectData, type SoundSettings } from '../../types';

interface SonidoTabProps {
  project: ProjectData;
  onUpdateSound: (patch: Partial<SoundSettings>) => void;
  onUploadMusic: (file: File) => void;
  onSaveRecordedVoice: (blob: Blob, name: string) => void;
  onClearMusic: () => void;
  onClearVoice: () => void;
  onSeek?: (time: number) => void;
}

export const SonidoTab: React.FC<SonidoTabProps> = ({
  project,
  onUpdateSound,
  onUploadMusic,
  onSaveRecordedVoice,
  onClearMusic,
  onClearVoice,
  onSeek,
}) => {
  const { sound } = project;
  const musicInputRef = useRef<HTMLInputElement>(null);
  const micSectionRef = useRef<HTMLElement>(null);

  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingMode, setSpeakingMode] = useState<'none' | 'text' | 'subs'>('none');
  const [activeSubLineIdx, setActiveSubLineIdx] = useState<number>(-1);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  const ttsSupported = isSpeechSynthesisAvailable();
  const stopFlagRef = useRef<boolean>(false);

  const activePreset = getVoicePreset(sound.ttsPresetId);
  const effectivePitch = typeof sound.ttsPitch === 'number' ? sound.ttsPitch : activePreset.pitch;
  const effectiveRate = typeof sound.ttsRate === 'number' ? sound.ttsRate : activePreset.rate;

  useEffect(() => {
    if (!ttsSupported) return;
    const load = () => {
      setVoices(window.speechSynthesis.getVoices() || []);
    };
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => {
      stopFlagRef.current = true;
      window.speechSynthesis.cancel();
      window.speechSynthesis.removeEventListener?.('voiceschanged', load);
    };
  }, [ttsSupported]);

  const spanishVoices = useMemo(() => getSpanishVoices(voices), [voices]);

  useEffect(() => {
    if (!sound.ttsVoiceURI && spanishVoices.length > 0) {
      const matched = matchVoiceForPreset(voices, activePreset);
      if (matched) onUpdateSound({ ttsVoiceURI: matched.voiceURI });
    }
  }, [spanishVoices.length, sound.ttsVoiceURI, voices, activePreset, onUpdateSound]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  const startRecording = async () => {
    setRecError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRecError('Tu navegador no permite grabar voz con micrófono. Puedes subir un archivo de audio arriba.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          onSaveRecordedVoice(
            blob,
            `Voz grabada (${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })})`
          );
        }
        setRecording(false);
        setRecSeconds(0);
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setRecError('No se pudo usar el micrófono. Verifica que diste permiso en el navegador.');
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const stopNarration = () => {
    stopFlagRef.current = true;
    if (ttsSupported) window.speechSynthesis.cancel();
    setSpeakingMode('none');
    setActiveSubLineIdx(-1);
  };

  const handleSpeakText = () => {
    if (!ttsSupported) {
      setTtsStatus('Este navegador no ofrece lectura en voz alta (speechSynthesis).');
      return;
    }
    if (speakingMode === 'text') {
      stopNarration();
      setTtsStatus('Narración detenida.');
      return;
    }
    const text = sound.ttsText.trim();
    if (!text) {
      setTtsStatus('Escribe primero el texto que quieres narrar o usa «Narrar subtítulos sincronizados».');
      return;
    }

    stopFlagRef.current = false;
    window.speechSynthesis.cancel();
    const chunks = text.match(/[^.!?\n]+[.!?\n]*/g)?.map((c) => c.trim()).filter(Boolean) || [text];
    const list = window.speechSynthesis.getVoices() || voices;
    const chosenVoice = matchVoiceForPreset(list, activePreset, sound.ttsVoiceURI);

    let idx = 0;
    setSpeakingMode('text');
    setTtsStatus(
      `Leyendo con "${activePreset.label}"${chosenVoice ? ` (${chosenVoice.name})` : ''} · tono ${effectivePitch.toFixed(2)}, vel ${effectiveRate.toFixed(2)}×.`
    );

    const speakNext = () => {
      if (stopFlagRef.current || idx >= chunks.length) {
        if (!stopFlagRef.current) setTtsStatus('Narración completada hasta el final.');
        setSpeakingMode('none');
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      utter.lang = chosenVoice?.lang || 'es-ES';
      if (chosenVoice) utter.voice = chosenVoice;
      utter.rate = Math.max(0.7, Math.min(1.35, effectiveRate));
      utter.pitch = Math.max(0.5, Math.min(2, effectivePitch));
      utter.volume = Math.max(0.1, sound.voiceVolume);
      utter.onend = () => {
        idx += 1;
        speakNext();
      };
      utter.onerror = () => {
        setSpeakingMode('none');
        setTtsStatus('La narración se interrumpió en este navegador.');
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  };

  const handleSpeakSyncedSubtitles = () => {
    if (!ttsSupported) {
      setTtsStatus('Este navegador no ofrece lectura en voz alta (speechSynthesis).');
      return;
    }
    if (speakingMode === 'subs') {
      stopNarration();
      setTtsStatus('Narración sincronizada detenida.');
      return;
    }
    const ordered = [...project.subtitles]
      .filter((s) => s.text.trim())
      .sort((a, b) => a.start - b.start);

    if (ordered.length === 0) {
      setTtsStatus('Añade subtítulos primero en la pestaña Subtítulos para narrarlos línea por línea.');
      return;
    }

    stopFlagRef.current = false;
    window.speechSynthesis.cancel();
    const list = window.speechSynthesis.getVoices() || voices;
    const chosenVoice = matchVoiceForPreset(list, activePreset, sound.ttsVoiceURI);
    let idx = 0;
    setSpeakingMode('subs');

    const speakLine = () => {
      if (stopFlagRef.current || idx >= ordered.length) {
        if (!stopFlagRef.current) setTtsStatus('Todos los subtítulos fueron narrados hasta el final.');
        setSpeakingMode('none');
        setActiveSubLineIdx(-1);
        return;
      }
      const line = ordered[idx];
      setActiveSubLineIdx(idx);
      onSeek?.(line.start + 0.1);
      setTtsStatus(`Línea ${idx + 1} de ${ordered.length} (${formatTime(line.start)}): "${line.text}"`);

      const utter = new SpeechSynthesisUtterance(line.text);
      utter.lang = chosenVoice?.lang || 'es-ES';
      if (chosenVoice) utter.voice = chosenVoice;
      utter.rate = Math.max(0.7, Math.min(1.35, effectiveRate));
      utter.pitch = Math.max(0.5, Math.min(2, effectivePitch));
      utter.volume = Math.max(0.1, sound.voiceVolume);
      utter.onend = () => {
        idx += 1;
        speakLine();
      };
      utter.onerror = () => {
        setSpeakingMode('none');
        setActiveSubLineIdx(-1);
        setTtsStatus('Se interrumpió la lectura sincronizada.');
      };
      window.speechSynthesis.speak(utter);
    };

    speakLine();
  };

  return (
    <div className="space-y-6">
      {/* 1. Separate volumes */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Volume2 className="h-5 w-5 text-[#19D3C5]" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">Volúmenes separados</h3>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Sonido de los videos</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{Math.round(sound.videoVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sound.videoVolume}
            onChange={(e) => onUpdateSound({ videoVolume: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Música de fondo</span>
            <span className="font-mono tabular-nums text-[#19D3C5]">{Math.round(sound.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sound.musicVolume}
            onChange={(e) => onUpdateSound({ musicVolume: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Voz grabada / Narración</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{Math.round(sound.voiceVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={sound.voiceVolume}
            onChange={(e) => onUpdateSound({ voiceVolume: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>
      </section>

      {/* 2. Music file */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Music className="h-5 w-5 text-[#19D3C5]" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">Música o archivo de audio</h3>
        </div>

        <input
          ref={musicInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUploadMusic(f);
            e.target.value = '';
          }}
        />

        <button
          type="button"
          onClick={() => musicInputRef.current?.click()}
          className="min-h-[50px] w-full flex items-center justify-center gap-2 rounded-2xl border border-[#19D3C5]/50 bg-[#151A24] px-4 text-sm font-semibold text-[#19D3C5] hover:bg-[#1B2430]"
        >
          <Upload className="h-4 w-4" />
          <span>{sound.musicName ? 'Cambiar música' : 'Elegir archivo de música'}</span>
        </button>

        {sound.musicName && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#19D3C5]/12 border border-[#19D3C5]/30 px-3.5 py-2.5">
            <span className="text-xs font-medium text-[#7EF0E6] truncate">{sound.musicName}</span>
            <button
              type="button"
              onClick={onClearMusic}
              aria-label="Quitar música"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#F08A7E]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>

      {/* 3. Voiceover Gallery (9 Spanish styles + real voice count + fine pitch/rate) */}
      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-4">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Galería de voces en off (español)
          </h3>
          <p className="text-xs leading-relaxed text-[#9CA3B5]">
            Elige el estilo de voz para todo tu video, escucha la muestra y ajusta tono o velocidad.{' '}
            <strong className="text-[#FFE9A8]">Aviso honesto:</strong> la narración suena en la vista previa; en el archivo exportado va la música (la voz del navegador no se puede grabar directo en todos los navegadores). Si quieres tu voz dentro del video exportado,{' '}
            <button
              type="button"
              onClick={() => micSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="text-[#19D3C5] underline font-semibold"
            >
              grábala con micrófono aquí abajo
            </button>
            .
          </p>
        </div>

        <VoiceGallery
          selectedPresetId={activePreset.id}
          selectedVoiceURI={sound.ttsVoiceURI}
          pitch={effectivePitch}
          rate={effectiveRate}
          volume={sound.voiceVolume}
          onSelectPreset={(preset, matchedURI) =>
            onUpdateSound({
              ttsPresetId: preset.id,
              ttsPitch: preset.pitch,
              ttsRate: preset.rate,
              ttsVoiceURI: matchedURI || sound.ttsVoiceURI,
            })
          }
          onChangeVoiceURI={(uri) => onUpdateSound({ ttsVoiceURI: uri })}
          onChangePitch={(p) => onUpdateSound({ ttsPitch: p })}
          onChangeRate={(r) => onUpdateSound({ ttsRate: r })}
        />

        {/* Synced subtitle narration */}
        <div className="pt-2 border-t border-[#1E2330] space-y-2.5">
          <button
            type="button"
            onClick={handleSpeakSyncedSubtitles}
            className={`min-h-[50px] w-full flex items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold transition ${
              speakingMode === 'subs'
                ? 'bg-[#D64B4B] text-white'
                : 'bg-[#F5C542] text-[#090B0F] hover:bg-[#FFD35C]'
            }`}
          >
            {speakingMode === 'subs' ? (
              <Square className="h-4 w-4 fill-current shrink-0" />
            ) : (
              <Subtitles className="h-4 w-4 shrink-0" />
            )}
            <span>
              {speakingMode === 'subs'
                ? `Detener (línea ${activeSubLineIdx + 1})`
                : `Narrar subtítulos sincronizados (${project.subtitles.length})`}
            </span>
          </button>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#C9CED9]">
              Texto libre para narración completa
            </label>
            <textarea
              value={sound.ttsText}
              onChange={(e) => onUpdateSound({ ttsText: e.target.value })}
              rows={3}
              placeholder="Escribe aquí lo que quieres que narre la voz elegida..."
              className="w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 py-3 text-sm text-[#F4F1EA] placeholder:text-[#6B7387] focus:border-[#19D3C5] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleSpeakText}
            className={`min-h-[50px] w-full flex items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold transition ${
              speakingMode === 'text'
                ? 'bg-[#D64B4B] text-white'
                : 'bg-[#19D3C5] text-[#090B0F] hover:bg-[#3CE4D7]'
            }`}
          >
            {speakingMode === 'text' ? (
              <Square className="h-4 w-4 fill-current shrink-0" />
            ) : (
              <Play className="h-4 w-4 fill-current shrink-0" />
            )}
            <span>
              {speakingMode === 'text' ? 'Detener texto' : 'Escuchar texto completo'}
            </span>
          </button>

          {ttsStatus && (
            <p className="text-xs text-[#D8DCE6] bg-[#181D2A] rounded-xl px-3 py-2.5">
              {ttsStatus}
            </p>
          )}
        </div>
      </section>

      {/* 4. Microphone recording (goes inside the exported file!) */}
      <section ref={micSectionRef} className="rounded-2xl border border-[#F5C542]/35 bg-[#11151E] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Mic className="h-5 w-5 text-[#F5C542]" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Grabar tu voz con micrófono (sí va en el archivo)
          </h3>
        </div>
        <p className="text-xs text-[#9CA3B5]">
          Alternativa recomendada: lo que grabes con tu micrófono sí se mezcla dentro del video exportado junto con la música.
        </p>

        <button
          type="button"
          onClick={recording ? stopRecording : startRecording}
          className={`min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold transition ${
            recording ? 'bg-[#D64B4B] text-white' : 'bg-[#F5C542] text-[#090B0F] hover:bg-[#FFD35C]'
          }`}
        >
          {recording ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
          <span>
            {recording
              ? `Detener grabación (${formatTime(recSeconds)})`
              : 'Grabar voz con micrófono'}
          </span>
        </button>

        {recError && (
          <p className="text-xs text-[#F7B5AE] bg-[#361B1F] rounded-xl px-3 py-2.5">{recError}</p>
        )}

        {sound.voiceName && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-[#F5C542]/12 border border-[#F5C542]/30 px-3.5 py-2.5">
            <span className="text-xs font-medium text-[#FFE082] truncate">{sound.voiceName}</span>
            <button
              type="button"
              onClick={onClearVoice}
              aria-label="Borrar voz grabada"
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#F08A7E]"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

