import { defineMessages } from '@/features/i18n/define-messages';

export const portalMessages = defineMessages(
  {
    eyebrow: (venue: string, town: string, year: string) => `${venue} · ${town} · vara ${year}`,
    title: { before: 'Care e ', accent: 'universul', after: ' tău?' },
    season: (days: number, festivals: number) =>
      `${days} de zile de vară, ${festivals} festivaluri.`,
    pitch: 'Răspunzi la trei întrebări și îți arătăm unde să aterizezi.',
    cta: 'Descoperă în 3 tap-uri',
    video: (title: string) => `Video oficial · ${title}`,
    play: (title: string) => `Pornește videoul: ${title}`,
    stop: 'Închide videoul',
    offline: 'Poster original · videoul are nevoie de internet',
  },
  {
    eyebrow: (venue: string, town: string, year: string) => `${venue} · ${town} · summer ${year}`,
    title: { before: "What's your ", accent: 'universe', after: '?' },
    season: (days: number, festivals: number) => `${days} days of summer, ${festivals} festivals.`,
    pitch: 'Answer three questions and we show you where to land.',
    cta: 'Discover in 3 taps',
    video: (title: string) => `Official video · ${title}`,
    play: (title: string) => `Play the video: ${title}`,
    stop: 'Close the video',
    offline: 'Original poster · the video needs an internet connection',
  },
);
