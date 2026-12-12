import {
  CATEGORY_ORDER,
  isStockItem,
  madeFromIndex,
  stockOf,
  type Cocktail,
  type CocktailIngredient,
  type Ingredient,
  type IngredientCategory,
} from '@cocktailapp/shared';

/** One ingredient as the wizard offers it, with the evidence for its position. */
export interface WizardChip {
  ingredient: Ingredient;
  /**
   * Required recipe lines that call for it — the "popular first" ordering. In the garnish pane,
   * garnish lines instead: that pane's chips never answer a required line.
   */
  uses: number;
  /** Ingredients made from it, which ticking this chip also covers (coffee → espresso). */
  covers: Ingredient[];
}

/** Every id is its own stock item — the default where the catalog is not at hand. */
const asItself = (id: string) => id;

/** Key of the garnish pane — not a category: it is chosen by what lines do, not what items are. */
export const GARNISH_STEP = 'garnishes';

export interface WizardStep {
  /** `spirit` | `staples` | an ingredient category. */
  key: string;
  title: string;
  hint: string;
  /** What this step asks about right now: relevant to the chosen spirits, or already ticked. */
  chips: WizardChip[];
  /** Everything this step could ask about, for "toon alles". */
  allChips: WizardChip[];
}

export interface BuildStepsInput {
  ingredients: Ingredient[];
  cocktails: Cocktail[];
  selection: ReadonlySet<string>;
  labels: Record<IngredientCategory, string>;
  hints: Record<IngredientCategory, string>;
  staplesTitle: string;
  staplesHint: string;
  spiritsTitle: string;
  spiritsHint: string;
  garnishTitle: string;
  garnishHint: string;
}

/** The lines that decide whether a cocktail is makeable — the same rule as `missingLines`. */
function requiredLines(cocktail: Cocktail): CocktailIngredient[] {
  return cocktail.ingredients.filter(
    (l) => !l.optional && l.role !== 'garnish' && l.role !== 'seasoning',
  );
}

/** The finishing touch: lines `missingLines` never counts, whatever else they say. */
function garnishLines(cocktail: Cocktail): CocktailIngredient[] {
  return cocktail.ingredients.filter((l) => l.role === 'garnish');
}

/** Every id a line can be answered with: its own, plus any "or Y" alternative. */
function idsOnLine(line: CocktailIngredient): string[] {
  return [line.ingredientId, ...(line.alternativeIds ?? [])];
}

function countUses(
  cocktails: Cocktail[],
  lines: (c: Cocktail) => CocktailIngredient[],
  stock: (id: string) => string,
): Map<string, number> {
  const uses = new Map<string, number>();
  for (const cocktail of cocktails) {
    for (const line of lines(cocktail)) {
      for (const id of idsOnLine(line)) uses.set(stock(id), (uses.get(stock(id)) ?? 0) + 1);
    }
  }
  return uses;
}

/**
 * How many required recipe lines each ingredient answers. A line's `alternativeIds` (the recipe
 * "X or Y") count for every id it names, because stocking any of them satisfies the line.
 *
 * An ingredient with a count of zero can never change an answer: it appears only on lines that are
 * optional, a garnish or a seasoning, and those never block a drink. The steps that decide what you
 * can make do not ask about those — garnishes get one pane of their own at the end, and Mijn bar
 * stays the complete editor. Today that silently removes a whole step (kruiderij: all seven chips
 * score zero) and five of the eleven pre-ticked staples.
 *
 * With `stock` given, a line is credited to the stock item it is bought as: an Espresso line counts
 * for the Koffie chip, since that is the chip that answers it.
 */
export function recipeUseCount(
  cocktails: Cocktail[],
  stock: (id: string) => string = asItself,
): Map<string, number> {
  return countUses(cocktails, requiredLines, stock);
}

/**
 * How many garnish lines each ingredient answers — the ordering of the garnish pane, the one step
 * that asks about things that never change an answer. It is there because people asked to record
 * what they garnish with, not because a tick there makes anything makeable.
 */
export function garnishUseCount(
  cocktails: Cocktail[],
  stock: (id: string) => string = asItself,
): Map<string, number> {
  return countUses(cocktails, garnishLines, stock);
}

