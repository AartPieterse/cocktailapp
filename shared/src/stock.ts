import type { Ingredient } from './ingredient';

/**
 * Stock items: what a person actually buys, as opposed to every ingredient a recipe names.
 *
 * Most ingredients are their own stock item. One with a `madeFrom` is not — espresso is made from
 * coffee, so owning coffee means owning espresso. The cabinet, the wizard and Mijn bar therefore
 * speak in stock items only, while recipes and the catalog keep the specific ingredient. The
 * matching side of the relation lives in `expandCabinet`; these helpers are the cabinet side.
 */

type StockFields = Pick<Ingredient, 'id' | 'madeFrom'>;

/**
 * A resolver from any ingredient id to the stock item it is bought as: its `madeFrom`, else itself.
 * Unknown ids map to themselves, so a stale id in someone's cabinet passes through untouched.
 */
export function stockOf(ingredients: readonly StockFields[]): (id: string) => string {
  const root = new Map<string, string>();
  for (const ing of ingredients) if (ing.madeFrom) root.set(ing.id, ing.madeFrom);
  return (id) => root.get(id) ?? id;
}

/** True for an ingredient that gets its own tile: one that is not made from something else. */
export function isStockItem(ingredient: Pick<Ingredient, 'madeFrom'>): boolean {
  return !ingredient.madeFrom;
}

/**
 * A cabinet rewritten onto stock items: every made-from id becomes the item it is made from,
 * de-duplicated, in first-seen order. Used to fold ids a cabinet picked up before an ingredient
 * gained its `madeFrom` — otherwise they would sit in the cabinet with no tile to untick them.
 */
export function toStockIds(ids: Iterable<string>, ingredients: readonly StockFields[]): string[] {
  const of = stockOf(ingredients);
  return [...new Set([...ids].map(of))];
}

/** Per stock item, the ingredients made from it — what its tile covers besides itself. */
export function madeFromIndex<T extends StockFields>(ingredients: readonly T[]): Map<string, T[]> {
  const index = new Map<string, T[]>();
  for (const ing of ingredients) {
    if (!ing.madeFrom) continue;
    const list = index.get(ing.madeFrom) ?? [];
    list.push(ing);
    index.set(ing.madeFrom, list);
  }
  return index;
}

/**
 * Adds every ingredient made from a stock item already in `set`, in place. Single level by
 * construction (a stock item is never itself made from something — validate-seed enforces it), so
 * one pass is the whole closure.
 */
export function addMadeFrom(set: Set<string>, ingredients: readonly StockFields[]): void {
  for (const ing of ingredients) {
    if (ing.madeFrom && set.has(ing.madeFrom)) set.add(ing.id);
  }
}
