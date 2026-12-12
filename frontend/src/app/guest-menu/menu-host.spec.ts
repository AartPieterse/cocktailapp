import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { Cocktail } from '@cocktailapp/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageService } from '../core/language.service';
import { MakeableStore } from '../core/makeable.store';
import { MenuHost } from './menu-host';

const drink = (id: string, name: string, family: string) =>
  ({ id, name, family, glass: 'coupe', method: 'shaken', ingredients: [] }) as unknown as Cocktail;

const MAKEABLE = [
  { cocktail: drink('gimlet', 'Gimlet', 'sour'), missingCount: 0 },
  { cocktail: drink('daiquiri', 'Daiquiri', 'sour'), missingCount: 0 },
  { cocktail: drink('martini', 'Martini', 'spirit-forward'), missingCount: 0 },
];

function render() {
  TestBed.inject(LanguageService).set('nl');
  const fixture = TestBed.createComponent(MenuHost);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    root,
    count: () => root.querySelector('.pick-bar .tally') as HTMLElement,
    boxes: () => [...root.querySelectorAll<HTMLInputElement>('.row input[type="checkbox"]')],
    toggleAll: () => root.querySelector('.pick-bar button') as HTMLButtonElement,
  };
}

describe('MenuHost count bar', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: MakeableStore, useValue: { loading: signal(false), makeable: signal(MAKEABLE) } },
      ],
    });
  });

  it('says how many of the drinks are on the menu, as a polite status', () => {
    const { count } = render();
    expect(count().textContent?.trim()).toBe('3 van 3 op de kaart');
    expect(count().getAttribute('role')).toBe('status');
    expect(count().getAttribute('aria-live')).toBe('polite');
  });

  it('follows every tick, and the tick-all toggle beside it', () => {
    const { fixture, count, boxes, toggleAll } = render();
    boxes()[0].click();
    fixture.detectChanges();
    expect(count().textContent?.trim()).toBe('2 van 3 op de kaart');

    toggleAll().click();
    fixture.detectChanges();
    expect(count().textContent?.trim()).toBe('3 van 3 op de kaart');
    toggleAll().click();
    fixture.detectChanges();
    expect(count().textContent?.trim()).toBe('0 van 3 op de kaart');
  });

  it('comes after the list, so it can stay in view over all of it', () => {
    const { root } = render();
    const bar = root.querySelector('.pick-bar')!;
    const lastRow = [...root.querySelectorAll('.row')].at(-1)!;
    expect(bar.parentElement?.classList).toContain('pick');
    expect(lastRow.compareDocumentPosition(bar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('speaks English too', () => {
    const { fixture, count } = render();
    TestBed.inject(LanguageService).set('en');
    fixture.detectChanges();
    expect(count().textContent?.trim()).toBe('3 of 3 on the menu');
  });
});
