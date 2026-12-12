import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Locale } from '@cocktailapp/shared';
import { describe, expect, it } from 'vitest';
import { LanguageService } from '../language.service';
import { PwaService } from '../pwa.service';
import { InstallPrompt } from './install-prompt';

/** The sheet with a stubbed PwaService: a native prompt (Chromium) or the manual steps (iOS). */
function render(locale: Locale, canInstall: boolean) {
  TestBed.configureTestingModule({
    providers: [
      {
        provide: PwaService,
        useValue: {
          showInstall: signal(true),
          canInstall: signal(canInstall),
          install: async () => true,
          dismiss: () => undefined,
        },
      },
    ],
  });
  TestBed.inject(LanguageService).set(locale);
  const fixture = TestBed.createComponent(InstallPrompt);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const text = (sel: string) => [...el.querySelectorAll(sel)].map((n) => n.textContent?.replace(/\s+/g, ' ').trim());
  return { el, text };
}

describe('InstallPrompt', () => {
  it('speaks Dutch in Dutch', () => {
    const { el, text } = render('nl', true);
    expect(text('h2')).toEqual(['Installeer Barkaart']);
    expect(text('.btn')).toEqual(['get_app Installeren', 'Niet nu']);
    expect(el.querySelector('.close')?.getAttribute('aria-label')).toBe('Sluiten');
  });

  it('speaks English in English, buttons and close label included', () => {
    const { el, text } = render('en', true);
    expect(text('h2')).toEqual(['Install Barkaart']);
    expect(text('.sub')).toEqual(['Put Barkaart on your home screen: quick to open and works offline.']);
    expect(text('.btn')).toEqual(['get_app Install', 'Not now']);
    expect(el.querySelector('.close')?.getAttribute('aria-label')).toBe('Close');
  });

  it('lists the iOS steps with the button names iOS uses, in either language', () => {
    expect(render('en', false).text('.steps li')).toEqual([
      'Tap Share at the bottom of your screen.',
      'Choose Add to Home Screen.',
      'Tap Add. Done.',
    ]);
    TestBed.resetTestingModule();
    const nl = render('nl', false);
    expect(nl.text('.steps li')).toEqual([
      'Tik op Delen onderin je scherm.',
      'Kies Zet op beginscherm.',
      'Tik op Voeg toe. Klaar.',
    ]);
    expect(nl.text('.steps strong')).toEqual(['Delen', 'Zet op beginscherm', 'Voeg toe']);
    expect(nl.text('.btn')).toEqual(['Begrepen']);
  });
});
