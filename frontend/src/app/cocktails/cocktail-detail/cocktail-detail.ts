import { Component, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  type Cocktail,
  type CocktailIngredient,
  type VolumeUnit,
  convertMeasure,
  coverLines,
  DIFFICULTY_LABELS,
  type DrinkFamily,
  DRINK_FAMILY_INTRO,
  DRINK_FAMILY_RATIO,
  formatAmountRange,
  GLASSWARE_LABELS,
  isVolumeUnit,
  type Ingredient,
  MEASURE_LABELS,
  METHOD_LABELS,
  missingLines,
  variationRecipe,
  stockOf,
} from '@cocktailapp/shared';
import { catchError, of, switchMap, tap } from 'rxjs';
import { AnalyticsService } from '../../core/analytics.service';
import { CabinetService } from '../../core/cabinet.service';
import { factForCocktail } from '../../core/facts';
import { LanguageService } from '../../core/language.service';
import { FavoritesService } from '../../core/favorites.service';
import { UnitPreferenceService } from '../../core/unit-preference.service';
import { CocktailService } from '../../services/cocktail.service';
import { IngredientService } from '../../services/ingredient.service';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { GlassArt } from '../../shared/glass-art/glass-art';
import { IngredientGlyph } from '../../shared/ingredient-glyph/ingredient-glyph';
import { glassSpecFor, tintFor } from '../../shared/cocktail-visual';
import { inSentence } from '../../shared/in-sentence';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-cocktail-detail',
  imports: [
    RouterLink,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    GlassArt,
    IngredientGlyph,
  ],
  template: `
    @if (loading()) {
      <div class="wrap">
        <div class="skeleton" style="aspect-ratio:1/1.1;border-radius:28px"></div>
        <div>
          <div class="skeleton" style="width:60%;height:44px;margin-bottom:16px"></div>
          <div class="skeleton" style="width:90%;height:16px"></div>
        </div>
      </div>
    } @else if (cocktail(); as c) {
      <div class="page">
        <div class="topbar">
          <div class="title">
            <h1>{{ c.name }}</h1>
            @if (activeVariation() && base(); as parent) {
              <a class="variation-of hit" [routerLink]="['/cocktails', parent.id]">
                {{ lang.t().common.variationOf(parent.name) }}
              </a>
            }
          </div>
          <div class="actions no-print">
            <!-- A variation has no id of its own to store, so it cannot be a favourite. -->
            @if (!activeVariation()) {
              <button
                class="icon-btn"
                type="button"
                [class.on]="isFav(c)"
                [attr.aria-pressed]="isFav(c)"
                [attr.aria-label]="lang.t().detail.favorite"
                [matTooltip]="isFav(c) ? lang.t().detail.favorite : lang.t().detail.saveFavorite"
                (click)="toggleFav(c)"
              >
                <mat-icon>{{ isFav(c) ? 'favorite' : 'favorite_border' }}</mat-icon>
              </button>
            }
            <button
              class="icon-btn"
              type="button"
              [attr.aria-label]="lang.t().detail.print"
              [matTooltip]="lang.t().detail.print"
              (click)="print()"
            >
              <mat-icon>print</mat-icon>
            </button>
            @if (admin) {
              <a
                class="icon-btn"
                [routerLink]="['/cocktails', c.id, 'edit']"
                [attr.aria-label]="lang.t().detail.edit"
                [matTooltip]="lang.t().detail.edit"
              >
                <mat-icon>edit</mat-icon>
              </a>
              <button
                class="icon-btn"
                type="button"
                [attr.aria-label]="lang.t().common.delete"
                [matTooltip]="lang.t().common.delete"
                (click)="remove(c)"
              >
                <mat-icon>delete_outline</mat-icon>
              </button>
            }
          </div>
        </div>
        <div class="wrap">
          <div class="visual">
            <div class="panel" [style.background]="tint()">
              <div class="glass"><app-glass-art [spec]="spec()" /></div>
            </div>
          </div>

          <div class="detail">
            <div class="intro">
              @if (c.glass || c.method || c.difficulty) {
                <div class="pills">
                  @if (c.glass) { <span class="pill">{{ glassLabel(c) }}</span> }
                  @if (c.method) { <span class="pill">{{ methodLabel(c) }}</span> }
                  @if (c.difficulty) { <span class="pill">{{ diffLabel(c) }}</span> }
                </div>
              }
              @if (c.description) { <p class="lede">{{ c.description }}</p> }
            </div>

            <!-- Nothing when everything is in: the check beside every line already says so. -->
            @if (!makeable()) {
              <!-- One missing: the banner only says which; the button to add it is on its own
                   line below, next to the name and amount, as it is for every missing line. Two
                   or more: the banner also adds them all in one go, which no line can do. -->
              <div class="banner miss" [class.with-action]="missingCount() > 1">
                <span>{{ lang.t().detail.youStillMiss(missingNames()) }}</span>
                @if (missingCount() > 1) {
                  <button class="add-btn" type="button" (click)="addAllMissing()">
                    {{ lang.t().detail.addToBar }}
                  </button>
                }
              </div>
            }

            <div class="sec-label">{{ lang.t().detail.ingredients }}</div>
            <div class="lines">
              <div class="controls no-print">
                <div class="servings" role="group" [attr.aria-label]="lang.t().detail.servings">
                  <button
                    type="button"
                    (click)="stepServings(-1)"
                    [disabled]="servings() <= 1"
                    [attr.aria-label]="lang.t().detail.less"
                  >
                    <mat-icon aria-hidden="true">remove</mat-icon>
                  </button>
                  <span aria-live="polite">{{ lang.t().detail.glasses(servings()) }}</span>
                  <button
                    type="button"
                    (click)="stepServings(1)"
                    [disabled]="servings() >= maxServings"
                    [attr.aria-label]="lang.t().detail.more"
                  >
                    <mat-icon aria-hidden="true">add</mat-icon>
                  </button>
                </div>
                @if (hasVolume()) {
                  <div class="unit-toggle" role="group" [attr.aria-label]="lang.t().form.unit">
                    @for (u of unitOptions; track u) {
                      <button
                        type="button"
                        [class.on]="unit() === u"
                        [attr.aria-pressed]="unit() === u"
                        (click)="setUnit(u)"
                      >
                        {{ u }}
                      </button>
                    }
                  </div>
                }
              </div>
              @for (i of c.ingredients; track i.ingredientId + i.name; let n = $index) {
                @if (i.role !== 'garnish') {
                <div class="line">
                  <span class="glyph"><app-ingredient-glyph [ingId]="i.ingredientId" [cat]="ingCat(i)" /></span>
                  <div class="meas">{{ scaled(i) }} {{ unitLabel(i) }}</div>
                  <div class="iname">
                    {{ i.call ?? i.name }}
                    @if (i.optional) { <em class="opt">{{ lang.t().detail.optional }}</em> }
                    @if (i.note) { <span class="note">· {{ i.note }}</span> }
                    @if (viaText(n); as via) { <span class="via">{{ via }}</span> }
                  </div>
                  @if (covers()[n]) {
                    <!-- aria-hidden="false": MatIcon hides every icon by default, which would hide
                         this one's label too. -->
                    <mat-icon
                      class="in-kast"
                      role="img"
                      aria-hidden="false"
                      [attr.aria-label]="viaText(n) ?? lang.t().detail.inBar"
                      [matTooltip]="viaText(n) ?? lang.t().detail.inBar"
                    >check</mat-icon>
                  } @else if (!i.optional) {
                    <button class="add-line hit no-print" type="button" (click)="add(i)">{{ lang.t().detail.add }}</button>
                  }
                </div>
                }
              }
            </div>

            <!-- Garnish lines never decide whether the drink can be made, so they live apart from the
                 recipe: no amounts (the garnish text above says how), only whether you have them. -->
            @if (garnishLines().length) {
              <div class="sec-label">
                {{ lang.t().detail.garnishPrefix }}
                <span class="sec-note">· {{ lang.t().detail.garnishNote }}</span>
              </div>
              <div class="lines">
                @for (i of c.ingredients; track i.ingredientId + i.name; let n = $index) {
                  @if (i.role === 'garnish') {
                  <div class="line garnish-line">
                    <span class="glyph"><app-ingredient-glyph [ingId]="i.ingredientId" [cat]="ingCat(i)" /></span>
                    <div class="iname">
                      {{ i.call ?? i.name }}
                      @for (alt of i.alternativeIds ?? []; track alt) { / {{ ingName(alt) }} }
                      @if (i.optional) { <em class="opt">{{ lang.t().detail.optional }}</em> }
                    </div>
                    @if (covers()[n]) {
                      <!-- The same check as a recipe line: status is an icon, the words are its label. -->
                      <mat-icon
                        class="in-kast"
                        role="img"
                        aria-hidden="false"
                        [attr.aria-label]="viaText(n) ?? lang.t().detail.inBar"
                        [matTooltip]="viaText(n) ?? lang.t().detail.inBar"
                      >check</mat-icon>
                    } @else {
                      <button class="add-line hit no-print" type="button" (click)="add(i)">{{ lang.t().detail.add }}</button>
                    }
                  </div>
                  }
                }
              </div>
            }

            <div class="sec-label">{{ lang.t().detail.preparation }}</div>
            @if (activeVariation()?.swaps; as swaps) {
              <div class="v-swaps variant-swaps">
                @for (s of swaps; track s.fromId + s.toId) {
                  <span class="swap">
                    <span class="from">{{ ingName(s.fromId) }}</span>
                    <mat-icon>arrow_forward</mat-icon>
                    <span class="to">{{ ingName(s.toId) }}</span>
                  </span>
                }
              </div>
            }
            <div class="steps">
              @for (step of c.instructions; track $index) {
                <div class="step">
                  <div class="n">{{ $index + 1 }}</div>
                  <div class="t">{{ step }}</div>
                </div>
              } @empty {
                <p class="muted">{{ lang.t().detail.noInstructions }}</p>
              }
            </div>
            <!-- The garnish as prose, unless the recipe already lists it among its lines. -->
            @if (garnishText(); as g) {
              <p class="garnish">{{ lang.t().detail.garnishPrefix }} · {{ g }}</p>
            }

            @if (c.family; as fam) {
              <a class="family" [routerLink]="['/families', fam]">
                <span class="fam-line">{{ familyIntro(fam) }} · {{ familyRatio(fam) }}</span>
                @if (familyOthers() > 0) {
                  <span class="fam-more no-print">{{ lang.t().family.othersInFamily(familyOthers()) }}</span>
                }
              </a>
            }

            @if (c.notes) {
              <div class="sec-label">{{ lang.t().detail.tips }}</div>
              <p class="notes">{{ c.notes }}</p>
            }

            <!-- Trivia is the app talking, not the recipe: it stays off the printed card. -->
            @if (fact(); as f) {
              <div class="sec-label no-print">{{ lang.t().facts.eyebrow }}</div>
              <p class="trivia no-print">{{ f.text[lang.locale()] }}</p>
            }

            @if (!activeVariation() && c.variations?.length) {
              <div class="sec-label">{{ lang.t().detail.variations }}</div>
              <div class="variations">
                @for (v of c.variations; track v.key) {
                  <div class="variation">
                    <div class="v-head">
                      <span class="v-name">{{ v.name }}</span>
                      @if (v.makesCocktailId) {
                        <a class="v-link hit" [routerLink]="['/cocktails', v.makesCocktailId]">{{ lang.t().detail.viewRecipe }}</a>
                      } @else if (v.swaps?.length) {
                        <a class="v-link hit" [routerLink]="['/cocktails', c.id]" [queryParams]="{ variation: v.key }">{{ lang.t().detail.viewRecipe }}</a>
                      }
                    </div>
                    @if (v.swaps?.length) {
                      <div class="v-swaps">
                        @for (s of v.swaps; track s.fromId + s.toId) {
                          <span class="swap">
                            <span class="from">{{ ingName(s.fromId) }}</span>
                            <mat-icon>arrow_forward</mat-icon>
                            <span class="to">{{ ingName(s.toId) }}</span>
                          </span>
                        }
                      </div>
                    }
                    @if (v.description) { <p class="v-desc">{{ v.description }}</p> }
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </div>
    } @else {
      <div class="notfound">
        <p class="eyebrow">404</p>
        <h1>{{ lang.t().detail.notFoundTitle }}</h1>
        <a class="add-btn" routerLink="/cocktails">{{ lang.t().detail.backToCollection }}</a>
      </div>
    }
  `,
  styles: `
    .page {
      padding-top: 24px;
      animation: rise 0.45s ease both;
    }
    /* The title on the left, the page's own actions on the right: one row. There is no back
       button; the system back gesture and the tab bar cover that. */
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .icon-btn {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border: none;
      border-radius: 999px;
      background: none;
      color: var(--muted);
      cursor: pointer;
    }
    .icon-btn:hover {
      background: var(--surface-2);
      color: var(--ink);
    }
    .icon-btn.on {
      color: var(--accent);
    }
    .wrap {
      display: grid;
      grid-template-columns: 0.9fr 1.1fr;
      gap: 56px;
      align-items: start;
      margin-top: 12px;
    }
    .visual {
      position: sticky;
      top: 98px;
    }
    .panel {
      border-radius: 28px;
      padding: 40px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .glass {
      height: 340px;
      width: 270px;
      animation: floaty 5.5s ease-in-out infinite;
    }
    .pills {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 14px;
    }
    .pill {
      background: var(--surface);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-pill);
      padding: 8px 14px;
      font: 600 0.781rem var(--font-body);
      color: var(--muted);
    }
    .garnish {
      margin-top: 16px;
      max-width: 520px;
      font: 500 0.875rem var(--font-body);
      color: var(--muted);
    }
    .title {
      min-width: 0;
    }
    .topbar h1 {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: clamp(2rem, 7vw, 3.25rem);
      line-height: 1;
      letter-spacing: -0.03em;
      margin: 0;
    }
    .variation-of {
      display: inline-block;
      margin-top: 8px;
      font: 600 0.875rem var(--font-body);
      color: var(--accent);
    }
    .variation-of:hover {
      text-decoration: underline;
    }
    .variant-swaps {
      margin: 0 0 14px;
    }
    .detail .lede {
      color: var(--muted);
      margin-top: 16px;
      max-width: 520px;
      font-size: 1rem;
    }
    /* Same box as the family card above it: full row, one even hairline, same radius. */
    .banner {
      display: flex;
      align-items: center;
      margin-top: 12px;
      max-width: 520px;
      border: 1px solid transparent;
      border-radius: 12px;
      font: 600 0.906rem var(--font-body);
    }
    .banner.ok {
      gap: 10px;
      padding: 12px 16px;
      background: var(--ok-soft);
      border-color: color-mix(in srgb, var(--ok) 30%, transparent);
      color: var(--ok-ink);
    }
    .banner.ok mat-icon {
      flex: none;
      font-size: 20px;
      width: 20px;
      height: 20px;
      color: var(--ok);
    }
    /* Text only it is as tall as the "ok" banner; with its button it hugs the button instead. */
    .banner.miss {
      justify-content: space-between;
      gap: 16px;
      padding: 12px 16px;
      background: var(--warn-soft);
      border-color: color-mix(in srgb, var(--warn) 30%, transparent);
      color: var(--warn);
    }
    .banner.miss.with-action {
      padding: 8px 8px 8px 16px;
    }
    .family {
      display: flex;
      align-items: baseline;
      align-content: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 6px 16px;
      min-height: 44px;
      margin-top: 24px;
      max-width: 520px;
      padding: 12px 16px;
      border: 1px solid var(--hairline);
      border-radius: 12px;
      background: var(--surface-2);
    }
    .family:hover {
      border-color: var(--accent);
    }
    .fam-line {
      font: 600 0.906rem var(--font-body);
      color: var(--ink);
    }
    .fam-more {
      font: 600 0.813rem var(--font-body);
      color: var(--accent);
      white-space: nowrap;
    }
    .add-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 44px;
      background: var(--accent);
      border: none;
      color: #fff;
      border-radius: 11px;
      padding: 11px 16px;
      font: 600 0.813rem var(--font-body);
      cursor: pointer;
      white-space: nowrap;
      flex: none;
    }
    .sec-label {
      margin-top: 36px;
      font: 600 0.688rem var(--font-body);
      letter-spacing: 0.16em;
      color: var(--dim);
      text-transform: uppercase;
    }
    .lines {
      margin-top: 8px;
      max-width: 520px;
    }
    .sec-note {
      letter-spacing: normal;
      text-transform: none;
      font-weight: 500;
    }
    .garnish-line {
      padding: 7px 0;
    }
    .garnish-line .glyph {
      width: 26px;
      height: 26px;
    }
    .garnish-line .iname {
      font-size: 0.938rem;
    }
    .controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin: 4px 0 8px;
    }
    /* The stepper and the unit switch: every button a full 44px, so the pills are 46px tall. */
    .servings {
      display: inline-flex;
      align-items: center;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-pill);
      font: 600 0.813rem var(--font-body);
    }
    .servings span {
      min-width: 5.5em;
      text-align: center;
    }
    .unit-toggle {
      display: inline-flex;
      border: 1px solid var(--hairline);
      border-radius: var(--radius-pill);
      overflow: hidden;
    }
    .unit-toggle button {
      min-width: 44px;
      min-height: 44px;
      border: none;
      background: none;
      color: var(--muted);
      font: 600 0.813rem var(--font-body);
      padding: 0 13px;
      cursor: pointer;
      line-height: 1.4;
    }
    .unit-toggle button.on {
      background: var(--accent);
      color: #fff;
    }
    .notes {
      margin-top: 12px;
      max-width: 520px;
      font: 500 0.938rem/1.6 var(--font-body);
      color: var(--muted);
      background: var(--surface-2);
      border-radius: 14px;
      padding: 16px 18px;
    }
    .trivia {
      margin-top: 12px;
      max-width: 520px;
      font: 500 0.938rem/1.6 var(--font-body);
      color: var(--muted);
      background: var(--accent-soft);
      border-radius: 14px;
      padding: 16px 18px;
    }
    .variations {
      margin-top: 12px;
      max-width: 520px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .variation {
      border: 1px solid var(--hairline);
      border-radius: 14px;
      padding: 14px 16px;
    }
    .v-head {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px;
    }
    .v-name {
      font: 600 1rem var(--font-body);
      color: var(--ink);
    }
    .v-link {
      font: 600 0.813rem var(--font-body);
      color: var(--accent);
      white-space: nowrap;
    }
    .v-link:hover {
      text-decoration: underline;
    }
    .v-swaps {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 8px;
    }
    .swap {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: var(--surface-2);
      border-radius: var(--radius-pill);
      padding: 5px 12px;
      font: 600 0.781rem var(--font-body);
      color: var(--muted);
    }
    .swap .to {
      color: var(--accent);
    }
    .swap mat-icon {
      font-size: 15px;
      width: 15px;
      height: 15px;
      color: var(--faint);
    }
    .v-desc {
      margin: 8px 0 0;
      font: 500 0.906rem/1.55 var(--font-body);
      color: var(--muted);
    }
    .servings button {
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      padding: 0;
      border: none;
      border-radius: 50%;
      background: none;
      color: var(--accent);
      cursor: pointer;
    }
    .servings button:hover:not(:disabled) {
      background: var(--accent-soft);
    }
    .servings button:disabled {
      color: var(--faint);
      cursor: default;
    }
    .servings mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }
    .line {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 11px 0;
      border-bottom: 1px solid var(--hairline-soft);
    }
    .line .glyph {
      width: 34px;
      height: 34px;
      flex: none;
      display: block;
    }
    .meas {
      width: 74px;
      flex: none;
      font: 600 0.844rem var(--font-body);
      color: var(--faint);
    }
    .iname {
      flex: 1;
      font: 500 1rem var(--font-body);
    }
    .iname .opt {
      color: var(--faint);
      font-size: var(--step--1);
      margin-left: 4px;
    }
    .iname .note {
      color: var(--muted);
    }
    /* Which of your own ingredients stands in for this line: small, under the name. */
    .iname .via {
      display: block;
      margin-top: 2px;
      font-size: var(--step--1);
      color: var(--muted);
    }
    .in-kast {
      flex: none;
      font-size: 22px;
      width: 22px;
      height: 22px;
      color: var(--ok);
    }
    .add-line {
      background: var(--warn-soft);
      border: none;
      border-radius: 10px;
      padding: 8px 12px;
      font: 600 0.781rem var(--font-body);
      color: var(--warn);
      cursor: pointer;
      white-space: nowrap;
    }
    .steps {
      margin-top: 18px;
      display: flex;
      flex-direction: column;
      gap: 20px;
      max-width: 520px;
    }
    .step {
      display: flex;
      gap: 18px;
      align-items: flex-start;
    }
    .step .n {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 1.62rem;
      color: var(--accent);
      line-height: 1;
      width: 30px;
      flex: none;
    }
    .step .t {
      font: 500 1rem/1.55 var(--font-body);
      color: var(--ink);
    }
    .notfound {
      text-align: center;
      padding: var(--sp-8) 0;
    }
    /* On a phone the glass shrinks to a tile beside the pills and the description, so the
       ingredients start on the first screen. The detail column dissolves into the grid
       (display: contents): only its intro sits beside the tile, the rest runs full width. */
    @media (max-width: 860px) {
      .page {
        padding-top: 12px;
      }
      .wrap {
        /* minmax(0, …): a bare 1fr grows to its widest unbreakable child and pushes the page
           sideways on a 320px phone. */
        grid-template-columns: 88px minmax(0, 1fr);
        column-gap: 16px;
        row-gap: 0;
      }
      .detail {
        display: contents;
      }
      .visual {
        position: static;
        grid-column: 1;
        grid-row: 1;
      }
      .intro {
        grid-column: 2;
        grid-row: 1;
        align-self: center;
      }
      .detail > :not(.intro) {
        grid-column: 1 / -1;
      }
      /* More room on top: a garnish stands above the rim and should stay inside the tile. */
      .panel {
        padding: 18px 10px 8px;
        border-radius: 18px;
      }
      .glass {
        width: 68px;
        height: 86px;
      }
      .intro .pills {
        margin-top: 0;
        gap: 6px;
      }
      .pill {
        padding: 5px 10px;
      }
      .detail .lede {
        margin-top: 8px;
        font-size: 0.938rem;
      }
      .banner {
        margin-top: 18px;
      }
    }
    @media (max-width: 520px) {
      /* Let the "je mist nog…" banner + its button stack instead of overflowing. */
      .banner.miss.with-action {
        display: flex;
        flex-direction: column;
        align-items: stretch;
        gap: 12px;
        padding: 12px;
      }
      .banner.miss .add-btn {
        width: 100%;
      }
      .meas {
        width: 62px;
      }
    }
    /* Print: a recipe card, not a screen. The picture shrinks to a corner beside the title so the
       ingredients and the method fit on one page; the bar-status banner is about your cabinet, not
       the recipe, and stays off paper. */
    @media print {
      .page {
        padding-top: 0;
        animation: none;
      }
      .wrap {
        display: block;
        margin-top: 0;
      }
      .visual {
        position: static;
        float: right;
        width: 150px;
        margin: 0 0 12px 20px;
      }
      .panel {
        padding: 10px;
        border-radius: 14px;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
      .glass {
        height: 120px;
        width: 96px;
        animation: none;
      }
      .garnish {
        margin-top: 8px;
        font-size: 0.75rem;
      }
      .topbar h1 {
        font-size: 2.25rem;
      }
      .banner,
      .in-kast {
        display: none;
      }
      /* Tighter rhythm than on screen: a nine-line tiki recipe should still end on page one. */
      .sec-label {
        margin-top: 20px;
        break-after: avoid;
      }
      .line {
        padding: 4px 0;
      }
      .line .glyph {
        width: 24px;
        height: 24px;
      }
      .steps {
        margin-top: 10px;
        gap: 10px;
      }
      .line,
      .step {
        break-inside: avoid;
      }
    }
  `,
})
export class CocktailDetail {
  readonly id = input.required<string>();
  /** `?variation=<key>`: open the page on that variation of the cocktail. Unknown keys show the cocktail. */
  readonly variation = input<string>();

