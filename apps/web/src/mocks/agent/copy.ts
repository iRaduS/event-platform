import type { Locale } from '@eps/contracts';

/** What the scripted Nova says, in both languages (the API's scripts/*.json play this role). */
export const COPY = {
  ro: {
    fallback: {
      step: 'Citesc întrebarea',
      text: 'În modul demo răspund la cele trei întrebări de mai jos. Alege una sau continuă manual: totul merge și fără mine.',
    },
    group: {
      steps: [
        'Caut festivaluri pentru 4 persoane',
        'Verific bugetul de 150 € de persoană',
        'Compar prețurile cu taxe incluse',
      ],
      card: (name: string, fits: boolean) =>
        fits ? `${name}: latino și dans, în bugetul vostru.` : `${name}: cea mai bună potrivire.`,
      tiers: (tier: string, each: string) => `${tier}: ${each} de persoană, cu taxe incluse.`,
      answer: (name: string, tier: string, each: string, four: string) =>
        `${name} e potrivirea voastră. ${tier} costă ${each} de persoană cu taxe incluse, adică ${four} pentru 4 (curs demo). Am pus 4 bilete în coș; plata o faci tu.`,
    },
    price: {
      steps: (name: string) => [`Citesc biletele ${name}`, 'Adun prețul cu taxe pentru 4'],
      tier: (tier: string, each: string, four: string) =>
        `${tier}: ${each} de persoană, ${four} pentru 4, cu taxe.`,
      ladder: 'Aici vezi dacă și când crește prețul, din datele biletului.',
      answer: (tier: string, each: string, four: string) =>
        `${tier}: ${each} de persoană, taxe incluse. Pentru 4 plătiți ${four} (curs demo). Nu se mai adaugă nimic la final.`,
    },
    weather: {
      steps: [
        'Citesc vremea tipică pentru zilele festivalului',
        'Aplic regulile: UV, căldură, vânt, mare',
      ],
      spot: 'Planul după vreme: ce iei cu tine și când să ajungi.',
      answer: (name: string, max: number, min: number, advice: string) =>
        `La ${name}, vremea tipică pentru perioadă: ${max}° ziua, ${min}° noaptea. ${advice}`,
    },
  },
  en: {
    fallback: {
      step: 'Reading your question',
      text: 'In demo mode I answer the three questions below. Pick one, or carry on by hand: everything works without me.',
    },
    group: {
      steps: [
        'Looking for festivals for 4 people',
        'Checking the €150 per person budget',
        'Comparing prices with fees included',
      ],
      card: (name: string, fits: boolean) =>
        fits ? `${name}: latino and dancing, within your budget.` : `${name}: your best match.`,
      tiers: (tier: string, each: string) => `${tier}: ${each} per person, fees included.`,
      answer: (name: string, tier: string, each: string, four: string) =>
        `${name} is your match. ${tier} costs ${each} per person with fees, so ${four} for 4 (demo rate). I put 4 tickets in your cart; paying is up to you.`,
    },
    price: {
      steps: (name: string) => [
        `Reading the ${name} tickets`,
        'Adding up the price with fees for 4',
      ],
      tier: (tier: string, each: string, four: string) =>
        `${tier}: ${each} per person, ${four} for 4, fees included.`,
      ladder: 'Here you see whether and when the price goes up, from the ticket data.',
      answer: (tier: string, each: string, four: string) =>
        `${tier}: ${each} per person, fees included. For 4 you pay ${four} (demo rate). Nothing is added at the end.`,
    },
    weather: {
      steps: [
        'Reading the typical weather for the festival days',
        'Applying the rules: UV, heat, wind, sea',
      ],
      spot: 'The weather plan: what to bring and when to arrive.',
      answer: (name: string, max: number, min: number, advice: string) =>
        `At ${name}, the typical weather for the season: ${max}° by day, ${min}° at night. ${advice}`,
    },
  },
} satisfies Record<Locale, unknown>;
