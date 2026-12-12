import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Locale } from '@cocktailapp/shared';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';
import { AuthService } from '../core/auth/auth.service';
import { LanguageService } from '../core/language.service';
import { Account } from './account';

function render(locale: Locale, email: string | null = null) {
  const user = signal(email ? { email } : null);
  TestBed.configureTestingModule({
    providers: [
      {
        provide: AuthService,
        useValue: {
          user,
          isAuthenticated: computed(() => user() !== null),
          login: () => of({}),
          register: () => of({}),
          logout: () => undefined,
          deleteAccount: () => of(undefined),
        },
      },
    ],
  });
  TestBed.inject(LanguageService).set(locale);
  const fixture = TestBed.createComponent(Account);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const text = (sel: string) => [...el.querySelectorAll(sel)].map((n) => n.textContent?.replace(/\s+/g, ' ').trim());
  return { fixture, el, text };
}

describe('Account', () => {
  it('signs in in English when the app is in English', () => {
    const { fixture, el, text } = render('en');
    expect(text('h1')).toEqual(['Log in']);
    expect(text('mat-label')).toEqual(['Email address', 'Password']);
    expect(text('.submit')).toEqual(['Log in']);

    (el.querySelector('.switch') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(text('h1')).toEqual(['Create account']);
    expect(text('.switch')).toEqual(['Already have an account? Log in']);
  });

  it('keeps its Dutch copy in Dutch, and calls the stock "bar"', () => {
    const { text } = render('nl');
    expect(text('h1')).toEqual(['Inloggen']);
    expect(text('.muted')[0]).toContain('Sla je bar en favorieten op');
    expect(text('.switch')).toEqual(['Nog geen account? Maak er een aan']);
  });

  it('shows the signed-in state in the display language', () => {
    const { text } = render('en', 'ann@example.com');
    expect(text('h1')).toEqual(['Logged in']);
    expect(text('.actions button')).toEqual(['Log out', 'Delete account']);
  });
});
