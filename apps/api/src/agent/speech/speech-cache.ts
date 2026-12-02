const MAX_ENTRIES = 64;
const MAX_BYTES = 16 * 1024 * 1024;

/**
 * Finished audio by key, least recently used out first, bounded by count and by bytes, so the
 * same sentence (a demo answer, a Brățara announcement) costs one ElevenLabs call.
 */
export class SpeechCache {
  private readonly entries = new Map<string, Buffer>();
  private bytes = 0;

  get(key: string): Buffer | undefined {
    const audio = this.entries.get(key);
    if (audio) {
      this.entries.delete(key);
      this.entries.set(key, audio);
    }
    return audio;
  }

  set(key: string, audio: Buffer): void {
    if (audio.length > MAX_BYTES) return;
    this.delete(key);
    this.entries.set(key, audio);
    this.bytes += audio.length;
    for (const oldest of this.entries.keys()) {
      if (this.entries.size <= MAX_ENTRIES && this.bytes <= MAX_BYTES) break;
      this.delete(oldest);
    }
  }

  private delete(key: string): void {
    const audio = this.entries.get(key);
    if (!audio) return;
    this.entries.delete(key);
    this.bytes -= audio.length;
  }
}
