import type { Locale } from './i18n';
import { MeasureUnit } from './measure-unit';

/**
 * The volume units the app can convert between for display. A recipe stores its authored unit
 * (usually `ml` or `cl`); the detail screen re-expresses volume amounts in the user's preferred
 * unit. Non-volume units (`part`, `dash`, `piece`, …) are never converted.
 */
export type VolumeUnit = 'ml' | 'cl' | 'oz';

export const VOLUME_UNITS: readonly VolumeUnit[] = ['ml', 'cl', 'oz'];

/**
 * Millilitres per unit. `oz` uses the bartending standard of 30 ml (not the 29.5735 ml US fluid
 * ounce) — recipes are written to the round 30 ml jigger, so this keeps whole-ounce pours clean.
 */
const ML_PER_UNIT: Record<VolumeUnit, number> = { ml: 1, cl: 10, oz: 30 };

export function isVolumeUnit(unit: MeasureUnit): unit is VolumeUnit {
  return unit === 'ml' || unit === 'cl' || unit === 'oz';
}

/** A (possibly converted) amount together with the unit it is now expressed in. */
export interface ConvertedMeasure {
  amount: number;
  unit: MeasureUnit;
}

/**
 * Re-express `amount` (given in `unit`) in the `target` volume unit. Only volume units are
 * converted; a non-volume `unit` is returned untouched so a "2 dash" line never becomes "2 oz".
 */
export function convertMeasure(
  amount: number,
  unit: MeasureUnit,
  target: VolumeUnit,
): ConvertedMeasure {
  if (!isVolumeUnit(unit)) return { amount, unit };
  const ml = amount * ML_PER_UNIT[unit];
  return { amount: ml / ML_PER_UNIT[target], unit: target };
}

/** The decimal separator each display language writes amounts with. */
const DECIMAL_SEPARATOR: Record<Locale, string> = { nl: ',', en: '.' };

/**
 * An amount as the recipe shows it: at most two decimals, no trailing zeros, no thousands
 * separator, and the decimal separator of the display language ("0,5" in Dutch, "0.5" in English).
 */
export function formatAmount(amount: number, locale: Locale): string {
  return String(Number(amount.toFixed(2))).replace('.', DECIMAL_SEPARATOR[locale]);
}

/** {@link formatAmount} for a line that may give a range ("1–2"); `amountMax` absent means one amount. */
export function formatAmountRange(amount: number, amountMax: number | undefined, locale: Locale): string {
  const low = formatAmount(amount, locale);
  return amountMax === undefined ? low : `${low}–${formatAmount(amountMax, locale)}`;
}
