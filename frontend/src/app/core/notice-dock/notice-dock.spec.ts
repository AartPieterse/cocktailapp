import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageService } from '../language.service';
import { SwUpdateService } from '../sw-update.service';
import { ToastService } from '../toast.service';
import { DockClearance } from './dock-clearance';
import { NoticeDock } from './notice-dock';

function render() {
  const fixture = TestBed.createComponent(NoticeDock);
  fixture.detectChanges();
  return { fixture, dock: fixture.nativeElement as HTMLElement };
}

describe('NoticeDock', () => {
  afterEach(() => {
    TestBed.inject(ToastService).dismiss();
    TestBed.inject(DockClearance).rise.set(0);
  });

  it('stacks a toast above the update prompt instead of on top of it', () => {
    TestBed.inject(ToastService).info('Limoensap staat nu in je bar');
    TestBed.inject(SwUpdateService).available.set(true);
    const { fixture, dock } = render();
    fixture.detectChanges();

    const toast = dock.querySelector('.toast');
    const update = dock.querySelector('.bar');
    expect(toast).not.toBeNull();
    expect(update).not.toBeNull();
    // Both in the one fixed dock, toast first: the column puts it above the prompt.
    expect(toast!.compareDocumentPosition(update!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    // Only the dock is pinned to the screen; the two notices are laid out inside it, so they
    // cannot land on the same spot.
    expect(getComputedStyle(dock).position).toBe('fixed');
    expect(getComputedStyle(dock).flexDirection).toBe('column');
    for (const el of dock.querySelectorAll('app-toast, app-update-prompt, .wrap')) {
      expect(getComputedStyle(el).position).not.toBe('fixed');
    }
  });

  it('takes no room for a notice that is not showing', () => {
    TestBed.inject(SwUpdateService).available.set(true);
    const { dock } = render();
    expect(dock.querySelector('.toast')).toBeNull();
    // display: contents, so the empty toast leaves no flex item and no gap above the prompt.
    expect(getComputedStyle(dock.querySelector('app-toast')!).display).toBe('contents');
    expect(getComputedStyle(dock.querySelector('app-update-prompt')!).display).toBe('contents');
  });

  it('is told how far up the bottom row of a page reaches, so it can park above it', () => {
    const { fixture, dock } = render();
    expect(dock.style.getPropertyValue('--dock-rise')).toBe('0px');

    TestBed.inject(DockClearance).rise.set(167);
    fixture.detectChanges();
    expect(dock.style.getPropertyValue('--dock-rise')).toBe('167px');
  });

  it('speaks the UI language in the update prompt', () => {
    TestBed.inject(SwUpdateService).available.set(true);
    const lang = TestBed.inject(LanguageService);
    for (const locale of ['nl', 'en'] as const) {
      lang.set(locale);
      const { fixture, dock } = render();
      fixture.detectChanges();
      const t = lang.t().update;
      expect(dock.querySelector('.bar .title')?.textContent?.trim()).toBe(t.title);
      expect(dock.querySelector('.bar .sub')?.textContent?.trim()).toBe(t.body);
      expect(dock.querySelector('.bar .refresh')?.textContent?.trim()).toBe(
        locale === 'nl' ? 'Vernieuwen' : 'Refresh',
      );
    }
  });
});
