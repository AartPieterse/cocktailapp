import { describe, expect, it } from 'vitest';
import { LOCALES, LOCALE_NAMES, LOCALE_SHORT, type Locale, UI_STRINGS } from './i18n';

/** Sample arguments for the interpolated strings; a call that does not fit its function is skipped. */
const SAMPLE_ARGS: unknown[][] = [[2, 5], ['Gin', 'Rum'], [['Gin', 'Rum', 'Wodka']], [19]];

/** Every string in a table, as `[path, text]`, with each function called on the sample arguments. */
function strings(value: unknown, path = ''): Array<[string, string]> {
  if (typeof value === 'string') return [[path, value]];
  if (typeof value === 'function') {
    return SAMPLE_ARGS.flatMap((args) => {
      try {
        const out: unknown = value(...args);
        return typeof out === 'string' ? [[path, out] as [string, string]] : [];
      } catch {
        return [];
      }
    });
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  }
  return [];
}

const other = (l: Locale): Locale => (l === 'nl' ? 'en' : 'nl');

// Characters the house style keeps out of UI copy. Built from code points, so this file holds none.
const cp = (...codes: number[]): string => String.fromCodePoint(...codes);
const EM_DASH = cp(0x2014);
const CHECK_MARK = new RegExp(`[${cp(0x2713, 0x2714, 0x2705)}]`);
/** A label that brings its own arrow: a guillemet, an arrow or "<" first, or one of those last. */
const OWN_ARROW = new RegExp(`^[${cp(0x2039, 0x2190)}<]|[${cp(0x203a, 0x2192)}>]$`);

describe.each(LOCALES)('UI strings (%s)', (locale) => {
  const t = UI_STRINGS[locale];

  it('names the language toggle starting with the code it shows (label in name)', () => {
    const target = other(locale);
    const name = t.nav.toggleLanguage(LOCALE_SHORT[target], LOCALE_NAMES[target]);
    expect(name.startsWith(LOCALE_SHORT[target])).toBe(true);
    expect(name).toContain(LOCALE_NAMES[target]);
  });

  it('uses no em dash anywhere', () => {
    const offenders = strings(t).filter(([, s]) => s.includes(EM_DASH));
    expect(offenders).toEqual([]);
  });

  it('draws no status mark as text (the UI draws an icon)', () => {
    const offenders = strings(t).filter(([, s]) => CHECK_MARK.test(s));
    expect(offenders).toEqual([]);
  });

  it('gives back links a plain destination name; the back-link component draws the chevron', () => {
    const labels = [
      t.detail.back,
      t.bar.title,
      t.guestMenu.backToBar,
      t.guestMenu.backToMenu,
      t.family.allFamilies,
      t.nav.technique,
      t.technique.allLessons,
      t.form.backToCocktails,
    ];
    for (const label of labels) expect(label).not.toMatch(OWN_ARROW);
  });

  it('has the update prompt copy', () => {
    expect(t.update.title).toBeTruthy();
    expect(t.update.body).toBeTruthy();
    expect(t.update.action).toBeTruthy();
    expect(t.update.busy).toBeTruthy();
  });
});
