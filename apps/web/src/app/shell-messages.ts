import { defineMessages } from '@/features/i18n/define-messages';

export const shellMessages = defineMessages(
  {
    home: (brand: string) => `${brand} · Acasă`,
    logo: 'LOGO',
    nav: {
      label: 'Principal',
      events: 'Evenimente',
      tickets: 'Biletele mele',
      passport: 'Pașaport',
    },
    language: 'Limba',
    languages: { ro: 'Română', en: 'English' },
    placeholder: {
      eyebrow: 'În lucru',
      body: 'Ecranul acesta vine într-un pas următor.',
      back: 'Înapoi la început',
      titles: {
        portal: 'Care e universul tău?',
        quiz: 'Vibe quiz',
        universe: 'Universul tău',
        checkout: 'Checkout',
        ticket: 'Biletul tău',
        passport: 'Pașaportul tău',
        studio: 'Organizer Studio',
        drop: 'Drop Lab',
        event: 'Pagina evenimentului',
        notFound: 'Pagina nu există',
      },
    },
  },
  {
    home: (brand: string) => `${brand} · Home`,
    logo: 'LOGO',
    nav: { label: 'Main', events: 'Events', tickets: 'My tickets', passport: 'Passport' },
    language: 'Language',
    languages: { ro: 'Română', en: 'English' },
    placeholder: {
      eyebrow: 'In progress',
      body: 'This screen comes in a later step.',
      back: 'Back to the start',
      titles: {
        portal: "What's your universe?",
        quiz: 'Vibe quiz',
        universe: 'Your universe',
        checkout: 'Checkout',
        ticket: 'Your ticket',
        passport: 'Your Passport',
        studio: 'Organizer Studio',
        drop: 'Drop Lab',
        event: 'Event page',
        notFound: 'Page not found',
      },
    },
  },
);
