import type { WeatherAlertKind } from '@eps/contracts';
import { defineMessages } from '@/features/i18n/define-messages';

type AlertTitles = Record<WeatherAlertKind, string>;

export const weatherMessages = defineMessages(
  {
    kind: { typical: 'tipic pentru perioadă', forecast: 'prognoză' },
    title: 'Plan după vreme',
    note: {
      typical:
        'Media acestor zile din anii trecuți, nu o prognoză. Prognoza apare cu 16 zile înainte.',
      forecast: 'Prognoza pentru zilele festivalului, actualizată la fiecare 30 de minute.',
    },
    unavailable: 'Vremea nu e disponibilă acum. Planul revine când avem date.',
    loading: 'Se încarcă vremea',
    days: 'Alege ziua',
    uv: 'Indice UV',
    uvLevel: (uv: number): string =>
      uv >= 8 ? 'foarte ridicat' : uv >= 6 ? 'ridicat' : uv >= 3 ? 'moderat' : 'scăzut',
    feels: 'Temperatura resimțită',
    feelsLine: (t: number) => `se simte ca ${t}°`,
    wind: 'Vânt',
    sea: 'Temperatura mării',
    rain: (p: number) => `șanse de ploaie ${p}%`,
    night: (t: number) => `noaptea ${t}°`,
    arrival: (time: string) => `Sosire recomandată: ${time}`,
    bring: 'Ce iei cu tine',
    packed: (n: number, total: number) => `${n} din ${total} în bagaj`,
    alerts: 'Alerte',
    alertTitles: {
      uv: 'UV ridicat',
      heat: 'Caniculă',
      wind: 'Vânt puternic',
      cold_night: 'Noapte răcoroasă',
      sea: 'Marea e bună de baie',
    } satisfies AlertTitles,
    alertDay: (day: string) => `pe ${day}`,
    seePlan: 'Vezi planul',
  },
  {
    kind: { typical: 'typical for the season', forecast: 'forecast' },
    title: 'Weather plan',
    note: {
      typical:
        'The average for these days in past years, not a forecast. The forecast shows up 16 days before.',
      forecast: 'The forecast for the festival days, refreshed every 30 minutes.',
    },
    unavailable: "The weather isn't available right now. The plan comes back when we have data.",
    loading: 'Loading the weather',
    days: 'Pick the day',
    uv: 'UV index',
    uvLevel: (uv: number): string =>
      uv >= 8 ? 'very high' : uv >= 6 ? 'high' : uv >= 3 ? 'moderate' : 'low',
    feels: 'Feels like',
    feelsLine: (t: number) => `feels like ${t}°`,
    wind: 'Wind',
    sea: 'Sea temperature',
    rain: (p: number) => `${p}% chance of rain`,
    night: (t: number) => `${t}° at night`,
    arrival: (time: string) => `Best time to arrive: ${time}`,
    bring: 'What to bring',
    packed: (n: number, total: number) => `${n} of ${total} packed`,
    alerts: 'Alerts',
    alertTitles: {
      uv: 'High UV',
      heat: 'Heat',
      wind: 'Strong wind',
      cold_night: 'Cool night',
      sea: 'Good for a swim',
    } satisfies AlertTitles,
    alertDay: (day: string) => `on ${day}`,
    seePlan: 'See the plan',
  },
);
