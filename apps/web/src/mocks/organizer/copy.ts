import type { Locale } from '@eps/contracts';

interface TierCopy {
  pass: { name: (days: number) => string; why: (days: number) => string };
  day: { name: string; why: string };
  early: { name: string; why: string };
  camping: { name: string; why: string };
  vip: { name: string; why: string };
}

/** Template text for generated tiers, as the API would localise it from Accept-Language. */
export const TIER_COPY: Record<Locale, TierCopy> = {
  ro: {
    pass: {
      name: (days) => (days > 1 ? `Abonament ${days} zile` : 'Acces general'),
      why: (days) =>
        days > 1
          ? 'Cei mai mulți vin pe tot festivalul. E biletul principal și ține cea mai mare parte din locuri.'
          : 'O singură seară: un bilet simplu, pentru majoritatea publicului.',
    },
    day: {
      name: 'Bilet de o zi',
      why: 'Pentru localnici și pentru cei care vin la o singură seară.',
    },
    early: {
      name: 'Early bird',
      why: 'Un preț mai mic pentru primii care cumpără, ca să pornească vânzarea.',
    },
    camping: {
      name: 'Abonament + camping',
      why: 'Brief-ul cere camping: cazarea din zonă e puțină, iar campingul rezolvă asta.',
    },
    vip: {
      name: 'VIP',
      why: 'Puține locuri, cu zonă separată, pentru cei care vor mai mult confort.',
    },
  },
  en: {
    pass: {
      name: (days) => (days > 1 ? `${days}-day pass` : 'General access'),
      why: (days) =>
        days > 1
          ? 'Most people come for the whole festival. It is the main ticket and holds most places.'
          : 'One evening: a simple ticket for most of the audience.',
    },
    day: {
      name: 'Day ticket',
      why: 'For locals and for people who come for a single evening.',
    },
    early: {
      name: 'Early bird',
      why: 'A lower price for the first buyers, to get sales going.',
    },
    camping: {
      name: 'Pass + camping',
      why: 'The brief asks for camping: there is little lodging nearby, and camping solves it.',
    },
    vip: {
      name: 'VIP',
      why: 'A few places with a separate area, for people who want more comfort.',
    },
  },
};
