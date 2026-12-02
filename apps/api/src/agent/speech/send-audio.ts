import { AGENT_SPEECH_CONTENT_TYPE } from '@eps/contracts';
import type { Response } from 'express';
import type { SpeechAudio } from './speech.service.js';

/** Streams the audio as it arrives; a complete stream is remembered for the next identical text. */
export async function sendAudio(audio: SpeechAudio, res: Response): Promise<void> {
  res.status(200).set({ 'Content-Type': AGENT_SPEECH_CONTENT_TYPE, 'Cache-Control': 'no-store' });
  if (audio.kind === 'cached') {
    res.end(audio.audio);
    return;
  }
  const chunks: Buffer[] = [];
  try {
    for await (const chunk of audio.stream) {
      chunks.push(Buffer.from(chunk));
      res.write(chunk);
    }
    res.end();
    audio.remember(Buffer.concat(chunks));
  } catch {
    // The status is already sent: cutting the connection tells the client the audio is incomplete.
    res.destroy();
  }
}
