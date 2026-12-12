import { describe, expect, it } from 'vitest';
import { convertMeasure, formatAmount, formatAmountRange, isVolumeUnit } from './measure-convert';

describe('convertMeasure', () => {
  it('converts between volume units using the 30 ml ounce', () => {
    expect(convertMeasure(60, 'ml', 'cl')).toEqual({ amount: 6, unit: 'cl' });
    expect(convertMeasure(6, 'cl', 'ml')).toEqual({ amount: 60, unit: 'ml' });
    expect(convertMeasure(30, 'ml', 'oz')).toEqual({ amount: 1, unit: 'oz' });
    expect(convertMeasure(2, 'oz', 'ml')).toEqual({ amount: 60, unit: 'ml' });
    expect(convertMeasure(3, 'cl', 'oz')).toEqual({ amount: 1, unit: 'oz' });
  });

  it('is a no-op when the source equals the target', () => {
    expect(convertMeasure(4.5, 'cl', 'cl')).toEqual({ amount: 4.5, unit: 'cl' });
  });

  it('leaves non-volume units untouched', () => {
    expect(convertMeasure(2, 'dash', 'oz')).toEqual({ amount: 2, unit: 'dash' });
    expect(convertMeasure(1, 'part', 'ml')).toEqual({ amount: 1, unit: 'part' });
    expect(convertMeasure(3, 'piece', 'cl')).toEqual({ amount: 3, unit: 'piece' });
  });
});

describe('isVolumeUnit', () => {
  it('recognises only ml/cl/oz', () => {
    expect(isVolumeUnit('ml')).toBe(true);
    expect(isVolumeUnit('cl')).toBe(true);
    expect(isVolumeUnit('oz')).toBe(true);
    expect(isVolumeUnit('part')).toBe(false);
    expect(isVolumeUnit('dash')).toBe(false);
  });
});

describe('formatAmount', () => {
  it('writes a decimal comma in Dutch and a decimal point in English', () => {
    expect(formatAmount(0.5, 'nl')).toBe('0,5');
    expect(formatAmount(0.5, 'en')).toBe('0.5');
    expect(formatAmount(1.25, 'nl')).toBe('1,25');
    expect(formatAmount(1.25, 'en')).toBe('1.25');
  });

  it('rounds to at most two decimals and drops trailing zeros', () => {
    expect(formatAmount(2 / 3, 'nl')).toBe('0,67');
    expect(formatAmount(2 / 3, 'en')).toBe('0.67');
    expect(formatAmount(60 / 30, 'en')).toBe('2');
    expect(formatAmount(1.5, 'nl')).toBe('1,5');
  });

  it('writes whole amounts the same in both languages, without a thousands separator', () => {
    expect(formatAmount(45, 'nl')).toBe('45');
    expect(formatAmount(45, 'en')).toBe('45');
    expect(formatAmount(1200, 'nl')).toBe('1200');
    expect(formatAmount(1200, 'en')).toBe('1200');
  });
});

describe('formatAmountRange', () => {
  it('formats one amount, or both ends of a range, for the language', () => {
    expect(formatAmountRange(0.5, undefined, 'en')).toBe('0.5');
    expect(formatAmountRange(1.5, 2.5, 'nl')).toBe('1,5–2,5');
    expect(formatAmountRange(1.5, 2.5, 'en')).toBe('1.5–2.5');
  });
});
