import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import type { Cocktail, CocktailVariation } from '@cocktailapp/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { FavoritesService } from '../../core/favorites.service';
import { LanguageService } from '../../core/language.service';
import { CocktailCard } from './cocktail-card';

const GIMLET = {
  id: 'gimlet',
  name: 'Gimlet',
  glass: 'coupe',
  method: 'shaken',
  ingredients: [{ ingredientId: 'gin', name: 'Gin', amount: 60, unit: 'ml' }],
} as unknown as Cocktail;

function render(variation: CocktailVariation | null = null) {
  const fixture = TestBed.createComponent(CocktailCard);
  fixture.componentRef.setInput('cocktail', GIMLET);
  fixture.componentRef.setInput('variation', variation);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

describe('CocktailCard', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    TestBed.inject(LanguageService).set('nl');
    TestBed.inject(FavoritesService).setAll([]);
  });

  it('opens the recipe through one link, with no control nested inside it', () => {
    const { el } = render();
    const links = el.querySelectorAll('a');
    expect(links).toHaveLength(1);
    expect(links[0].getAttribute('href')).toBe('/cocktails/gimlet');
    expect(links[0].textContent?.trim()).toBe('Gimlet');
    expect(el.querySelector('a button, a a, button a')).toBeNull();
  });

  it('puts the favourite button beside the link, named for what a tap does', () => {
    const { fixture, el } = render();
    const fav = el.querySelector('button.fav') as HTMLButtonElement;
    expect(fav.closest('a')).toBeNull();
    expect(fav.getAttribute('aria-label')).toBe('Voeg toe aan favorieten');
    expect(fav.getAttribute('aria-pressed')).toBe('false');
    expect(fav.classList).toContain('hit');

    const router = TestBed.inject(Router);
    fav.click();
    fixture.detectChanges();
    expect(TestBed.inject(FavoritesService).has('gimlet')).toBe(true);
    expect(fav.getAttribute('aria-label')).toBe('Verwijder uit favorieten');
    expect(fav.getAttribute('aria-pressed')).toBe('true');
    // The tap stays on the button: no navigation to the recipe.
    expect(router.url).toBe('/');
  });

  it('has no favourite button for a variation, which has no id of its own', () => {
    const { el } = render({ key: 'gimlet-vodka', name: 'Vodka Gimlet' } as CocktailVariation);
    expect(el.querySelector('button.fav')).toBeNull();
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/cocktails/gimlet?variation=gimlet-vodka');
  });
});
