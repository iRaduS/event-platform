import { normalizeText } from './normalize-text.js';

/** Letters that NFD leaves whole, spelled the simple way. Any other non-ASCII letter is dropped. */
const LATIN: Record<string, string> = {
  ß: 'ss',
  æ: 'ae',
  œ: 'oe',
  ø: 'o',
  ł: 'l',
  đ: 'd',
  ð: 'd',
  þ: 'th',
  ı: 'i',
};
const CYRILLIC = 'абвгдежзиклмнопрстуфхцчшщъыьэюяієґ';
/** Space-separated, one per letter above; `-` marks the silent signs ъ and ь. */
const CYRILLIC_LATIN =
  'a b v g d e zh z i k l m n o p r s t u f h ts ch sh sch - y - e yu ya i ye g';

const TRANSLITERATION = new Map<string, string>([
  ...Object.entries(LATIN),
  ...CYRILLIC_LATIN.split(' ').map((latin, i): [string, string] => [
    CYRILLIC.charAt(i),
    latin === '-' ? '' : latin,
  ]),
]);

/**
 * `Rock pe Plajă!` → `rock-pe-plaja`, `Straße` → `strasse`, `Фестиваль` → `festival`: only
 * `[a-z0-9-]`, as ids and ml tags require. Empty when nothing usable is left.
 */
export function slugify(text: string, maxLength = 40): string {
  const ascii = Array.from(normalizeText(text), (char) =>
    /[a-z0-9 ]/.test(char) ? char : (TRANSLITERATION.get(char) ?? ''),
  ).join('');
  return ascii.trim().replace(/ +/g, '-').slice(0, maxLength).replace(/-+$/, '');
}