/**
 * The ingredients worth asking about once the spirits are known: those on a required line of a
 * cocktail whose *own* spirit calls the user can already meet.
 *
 * Asking "which spirits?" first is what makes the rest of the wizard short. Measured against the
 * current catalog: gin alone leaves 29 of 115 ingredients relevant, gin + vodka + white rum leaves
 * 50, six base spirits leave 66. Choosing no spirit is a real answer too — it leaves the drinks
 * that call for none, which is how the alcohol-free path falls out without a separate question.
 */
export function reachableIngredientIds(
  cocktails: Cocktail[],
  spiritIds: ReadonlySet<string>,
  chosenSpirits: ReadonlySet<string>,
  stock: (id: string) => string = asItself,
  /** What a reachable cocktail contributes; its required lines unless asked otherwise. */
  pick: (c: Cocktail) => string[] = (c) => requiredLines(c).map((l) => l.ingredientId),
): Set<string> {
  const reachable = new Set<string>();
  for (const cocktail of cocktails) {
    const lines = requiredLines(cocktail);
    if (!lines.length) continue;
    const spiritCalls = lines.filter((l) => spiritsOnLine(l, spiritIds, stock).length > 0);
    const satisfiable = spiritCalls.every((l) =>
      spiritsOnLine(l, spiritIds, stock).some((id) => chosenSpirits.has(id)),
    );
    if (!satisfiable) continue;
    for (const id of pick(cocktail)) reachable.add(stock(id));
  }
  return reachable;
}

/** The spirit chips a line can be answered with (its own, plus any "or Y" alternative). */
function spiritsOnLine(
  line: CocktailIngredient,
  spiritIds: ReadonlySet<string>,
  stock: (id: string) => string,
): string[] {
  return idsOnLine(line)
    .map(stock)
    .filter((id) => spiritIds.has(id));
}

/**
 * The wizard's steps: spirits first (the question everyone can answer instantly, and the one that
 * decides which of the remaining questions are worth asking), then the pantry staples, then the
 * rest of the bar in the app's usual reading order.
 *
 * Note the deliberate deviation from `CATEGORY_ORDER`, which the cabinet editor still follows to
 * the letter: there, kitchen-before-bottles is right because the screen is a checklist. Here the
 * order has to earn a payoff — with spirits at step nine, the "you can make N" line under the
 * buttons reads zero for two thirds of the wizard.
 */
