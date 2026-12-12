import { Component, input } from '@angular/core';
import { IngredientGlyph } from '../ingredient-glyph/ingredient-glyph';

/**
 * The toggle chip for "I have this": the ingredient's glyph and its name, ticked or not. One
 * component, so the wizard and the ingredients page under Mijn bar cannot drift apart.
 *
 * Used on a button, which stays the host so its click handler is the page's own:
 * `<button appIngredientChip [ingId]="i.id" [cat]="i.category" [on]="has(i.id)" (click)="…">`.
 * It is drawn 38px tall; the shared `.hit` box makes it 44px to a thumb, so a row of these needs
 * at least 6px between lines.
 */
@Component({
  selector: 'button[appIngredientChip]',
  imports: [IngredientGlyph],
  template: `
    <span class="glyph"><app-ingredient-glyph [ingId]="ingId()" [cat]="cat()" /></span>
    <ng-content />
  `,
  host: {
    type: 'button',
    class: 'ingredient-chip hit',
    '[class.on]': 'on()',
    '[attr.aria-pressed]': 'on()',
  },
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 16px 6px 7px;
      border-radius: var(--radius-pill);
      border: 1.6px solid var(--hairline);
      background: var(--surface);
      color: var(--muted);
      font: 600 0.844rem var(--font-body);
      line-height: 1;
      cursor: pointer;
      transition:
        transform 0.15s ease,
        box-shadow 0.15s ease,
        border-color 0.15s ease,
        color 0.15s ease;
    }
    :host(:hover) {
      transform: translateY(-2px);
      box-shadow: 0 8px 16px -12px rgba(36, 30, 23, 0.5);
    }
    :host(.on) {
      background: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
    }
    .glyph {
      width: 23px;
      height: 23px;
      flex: none;
      display: block;
    }
  `,
})
export class IngredientChip {
  readonly ingId = input.required<string>();
  readonly cat = input<string | undefined>(undefined);
  /** Ticked: the ingredient is in the bar (or in the wizard's selection). */
  readonly on = input(false);
}
