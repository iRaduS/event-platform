import { defineMessages } from '@/features/i18n/define-messages';

export const brataraMessages = defineMessages(
  {
    name: 'Brățara',
    openLabel: (level: string, stamps: number, cart: number, activity: string) =>
      `Brățara · nivel ${level} · ${stamps} din 5 ștampile · ${cart} în coș${activity ? ` · ${activity}` : ''}. Deschide`,
    dialogTitle: 'Brățara: Nova, Pașaport, Bilet',
    close: 'Închide Brățara',
    hotkeyHint: 'Ctrl/⌘ + K deschide și închide Brățara · Esc închide',
    tabs: { nova: 'Nova', passport: 'Pașaport', ticket: 'Bilet' },
    hold: {
      left: (time: string) => `Rezervat ${time}`,
      remaining: (minutes: string) => `Mai ai ${minutes} din rezervare. Poți cere mai mult timp.`,
      fiveMinutes: '5 minute',
      twoMinutes: '2 minute',
      oneMinute: 'un minut',
      thirtySeconds: '30 de secunde',
    },
    nova: {
      greeting: 'Salut! Sunt Nova. Spune-mi ce vrei să trăiești vara asta.',
      status: (state: string) => `Nova · ${state}`,
      states: {
        idle: 'în așteptare',
        listening: 'ascultă',
        thinking: 'se gândește',
        pointing: 'arată',
        celebrating: 'sărbătorește',
      },
    },
    ticket: {
      emptyTitle: 'Încă n-ai bilete',
      emptyBody: 'Când cumperi, biletul apare aici și Brățara devine biletul tău, cu cod QR.',
      browse: 'Vezi evenimentele',
    },
    reward: {
      stamp: (name: string) => `Ștampilă nouă: ${name}`,
      level: (name: string) => `Nivel nou: ${name}`,
    },
  },
  {
    name: 'Brățara',
    openLabel: (level: string, stamps: number, cart: number, activity: string) =>
      `Brățara · level ${level} · ${stamps} of 5 stamps · ${cart} in cart${activity ? ` · ${activity}` : ''}. Open`,
    dialogTitle: 'Brățara: Nova, Passport, Ticket',
    close: 'Close the Brățara',
    hotkeyHint: 'Ctrl/⌘ + K opens and closes the Brățara · Esc closes',
    tabs: { nova: 'Nova', passport: 'Passport', ticket: 'Ticket' },
    hold: {
      left: (time: string) => `Held ${time}`,
      remaining: (minutes: string) => `${minutes} left on your hold. You can ask for more time.`,
      fiveMinutes: '5 minutes',
      twoMinutes: '2 minutes',
      oneMinute: 'one minute',
      thirtySeconds: '30 seconds',
    },
    nova: {
      greeting: "Hi! I'm Nova. Tell me what you want to live this summer.",
      status: (state: string) => `Nova · ${state}`,
      states: {
        idle: 'waiting',
        listening: 'listening',
        thinking: 'thinking',
        pointing: 'pointing',
        celebrating: 'celebrating',
      },
    },
    ticket: {
      emptyTitle: 'No tickets yet',
      emptyBody:
        'When you buy, your ticket shows up here and the Brățara becomes your ticket, with a QR code.',
      browse: 'See the events',
    },
    reward: {
      stamp: (name: string) => `New stamp: ${name}`,
      level: (name: string) => `New level: ${name}`,
    },
  },
);
