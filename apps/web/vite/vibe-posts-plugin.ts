import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const MODULE_ID = 'virtual:vibe-posts';
const RESOLVED_ID = `\0${MODULE_ID}`;

/** One festival per quiz sound, so six swipes cover the whole vocabulary. */
const SWIPE_EVENT_IDS = [
  'galaxia-2027',
  'beach-please-2027',
  'nebula-x-2027',
  'k-pop-days-2027',
  'rock-days-2027',
  'stardust-2027',
];

interface GeneratedPost {
  id: string;
  event_id: string;
  caption: string;
  hashtags: string[];
  kind: string;
  engagement: number;
  synthetic: boolean;
}

interface GeneratedEvent {
  id: string;
  brand: string;
  name: string;
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/**
 * Bundles six synthetic posts for the vibe swipe instead of all 120: there is no
 * posts endpoint, and the full file would ship to every visitor.
 */
export function vibePosts(dataDir: string): Plugin {
  const postsPath = join(dataDir, 'generated', 'posts.json');
  const eventsPath = join(dataDir, 'generated', 'events.json');

  return {
    name: 'eps-vibe-posts',
    resolveId: (id) => (id === MODULE_ID ? RESOLVED_ID : undefined),
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      this.addWatchFile(postsPath);
      const posts = readJson(postsPath) as GeneratedPost[];
      const events = new Map((readJson(eventsPath) as GeneratedEvent[]).map((e) => [e.id, e]));
      const picked = SWIPE_EVENT_IDS.map((eventId) => {
        const best = posts
          .filter((p) => p.event_id === eventId && p.synthetic)
          .toSorted((a, b) => b.engagement - a.engagement)[0];
        const event = events.get(eventId);
        if (!best || !event) throw new Error(`No synthetic post for ${eventId}`);
        return {
          id: best.id,
          eventId,
          brand: event.brand,
          eventName: event.name,
          caption: best.caption,
          hashtag: best.hashtags[0] ?? '',
        };
      });
      return `export default ${JSON.stringify(picked)};`;
    },
  };
}
