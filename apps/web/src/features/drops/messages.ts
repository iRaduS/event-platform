import { defineMessages } from '@/features/i18n/define-messages';

export const dropLabMessages = defineMessages(
  {
    eyebrow: (brand: string) => `${brand} · Drop Lab`,
    title: 'Testul de drop',
    intro:
      'Testul trimite 5.000 de cereri de rezervare, de la sesiuni diferite, pentru un tier de 100 de bilete, apoi verifică în bază că nu s-a vândut niciun bilet în plus. Îl pornești din terminal cu',
    live: (time: string) => `Live · actualizat la ${time}, la fiecare secundă`,
    tier: (event: string) => `Tier de drop · ${event}`,
    oversold: 'Vândute în plus',
    oversoldOk: 'Niciun bilet vândut peste capacitate',
    oversoldBad: 'Bilete vândute peste capacitate',
    counts: {
      capacity: 'Capacitate',
      available: 'Disponibile',
      held: 'În rezervări active',
      sold: 'Vândute',
    },
    responses: {
      title: 'Răspunsuri la POST /holds',
      note: 'Numărate pe toate instanțele API de la ultima resetare a contoarelor, pentru toate tier-urile.',
      created: '201 · rezervate',
      soldOut: '409 · epuizat',
      rateLimited: '429 · prea multe cereri',
      blocked: '403 · blocate de gărzi',
    },
    empty: 'Catalogul nu are niciun tier de drop.',
    error:
      'Statisticile nu s-au încărcat. Reîncercăm singuri la fiecare secundă; poți încerca și acum.',
    loading: 'Se încarcă statisticile…',
  },
  {
    eyebrow: (brand: string) => `${brand} · Drop Lab`,
    title: 'The drop test',
    intro:
      'The test sends 5,000 hold requests, from different sessions, for a tier of 100 tickets, then checks in the database that not a single ticket was oversold. Start it from a terminal with',
    live: (time: string) => `Live · updated at ${time}, every second`,
    tier: (event: string) => `Drop tier · ${event}`,
    oversold: 'Oversold',
    oversoldOk: 'No ticket sold beyond capacity',
    oversoldBad: 'Tickets sold beyond capacity',
    counts: {
      capacity: 'Capacity',
      available: 'Available',
      held: 'In active holds',
      sold: 'Sold',
    },
    responses: {
      title: 'Answers to POST /holds',
      note: 'Counted across all API instances since the counters were last reset, for all tiers.',
      created: '201 · held',
      soldOut: '409 · sold out',
      rateLimited: '429 · too many requests',
      blocked: '403 · blocked by the guards',
    },
    empty: 'The catalog has no drop tier.',
    error: "The stats didn't load. We retry every second on our own; you can also try now.",
    loading: 'Loading the stats…',
  },
);
