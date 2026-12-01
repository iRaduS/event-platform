import { defineMessages } from '@/features/i18n/define-messages';

export const quizMessages = defineMessages(
  {
    back: 'Înapoi',
    skip: 'Sari peste',
    stepOf: (step: number) => `Pasul ${step} din 3`,
    progress: 'Progres quiz',
    next: 'Continuă',
    soundsNote: (count: number) =>
      count === 0 ? 'Poți alege oricâte.' : `Ai ales ${count} ${count === 1 ? 'sunet' : 'sunete'}.`,
    energy: {
      eyebrow: 'Energie',
      title: 'Câtă energie ai?',
      sub: 'Alege una. Poți schimba oricând.',
      options: {
        chill: { label: 'Chill', hint: 'Apus, plajă, ritm lejer' },
        dans: { label: 'Dansez toată noaptea', hint: 'Până răsare soarele' },
        mosh: { label: 'Mosh pit', hint: 'În față, la scenă' },
      },
    },
    group: {
      eyebrow: 'Gașca',
      title: 'Cu cine aterizezi?',
      sub: 'Alege una.',
      options: {
        solo: { label: 'Singur', hint: 'Îmi fac prieteni acolo' },
        cuplu: { label: 'În doi', hint: 'Doar noi doi' },
        prieteni: { label: 'Cu prietenii', hint: 'Gașca întreagă' },
        familie: { label: 'Cu familia', hint: 'Și cu cei mici' },
      },
    },
    sound: {
      eyebrow: 'Sunet',
      title: 'Ce sunet te mișcă?',
      sub: 'Alege oricâte.',
      options: {
        'hip-hop': { label: 'Hip-hop', hint: '' },
        latino: { label: 'Latino & Reggaeton', hint: '' },
        electronic: { label: 'Electronic', hint: '' },
        rock: { label: 'Rock', hint: '' },
        'k-pop': { label: 'K-pop', hint: '' },
        'anii-90': { label: "Anii '90", hint: '' },
      },
    },
    swipe: {
      eyebrow: 'Vibe swipe',
      title: 'Ce te prinde?',
      sub: 'Trage la dreapta dacă îți place, la stânga dacă nu.',
      count: (index: number, total: number) => `${index} din ${total}`,
      like: 'Îmi place',
      nope: 'Nu prea',
      likeStamp: 'ÎMI PLACE',
      nopeStamp: 'NU PREA',
      demo: 'DEMO',
      clip: (event: string) => `Clip demo · ${event}`,
      keyboard: 'Tastatură: ← nu prea · → îmi place',
    },
  },
  {
    back: 'Back',
    skip: 'Skip',
    stepOf: (step: number) => `Step ${step} of 3`,
    progress: 'Quiz progress',
    next: 'Continue',
    soundsNote: (count: number) =>
      count === 0
        ? 'Pick as many as you like.'
        : `${count} ${count === 1 ? 'sound' : 'sounds'} picked.`,
    energy: {
      eyebrow: 'Energy',
      title: 'How much energy do you have?',
      sub: 'Pick one. You can change it any time.',
      options: {
        chill: { label: 'Chill', hint: 'Sunset, beach, easy pace' },
        dans: { label: 'I dance all night', hint: 'Until the sun comes up' },
        mosh: { label: 'Mosh pit', hint: 'Up front, by the stage' },
      },
    },
    group: {
      eyebrow: 'Crew',
      title: 'Who are you landing with?',
      sub: 'Pick one.',
      options: {
        solo: { label: 'Solo', hint: "I'll make friends there" },
        cuplu: { label: 'As a couple', hint: 'Just the two of us' },
        prieteni: { label: 'With friends', hint: 'The whole crew' },
        familie: { label: 'With family', hint: 'Kids too' },
      },
    },
    sound: {
      eyebrow: 'Sound',
      title: 'What sound moves you?',
      sub: 'Pick as many as you like.',
      options: {
        'hip-hop': { label: 'Hip-hop', hint: '' },
        latino: { label: 'Latino & Reggaeton', hint: '' },
        electronic: { label: 'Electronic', hint: '' },
        rock: { label: 'Rock', hint: '' },
        'k-pop': { label: 'K-pop', hint: '' },
        'anii-90': { label: '90s', hint: '' },
      },
    },
    swipe: {
      eyebrow: 'Vibe swipe',
      title: 'What grabs you?',
      sub: "Swipe right if you like it, left if you don't.",
      count: (index: number, total: number) => `${index} of ${total}`,
      like: 'I like it',
      nope: 'Not really',
      likeStamp: 'LIKE',
      nopeStamp: 'NOPE',
      demo: 'DEMO',
      clip: (event: string) => `Demo clip · ${event}`,
      keyboard: 'Keyboard: ← not really · → I like it',
    },
  },
);
