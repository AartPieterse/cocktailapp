import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { CreateCocktailIngredient, Locale } from '@cocktailapp/shared';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageService } from '../../core/language.service';
import { CocktailService } from '../../services/cocktail.service';
import { IngredientService } from '../../services/ingredient.service';
import { CocktailForm } from './cocktail-form';

const LINES: CreateCocktailIngredient[] = [
  { name: 'Vodka', amount: 4.5, unit: 'cl' },
  { name: 'Orange', amount: 0.5, unit: 'slice' },
  { name: 'Mint', amount: 1.5, amountMax: 2.5, unit: 'sprig' },
];

function render(locale: Locale) {
  TestBed.inject(LanguageService).set(locale);
  const fixture = TestBed.createComponent(CocktailForm);
  fixture.componentInstance.addedIngredients.set(LINES);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const amounts = [...el.querySelectorAll('.added .amt')].map((n) => n.textContent?.trim().split(' ')[0]);
  return { form: fixture.componentInstance, amounts };
}

describe('CocktailForm amounts', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: CocktailService, useValue: { getOne: () => of(null) } },
        { provide: IngredientService, useValue: { getAll: () => of([]) } },
      ],
    });
  });

  it('writes amounts as the recipe page does: a decimal comma in Dutch', () => {
    expect(render('nl').amounts).toEqual(['4,5', '0,5', '1,5–2,5']);
  });

  it('and a decimal point in English', () => {
    expect(render('en').amounts).toEqual(['4.5', '0.5', '1.5–2.5']);
  });

  it('writes nothing for a line without an amount ("top up")', () => {
    expect(render('en').form.amountText({ name: 'Soda', unit: 'topup' })).toBe('');
  });
});