export function buildWizardSteps(input: BuildStepsInput): WizardStep[] {
  const { ingredients, cocktails, selection } = input;
  if (!ingredients.length) return [];

  // The wizard asks about stock items only — what a person buys. Everything made from one is
  // answered by its chip, so its recipe lines count for that chip too.
  const stock = stockOf(ingredients);
  const covered = madeFromIndex(ingredients);
  const uses = recipeUseCount(cocktails, stock);
  const chipOf = (ingredient: Ingredient): WizardChip => ({
    ingredient,
    uses: uses.get(ingredient.id) ?? 0,
    covers: covered.get(ingredient.id) ?? [],
  });
  const byUse = (a: WizardChip, b: WizardChip) =>
    b.uses - a.uses || a.ingredient.name.localeCompare(b.ingredient.name);

  // Only stock items that can change an answer are ever offered.
  const asked = ingredients.filter((i) => isStockItem(i) && (uses.get(i.id) ?? 0) > 0);
  const spiritIds = new Set(
    ingredients.filter((i) => i.category === 'spirit' && isStockItem(i)).map((i) => i.id),
  );
  const chosenSpirits = new Set([...selection].filter((id) => spiritIds.has(id)));
  const reachable = reachableIngredientIds(cocktails, spiritIds, chosenSpirits, stock);

  const step = (
    key: string,
    title: string,
    hint: string,
    items: Ingredient[],
    filter: boolean,
    toChip: (i: Ingredient) => WizardChip = chipOf,
    relevant: ReadonlySet<string> = reachable,
  ): WizardStep | null => {
    const allChips = items.map(toChip).sort(byUse);
    if (!allChips.length) return null;
    // A chip already ticked stays visible even when the spirits rule would drop it — a returning
    // user must be able to untick what they own.
    const chips = filter
      ? allChips.filter((c) => relevant.has(c.ingredient.id) || selection.has(c.ingredient.id))
      : allChips;
    return { key, title, hint, chips, allChips };
  };

  // The garnish pane: what the reachable drinks are garnished with. Staples are left out — they are
  // pre-ticked already — and nothing here ever changes the payoff line, which is the point.
  const garnishUses = garnishUseCount(cocktails, stock);
  const garnishes = ingredients.filter(
    (i) => isStockItem(i) && !i.isStaple && (garnishUses.get(i.id) ?? 0) > 0,
  );
  const garnishReachable = reachableIngredientIds(cocktails, spiritIds, chosenSpirits, stock, (c) =>
    garnishLines(c).flatMap(idsOnLine),
  );
  const garnishChip = (ingredient: Ingredient): WizardChip => ({
    ...chipOf(ingredient),
    uses: garnishUses.get(ingredient.id) ?? 0,
  });

  const steps: (WizardStep | null)[] = [
    step(
      'spirit',
      input.spiritsTitle,
      input.spiritsHint,
      asked.filter((i) => i.category === 'spirit'),
      false,
    ),
    step(
      'staples',
      input.staplesTitle,
      input.staplesHint,
      asked.filter((i) => i.isStaple),
      true,
    ),
    ...CATEGORY_ORDER.filter((cat) => cat !== 'spirit').map((cat) =>
      step(
        cat,
        input.labels[cat],
        input.hints[cat],
        asked.filter((i) => (i.category ?? 'other') === cat && !i.isStaple),
        true,
      ),
    ),
    // Last on purpose: everything before it decides what you can make; this only finishes it off.
    step(
      GARNISH_STEP,
      input.garnishTitle,
      input.garnishHint,
      garnishes,
      true,
      garnishChip,
      garnishReachable,
    ),
  ];

  // A step with nothing left to ask is not a step. Steps whose every chip was filtered away stay,
  // so the user still sees where they are and can reach "toon alles".
  return steps.filter((s): s is WizardStep => s !== null);
}

/**
 * What to render for a step: the most-used chips first, capped, plus anything already ticked so a
 * returning user's own bottles are never hidden behind a disclosure. `expanded` lifts both the cap
 * and the relevance filter — one control, one meaning.
 */
export function visibleChips(
  step: WizardStep,
  selection: ReadonlySet<string>,
  expanded: boolean,
  limit = 8,
): WizardChip[] {
  if (expanded) return step.allChips;
  const shown = step.chips.slice(0, limit);
  const ids = new Set(shown.map((c) => c.ingredient.id));
  const ticked = step.chips.filter(
    (c) => selection.has(c.ingredient.id) && !ids.has(c.ingredient.id),
  );
  return [...shown, ...ticked];
}

/** Lowercase + strip diacritics, so "creme" matches "Crème" and "cachaca" matches "Cachaça". */
export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '');
}

/**
 * Search every ingredient the wizard asks about, across categories — the answer to "where do I
 * find Aperol?", which a category-at-a-time wizard otherwise cannot answer. A chip also answers to
 * what it covers, so "espresso" finds Koffie rather than nothing.
 */
export function searchChips(steps: WizardStep[], query: string, limit = 30): WizardChip[] {
  const needle = normalize(query.trim());
  if (!needle) return [];
  const seen = new Set<string>();
  const hits: WizardChip[] = [];
  for (const step of steps) {
    for (const chip of step.allChips) {
      if (seen.has(chip.ingredient.id)) continue;
      const haystack = [chip.ingredient, ...chip.covers].flatMap((i) => [i.name, ...(i.aliases ?? [])]);
      if (haystack.some((h) => normalize(h).includes(needle))) {
        seen.add(chip.ingredient.id);
        hits.push(chip);
      }
    }
  }
  return hits
    .sort((a, b) => b.uses - a.uses || a.ingredient.name.localeCompare(b.ingredient.name))
    .slice(0, limit);
}
