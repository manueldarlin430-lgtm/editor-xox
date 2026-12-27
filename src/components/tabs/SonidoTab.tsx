import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Music, Play, Square, Trash2, Upload, Volume2 } from 'lucide-react';
import { formatTime, type ProjectData, type SoundSettings } from '../../types';

interface SonidoTabProps {
  project: ProjectData;
  onUpdateSound: (patch: Partial<SoundSettings>) => void;
  onUploadMusic: (file: File) => void;
  onSaveRecordedVoice: (blob: Blob, name: string) => void;
  onClearMusic: () => void;
  onClearVoice: () => void;
}

function scoreFemaleSpanishVoice(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  if (!lang.startsWith('es')) return -1;
  const name = voice.name.toLowerCase();
  let score = 10;
  if (
    /sabina|helena|laura|monica|mónica|paulina|lupe|penelope|sofia|sofía|lucia|lucía|carmen|elena|valentina|female|mujer|femenin|paloma|conchita|mia|marisol|rosa|salome|ximena|camila|dalia/.test(
      name
    )
  ) {
    score += 50;
  }
  if (/google español|microsoft sabina|microsoft helena|paulina|monica/.test(name)) {
    score += 20;
  }
  if (lang === 'es-mx' || lang === 'es-es' || lang === 'es-us') {
    score += 5;
  }
  return score;
}

export const SonidoTab: React.FC<SonidoTabProps> = ({
  project,
  onUpdateSound,
  onUploadMusic,
  onSaveRecordedVoice,
  onClearMusic,
  onClearVoice,
}) => {
  const { sound } = project;
  const musicInputRef = useRef<HTMLInputElement>(null);

  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [recError, setRecError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [ttsStatus, setTtsStatus] = useState<string | null>(null);
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!ttsSupported) return;
    const load = () => {
      const list = window.speechSynthesis.getVoices() || [];
      setVoices(list);
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.cancel();
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [ttsSupported]);

  const spanishVoices = useMemo(() => {
    return voices
      .map((v) => ({ voice: v, score: scoreFemaleSpanishVoice(v) }))
      .filter((x) => x.score >= 0)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.voice);
  }, [voices]);

  useEffect(() => {
    if (!sound.ttsVoiceURI && spanishVoices.length > 0) {
      onUpdateSound({ ttsVoiceURI: spanishVoices[0].voiceURI });
    }
  }, [spanishVoices, sound.ttsVoiceURI, onUpdateSound]);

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

  const handleSpeak = () => {
    if (!ttsSupported) {
      setTtsStatus('Este navegador no ofrece lectura en voz alta (speechSynthesis).');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      setTtsStatus('Lectura detenida.');
      return;
    }
    const text = sound.ttsText.trim();
    if (!text) {
      setTtsStatus('Escribe primero el texto que quieres narrar.');
      return;
    }

    window.speechSynthesis.cancel();
    const chunks = text.match(/[^.!?\n]+[.!?\n]*/g)?.map((c) => c.trim()).filter(Boolean) || [text];
    const chosenVoice =
      spanishVoices.find((v) => v.voiceURI === sound.ttsVoiceURI) || spanishVoices[0] || null;

    let idx = 0;
    setSpeaking(true);
    setTtsStatus(
      chosenVoice
        ? `Leyendo con voz: ${chosenVoice.name}`
        : 'Leyendo con la voz predeterminada en español de tu aparato.'
    );

    const speakNext = () => {
      if (idx >= chunks.length) {
        setSpeaking(false);
        setTtsStatus('Narración completada hasta el final.');
        return;
      }
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      utter.lang = chosenVoice?.lang || 'es-ES';
      if (chosenVoice) utter.voice = chosenVoice;
      utter.rate = sound.ttsRate || 1;
      utter.pitch = 1.05;
      utter.volume = Math.max(0.1, sound.voiceVolume);
      utter.onend = () => {
        idx += 1;
        speakNext();
      };
      utter.onerror = () => {
        setSpeaking(false);
        setTtsStatus('La narración se interrumpió en este navegador.');
      };
      window.speechSynthesis.speak(utter);
    };

    speakNext();
  };

  return (
    <div className="space-y-6">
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

      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Mic className="h-5 w-5 text-[#F5C542]" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">Grabar tu voz</h3>
        </div>
        <p className="text-xs text-[#9CA3B5]">
          Tu voz grabada sí se mezcla dentro del video exportado cuando el navegador lo permite.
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

      <section className="rounded-2xl border border-[#222735] bg-[#11151E] p-4 space-y-3">
        <div className="space-y-1">
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Narración de mujer en español
          </h3>
          <p className="text-xs text-[#9CA3B5]">
            Lee tu texto hasta el final usando las voces instaladas en tu teléfono o computadora.
            Nota sincera: el navegador no permite incrustar esta voz sintética automáticamente en el archivo exportado; si la quieres dentro del video, reprodúcela o grábala arriba.
          </p>
        </div>

        <textarea
          value={sound.ttsText}
          onChange={(e) => onUpdateSound({ ttsText: e.target.value })}
          rows={3}
          placeholder="Escribe aquí lo que quieres que lea la narradora..."
          className="w-full rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3.5 py-3 text-sm text-[#F4F1EA] placeholder:text-[#6B7387] focus:border-[#19D3C5] focus:outline-none"
        />

        {spanishVoices.length > 0 && (
          <div className="space-y-1">
            <label className="block text-xs font-medium text-[#9CA3B5]">Voz en español</label>
            <select
              value={sound.ttsVoiceURI}
              onChange={(e) => onUpdateSound({ ttsVoiceURI: e.target.value })}
              className="w-full min-h-[44px] rounded-xl border border-[#262C3C] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
            >
              {spanishVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-[#C9CED9]">
            <span>Ritmo de lectura</span>
            <span className="font-mono tabular-nums text-[#F5C542]">{sound.ttsRate.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min={0.75}
            max={1.25}
            step={0.05}
            value={sound.ttsRate}
            onChange={(e) => onUpdateSound({ ttsRate: Number(e.target.value) })}
            className="xox-slider w-full"
          />
        </div>

        <button
          type="button"
          onClick={handleSpeak}
          className={`min-h-[52px] w-full flex items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold transition ${
            speaking ? 'bg-[#D64B4B] text-white' : 'bg-[#19D3C5] text-[#090B0F] hover:bg-[#3CE4D7]'
          }`}
        >
          {speaking ? <Square className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
          <span>{speaking ? 'Detener narración' : 'Escuchar narración completa'}</span>
        </button>

        {ttsStatus && (
          <p className="text-xs text-[#D8DCE6] bg-[#181D2A] rounded-xl px-3 py-2.5">{ttsStatus}</p>
        )}
      </section>
    </div>
  );
};
