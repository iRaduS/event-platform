import { defineMessages } from '@/features/i18n/define-messages';

export const universeMessages = defineMessages(
  {
    eyebrow: 'Universul tău',
    title: (name: string) => `Ai aterizat lângă ${name}`,
    basis: (answers: number, likes: number) =>
      likes > 0
        ? `Pe baza a ${answers} răspunsuri și ${likes} ${likes === 1 ? 'clip apreciat' : 'clipuri apreciate'}.`
        : `Pe baza a ${answers} răspunsuri.`,
    noQuiz: 'N-ai răspuns la quiz, așa că începem cu cele mai populare.',
    totals: 'Prețurile sunt totale, cu taxe incluse.',
    why: (name: string) => `De ce ${name}?`,
    topMatch: 'Top potrivire',
    see: (name: string) => `Vezi ${name}`,
    seeShort: 'Vezi',
    notForMe: 'Nu e pentru mine',
    more: 'Mai ai trei potriviri',
    loading: 'Se încarcă potrivirile…',
    error: 'Potrivirile nu s-au încărcat. Verifică conexiunea și încearcă din nou.',
    emptyTitle: 'Nicio potrivire deocamdată',
    emptyBody: 'Răspunde din nou la quiz sau apreciază câteva clipuri și îți căutăm altele.',
    retake: 'Refă quiz-ul',
  },
  {
    eyebrow: 'Your universe',
    title: (name: string) => `You landed near ${name}`,
    basis: (answers: number, likes: number) =>
      likes > 0
        ? `Based on ${answers} answers and ${likes} liked ${likes === 1 ? 'clip' : 'clips'}.`
        : `Based on ${answers} answers.`,
    noQuiz: 'You skipped the quiz, so we start with the most popular.',
    totals: 'Prices are totals, fees included.',
    why: (name: string) => `Why ${name}?`,
    topMatch: 'Top match',
    see: (name: string) => `See ${name}`,
    seeShort: 'See',
    notForMe: 'Not for me',
    more: 'Three more matches',
    loading: 'Loading your matches…',
    error: "Your matches didn't load. Check your connection and try again.",
    emptyTitle: 'No matches yet',
    emptyBody: 'Take the quiz again or like a few clips and we will look for others.',
    retake: 'Retake the quiz',
  },
);
