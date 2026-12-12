import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Location } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  ALCOHOLIC_INGREDIENT_CATEGORIES,
  BASE_SPIRITS,
  BASE_SPIRIT_LABELS,
  DIFFICULTIES,
  type BaseSpirit,
  type Cocktail,
  type Ingredient,
  type MakeableResult,
} from '@cocktailapp/shared';
import {
  catchError,
  combineLatest,
  debounceTime,
  of,
  startWith,
  switchMap,
  tap,
} from 'rxjs';
import { CabinetService } from '../../core/cabinet.service';
import { LanguageService } from '../../core/language.service';
import { FavoritesService } from '../../core/favorites.service';
import { CocktailService } from '../../services/cocktail.service';
import { IngredientService } from '../../services/ingredient.service';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';
import { CocktailCard, viaName } from '../cocktail-card/cocktail-card';
import { environment } from '../../../environments/environment';

interface Status {
  /** Required ingredients missing from the bar; null when there is no bar to judge against. */
  count: number | null;
  names: string[];
  /** The own ingredient standing in for a recipe line ("met jenever"), when one does. */
  via: string | null;
}

const NO_STATUS: Status = { count: null, names: [], via: null };

type SortKey = 'name-asc' | 'name-desc' | 'difficulty';
const SORT_KEYS: readonly SortKey[] = ['name-asc', 'name-desc', 'difficulty'];

