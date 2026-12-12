import { DestroyRef, Directive, ElementRef, Injectable, inject, signal } from '@angular/core';

/**
 * Where a page's own action row at the bottom of the screen (the wizard's "Volgende", the
 * guest-menu count) reaches up to, so the notice dock can stay above it. Without it the dock sits
 * on that row: a toast would hide the button for a few seconds, and the update prompt, which stays
 * until it is tapped, would hide it for good.
 */
@Injectable({ providedIn: 'root' })
export class DockClearance {
  /** How far up from the bottom of the screen the row's top edge is, in px; 0 when out of the way. */
  readonly rise = signal(0);
}

/**
 * The band at the bottom of the screen the dock can fill: its own spot (up to 78px plus the safe
 * area, above the tab bar) with a toast and the update prompt stacked in it (about 140px). A row
 * whose bottom edge is higher than this is clear of the dock wherever the dock is.
 */
const DOCK_BAND = 240;

/**
 * Put on a page's action row at the bottom of the screen, usually `position: sticky; bottom: …`.
 * While the row sits low enough to meet the notice dock (pinned on its line, or in the flow just
 * above the tab bar on a short page), the dock moves up to sit above it, so neither covers the
 * other. Higher up, the dock keeps its own place.
 *
 * Measured, not assumed: it follows the row as the page scrolls, as content above it grows ("toon
 * alles") and as the row itself grows (a longer line in Dutch, a larger font setting).
 */
@Directive({ selector: '[appKeepDockClear]' })
export class KeepDockClear {
  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const clearance = inject(DockClearance);
    const destroyRef = inject(DestroyRef);

    // No ResizeObserver (jsdom in the unit tests): the row is still there, only the dock stays put.
    if (typeof ResizeObserver === 'undefined') return;

    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const low = rect.height > 0 && rect.top < vh && vh - rect.bottom < DOCK_BAND;
      clearance.rise.set(low ? Math.ceil(vh - rect.top) : 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    // The row itself, for its height; its parent (the wizard card, the list), because content
    // growing above the row moves it without a scroll. A page's entrance animation moves it too,
    // with no resize or scroll to show for it, so the end of an animation measures again.
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    if (el.parentElement) observer.observe(el.parentElement);
    const events = ['scroll', 'resize', 'animationend', 'transitionend'] as const;
    for (const type of events) window.addEventListener(type, schedule, { passive: true });

    destroyRef.onDestroy(() => {
      observer.disconnect();
      for (const type of events) window.removeEventListener(type, schedule);
      cancelAnimationFrame(frame);
      clearance.rise.set(0);
    });
  }
}
