import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Cocktail, Ingredient, Locale } from '@cocktailapp/shared';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { AnalyticsService } from '../../core/analytics.service';
import { CabinetService } from '../../core/cabinet.service';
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

/** Three required lines, so a bar can miss one, two or none of them. */
const GIN_SOUR = {
  id: 'gin-sour',
  name: 'Gin Sour',
  method: 'shaken',
  servings: 1,
  ingredients: [
    { ingredientId: 'gin', name: 'Gin', amount: 5, unit: 'cl' },
    { ingredientId: 'lemon-juice', name: 'Lemon Juice', amount: 2.5, unit: 'cl' },
    { ingredientId: 'simple-syrup', name: 'Simple Syrup', amount: 1.5, unit: 'cl' },
  ],
} as unknown as Cocktail;

describe('CocktailDetail adding what is missing', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: CocktailService,
          useValue: { getAll: () => of([GIN_SOUR]), getOne: () => of(GIN_SOUR) },
        },
        { provide: IngredientService, useValue: { getAll: () => of([]) } },
        { provide: AnalyticsService, useValue: { track: () => undefined } },
      ],
    });
  });

  function render(own: string[]) {
    const cabinet = TestBed.inject(CabinetService);
    cabinet.setAll(own);
    TestBed.inject(LanguageService).set('nl');
    const fixture = TestBed.createComponent(CocktailDetail);
    fixture.componentRef.setInput('id', 'gin-sour');
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      cabinet,
      bannerButtons: () => root.querySelectorAll('.banner button'),
      lineButtons: () => root.querySelectorAll('.line .add-line'),
    };
  }

  it('shows no banner when everything is in: the check beside every line says so', () => {
    const { fixture } = render(['gin', 'lemon-juice', 'simple-syrup']);
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.banner')).toBeNull();
    expect(root.querySelectorAll('.line .in-kast').length).toBe(3);
  });

  it('offers one missing ingredient once: on its own line, not again in the banner', () => {
    const { bannerButtons, lineButtons, cabinet, fixture } = render(['gin', 'lemon-juice']);
    expect(bannerButtons().length).toBe(0);
    expect(lineButtons().length).toBe(1);

    (lineButtons()[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(cabinet.has('simple-syrup')).toBe(true);
    expect(lineButtons().length).toBe(0);
  });

  it('keeps the banner button for two or more, where it adds them all at once', () => {
    const { bannerButtons, lineButtons, cabinet, fixture } = render(['gin']);
    expect(bannerButtons().length).toBe(1);
    expect(lineButtons().length).toBe(2);

    (bannerButtons()[0] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(cabinet.has('lemon-juice')).toBe(true);
    expect(cabinet.has('simple-syrup')).toBe(true);
    expect(bannerButtons().length).toBe(0);
  });
});

describe('CocktailDetail garnish note', () => {
  const base = {
    id: 'drink',
    name: 'Drink',
    servings: 1,
    ingredients: [{ ingredientId: 'gin', name: 'Gin', amount: 5, unit: 'cl' }],
  };

  /** The note under the method, or null when there is none. */
  function note(c: Cocktail): string | null {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CocktailService, useValue: { getAll: () => of([c]), getOne: () => of(c) } },
        { provide: IngredientService, useValue: { getAll: () => of([]) } },
        { provide: AnalyticsService, useValue: { track: () => undefined } },
      ],
    });
    TestBed.inject(LanguageService).set('en');
    const fixture = TestBed.createComponent(CocktailDetail);
    fixture.componentRef.setInput('id', c.id);
    fixture.detectChanges();
    return (fixture.nativeElement as HTMLElement).querySelector('.garnish')?.textContent?.trim() ?? null;
  }

  it('sits under the method when the method only says to garnish', () => {
    const c = { ...base, garnish: 'Cherry and a lemon slice', instructions: ['Shake.', 'Strain and garnish.'] };
    expect(note(c as unknown as Cocktail)).toContain('Cherry and a lemon slice');
  });

  it('is left out when the method already names it', () => {
    const c = { ...base, garnish: 'Pineapple wedge', instructions: ['Blend.', 'Garnish with a pineapple wedge.'] };
    expect(note(c as unknown as Cocktail)).toBeNull();
  });

  it('is left out when the recipe lists its garnish as lines', () => {
    const c = {
      ...base,
      garnish: 'Lemon twist',
      instructions: ['Stir.'],
      ingredients: [...base.ingredients, { ingredientId: 'lemon', name: 'Lemon', unit: 'piece', role: 'garnish' }],
    };
    expect(note(c as unknown as Cocktail)).toBeNull();
  });
});
