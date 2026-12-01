/** Six synthetic posts picked at build time by vite/vibe-posts-plugin.ts. */
declare module 'virtual:vibe-posts' {
  export interface VibePost {
    id: string;
    eventId: string;
    /** Organizer theme id, so each card wears its brand's theme. */
    brand: string;
    eventName: string;
    caption: string;
    hashtag: string;
  }
  const posts: readonly VibePost[];
  export default posts;
}
