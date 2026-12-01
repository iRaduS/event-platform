import { defineMessages } from '@/features/i18n/define-messages';

export const catalogMessages = defineMessages(
  {
    festival: (days: number) => `Festival · ${days} zile`,
    experience: 'Experiență',
    logo: (brand: string) => `LOGO ${brand}`,
    photo: (name: string) => `FOTO · ${name}`,
    demo: 'demo',
  },
  {
    festival: (days: number) => `Festival · ${days} days`,
    experience: 'Experience',
    logo: (brand: string) => `LOGO ${brand}`,
    photo: (name: string) => `PHOTO · ${name}`,
    demo: 'demo',
  },
);
