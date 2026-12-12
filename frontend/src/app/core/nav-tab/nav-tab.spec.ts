import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { NavTab, TECHNIQUE_TAB_ALSO } from './nav-tab';

@Component({ template: '' })
class Blank {}

@Component({
  imports: [RouterLink, NavTab],
  template: `
    <a routerLink="/cocktails" appNavTab>Cocktails</a>
    <a routerLink="/techniek" appNavTab [alsoActiveOn]="techniqueAlso">Techniek</a>
    <a routerLink="/bar" appNavTab>Mijn bar</a>
  `,
})
class Host {
  readonly techniqueAlso = TECHNIQUE_TAB_ALSO;
}

const blank = (path: string) => ({ path, component: Blank });

describe('NavTab', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          blank('cocktails'),
          blank('cocktails/:id'),
          blank('techniek'),
          blank('techniek/:id'),
          blank('families'),
          blank('families/:family'),
          blank('bar'),
          blank('bar/wizard/:step'),
        ]),
      ],
    });
  });

  /** The tabs that are lit after navigating to `url`, by their text, with their aria-current. */
  async function litAt(url: string) {
    const fixture = TestBed.createComponent(Host);
    await TestBed.inject(Router).navigateByUrl(url);
    fixture.detectChanges();
    await fixture.whenStable();
    const links = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')];
    return links
      .filter((a) => a.classList.contains('active'))
      .map((a) => `${a.textContent?.trim()}:${a.getAttribute('aria-current')}`);
  }

  it('lights its own route and everything under it, with aria-current', async () => {
    expect(await litAt('/cocktails')).toEqual(['Cocktails:page']);
    expect(await litAt('/cocktails/negroni')).toEqual(['Cocktails:page']);
    expect(await litAt('/techniek/shaken')).toEqual(['Techniek:page']);
    expect(await litAt('/bar/wizard/2')).toEqual(['Mijn bar:page']);
  });

  it('keeps Techniek lit on the families, which are found from its page', async () => {
    expect(await litAt('/families')).toEqual(['Techniek:page']);
    expect(await litAt('/families/sour')).toEqual(['Techniek:page']);
  });

  it('leaves an unlit tab without aria-current', async () => {
    const fixture = TestBed.createComponent(Host);
    await TestBed.inject(Router).navigateByUrl('/cocktails');
    fixture.detectChanges();
    await fixture.whenStable();
    const techniek = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')][1];
    expect(techniek.classList).not.toContain('active');
    expect(techniek.hasAttribute('aria-current')).toBe(false);
  });
});
