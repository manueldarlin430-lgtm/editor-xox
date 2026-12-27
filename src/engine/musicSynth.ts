import type { MusicMood } from '../types';

/**
 * Generates a real playable WAV Blob locally using pure PCM synthesis.
 * Zero external files, zero servers, zero copyright issues, works offline.
 */
export function generateTemplateMusicWav(mood: MusicMood, durationSec = 8): Blob {
  const sampleRate = 22050;
  const totalSamples = Math.floor(sampleRate * durationSec);
  const samples = new Float32Array(totalSamples);

  const progressions: Record<MusicMood, { bpm: number; chords: number[][]; wave: 'sine' | 'tri' | 'pad'; arp: boolean; bass: boolean; bright: number }> = {
    cinema: {
      bpm: 72,
      chords: [
        [130.81, 196.0, 261.63, 311.13],
        [103.83, 155.56, 207.65, 261.63],
        [116.54, 174.61, 233.08, 293.66],
        [98.0, 146.83, 196.0, 246.94],
      ],
      wave: 'pad',
      arp: false,
      bass: true,
      bright: 0.35,
    },
    drama: {
      bpm: 80,
      chords: [
        [146.83, 220.0, 261.63],
        [116.54, 174.61, 220.0],
        [130.81, 196.0, 246.94],
        [110.0, 164.81, 220.0],
      ],
      wave: 'pad',
      arp: true,
      bass: true,
      bright: 0.38,
    },
    peace: {
      bpm: 68,
      chords: [
        [174.61, 220.0, 261.63, 329.63],
        [130.81, 196.0, 246.94, 329.63],
        [146.83, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0],
      ],
      wave: 'sine',
      arp: true,
      bass: false,
      bright: 0.32,
    },
    warm: {
      bpm: 88,
      chords: [
        [196.0, 246.94, 293.66],
        [164.81, 196.0, 246.94],
        [130.81, 164.81, 196.0],
        [146.83, 220.0, 293.66],
      ],
      wave: 'tri',
      arp: true,
      bass: false,
      bright: 0.34,
    },
    fresh: {
      bpm: 108,
      chords: [
        [261.63, 329.63, 392.0],
        [293.66, 349.23, 440.0],
        [220.0, 261.63, 329.63],
        [196.0, 246.94, 392.0],
      ],
      wave: 'sine',
      arp: true,
      bass: false,
      bright: 0.36,
    },
    upbeat: {
      bpm: 118,
      chords: [
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
        [130.81, 196.0, 261.63],
        [196.0, 246.94, 293.66],
      ],
      wave: 'tri',
      arp: true,
      bass: true,
      bright: 0.4,
    },
    hype: {
      bpm: 128,
      chords: [
        [164.81, 246.94, 329.63],
        [146.83, 220.0, 293.66],
        [130.81, 196.0, 261.63],
        [146.83, 220.0, 293.66],
      ],
      wave: 'tri',
      arp: true,
      bass: true,
      bright: 0.42,
    },
    tension: {
      bpm: 64,
      chords: [
        [110.0, 116.54, 164.81],
        [103.83, 155.56, 207.65],
        [98.0, 146.83, 155.56],
        [92.5, 138.59, 185.0],
      ],
      wave: 'pad',
      arp: false,
      bass: true,
      bright: 0.34,
    },
    romance: {
      bpm: 76,
      chords: [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 349.23],
      ],
      wave: 'sine',
      arp: true,
      bass: false,
      bright: 0.32,
    },
    playful: {
      bpm: 124,
      chords: [
        [261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66],
        [220.0, 261.63, 329.63],
        [174.61, 220.0, 261.63],
      ],
      wave: 'tri',
      arp: true,
      bass: false,
      bright: 0.38,
    },
    festive: {
      bpm: 112,
      chords: [
        [261.63, 329.63, 392.0, 523.25],
        [220.0, 261.63, 329.63, 440.0],
        [174.61, 220.0, 261.63, 349.23],
        [196.0, 246.94, 293.66, 392.0],
      ],
      wave: 'sine',
      arp: true,
      bass: true,
      bright: 0.38,
    },
  };

  const cfg = progressions[mood] || progressions.warm;
  const chordLenSec = durationSec / cfg.chords.length;
  const beatSec = 60 / cfg.bpm;

  const osc = (phase: number, type: 'sine' | 'tri' | 'pad') => {
    const s = Math.sin(phase);
    if (type === 'sine') return s;
    if (type === 'tri') return (2 / Math.PI) * Math.asin(s);
    // Warm pad blend
    return s * 0.65 + Math.sin(phase * 2) * 0.22 + Math.sin(phase * 0.5) * 0.13;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const cIdx = Math.min(cfg.chords.length - 1, Math.floor(t / chordLenSec));
    const localT = t - cIdx * chordLenSec;
    const chord = cfg.chords[cIdx];

    // Smooth chord envelope
    const attack = Math.min(1, localT / 0.18);
    const release = Math.min(1, (chordLenSec - localT) / 0.25);
    const env = Math.max(0, Math.min(attack, release));

    let v = 0;
    for (let n = 0; n < chord.length; n++) {
      v += osc(2 * Math.PI * chord[n] * t, cfg.wave) * (0.28 / chord.length);
    }

    // Gentle arpeggio notes for rhythm
    if (cfg.arp) {
      const stepDur = beatSec * 0.5;
      const stepIdx = Math.floor(t / stepDur);
      const stepT = t - stepIdx * stepDur;
      const noteFreq = chord[stepIdx % chord.length] * 2;
      const noteEnv = Math.exp(-stepT * 7.5);
      v += Math.sin(2 * Math.PI * noteFreq * t) * noteEnv * 0.16;
    }

    // Warm subtle bass pulse
    if (cfg.bass) {
      const beatT = t % beatSec;
      const pulse = 0.65 + 0.35 * Math.exp(-beatT * 6);
      v += Math.sin(2 * Math.PI * (chord[0] * 0.5) * t) * pulse * 0.22;
    }

    // Soft master fade-in & fade-out for seamless looping
    const masterIn = Math.min(1, t / 0.3);
    const masterOut = Math.min(1, (durationSec - t) / 0.45);
    samples[i] = Math.max(-0.95, Math.min(0.95, v * env * masterIn * masterOut * (cfg.bright * 2.1)));
  }

  return encodeWav(samples, sampleRate);
}

function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