  private readonly cocktailService = inject(CocktailService);
  private readonly ingredientService = inject(IngredientService);
  private readonly cabinet = inject(CabinetService);
  private readonly favorites = inject(FavoritesService);
  private readonly unitPref = inject(UnitPreferenceService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly router = inject(Router);
  protected readonly lang = inject(LanguageService);
  private readonly analytics = inject(AnalyticsService);

  protected readonly admin = environment.admin;

  /** The catalog cocktail the route names. */
  readonly base = signal<Cocktail | null>(null);
  readonly loading = signal(true);
  readonly servings = signal(1);
  /** The servings stepper's upper limit; the plus button turns off there. */
  protected readonly maxServings = 20;
  private readonly ingredients = signal<Ingredient[]>([]);

  /** Base id → display name, so variation swaps read in the display language (translated catalog). */
  private readonly ingredientNames = signal<Map<string, string>>(new Map());

  /** The variation the URL opened, when it is one with a recipe of its own (structural swaps). */
  readonly activeVariation = computed(() => {
    const c = this.base();
    const v = c?.variations?.find((x) => x.key === this.variation());
    return c && v && variationRecipe(c, v) ? v : null;
  });

  /**
   * What the page shows: the cocktail, or its variation's recipe — the parent with the swap applied,
   * under the parent's id. Everything below (banner, lines, "in je bar") reads from this, so a
   * variation is judged exactly as "Maak nu" judged it.
   */
  readonly cocktail = computed(() => {
    const c = this.base();
    const v = this.activeVariation();
    if (!c || !v) return c;
    return variationRecipe(c, v, (id) => this.ingredientNames().get(id)) ?? c;
  });

  protected readonly unitOptions = this.unitPref.options;
  readonly unit = this.unitPref.unit;

  /** Whether the recipe has any volume line worth offering a ml/cl/oz toggle for. */
  readonly hasVolume = computed(() => (this.cocktail()?.ingredients ?? []).some((i) => isVolumeUnit(i.unit)));

  /**
   * The whole catalog, only so the family line can say how many other recipes share this shape.
   * Free in production (the static catalog is fetched once and replayed) and one request in dev.
   */
  private readonly allCocktails = toSignal(
    this.cocktailService.getAll().pipe(catchError(() => of<Cocktail[]>([]))),
    { initialValue: [] as Cocktail[] },
  );

  /** Recipes in this drink's family, minus this one. 0 while the catalog is still loading. */
  readonly familyOthers = computed(() => {
    const family = this.cocktail()?.family;
    if (!family) return 0;
    return Math.max(0, this.allCocktails().filter((c) => c.family === family).length - 1);
  });

  /**
   * The glass drawing. `'pour'` is set only here: the recipe you opened builds itself, while the
   * same artwork on forty cards in a grid only breathes — its bubbles rise and its steam drifts,
   * but nothing re-pours. `'hero'` buys the detail that is worth paying for at 270px and pure
   * cost at 96.
   */
  readonly spec = computed(() => {
    const c = this.cocktail();
    return c ? glassSpecFor(c, 'hero', 'pour', this.activeVariation()?.key) : { glass: 'coupe' as const };
  });
  readonly tint = computed(() => {
    const c = this.cocktail();
    return c ? tintFor(c) : 'var(--surface-2)';
  });
  /**
   * The garnish as a quiet line under the method, unless it is said already: by garnish lines in
   * the recipe, or by a method that names every word of it ("Garneer met een ananaspunt"). A
   * method that only says "garneer" leaves it in, so what to garnish with is never lost.
   */
  readonly garnishText = computed(() => {
    const c = this.cocktail();
    if (!c?.garnish || c.ingredients.some((i) => i.role === 'garnish')) return null;
    const method = (c.instructions ?? []).join(' ').toLowerCase();
    const words = c.garnish.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
    const named = (w: string) => new RegExp('(^|[^\\p{L}])' + w + '($|[^\\p{L}])', 'u').test(method);
    return words.length && words.every(named) ? null : c.garnish;
  });

  /**
   * How the bar covers each line, aligned with the recipe: its own base, a substitute (naming your
   * ingredient that stands in), or nothing. The same shared rule, with the same own ids and the same
   * substitution graph, as the bar and the list, which is what stops this page's verdict from
   * disagreeing with them.
   */
  readonly covers = computed(() => {
    const c = this.cocktail();
    return c ? coverLines(c, this.cabinet.ids(), this.ingredients()) : [];
  });

  /** The recipe proper, and the garnish lines that are shown — and never required — apart from it. */
  readonly recipeLines = computed(() => this.cocktail()?.ingredients.filter((i) => i.role !== 'garnish') ?? []);
  readonly garnishLines = computed(() => this.cocktail()?.ingredients.filter((i) => i.role === 'garnish') ?? []);

  /** Required lines still missing, via the shared rule (alternativeIds, substitutes, exact lines). */
  private readonly missing = computed(() => {
    const c = this.cocktail();
    return c ? missingLines(c, this.cabinet.ids(), this.ingredients()) : [];
  });
  readonly makeable = computed(() => this.missing().length === 0);
  readonly missingCount = computed(() => this.missing().length);
  readonly missingNames = computed(() =>
    this.missing()
      .map((i) => i.call ?? i.name)
      .join(', '),
  );

  /**
   * The one piece of trivia that belongs on this recipe: about the drink itself if there is one,
   * otherwise about one of its bottles. Null for most recipes, and that is fine — a fact invented
   * to fill the slot is worth less than an empty slot.
   */
  readonly fact = computed(() => {
    const c = this.cocktail();
    // A bottle fact, not a garnish fact: a lemon twist is no reason to talk about lemons.
    return c ? factForCocktail(c.id, this.recipeLines().map((i) => i.ingredientId)) : null;
  });

  constructor() {
    this.ingredientService.getAll().subscribe((list) => {
      this.ingredients.set(list);
      this.ingredientNames.set(new Map(list.map((i) => [i.id, i.name])));
    });

    toObservable(this.id)
      .pipe(
        tap(() => this.loading.set(true)),
        switchMap((id) => this.cocktailService.getOne(id).pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((c) => {
        this.base.set(c);
        this.servings.set(c?.servings ?? 1);
        this.loading.set(false);
        if (c) this.analytics.track('cocktail_view', { cocktailId: c.id });
      });
  }

  familyIntro(family: DrinkFamily): string {
    return DRINK_FAMILY_INTRO[this.lang.locale()][family];
  }
  familyRatio(family: DrinkFamily): string {
    return DRINK_FAMILY_RATIO[this.lang.locale()][family];
  }
  methodLabel(c: Cocktail): string {
    return c.method ? METHOD_LABELS[this.lang.locale()][c.method] : '';
  }
  glassLabel(c: Cocktail): string {
    return c.glass ? GLASSWARE_LABELS[this.lang.locale()][c.glass] : '';
  }
  diffLabel(c: Cocktail): string {
    return c.difficulty ? DIFFICULTY_LABELS[this.lang.locale()][c.difficulty] : '';
  }
  unitLabel(i: CocktailIngredient): string {
    const unit = isVolumeUnit(i.unit) ? this.unit() : i.unit;
    return MEASURE_LABELS[this.lang.locale()][unit];
  }
  setUnit(u: VolumeUnit): void {
    this.unitPref.set(u);
  }
  ingCat(i: CocktailIngredient): string | undefined {
    return i.role === 'garnish' ? 'garnish' : undefined;
  }
  ingName(id: string): string {
    return this.ingredientNames().get(id) ?? id;
  }

  /** "Met jenever uit je bar" under a line a substitute covers; null when it is not one. */
  viaText(index: number): string | null {
    const id = this.covers()[index]?.via[0];
    if (!id) return null;
    return this.lang.t().detail.usingFromBar(inSentence({ ingredientId: id, name: this.ingName(id) }));
  }
  /** The cabinet holds stock items, so "add espresso" ticks koffie — the tile that covers it. */
  private readonly stock = computed(() => stockOf(this.ingredients()));
  add(i: CocktailIngredient): void {
    this.cabinet.toggle(this.stock()(i.ingredientId), true);
  }
  addAllMissing(): void {
    for (const i of this.missing()) this.cabinet.toggle(this.stock()(i.ingredientId), true);
  }

  isFav(c: Cocktail): boolean {
    return this.favorites.has(c.id);
  }
  toggleFav(c: Cocktail): void {
    this.favorites.toggle(c.id);
  }

  /**
   * The line's amount for the chosen servings and unit, written the way the display language writes
   * numbers ("0,5" in Dutch, "0.5" in English). The screen and the print view both read this.
   */
  scaled(i: CocktailIngredient): string {
    if (i.amount === undefined) return '';
    const base = this.cocktail()?.servings ?? 1;
    const factor = this.servings() / base;
    const target = this.unit();
    const conv = (n: number): number => convertMeasure(n * factor, i.unit, target).amount;
    const max = i.amountMax === undefined ? undefined : conv(i.amountMax);
    return formatAmountRange(conv(i.amount), max, this.lang.locale());
  }

  stepServings(delta: number): void {
    this.servings.update((v) => Math.max(1, Math.min(this.maxServings, v + delta)));
  }

  print(): void {
    window.print();
  }


  remove(c: Cocktail): void {
    const ref = this.dialog.open(ConfirmDialog, {
      data: { message: this.lang.t().detail.confirmDelete(c.name) },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.cocktailService.remove(c.id).subscribe(() => {
        this.snackBar.open(this.lang.t().detail.deleted, this.lang.t().common.ok, { duration: 2500 });
        void this.router.navigate(['/cocktails']);
      });
    });
  }
}
