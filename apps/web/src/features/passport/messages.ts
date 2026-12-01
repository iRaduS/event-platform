import { defineMessages } from '@/features/i18n/define-messages';

export const passportMessages = defineMessages(
  {
    levelName: (level: number) =>
      ['Curios', 'Explorator', 'Pilot', 'Comandant'][level - 1] ?? 'Curios',
    stamps: {
      landing: { name: 'Aterizare', desc: 'Ai deschis universul.' },
      universe: { name: 'Universul tău', desc: 'Ai terminat quiz-ul de vibe.' },
      flight_plan: { name: 'Plan de zbor', desc: 'Ai ales un eveniment.' },
      crew: { name: 'Echipaj', desc: 'Ți-ai adus gașca.' },
      boarding: { name: 'Îmbarcare', desc: 'Ai biletul în Brățară.' },
    },
    levelOf: (level: number) => `Nivelul ${level} din 4`,
    stampsOf: (count: number) => `${count} din 5 în Pașaport`,
    toNext: (count: number, next: string) =>
      `Încă ${count} ${count === 1 ? 'ștampilă' : 'ștampile'} până la ${next}`,
    maxLevel: 'Nivel maxim. Ai toate ștampilele.',
    earned: 'Obținută',
    pending: 'De obținut',
    open: 'Deschide Pașaportul',
  },
  {
    levelName: (level: number) =>
      ['Curious', 'Explorer', 'Pilot', 'Commander'][level - 1] ?? 'Curious',
    stamps: {
      landing: { name: 'Landing', desc: 'You opened the universe.' },
      universe: { name: 'Your universe', desc: 'You finished the vibe quiz.' },
      flight_plan: { name: 'Flight plan', desc: 'You picked an event.' },
      crew: { name: 'Crew', desc: 'You brought your crew.' },
      boarding: { name: 'Boarding', desc: 'Your ticket is in the Brățara.' },
    },
    levelOf: (level: number) => `Level ${level} of 4`,
    stampsOf: (count: number) => `${count} of 5 in your Passport`,
    toNext: (count: number, next: string) =>
      `${count} more ${count === 1 ? 'stamp' : 'stamps'} to ${next}`,
    maxLevel: 'Top level. You have every stamp.',
    earned: 'Earned',
    pending: 'To earn',
    open: 'Open the Passport',
  },
);
