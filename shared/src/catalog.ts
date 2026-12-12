import { BaseSpirit, Cocktail, CocktailIngredientRole, CocktailVariation } from './cocktail';
import { Difficulty } from './difficulty';
import type { DrinkFamily } from './drink-family';
import { Glassware } from './glassware';
import type { Locale } from './i18n';
import { Ingredient } from './ingredient';
import { IngredientCategory } from './ingredient-category';
import { MeasureUnit } from './measure-unit';
import { Method } from './method';

/**
 * Canonical catalog builder shared by every sink so they agree byte-for-byte:
 *   - scripts/build-catalog.mjs → the committed offline bundle (frontend + app),
 *   - the backend's GET /api/catalog → the live, seeded-from-the-same-source catalog.
 *
 * Ingredient ids are stable, url-safe slugs (never a DB ObjectId), so a user's cabinet — stored as
 * ingredient ids — stays valid whether the client reads the bundled catalog offline or refreshes it
 * from the API. Each id is taken from an authored, immutable `id` when the seed provides one, else
 * derived deterministically via `slugify(name)`. Two clients seeded from the same data therefore
 * compute the same ids and the same content hash.
 *
 * This module is pure and dependency-free (no `crypto`, no DB) so it is safe to import from the
 * browser/React Native bundle. The SHA-256/12 `version` is stamped by the Node-side callers over
 * `JSON.stringify({ ingredients, cocktails })` of the returned content — see build-catalog.mjs
 * and backend CatalogService (both use the identical recipe).
 */

/** Raw ingredient as it appears in the seed file or a Mongo document (name-keyed). */
export interface RawCatalogIngredient {
  /** Authored, immutable id. When present, used verbatim; otherwise derived via `slugify(name)`. */
  id?: string;
  name: string;
  category?: IngredientCategory;
  isStaple?: boolean;
  parentId?: string;
  substitutes?: string[];
  /** Id of the stock item this ingredient is made from (see `Ingredient.madeFrom`). */
  madeFrom?: string;
  aliases?: string[];
  /** Alcohol by volume, percent. Authored only where an ingredient contains alcohol. */
  abv?: number;
}

/**
 * Raw cocktail ingredient line. The line's *base* ingredient is referenced by `name` (resolved to
 * an id at build time); `call` preserves the recipe's verbatim wording. `alternatives` lists the
 * *names* of other bases that also satisfy an "X or Y" line — resolved and validated to ids here.
 */
export interface RawCatalogLine {
  name: string;
  call?: string;
  amount?: number;
  amountMax?: number;
  unit: MeasureUnit;
  note?: string;
  optional?: boolean;
  role?: CocktailIngredientRole;
  /** Names (not ids) of alternative bases for a recipe "X or Y" line. */
  alternatives?: string[];
  /** No substitute satisfies this line, only its own base or an alternative (`CocktailIngredient.exact`). */
  exact?: boolean;
}

/**
 * Raw variation as authored in the seed. `swaps` reference ingredient *names* (resolved to base ids
 * here, like `RawCatalogLine.alternatives`); `makesCocktail` references another cocktail by *name*
 * (or its authored id). Resolved into {@link CocktailVariation} (id-based) by `buildCatalog`.
 */
export interface RawCatalogVariation {
  /**
   * Stable, cocktail-scoped key. Optional in the seed: `buildCatalog` falls back to
   * `slugify(name)`, so a document authored before keys existed re-derives the identical key.
   */
  key?: string;
  name: string;
  description?: string;
  swaps?: { from: string; to: string }[];
  makesCocktail?: string;
}

/** Raw cocktail as it appears in the seed file or a Mongo document. */
export interface RawCatalogCocktail {
  /** Authored, immutable id. When present, used verbatim; otherwise derived via `slugify(name)`. */
  id?: string;
  name: string;
  category?: string;
  baseSpirit?: BaseSpirit;
  description?: string;
  instructions?: string[];
  ingredients?: RawCatalogLine[];
  glass?: Glassware;
  method?: Method;
  difficulty?: Difficulty;
  garnish?: string;
  notes?: string;
  servings?: number;
  tags?: string[];
  variations?: RawCatalogVariation[];
  /** Structural template — see {@link DrinkFamily}. */
  family?: DrinkFamily;
  /** Authored liquid colour (`#RRGGBB`) for the generated glass art. */
  color?: string;
  /**
   * Name of this drink's alcohol-free counterpart ("Virgin Mojito"), authored on the alcoholic
   * parent only. `buildCatalog` resolves it to `alcoholFreeCounterpartId` and stamps the inverse
   * `alcoholFreeOfId` on the counterpart, so the pairing is authored once and cannot drift.
   */
  alcoholFreeCounterpart?: string;
  imageUrl?: string;
}

