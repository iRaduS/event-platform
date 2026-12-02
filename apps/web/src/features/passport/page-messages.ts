import { defineMessages } from '@/features/i18n/define-messages';

export const passportPageMessages = defineMessages(
  {
    eyebrow: (brand: string) => `${brand} · Pașaport`,
    title: 'Pașaportul tău',
    intro:
      'Unul singur, pentru toate evenimentele de pe platformă. Ștampilele și nivelul te urmează de la un festival la altul.',
    summary: (level: number, stamps: number) =>
      `Nivelul ${level} din 4 · ${stamps} din 5 ștampile`,
    stripe: 'Dunga Brățării, în culoarea nivelului',
    levels: 'Niveluri',
    ranges: ['0–1 ștampile', '2 ștampile', '3–4 ștampile', '5 ștampile'],
    here: 'Ești aici',
    reached: 'Atins',
    stampsTitle: 'Ștampile',
    earnedOn: (when: string) => `Obținută · ${when}`,
    perksTitle: 'Avantaje',
    demo: 'demo',
    perks: {
      presale: { text: 'Acces la presale cu 24 de ore înainte', from: 'de la Explorator' },
      fastLane: { text: 'Fast Lane la o intrare pe sezon', from: 'de la Pilot' },
      band: { text: 'Brățară fizică cu numele tău', from: 'Comandant' },
    },
    unlocked: 'deblocat',
    locked: 'blocat',
    loading: 'Se încarcă Pașaportul…',
    error: 'Pașaportul nu s-a încărcat.',
    retry: 'Încearcă din nou',
  },
  {
    eyebrow: (brand: string) => `${brand} · Passport`,
    title: 'Your Passport',
    intro:
      'One for every event on the platform. Your stamps and level follow you from one festival to the next.',
    summary: (level: number, stamps: number) => `Level ${level} of 4 · ${stamps} of 5 stamps`,
    stripe: 'The Brățara stripe, in the colour of your level',
    levels: 'Levels',
    ranges: ['0–1 stamps', '2 stamps', '3–4 stamps', '5 stamps'],
    here: 'You are here',
    reached: 'Reached',
    stampsTitle: 'Stamps',
    earnedOn: (when: string) => `Earned · ${when}`,
    perksTitle: 'Perks',
    demo: 'demo',
    perks: {
      presale: { text: 'Presale access 24 hours early', from: 'from Explorer' },
      fastLane: { text: 'Fast Lane at one entry per season', from: 'from Pilot' },
      band: { text: 'A physical Brățara with your name', from: 'Commander' },
    },
    unlocked: 'unlocked',
    locked: 'locked',
    loading: 'Loading your Passport…',
    error: 'Your Passport did not load.',
    retry: 'Try again',
  },
);
