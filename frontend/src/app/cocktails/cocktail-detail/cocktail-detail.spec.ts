import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Cocktail, Ingredient, Locale } from '@cocktailapp/shared';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { AnalyticsService } from '../../core/analytics.service';
import { LanguageService } from '../../core/language.service';
import { UnitPreferenceService } from '../../core/unit-preference.service';
import { CocktailService } from '../../services/cocktail.service';
import { IngredientService } from '../../services/ingredient.service';
import { CocktailDetail } from './cocktail-detail';

const ING = [
  { id: 'vodka', name: 'Vodka', category: 'spirit', abv: 40 },
  { id: 'orange', name: 'Orange', category: 'fruit', abv: 0 },
] as unknown as Ingredient[];

/** A volume line with a decimal in cl, and a garnish line with a fraction of a slice. */
const SCREWDRIVER = {
  id: 'screwdriver',
  name: 'Screwdriver',
  glass: 'highball',
  method: 'built',
  servings: 1,
  ingredients: [
    { ingredientId: 'vodka', name: 'Vodka', amount: 4.5, unit: 'cl' },
    { ingredientId: 'orange', name: 'Orange', amount: 0.5, unit: 'slice', role: 'garnish' },
  ],
} as unknown as Cocktail;

function render(locale: Locale) {
  TestBed.inject(LanguageService).set(locale);
  TestBed.inject(UnitPreferenceService).set('cl');
  const fixture = TestBed.createComponent(CocktailDetail);
  fixture.componentRef.setInput('id', 'screwdriver');
  fixture.detectChanges();
  const amounts = () =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll('.line .meas')].map((m) =>
      m.textContent?.replace(/\s+/g, ' ').trim(),
    );
  return { fixture, amounts };
}

describe('CocktailDetail amounts', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CocktailService,
          useValue: { getAll: () => of([SCREWDRIVER]), getOne: () => of(SCREWDRIVER) },
        },
        { provide: IngredientService, useValue: { getAll: () => of(ING) } },
        { provide: AnalyticsService, useValue: { track: () => undefined } },
      ],
    });
  });

  // The print view prints these same lines, so this covers paper as well as the screen.
  it('writes amounts with a decimal comma in Dutch', () => {
    const { amounts } = render('nl');
    expect(amounts()[0]).toMatch(/^4,5 /);
    expect(amounts()[1]).toMatch(/^0,5 /);
  });

  it('writes amounts with a decimal point in English', () => {
    const { amounts } = render('en');
    expect(amounts()[0]).toMatch(/^4\.5 /);
    expect(amounts()[1]).toMatch(/^0\.5 /);
  });

  it('follows a language switch on an open recipe, also after scaling the servings', () => {
    const { fixture, amounts } = render('nl');
    fixture.componentInstance.stepServings(2);
    fixture.detectChanges();
    expect(amounts()[1]).toMatch(/^1,5 /);

    TestBed.inject(LanguageService).set('en');
    fixture.detectChanges();
    expect(amounts()[0]).toMatch(/^13\.5 /);
    expect(amounts()[1]).toMatch(/^1\.5 /);
  });
});