/** The resolved, id-assigned catalog content (the `version` is stamped on top by Node callers). */
export interface CatalogContent {
  counts: { ingredients: number; cocktails: number };
  ingredients: Ingredient[];
  cocktails: Cocktail[];
}

/** Metadata stamped on top of {@link CatalogContent} to form the shipped/served {@link Catalog}. */
export interface CatalogMeta {
  /** SHA-256/12 content hash over `{ ingredients, cocktails }` — doubles as the `/api/catalog` ETag. */
  version: string;
  /** Hand-bumped only on a breaking shape change; clients may gate on it. */
  schemaVersion: number;
  /** Provenance, e.g. `'iba-cocktails-seed.json'`. */
  generatedFrom: string;
  /** Base language of `name`/`instructions` (a Dutch overlay carries the same `version`). */
  locale: Locale;
  counts: { ingredients: number; cocktails: number };
}

/** The full catalog document every sink ships / serves: metadata + resolved content. */
export interface Catalog extends CatalogMeta {
  ingredients: Ingredient[];
  cocktails: Cocktail[];
}

/** Current catalog schema version — bump on a breaking shape change (see docs/data-model-refinement.md). */
export const CATALOG_SCHEMA_VERSION = 2;

/**
 * An id-keyed translation overlay (e.g. `catalog.nl.json`) applied on top of the canonical
 * (English) catalog at display time. Carries the same `version` as the catalog it overlays; on a
 * mismatch the UI falls back to canonical names.
 */
export interface CatalogTranslations {
  version: string;
  ingredients: Record<string, { name: string }>;
  cocktails: Record<
    string,
    {
      name?: string;
      description?: string;
      instructions?: string[];
      notes?: string;
      garnish?: string;
      /**
       * Keyed by `CocktailVariation.key` — never by array index, so reordering, inserting or
       * removing a variation can no longer move Dutch text onto the wrong one.
       */
      variations?: Record<string, { name?: string; description?: string }>;
    }
  >;
  /**
   * A recipe line's `call` wording, keyed by the canonical (English) `call` string verbatim:
   * `{ 'Sugar Syrup': 'Suikersiroop' }`. A line has no id of its own and its `ingredientId` is not
   * unique within a recipe (a Zombie has three rum lines), so the wording itself is the key. The
   * same English wording therefore reads the same in every recipe. Optional: a line whose `call`
   * has no entry keeps its canonical wording.
   */
  calls?: Record<string, string>;
  /**
   * A recipe line's `note` ("Chilled", "thinly sliced"), keyed by the canonical (English) `note`
   * verbatim, for the same reasons as {@link calls}. Not to be confused with a cocktail's `notes`
   * (its "Tips" text), which lives under `cocktails`.
   */
  lineNotes?: Record<string, string>;
}

/**
 * Apply an id-keyed translation overlay on top of the canonical (English) catalog, returning a new,
 * translated catalog. Names/description/instructions/notes/garnish, and each line's `call` and
 * `note` wording, are overlaid where a translation exists; anything untranslated falls back to
 * canonical.
 * The ids, matching, and `version` are unchanged (only display strings move), so translating the
 * WHOLE catalog once (then sorting/matching on it) keeps sort order and `missing[]` names in the
 * display language without touching `computeMakeable`.
 *
 * Safety: if the overlay's `version` doesn't match the catalog it is applied to, the overlay is
 * ignored and the canonical catalog is returned unchanged (a stale overlay never corrupts display).
 */
