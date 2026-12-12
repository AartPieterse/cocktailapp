import { Injectable, inject } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { stockOf, toStockIds } from '@cocktailapp/shared';
import { combineLatest } from 'rxjs';
import { CabinetService } from './cabinet.service';
import { IngredientService } from '../services/ingredient.service';

/**
 * Keeps the cabinet in stock items: an ingredient that is made from another (`espresso` →
 * `coffee`) is replaced by the one it is made from.
 *
 * The cabinet UI only offers stock items, so an id that is not one would be ticked yet have no tile
 * to untick it. Ids like that still arrive: a cabinet built before the ingredient gained its
 * `madeFrom`, and server state adopted by sync on sign-in. Folding them is lossless — the stock
 * item covers the made-from ingredient again through `expandCabinet` — and idempotent, so this
 * watches the cabinet rather than running once.
 *
 * Runs app-wide (instantiated by the Layout) and writes through `setAll`, which is deliberately
 * silent: this rewrites ids, it is not a choice the user made.
 */
@Injectable({ providedIn: 'root' })
export class StockFold {
  private readonly cabinet = inject(CabinetService);
  private readonly ingredientService = inject(IngredientService);

  constructor() {
    combineLatest([this.ingredientService.getAll(), toObservable(this.cabinet.ids)])
      .pipe(takeUntilDestroyed())
      .subscribe(([list, ids]) => {
        const of = stockOf(list);
        if (ids.some((id) => of(id) !== id)) this.cabinet.setAll(toStockIds(ids, list));
      });
  }
}
