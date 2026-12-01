import { defineMessages } from '@/features/i18n/define-messages';
import { DEMO_RON_PER_EUR } from './ron';

export const moneyMessages = defineMessages(
  {
    from: (price: string) => `de la ${price}`,
    perPerson: 'total / persoană, taxe incluse',
    demoRate: `curs demo: 1 EUR = ${DEMO_RON_PER_EUR} RON`,
    demoPrice: 'preț demo',
  },
  {
    from: (price: string) => `from ${price}`,
    perPerson: 'total per person, fees included',
    demoRate: `demo rate: 1 EUR = ${DEMO_RON_PER_EUR} RON`,
    demoPrice: 'demo price',
  },
);