export function applyCatalogTranslations(
  catalog: Catalog,
  translations: CatalogTranslations | null | undefined,
): Catalog {
  if (!translations || translations.version !== catalog.version) return catalog;
  const ingredients = catalog.ingredients.map((ing) => {
    const t = translations.ingredients[ing.id];
    return t?.name ? { ...ing, name: t.name } : ing;
  });
  // The base display name per id, so a cocktail line's denormalized `name` (and thus `missing[]`)
  // reads in the display language too.
  const nameById = new Map(ingredients.map((i) => [i.id, i.name]));
  // The recipe-specific `call` and `note` wording, keyed by their canonical text. Maps, not an index
  // into the plain object, so a text that happens to read like an Object.prototype key can never
  // match one.
  const callByCanonical = new Map(Object.entries(translations.calls ?? {}));
  const noteByCanonical = new Map(Object.entries(translations.lineNotes ?? {}));
  const cocktails = catalog.cocktails.map((ck) => {
    const t = translations.cocktails[ck.id];
    const lines = ck.ingredients.map((line) => {
      const translated = nameById.get(line.ingredientId);
      const call = line.call ? callByCanonical.get(line.call) : undefined;
      const note = line.note ? noteByCanonical.get(line.note) : undefined;
      const renamed = translated && translated !== line.name;
      const recalled = call && call !== line.call;
      const renoted = note && note !== line.note;
      if (!renamed && !recalled && !renoted) return line;
      return {
        ...line,
        ...(renamed ? { name: translated } : {}),
        ...(recalled ? { call } : {}),
        ...(renoted ? { note } : {}),
      };
    });
    // Overlay each variation's name/description by key; anything untranslated stays canonical.
    const variations = ck.variations?.map((v) => {
      const tv = t?.variations?.[v.key];
      if (!tv) return v;
      return {
        ...v,
        ...(tv.name ? { name: tv.name } : {}),
        ...(tv.description !== undefined ? { description: tv.description } : {}),
      };
    });
    return {
      ...ck,
      ingredients: lines,
      ...(variations ? { variations } : {}),
      ...(t?.name ? { name: t.name } : {}),
      ...(t?.description !== undefined ? { description: t.description } : {}),
      ...(t?.instructions ? { instructions: t.instructions } : {}),
      ...(t?.notes !== undefined ? { notes: t.notes } : {}),
      ...(t?.garnish !== undefined ? { garnish: t.garnish } : {}),
    };
  });
  return { ...catalog, locale: 'nl', ingredients, cocktails };
}

/** Turn a display name into a stable, url-safe slug (accent-folded). */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // strip diacritics (Bénédictine -> Benedictine)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-') // non-alphanumerics -> hyphen
    .replace(/^-+|-+$/g, '') // trim leading/trailing hyphens
    .replace(/-{2,}/g, '-'); // collapse runs
}

/** Assign a unique slug id, disambiguating rare collisions with a numeric suffix. */
function makeUniqueId(name: string, used: Set<string>): string {
  const base = slugify(name) || 'item';
  let id = base;
  let n = 2;
  while (used.has(id)) id = `${base}-${n++}`;
  used.add(id);
  return id;
}

/**
 * Build the canonical catalog from raw ingredients + cocktails. Deterministic and independent of
 * input order: entries are sorted by name *before* ids are assigned, so id disambiguation (the
 * rare `-2` suffix) resolves identically whether the input comes from the seed file (seed order)
 * or Mongo (query order). Throws if a cocktail references an ingredient not in the ingredient list.
 */
