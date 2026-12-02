const SAMPLE_RATE = 8000;
const SECONDS = 0.8;
const FREQUENCY = 440;

function writeText(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
}

/**
 * A short generated tone as an 8-bit mono WAV: stands in for ElevenLabs audio on mocks, so the
 * client's audio path can be exercised without a key or a recording in the repo.
 */
export function toneWav(): ArrayBuffer {
  const samples = Math.round(SAMPLE_RATE * SECONDS);
  const buffer = new ArrayBuffer(44 + samples);
  const view = new DataView(buffer);
  writeText(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples, true);
  writeText(view, 8, 'WAVE');
  writeText(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  writeText(view, 36, 'data');
  view.setUint32(40, samples, true);
  for (let i = 0; i < samples; i += 1) {
    const fade = Math.min(1, i / 400, (samples - i) / 400);
    const value = Math.sin((2 * Math.PI * FREQUENCY * i) / SAMPLE_RATE) * fade * 0.3;
    view.setUint8(44 + i, Math.round(128 + 127 * value));
  }
  return buffer;
}