@Component({
  selector: 'app-cocktail-list',
  imports: [RouterLink, ReactiveFormsModule, MatButtonModule, MatIconModule, CocktailCard],
  template: `
    <div class="page">
      <header class="head">
        <h1>{{ lang.t().list.title }}</h1>
        <div class="tools">
          <input
            class="search"
            [formControl]="searchCtrl"
            [placeholder]="lang.t().list.searchPlaceholder"
            [attr.aria-label]="lang.t().list.searchPlaceholder"
            autocomplete="off"
          />
          <button
            class="fav-toggle"
            type="button"
            [class.on]="onlyFavs()"
            [attr.aria-pressed]="onlyFavs()"
            (click)="onlyFavs.update((v) => !v)"
            [attr.aria-label]="lang.t().list.onlyFavorites"
          >
            <mat-icon>{{ onlyFavs() ? 'favorite' : 'favorite_border' }}</mat-icon>
          </button>
          <!-- On a phone the select collapses to an icon button: the native select stays on top,
               transparent, so tapping the icon opens the platform's own picker. -->
          <div class="sortbox" [class.on]="sort() !== 'name-asc'">
            <label class="sr-only" for="sort-select">{{ lang.t().list.sortBy }}</label>
            <mat-icon class="sort-icon" aria-hidden="true">swap_vert</mat-icon>
            <select
              id="sort-select"
              class="sort"
              [value]="sort()"
              (change)="onSort($event)"
            >
              <option value="name-asc">{{ lang.t().list.sortNameAsc }}</option>
              <option value="name-desc">{{ lang.t().list.sortNameDesc }}</option>
              <option value="difficulty">{{ lang.t().list.sortDifficulty }}</option>
            </select>
          </div>
          @if (admin) {
            <a mat-flat-button routerLink="/cocktails/add"><mat-icon>add</mat-icon> {{ lang.t().list.new }}</a>
          }
        </div>
      </header>

      <div class="filters">
        @if (hasActiveFilters()) {
          <button class="clear hit" type="button" (click)="clearFilters()">{{ lang.t().list.clearFilters }}</button>
        }
        <div class="chips" role="group" [attr.aria-label]="lang.t().list.filterBySpirit">
          @for (s of spiritOptions; track s) {
            <button
              class="chip hit"
              type="button"
              [class.on]="spirit() === s"
              [attr.aria-pressed]="spirit() === s"
              (click)="toggleSpirit(s)"
            >
              {{ spiritLabel(s) }}
            </button>
          }
          <button
            class="chip hit"
            type="button"
            [class.on]="alcoholFreeOnly()"
            [attr.aria-pressed]="alcoholFreeOnly()"
            (click)="alcoholFreeOnly.update((v) => !v)"
          >
            {{ lang.t().list.alcoholFree }}
          </button>
        </div>
      </div>

      @if (loading()) {
        <div class="grid">
          @for (i of [1, 2, 3, 4, 5, 6, 7, 8]; track i) {
            <div class="skeleton sk-card"></div>
          }
        </div>
      } @else if (visible().length) {
        <div class="grid">
          @for (c of visible(); track c.id) {
            <app-cocktail-card
              [cocktail]="c"
              [showStatus]="true"
              [missingCount]="statusFor(c).count"
              [missingNames]="statusFor(c).names"
              [via]="statusFor(c).via"
            >
              @if (admin) {
                <a mat-button [routerLink]="['/cocktails', c.id, 'edit']">{{ lang.t().list.edit }}</a>
                <button mat-button (click)="remove(c)">{{ lang.t().list.delete }}</button>
              }
            </app-cocktail-card>
          }
        </div>
      } @else {
        <div class="empty">
          <mat-icon>search_off</mat-icon>
          <h3>{{ lang.t().list.emptyTitle }}</h3>
          <p class="muted">
            @if (onlyFavs()) {
              {{ lang.t().list.emptyFavorites }}
            } @else if (alcoholFreeOnly()) {
              {{ lang.t().list.emptyAlcoholFree }}
            } @else {
              {{ lang.t().list.emptySearch }}
            }
          </p>
          @if (hasActiveFilters()) {
            <button class="clear hit" type="button" (click)="clearFilters()">{{ lang.t().list.clearFilters }}</button>
          }
        </div>
      }
    </div>
  `,
  styles: `
    .page {
      padding-top: 44px;
      animation: rise 0.45s ease both;
    }
    .head {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 20px;
    }
    .head h1 {
      font-size: var(--step-4);
      letter-spacing: -0.025em;
      margin: 0;
    }
    .tools {
      display: flex;
      align-items: center;
      gap: var(--sp-2);
    }
    .search {
      width: 280px;
      max-width: 60vw;
      padding: 13px 16px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius);
      font: 500 0.875rem var(--font-body);
      background: var(--surface);
      color: var(--ink);
      outline: none;
    }
    .search:focus {
      border-color: var(--accent);
    }
    .fav-toggle {
      display: grid;
      place-items: center;
      width: 46px;
      height: 46px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--muted);
      cursor: pointer;
    }
    .fav-toggle.on {
      color: var(--accent);
      border-color: var(--accent);
    }
    .filters {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 30px;
    }
    .filters .clear {
      order: 1;
      margin-left: auto;
    }
    /* The chips are drawn 34px and tapped at 44px (.hit): 10px between wrapped lines keeps those
       areas apart. */
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 8px;
    }
    .chip {
      border: 1px solid var(--hairline);
      border-radius: var(--radius-pill);
      background: var(--surface);
      color: var(--muted);
      padding: 8px 15px;
      font: 600 0.813rem var(--font-body);
      cursor: pointer;
      transition: color 0.15s, border-color 0.15s, background 0.15s;
    }
    .chip:hover {
      border-color: var(--accent);
      color: var(--accent);
    }
    .chip.on {
      background: var(--accent);
      border-color: var(--accent);
      color: #fff;
    }
    .sortbox {
      position: relative;
      display: flex;
      align-items: center;
    }
    .sort-icon {
      display: none;
    }
    .sort {
      height: 46px;
      border: 1px solid var(--hairline);
      border-radius: var(--radius);
      background: var(--surface);
      color: var(--ink);
      padding: 0 14px;
      font: 600 0.813rem var(--font-body);
      cursor: pointer;
    }
    .sort:focus {
      outline: none;
      border-color: var(--accent);
    }
    .clear {
      border: none;
      background: none;
      color: var(--accent);
      font: 600 0.813rem var(--font-body);
      cursor: pointer;
      padding: 8px 4px;
    }
    .clear:hover {
      text-decoration: underline;
    }
    .sr-only {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
      border: 0;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 22px;
    }
    /* Skip layout + paint (and the per-card generated glass SVG) for cards not near the viewport;
       the intrinsic-size placeholder keeps the scrollbar stable and is remembered once measured. */
    .grid app-cocktail-card {
      content-visibility: auto;
      contain-intrinsic-size: auto 230px;
    }
    .sk-card {
      height: 230px;
      border-radius: var(--radius-lg);
    }
    .empty {
      text-align: center;
      padding: var(--sp-8) var(--sp-4);
      color: var(--muted);
    }
    .empty mat-icon {
      font-size: 40px;
      width: 40px;
      height: 40px;
      color: var(--faint);
    }
    @media (max-width: 980px) {
      .grid {
        grid-template-columns: repeat(3, 1fr);
      }
    }
    @media (max-width: 720px) {
      .grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    /* Phone: one toolbar row (search · favourites · sort) and one swipeable row of chips, so the
       first cards show above the fold instead of a screen of controls. */
    @media (max-width: 560px) {
      .page {
        padding-top: var(--sp-5);
      }
      .head {
        gap: var(--sp-3);
        margin-bottom: var(--sp-3);
      }
      .head h1 {
        font-size: var(--step-3);
      }
      .tools {
        width: 100%;
      }
      .search {
        flex: 1;
        min-width: 0;
        width: auto;
        max-width: none;
        height: 46px;
        padding: 0 14px;
      }
      .sortbox {
        display: grid;
        place-items: center;
        flex: none;
        width: 46px;
        height: 46px;
        border: 1px solid var(--hairline);
        border-radius: var(--radius);
        background: var(--surface);
        color: var(--muted);
      }
      .sortbox.on {
        color: var(--accent);
        border-color: var(--accent);
      }
      .sortbox:focus-within {
        border-color: var(--accent);
      }
      .sort-icon {
        display: block;
      }
      .sort {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        opacity: 0;
      }
      .filters {
        flex-wrap: nowrap;
        gap: var(--sp-2);
        margin-bottom: var(--sp-5);
        /* Let the chip row run to the screen edge, so it reads as scrollable. */
        margin-right: calc(-1 * max(var(--sp-4), env(safe-area-inset-right)));
      }
      .filters .clear {
        order: 0;
        margin-left: 0;
        flex: none;
        white-space: nowrap;
      }
      /* 5px above and below hold the chips' 44px tap areas, which the scroll box would otherwise
         clip; the negative margins give that space back to the layout. */
      .chips {
        flex: 1;
        min-width: 0;
        flex-wrap: nowrap;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scrollbar-width: none;
        margin-block: -5px;
        padding-block: 5px;
        padding-right: max(var(--sp-4), env(safe-area-inset-right));
        mask-image: linear-gradient(to right, #000 calc(100% - 28px), transparent);
      }
      .chips::-webkit-scrollbar {
        display: none;
      }
      .chip {
        flex: none;
        white-space: nowrap;
      }
      .grid {
        gap: var(--sp-3);
      }
    }
  `,
})
export class CocktailList {
  private readonly cocktailService = inject(CocktailService);
  private readonly favorites = inject(FavoritesService);
  private readonly cabinet = inject(CabinetService);
  private readonly ingredientService = inject(IngredientService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly lang = inject(LanguageService);

  protected readonly admin = environment.admin;
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly location = inject(Location);

  /** Base spirits shown as filter chips (all but the empty `none` bucket). */
  protected readonly spiritOptions = BASE_SPIRITS.filter((s) => s !== 'none');

  /**
   * The filters live in the URL, not only in the component: open a cocktail and come back, and the
   * browser restores the address — and with it the search, the chips and the sort you left.
   */
  private readonly initial = this.route.snapshot.queryParamMap;

  readonly searchCtrl = new FormControl(this.initial.get('q') ?? '', { nonNullable: true });
  readonly onlyFavs = signal(this.initial.get('favorieten') === '1');
  readonly spirit = signal<BaseSpirit | null>(
    BASE_SPIRITS.find((s) => s !== 'none' && s === this.initial.get('basis')) ?? null,
  );
  readonly alcoholFreeOnly = signal(this.initial.get('alcoholvrij') === '1');
  readonly sort = signal<SortKey>(
    SORT_KEYS.find((k) => k === this.initial.get('sort')) ?? 'name-asc',
  );
  readonly loading = signal(true);
  readonly cocktails = signal<Cocktail[]>([]);
  private readonly ingredients = signal<Ingredient[]>([]);
  private readonly status = signal<Map<string, Status>>(new Map());
  private readonly reload = signal(0);

  /** Ids of ingredients that carry alcohol — drives the "alcoholvrij" filter. */
  private readonly alcoholicIds = computed(() => {
    const cats = new Set<string>(ALCOHOLIC_INGREDIENT_CATEGORIES);
    const ids = new Set<string>();
    for (const ing of this.ingredients()) {
      if (ing.category && cats.has(ing.category)) ids.add(ing.id);
    }
    return ids;
  });

  readonly visible = computed(() => {
    const spirit = this.spirit();
    const alcoholFree = this.alcoholFreeOnly();
    const sort = this.sort();
    let list = this.cocktails();
    if (this.onlyFavs()) list = list.filter((c) => this.favorites.has(c.id));
    if (spirit) list = list.filter((c) => c.baseSpirit === spirit);
    if (alcoholFree) list = list.filter((c) => this.isAlcoholFree(c));
    return [...list].sort((a, b) => this.compare(a, b, sort));
  });

  readonly hasActiveFilters = computed(
    () =>
      this.onlyFavs() ||
      this.spirit() !== null ||
      this.alcoholFreeOnly() ||
      this.sort() !== 'name-asc' ||
      this.searchCtrl.value.trim().length > 0,
  );

  private readonly query = toSignal(
    this.searchCtrl.valueChanges.pipe(debounceTime(250), startWith(this.searchCtrl.value)),
    { initialValue: '' },
  );

  constructor() {
    this.ingredientService.getAll().subscribe((list) => this.ingredients.set(list));

    // Mirror the filters into the query string. replaceState, not a router navigation: refining a
    // filter is not a step for the back button, and a navigation would reset the scroll position
    // the router just restored. The history state is passed through, because the router keys its
    // scroll restoration (and the detail page its "back") on the navigationId stored in it.
    effect(() => {
      const q = this.query().trim();
      const queryParams = {
        q: q || null,
        favorieten: this.onlyFavs() ? '1' : null,
        basis: this.spirit(),
        alcoholvrij: this.alcoholFreeOnly() ? '1' : null,
        sort: this.sort() === 'name-asc' ? null : this.sort(),
      };
      const url = this.router.createUrlTree([], { relativeTo: this.route, queryParams }).toString();
      if (url !== this.location.path()) this.location.replaceState(url, '', this.location.getState());
    });

    // Cocktail list (with name / ingredient search).
    combineLatest([toObservable(this.query), toObservable(this.reload)])
      .pipe(
        tap(() => this.loading.set(true)),
        switchMap(([q]) =>
          this.cocktailService.getAll(q || undefined).pipe(catchError(() => of<Cocktail[]>([]))),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((list) => {
        this.cocktails.set(list);
        this.loading.set(false);
      });

    // Availability status per cocktail, recomputed whenever the cabinet changes.
    // Own ids in, substitutes applied by the shared engine (which also names them per result).
    toObservable(this.cabinet.ids)
      .pipe(
        switchMap((ids) => {
          if (!ids.length) return of<MakeableResult[]>([]);
          return this.cocktailService.makeable(ids, 99).pipe(catchError(() => of<MakeableResult[]>([])));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((res) => {
        const map = new Map<string, Status>();
        // A variation shares its parent's id; this list shows catalog cocktails, so skip it.
        for (const r of res) {
          if (r.variation) continue;
          map.set(r.cocktail.id, {
            count: r.missingCount,
            names: r.missing.map((m) => m.name),
            via: viaName(r),
          });
        }
        this.status.set(map);
      });
  }

  /**
   * No entry means there is nothing to judge against — an empty bar, or a failed lookup — so the
   * card gets `null` and shows its glass · method line instead of a missing count.
   */
  statusFor(c: Cocktail): Status {
    return this.status().get(c.id) ?? NO_STATUS;
  }

  spiritLabel(s: BaseSpirit): string {
    return BASE_SPIRIT_LABELS[this.lang.locale()][s];
  }

  toggleSpirit(s: BaseSpirit): void {
    this.spirit.update((cur) => (cur === s ? null : s));
  }

  onSort(event: Event): void {
    this.sort.set((event.target as HTMLSelectElement).value as SortKey);
  }

  clearFilters(): void {
    this.onlyFavs.set(false);
    this.spirit.set(null);
    this.alcoholFreeOnly.set(false);
    this.sort.set('name-asc');
    this.searchCtrl.setValue('');
  }

  /** No non-optional, non-garnish line references an alcoholic ingredient. */
  private isAlcoholFree(c: Cocktail): boolean {
    const alco = this.alcoholicIds();
    return !c.ingredients.some(
      (i) =>
        !i.optional &&
        i.role !== 'garnish' &&
        i.role !== 'seasoning' &&
        alco.has(i.ingredientId),
    );
  }

  private compare(a: Cocktail, b: Cocktail, sort: SortKey): number {
    if (sort === 'name-desc') return b.name.localeCompare(a.name);
    if (sort === 'difficulty') {
      const rank = (c: Cocktail): number => (c.difficulty ? DIFFICULTIES.indexOf(c.difficulty) : 99);
      return rank(a) - rank(b) || a.name.localeCompare(b.name);
    }
    return a.name.localeCompare(b.name);
  }

  remove(cocktail: Cocktail): void {
    const ref = this.dialog.open(ConfirmDialog, {
      data: { message: this.lang.t().list.confirmDelete(cocktail.name) },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.cocktailService.remove(cocktail.id).subscribe(() => {
        this.snackBar.open(this.lang.t().list.deleted, this.lang.t().common.ok, { duration: 2500 });
        this.reload.update((v) => v + 1);
      });
    });
  }
}