export function buildCatalog(
  rawIngredients: RawCatalogIngredient[],
  rawCocktails: RawCatalogCocktail[],
): CatalogContent {
  // Ingredients: sort by name, then assign ids in that stable order.
  const usedIds = new Set<string>();
  const byName = new Map<string, { id: string; name: string }>();
  const ingredients: Ingredient[] = [...rawIngredients]
    .map((ing) => ({ ...ing, name: ing.name.trim() }))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((ing) => {
      // Prefer an authored, immutable id; fall back to a slug of the name (legacy/unfrozen seeds).
      let id: string;
      if (ing.id) {
        if (usedIds.has(ing.id)) {
          throw new Error(`Duplicate authored ingredient id "${ing.id}" (on "${ing.name}").`);
        }
        usedIds.add(ing.id);
        id = ing.id;
      } else {
        id = makeUniqueId(ing.name, usedIds);
      }
      const entry: Ingredient = {
        id,
        name: ing.name,
        ...(ing.category ? { category: ing.category } : {}),
        isStaple: ing.isStaple ?? false,
        ...(ing.parentId ? { parentId: ing.parentId } : {}),
        ...(ing.substitutes?.length ? { substitutes: ing.substitutes } : {}),
        ...(ing.madeFrom ? { madeFrom: ing.madeFrom } : {}),
        ...(ing.aliases?.length ? { aliases: ing.aliases } : {}),
        ...(typeof ing.abv === 'number' ? { abv: ing.abv } : {}),
      };
      byName.set(ing.name.toLowerCase(), { id, name: ing.name });
      return entry;
    });

  // Cocktails: sort by name, then assign ids and resolve ingredient lines to ingredient ids.
  const sortedCocktails = [...rawCocktails]
    .map((c) => ({ ...c, name: c.name.trim() }))
    .sort((a, b) => a.name.localeCompare(b.name));

  // Pass 1: assign every cocktail id up front, so a variation's `makesCocktail` (a name → id link)
  // can resolve against the full set regardless of authoring order.
  const usedCocktailIds = new Set<string>();
  const cocktailIdByName = new Map<string, string>();
  const cocktailIds = sortedCocktails.map((c) => {
    let id: string;
    if (c.id) {
      if (usedCocktailIds.has(c.id)) {
        throw new Error(`Duplicate authored cocktail id "${c.id}" (on "${c.name}").`);
      }
      usedCocktailIds.add(c.id);
      id = c.id;
    } else {
      id = makeUniqueId(c.name, usedCocktailIds);
    }
    cocktailIdByName.set(c.name.toLowerCase(), id);
    return id;
  });

  // Pass 2: resolve ingredient lines + variations to ids.
  const cocktails: Cocktail[] = sortedCocktails.map((c, index) => {
      const cocktailId = cocktailIds[index];
      const lines = (c.ingredients ?? []).map((line) => {
        const found = byName.get(line.name.trim().toLowerCase());
        if (!found) {
          throw new Error(
            `Cocktail "${c.name}" references unknown ingredient "${line.name}". ` +
              `Add it to the ingredients list.`,
          );
        }
        // Resolve "X or Y" alternatives (authored as names) to base ids; fail loud on a typo.
        const alternativeIds = (line.alternatives ?? []).map((altName) => {
          const alt = byName.get(altName.trim().toLowerCase());
          if (!alt) {
            throw new Error(
              `Cocktail "${c.name}" line "${line.name}" references unknown alternative "${altName}". ` +
                `Add it to the ingredients list.`,
            );
          }
          return alt.id;
        });
        return {
          ingredientId: found.id,
          name: found.name,
          ...(line.call ? { call: line.call } : {}),
          ...(line.amount !== undefined ? { amount: line.amount } : {}),
          ...(line.amountMax !== undefined ? { amountMax: line.amountMax } : {}),
          unit: line.unit,
          ...(line.note ? { note: line.note } : {}),
          ...(line.optional ? { optional: true } : {}),
          ...(line.role ? { role: line.role } : {}),
          ...(alternativeIds.length ? { alternativeIds } : {}),
          ...(line.exact ? { exact: true } : {}),
        };
      });

      // Resolve variations: swap names → base ids (like alternatives) and makesCocktail name → id.
      // Each variation also gets a stable, cocktail-scoped `key` (authored, else slugify(name)) —
      // the identity the Dutch overlay is keyed on, so reordering can't move translated text.
      const usedVariationKeys = new Set<string>();
      const variations: CocktailVariation[] = (c.variations ?? []).map((v) => {
        const key = v.key?.trim() || slugify(v.name);
        if (!key) {
          throw new Error(
            `Cocktail "${c.name}" has a variation whose name yields no key — author an explicit "key".`,
          );
        }
        if (usedVariationKeys.has(key)) {
          throw new Error(
            `Cocktail "${c.name}" has two variations with the key "${key}" — keys must be unique ` +
              `within a cocktail (the Dutch overlay is keyed on them).`,
          );
        }
        usedVariationKeys.add(key);
        const swaps = (v.swaps ?? []).map((swap) => {
          const from = byName.get(swap.from.trim().toLowerCase());
          const to = byName.get(swap.to.trim().toLowerCase());
          if (!from) {
            throw new Error(
              `Cocktail "${c.name}" variation "${v.name}" swaps from unknown ingredient "${swap.from}".`,
            );
          }
          if (!to) {
            throw new Error(
              `Cocktail "${c.name}" variation "${v.name}" swaps to unknown ingredient "${swap.to}".`,
            );
          }
          return { fromId: from.id, toId: to.id };
        });
        let makesCocktailId: string | undefined;
        if (v.makesCocktail) {
          const key = v.makesCocktail.trim().toLowerCase();
          makesCocktailId = cocktailIdByName.get(key) ?? (usedCocktailIds.has(v.makesCocktail) ? v.makesCocktail : undefined);
          if (!makesCocktailId) {
            throw new Error(
              `Cocktail "${c.name}" variation "${v.name}" links to unknown cocktail "${v.makesCocktail}".`,
            );
          }
        }
        return {
          key,
          name: v.name.trim(),
          ...(v.description ? { description: v.description } : {}),
          ...(swaps.length ? { swaps } : {}),
          ...(makesCocktailId ? { makesCocktailId } : {}),
        };
      });

      // Resolve the alcohol-free counterpart by name, same convention as `makesCocktail`.
      let counterpartId: string | undefined;
      if (c.alcoholFreeCounterpart) {
        const key = c.alcoholFreeCounterpart.trim().toLowerCase();
        counterpartId =
          cocktailIdByName.get(key) ??
          (usedCocktailIds.has(c.alcoholFreeCounterpart) ? c.alcoholFreeCounterpart : undefined);
        if (!counterpartId) {
          throw new Error(
            `Cocktail "${c.name}" names an unknown alcohol-free counterpart "${c.alcoholFreeCounterpart}".`,
          );
        }
        if (counterpartId === cocktailId) {
          throw new Error(`Cocktail "${c.name}" lists itself as its own alcohol-free counterpart.`);
        }
      }

      return {
        id: cocktailId,
        name: c.name,
        ...(c.category ? { category: c.category } : {}),
        ...(c.baseSpirit ? { baseSpirit: c.baseSpirit } : {}),
        description: c.description ?? '',
        instructions: c.instructions ?? [],
        ingredients: lines,
        ...(c.glass ? { glass: c.glass } : {}),
        ...(c.method ? { method: c.method } : {}),
        ...(c.difficulty ? { difficulty: c.difficulty } : {}),
        ...(c.garnish ? { garnish: c.garnish } : {}),
        ...(c.notes ? { notes: c.notes } : {}),
        servings: c.servings ?? 1,
        ...(c.tags?.length ? { tags: c.tags } : {}),
        ...(variations.length ? { variations } : {}),
        ...(c.family ? { family: c.family } : {}),
        ...(c.color ? { color: c.color } : {}),
        ...(counterpartId ? { alcoholFreeCounterpartId: counterpartId } : {}),
        ...(c.imageUrl ? { imageUrl: c.imageUrl } : {}),
      } as Cocktail;
    });

  // Pass 3: stamp the inverse of each authored counterpart pairing onto the counterpart itself,
  // so a recipe knows both "my alcohol-free version is X" and "I am the alcohol-free version of Y"
  // from a single authored fact.
  const cocktailById = new Map(cocktails.map((c) => [c.id, c]));
  for (const c of cocktails) {
    if (!c.alcoholFreeCounterpartId) continue;
    const counterpart = cocktailById.get(c.alcoholFreeCounterpartId);
    if (!counterpart) continue;
    if (counterpart.alcoholFreeOfId && counterpart.alcoholFreeOfId !== c.id) {
      throw new Error(
        `Cocktail "${counterpart.name}" is claimed as the alcohol-free counterpart of both ` +
          `"${counterpart.alcoholFreeOfId}" and "${c.id}".`,
      );
    }
    counterpart.alcoholFreeOfId = c.id;
  }

  return {
    counts: { ingredients: ingredients.length, cocktails: cocktails.length },
    ingredients,
    cocktails,
  };
}
