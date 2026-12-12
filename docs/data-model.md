# Barkaart data model

_Reference for the shipped catalog data model. The domain types and logic live in `@cocktailapp/shared`
(`shared/src`); this document explains the shape and the reasoning behind it. It replaces the retired
`docs/data-model-refinement.md` — source comments in `shared/src`, `frontend/src`, `backend/src` and
`scripts/` still cite that filename, sometimes with section numbers (§2.5, §3.1, §3.3, §3.4, §5) that no
longer resolve anywhere._

The whole app is organized around one question — **"what can I make with what I have?"** — so the data
model is designed to make that matching reliable.

## Two-level ingredients: base + call

The core idea is a **two-level ingredient model**:

- A small set of canonical, stockable **base** ingredients. Your cabinet is a set of base ids, and
  makeable-matching runs **only** against these. There is one `Gin`, not four.
- Each recipe line keeps a per-line **`call`** — the recipe's own verbatim wording (e.g. *"fresh lime
  juice"*, *"Old Tom gin"*) — for display, while still matching on the base `ingredientId`.

This is why matching works: without it, hyper-specific per-recipe ingredients fragment the id space and
almost nothing shows as makeable.

```ts
// shared/src/ingredient.ts — a stockable base ingredient
interface Ingredient {
  id: string;              // authored immutable slug (never a DB ObjectId)
  name: string;
  category?: IngredientCategory;
  isStaple?: boolean;      // pantry basic, pre-checked in the wizard
  parentId?: string;       // a specific base (cognac) → a broader one (brandy); covers both ways
  substitutes?: string[];  // bases this one stands in for, one way (jenever → gin)
  madeFrom?: string;       // the stock item it is made from (espresso → coffee); no tile of its own
  aliases?: string[];
  createdAt?: string;
  updatedAt?: string;
}
```

```ts
// shared/src/cocktail.ts — an embedded recipe line
type CocktailIngredientRole = 'ingredient' | 'garnish' | 'seasoning'; // default 'ingredient'

interface CocktailIngredient {
  ingredientId: string;       // the base id, matched against the cabinet
  name: string;               // denormalized base name (shown in "missing")
  call?: string;              // verbatim recipe wording; UI shows `call ?? name`
  amount?: number;
  amountMax?: number;         // upper bound of a range
  unit: MeasureUnit;
  note?: string;
  optional?: boolean;
  role?: CocktailIngredientRole;
  alternativeIds?: string[];  // "X or Y" — any one satisfies the line
  exact?: boolean;            // no substitute satisfies the line (Dry Martini gin)
}

interface Cocktail {
  id: string;
  name: string;
  description: string;
  instructions: string[];
  ingredients: CocktailIngredient[];
  category?: string;
  baseSpirit?: BaseSpirit;        // gin | vodka | rum | tequila | whisky | brandy | other | none
  glass?: Glassware;
  method?: Method;
  difficulty?: Difficulty;
  garnish?: string;
  notes?: string;
  servings?: number;              // defaults to 1
  variations?: CocktailVariation[]; // named variants (Caipiroska, Kir Royal…): prose + base-id swaps,
                                    // resolved from names by buildCatalog; one with swaps is
                                    // listed by "wat kan ik maken" as a recipe of its own
  tags?: string[];                // typed CocktailTag vocabulary exists but tags are not yet narrowed
  image?: { assetId: string; blurhash?: string };  // bundled, offline-safe (see "Open" below)
  imageUrl?: string;              // legacy
  createdAt?: string;
  updatedAt?: string;
}
```

## Vocabularies

Every enumeration is a **string-literal union** (not a TS `enum`) with a companion runtime array and a
per-locale label map — `Record<Locale, Record<…, string>>`, filled for both `nl` and `en`
(`shared/src/*.ts`):

| Type | Values |
| --- | --- |
| `MeasureUnit` (17) | `part` `ml` `cl` `oz` `piece` `cube` `drop` `dash` `splash` `pinch` `teaspoon` `tablespoon` `barspoon` `slice` `wedge` `sprig` `topup` |
| `IngredientCategory` (12) | `spirit` `liqueur` `wine` `mixer` `juice` `syrup` `bitters` `dairy` `seasoning` `produce` `garnish` `other` |
| `Glassware` (11) | `coupe` `martini` `rocks` `highball` `collins` `nick_and_nora` `flute` `wine` `hurricane` `mug` `shot` |
| `Method` (6) | `build` `shaken` `stirred` `blended` `muddled` `layered` |
| `Difficulty` (3) | `easy` `medium` `advanced` |
| `BaseSpirit` (8) | `gin` `vodka` `rum` `tequila` `whisky` `brandy` `other` `none` |

These label maps (`MEASURE_LABELS`, `CATEGORY_LABELS`, `CATEGORY_LABELS_PLURAL`, `CATEGORY_HINTS`,
`GLASSWARE_LABELS`, `METHOD_LABELS`, `DIFFICULTY_LABELS`, `BASE_SPIRIT_LABELS`) translate the
**vocabularies** only. UI chrome lives in `UI_STRINGS` (`shared/src/i18n.ts`), and the seeded catalog
**content** (names, descriptions, instructions) is translated separately — see
[Localization](#localization).

`MeasureUnit` is the **authored** unit, not necessarily the displayed one. `shared/src/measure-convert.ts`
re-expresses volume amounts in the reader's preferred unit — `VolumeUnit` is `ml` | `cl` | `oz`, and
`convertMeasure` is driven by `frontend/src/app/core/unit-preference.service.ts`. `oz` is the round 30 ml
bartending jigger, deliberately **not** the 29.5735 ml US fluid ounce, and non-volume units are never
converted, so a `2 dash` line never becomes `2 oz`.

Alcohol is derived from the ingredient **category**, not from a per-ingredient flag:
`ALCOHOLIC_INGREDIENT_CATEGORIES` (`spirit` `liqueur` `wine` `bitters`, `shared/src/ingredient-category.ts`)
makes a cocktail alcohol-free when **no non-optional line** references an ingredient in one of those
categories — that is the whole mocktail filter. There is no `abv` field anywhere in the model (see
"Open" below).

## Makeable matching

`computeMakeable(cocktails, availableIngredientIds, maxMissing = 0)` (`shared/src/makeable.ts`) is a
pure, non-mutating function returning `MakeableResult[]` (`{ cocktail, missing[], missingCount }`):

- A line is **available** if the cabinet contains its `ingredientId` **or any of its `alternativeIds`**.
- A line counts as **missing** only when it is **not `optional`**, its `role` is **not** `garnish`/
  `seasoning`, and it is not available.
- Cocktails with **zero** ingredient lines are excluded.
- Results with `missingCount > maxMissing` are dropped; results are sorted by `missingCount` then name.


### When may a line carry a `role`? — the vessel rule

`role` is doing more work than its name suggests. It reads as *descriptive* ("what is this doing
here?") but `makeable.ts` treats it as *modal* ("must the user own this?"). Setting it is therefore an
assertion: **you can make this drink without this item in your cabinet.** Get it wrong and the app
tells someone they can make a drink they cannot.

Apply this test, in order:

1. **Position.** Look at every mention of the item in `instructions`. If all of them fall in a
   finishing clause applied to the already-built drink — *garnish, top with, float, rim, sprinkle
   over, express over, serve with* — it may carry a role. If it appears in **any** build verb —
   *combine, add, mix, heat, simmer, steep, brew, tie in, place in, blend, muddle* — it went into the
   vessel and it is **required**.
2. **Later removal is not exclusion.** A cinnamon stick pulled out of the milk, a cheesecloth sachet
   lifted from the pot, cardamom left behind in the filter cone, a peel discarded — all still
   required. You cannot make the drink without owning them. The IBA settles this: the Sazerac's
   absinthe is used to rinse the glass and the excess is explicitly discarded, and it is still listed
   as a quantity-bearing `10 ml Absinthe` **ingredient**, not a garnish.
3. **Identity.** Even if step 1 passes, the line is required when the item is the sole source of a
   flavour named in the drink's own name — *Khara* (salted) lassi, *Orange Scented* Hot Chocolate,
   *Spiced* Peach Punch, *Lemon*ade.
4. **Silence means undetermined**, not required. A line the instructions never mention (marshmallows
   on a hot chocolate) is a judgement call — leave it alone rather than promoting it.

Two things this rule deliberately does **not** do:

- **It does not ask "would requiring this be annoying?"** That question is answered on the *ingredient*
  via `isStaple`, never on the line — because a staple is pre-ticked and the user can untick it,
  whereas a role silently overrules them. This mirrors Difford's "Key Pantry Ingredients" and Cocktail
  Party App's "Pantry" category.
- **It does not introduce a category for infused-then-removed aromatics.** The distinction is real in
  cooking (*sachet d'épices*) and even in EU/Codex food law (*processing aid*), but no recipe data
  standard models it — not schema.org/Recipe, Cooklang, RecipeML, Open Recipe Format, h-recipe, FoodOn,
  TheCocktailDB or Bar Assistant. And it would change zero makeability answers, since every such line
  is required either way. If the UI wants to say "infused, then removed", put it in `note`.

Where a line is genuinely dispensable but not decorative, use **`optional: true`** — it is excluded
from the makeable check without misdescribing what the item does. Thai Coffee's cardamom is the worked
example: the vessel rule makes it required, but Thai oliang is traditionally made without it at all.

> Note that "garnish" in the source domain does not mean dispensable. The IBA's Pisco Sour garnish is
> "a few dashes of Amargo bitters **as an aromatic garnish**", and the IBA tags true optionality
> separately and explicitly. We borrowed the vocabulary without its semantics; `optional` is what
> carries the modal meaning here.


So: **"makeable now"** = `maxMissing 0` (0 missing); **"bijna — je mist er één"** = query with
`maxMissing 1`. `computeMakeable` never applies staples. It applies substitutes only when its optional
fourth argument, the substitution graph (the catalog's ingredients), is passed; see
[Substitutes](#substitutes).

`missingLines(cocktail, ownIngredientIds, ingredients?)` (same module) **is** that per-cocktail
predicate; `computeMakeable` just maps it over the catalog. A single-cocktail view (the detail page) must
call it directly instead of re-deriving the rule: that duplication is how the detail page once silently
drifted from the list. Both take the user's **own** ids, never an expanded list, because an `exact` line
must know which ids the user really has.

**Variations count too.** Every "wat kan ik maken" surface — the bar's *Maak nu* grid and its count,
the cabinet count, the wizard's payoff line, and the backend's `POST /cocktails/makeable` — calls
`computeMakeableWithVariations({ cocktails, ingredients }, availableIngredientIds, maxMissing)`. That is
`computeMakeable` plus one result per variation that has `swaps`, merged into the same order. A
variation is judged as its **own** recipe — `variationRecipe`, the parent with each swap applied to its
line — and never as satisfying the parent: holding vodka lists the Caipiroska, never a Caipirinha. (The
`ingredients` only name a swapped-in line.)

A variation result carries `variation` and `parentName`, and its `cocktail` is the variant recipe
under the **parent's id**, because a variation has no id of its own. So anything keyed by cocktail id
must skip it (the browse list's per-card status does), and nothing may store it: it links as
`/cocktails/<parent id>?variation=<key>`, which the detail page opens as the variant, and it cannot be
a favourite. Its glass art is the parent's entry overlaid with `VARIATION_ART`
(`frontend/src/app/shared/cocktail-art.data.ts`). `computeMakeable` itself still answers for catalog
cocktails alone.

## Garnish: never required, asked last

**A garnish never decides whether you can make a drink.** That is a product decision (October 2026),
and the data follows it in two places:

- **The category says what an item is; the role says what a line does.** `produce` holds the fresh
  things that go *into* a drink (mint muddled in a Mojito, basil shaken in a Basil Smash, ginger,
  citrus fruit) and stays required wherever a recipe line needs it. `garnish` holds items that are
  only ever decoration (cocktail cherry, olive). Before the split, all of these sat under a wizard
  step called "Garnering" whose ticks blocked thirteen drinks, which read as garnish being required.
- **The cocktail's `garnish` text is structured into `role: "garnish"` lines** on catalog bases:
  the text says *how* to garnish, the lines say *what with*. A garnish line carries no amount, never
  repeats a base the recipe already has (`validate-seed` fails on that), may list an "or" in
  `alternatives` (Dry Martini: lemon or olive), and may be `optional` where the text says so. A
  one-off with no base (an apple slice, white grapes, an unspecified "citrus") stays prose.
  `missingLines` already skips the role, so no makeable answer moved: verified over 4,000 random
  cabinets when the lines were added.

Where it shows:

- **Wizard:** a last pane, *"En voor de garnering?"* (`GARNISH_STEP` in
  `frontend/src/app/bar/wizard/wizard-steps.ts`), lists every non-staple stock item a garnish line
  calls for, most-used first and narrowed by the chosen spirits like every other step. It is the
  only pane whose ticks never move the payoff line, and the only one that asks about items
  `recipeUseCount` scores zero. An item can appear in an earlier pane too (lemon is required in a
  Sherry Cobbler); it is the same tick.
- **Recipe page:** garnish lines leave the ingredient list for their own block under the heading
  *"Garnering"*, with the same check icon or "+ Toevoegen" as a recipe line, and no measures.
- **Glass art and the trivia card** read only the lines that are in the glass (`drinkIds` in
  `cocktail-visual.ts`). The drawn garnish still comes from the garnish text, so a lemon twist never
  tints, fizzes or fills anything.


## Substitutes

Substitutes **always count**. There used to be a *"Vervangers meetellen"* switch; it was removed
because the effect was real but invisible (the Gin line said "in je bar" when you only had jenever).
The substitution is now shown where it is used instead.

`cabinetCoverage(ownIngredientIds, ingredients)` (`shared/src/makeable.ts`) maps every base id the
user's own ingredients satisfy to the own ids that satisfy it. One hop, and only from what the user
actually has:

1. an own base covers **itself**;
2. a **child** covers its `parentId` (cognac answers a brandy call);
3. a **parent** covers its children (brandy answers a cognac or vieux call);
4. a base covers its explicit `substitutes` (jenever answers a gin call; list both sides for a
   two-way swap).

A covered id is never expanded again. The old two-pass expansion did, which is how white rum reached
spiced rum (white → dark → dark's child) and cognac reached vieux (cognac → brandy → brandy's other
child). `expandCabinet` is now just the keys of that map.

Per line, `coverLines(cocktail, ownIds, ingredients)` says whether the user has the line's own base
(or a recipe alternative), which own ids stand in for it, or nothing. A line marked
**`exact: true`** is covered only by its own base or an alternative, never by a substitute: it marks
the lines where a substitute makes a different drink (the gin in a Dry Martini or Vesper, the cognac
and rye in a Sazerac and Vieux Carré, the blackstrap rum in a Jungle Bird). `validate-seed` fails an
`exact` on a base no substitute can reach, since the flag would change nothing there.

`computeMakeableWithVariations` always passes the catalog's ingredients as the graph, so every "wat
kan ik maken" surface and `POST /cocktails/makeable` agree. Each result lists the required lines a
substitute covers in `substitutions` (`{ ingredientId, name, via: [{ ingredientId, name }] }`), which
the UI shows as *"Nu te maken, met jenever"* on a status card, a quiet *"met jenever"* line on a Mijn
bar card, and *"Met jenever uit je bar"* under the line on the recipe page.

`isStaple` is not referenced by any of these functions: staples factor in only by being ticked into
the cabinet during the wizard.

What goes in the graph is a judgement per pair: add a swap only when the result is still the drink
the recipe names. Deliberately **not** linked: lime and lemon, honey or agave and simple syrup,
scotch or Irish and bourbon, tequila and mezcal, cachaça and rum, ginger ale and ginger beer. A
substitution that "doesn't work" is usually one that was never written.

## Stock items: `madeFrom`

A recipe and a cupboard do not count the same things. A recipe calls for *espresso*; a person owns
*coffee*. `madeFrom` records that: `espresso.madeFrom = "coffee"` means **whoever owns coffee can
make espresso without buying anything else**. That sentence is the authoring test. Water, heat and
equipment do not count as buying something; a second ingredient does.

An ingredient without `madeFrom` is a **stock item**: something a person buys, and therefore a tile.
An ingredient with one keeps its own id, its own recipe lines, its own `call` and its own entry on
the Ingrediënten page, but it has no tile. Ticking its stock item covers it:

- **Matching:** `cabinetCoverage` (and so `expandCabinet`, `coverLines`, `missingLines` and
  `computeMakeable`) counts every ingredient made from an owned stock item as owned, before the
  substitution hop, because this is a fact about the cupboard, not a swap. So an espresso line
  reads as in your bar, never as "met koffie".
- **Wizard and Mijn bar** (`isStockItem`, `madeFromIndex` in `shared/src/stock.ts`) show stock items
  only. A made-from ingredient's recipe lines count toward its stock item's chip ("popular first",
  relevance to the chosen spirits), the chip reads *Koffie + Espresso*, and the wizard search finds
  it by either name.
- **The cabinet holds stock items.** "Add to my bar" on a recipe page ticks the stock item.
  `StockFold` (`frontend/src/app/core/stock-fold.service.ts`) rewrites any other id it finds, such
  as one stored before the ingredient gained its `madeFrom` or one adopted from the server by sync,
  so nothing ends up ticked with no tile to untick it. That is what makes grouping safe *after*
  launch: a cabinet that holds `lemon-juice` today keeps working if lemon juice later becomes
  `madeFrom: "lemon"`.

It is **one level and one way**. A stock item is never itself made from something, and owning
espresso does not imply owning coffee. `validate-seed` fails on a dangling, self-referencing or
chained `madeFrom`, and on a made-from staple (put `isStaple` on the stock item: it is the tile that
gets pre-ticked). Reaching a made-from ingredient also reaches its stock item, for the orphan check.

Two questions decide between this and the alternatives:

- *Is it the same thing under another name?* Then it is an `alias`, or a **merge** with a `call` on
  the line (Pernod → absinthe). There is no second id.
- *Can you make it from the other, with nothing else to buy?* Then use `madeFrom`. If it is merely
  an acceptable swap ("brandy will do for cognac"), use `parentId`/`substitutes`: the recipe page
  then says which of your own stands in.

## Variations, and the six things that look like one

Six separate mechanisms in this model describe "almost the same drink". They are deliberately
distinct, and the difference that matters is **whether it changes a makeability answer**:

| Mechanism | Where | Affects makeable? | Means |
| --- | --- | --- | --- |
| `Cocktail.variations` | on the cocktail | **As its own drink** | a *different drink* you can make from this one — listed by "wat kan ik maken" when it has `swaps`, and never satisfying the parent |
| `CocktailIngredient.alternativeIds` | on a recipe line | **Yes** | an "X or Y" line — either satisfies *this* recipe |
| `Ingredient.parentId` | on a base | via `cabinetCoverage` | a specific base and its broader call, standing in for each other |
| `Ingredient.substitutes` | on a base | via `cabinetCoverage` | an explicit acceptable swap (not on an `exact` line) |
| `Ingredient.madeFrom` | on a base | **Yes**, always (`cabinetCoverage`) | made from a stock item you own; shares its tile |
| `Ingredient.aliases` | on a base | No | folded spellings and brands, for the search box |

Reach for `alternativeIds` when the recipe itself says "or". Reach for `variations` when the result
has a different name. Nothing else belongs in either.

### The variation ladder

A variation is stored **embedded in its parent cocktail**, and that is the right home permanently —
not a stepping stone. The reason is asymmetry, not taste: a variation is the only catalog object with
**no id**, so it is the only one you can delete without stranding stored user data. A cabinet is
ingredient ids and favourites are cocktail ids, both in `localStorage`; `missingLines` never reads
`variations`, and a variation that "wat kan ik maken" lists is a recipe derived at runtime under its
parent's id — never stored, never a favourite. Promoting a variation to its own object mints a
permanent id in a space that has no runtime remapping.

Climb only as far as the drink needs:

| Rung | Author | When |
| --- | --- | --- |
| 1 | `key` + `name` + `description` | the swapped-in ingredient is not a stockable base |
| 2 | + `swaps: [{ from, to }]` (names) | both sides are catalog bases **and** `from` is a line of this recipe — from here it shows up in "wat kan ik maken" |
| 3 | + `makesCocktail` → its own `cocktails[]` entry | both criteria below |

Promote to rung 3 only when **both** hold:

1. every ingredient of the variant is *already* a base — see the prose-only doctrine below;
2. it needs its own `instructions`, `glass`, `method` or `baseSpirit`, i.e. it is genuinely another
   drink rather than an annotation.

A third criterion — "someone holding only the variant's bases can make nothing today" — was retired on
10 Oct 2026, when rung 2 started listing variations in "wat kan ik maken" on their own. Being findable
is no longer a reason to promote.

When promoting, copy **every field** of every unchanged line — `note`, `optional`, `role`,
`amountMax`, `alternatives` included, not just name/amount/unit. `optional` and `role` are precisely
what decide whether a line is required, so dropping one yields a child that demands what its parent
does not.

Embedding stops being the right answer at roughly **25 variations**, or the first time a parent recipe
must change in a way its variant must not inherit. Below that, authoring data beats writing code.

### The prose-only doctrine

Author a `swap` only when both sides are already catalog bases. **Never add a base solely to make a
swap structural.** A swap decides only whether the variation itself shows up in "wat kan ik maken" —
never whether its parent does — while every base is a permanent tile in the first-run wizard and in
Mijn bar. A variation whose ingredient has no base stays prose, permanently and correctly, and is the
one kind "wat kan ik maken" cannot list: no cabinet can hold its ingredient. `validate-seed` enforces the boundary: swap sanity is a hard
failure, and a base nothing can reach is surfaced as a warning.

### `key` is the identity; `name` is display

Each variation carries a `key` — a cocktail-scoped slug, **immutable once shipped**. The Dutch overlay
is keyed on it, so the display `name` can be rewritten and the array reordered, inserted into or
trimmed without translated text landing on the wrong variation. `buildCatalog` derives it from
`slugify(name)` when the seed omits it, but `validate-seed` requires it to be authored: a derived key
changes silently when the name is edited, which is exactly how a hand-written Dutch string goes
missing. Rename freely; never change a `key`.

## Catalog build & versioning

`buildCatalog(rawIngredients, rawCocktails)` (`shared/src/catalog.ts`) shapes raw seed data into the
resolved catalog. It is **pure and dependency-free** (no crypto, no DB), which is why the **same**
function feeds both `scripts/build-catalog.mjs` (the committed offline bundle) and the backend
`GET /api/catalog`.

- **Ids** prefer an authored immutable `id` verbatim, else `slugify(name)` with numeric-suffix
  collision handling. Both lists are sorted by name **before** ids are assigned, so id derivation is
  order-independent (seed-file order or Mongo query order resolve identically).
- **Fails loud:** a duplicate authored id (ingredient *or* cocktail), an unknown line ingredient name,
  an unknown alternative name, an unknown variation swap ingredient, two variations sharing a `key`
  within one cocktail, or a variation `makesCocktail` naming no catalog cocktail all throw — a seed
  typo breaks the build instead of shipping a broken catalog. `scripts/validate-seed.mjs` adds the
  checks `buildCatalog` cannot make on its own: role sanity, swap sanity (a swap must actually
  describe *this* recipe), variation-key hygiene, orphan bases, and id tombstones.
- **`version`** is a `sha256` of `JSON.stringify({ ingredients, cocktails })` sliced to 12 hex chars.
  It doubles as the `GET /api/catalog` **ETag**. The recipe is duplicated in `build-catalog.mjs`,
  `validate-seed.mjs`, and the backend `CatalogService` and **must stay byte-identical** so the offline
  bundle and the API report the same version for the same seed.

Only **one** of those two sinks is live in production. The deployed SPA is static:
`frontend/src/environments/environment.prod.ts` sets `dataSource: 'static'` with
`catalogUrl: 'catalog.json'` and `translationsUrl: 'catalog.nl.json'`, so it reads the committed bundle
and never calls `GET /api/catalog`. The LAN box serves the identical catalog from the API, but a seed
change deployed only there reaches no user until the bundle is rebuilt and the frontend redeployed.

The frozen source of truth is **`iba-cocktails-seed.json`** (repo root) — the IBA 2024 official list
(tagged `iba-official`), plus an alcohol-free set (tagged `mocktail`) and a handful of post-2000 drinks
the IBA does not list (tagged `modern-classic`). The seed file is the authority
on the catalog's size and on which ingredients are staples; `npm run build:catalog` prints the live
totals — ingredients, staples, cocktails and NL overlay coverage — on every run
(`scripts/build-catalog.mjs`). See the root [`README.md`](../README.md#build--catalog-pipeline) for
the build pipeline.

What the seed authors is thinner than the model allows — a handful of lines carry `alternativeIds`,
a handful of cocktails carry `variations`, and `seasoning` roles are rare (garnish lines are not:
most cocktails have some). Worth knowing before debugging a
feature that may simply have no data behind it. **Do not copy counts into prose:** `npm run
validate:seed` prints the live totals and is the authority.

### Changing the data

```bash
npm run build:translations   # scripts/build-translations-nl.mjs → scripts/translations-nl.json
npm run build:catalog        # build:shared + validate:seed + scripts/build-catalog.mjs
```

`build:catalog` regenerates **three** committed artifacts — `frontend/public/catalog.json`,
`frontend/public/catalog.nl.json` and `catalog-ids.lock.json` — and `build:translations` a fourth,
`scripts/translations-nl.json`. All four are gated: CI re-runs the build, stages the three and fails on
any diff (including an untracked one), then runs `build:translations -- --check`. Editing the seed
without regenerating is a red build. `build:catalog` must run **before** `build:translations`: the
harvester reads the freshly built `catalog.json` to learn which ids and variation keys exist
(`scripts/build-translations-nl.mjs`).

### Adding and removing entries

**Add a cocktail.** Append the object to the seed. It needs a `name`, a `baseSpirit`, at least one
line that is neither `optional` nor decorative, a `unit`/`glass`/`method`/`difficulty` from its
vocabulary, and every line `name` matching an ingredient `name` case-insensitively — otherwise
`buildCatalog` throws. Author an explicit `"id"` if you want it stable against a later rename.
Then `npm run build:catalog` and commit the seed plus the generated artifacts.
*One landmine:* a cocktail with no authored `id` silently changes id when renamed, orphaning every
stored favourite. (The other one is fixed: a newly promoted `isStaple` base used to reach only new
cabinets, because the wizard pre-ticks staples on the first run alone. `StapleTopUp` now carries
staples added since into an existing cabinet, once per staple-set change, keyed on
`barkaart.staplesApplied`.)

**Add a variation.** Append `{ key, name, description }` to the parent's `variations[]`, plus `swaps`
where the ladder allows. Insert at any position — the overlay is keyed, not positional.

**Remove a variation.** Delete the object and rebuild. **Nothing breaks**: no id ever existed and
nothing in `localStorage` can reference it; a bookmarked `?variation=<key>` link opens the parent. This is the whole argument for keeping variations embedded.

**Remove a cocktail or an ingredient.** Delete the object **and** add a tombstone to the seed's
top-level `retired[]`:

```jsonc
"retired": [
  { "id": "some-drink", "kind": "cocktail", "since": "2026-09-05", "why": "merged into other-drink" }
]
```

`validate-seed` compares the live id set against `catalog-ids.lock.json` — the id set the **last**
build shipped, committed and CI-diffed for exactly this purpose — and fails on any id that left
without a tombstone. It also fails on a tombstone for something still present. (The lock is the
baseline rather than `git show HEAD:catalog.json`, because CI's own regenerate-and-diff step already
guarantees HEAD's bundle equals the fresh build, which would make that comparison vacuous.)

The tombstone stops a **silent** break; it does not undo the break. Favourites and cabinets store raw
ids with no runtime remapping, so a removed drink simply disappears for whoever saved it and a
bookmarked `/cocktails/:id` degrades to not-found. **Prefer merging to deleting**, and treat removing
an *ingredient* as the expensive one: drinks drop out of "wat kan ik maken" with no explanation for
anyone who stocked it.

**Rename.** Free for a variation (`key` is the identity). Free for an ingredient (ids are authored).
For a cocktail it is only free once the entry carries an authored `id`.

## Localization

- The canonical id space is **English** (`Locale = 'en' | 'nl'`).
- Dutch is a **display overlay**, not a separate seed. `CatalogTranslations` (`{ version, ingredients,
  cocktails, calls, lineNotes }`; `ingredients` and `cocktails` keyed by id) is applied at display
  time by `applyCatalogTranslations`, which overlays names/descriptions/instructions/notes/garnish and
  rewrites each line's denormalized `name` to the translated base name (so `missing[]` reads in
  Dutch), leaving ids, matching, and the version untouched. A cocktail's `variations` are overlaid
  too, **keyed by `CocktailVariation.key`**; this was
  index-aligned once, which meant inserting a variation moved translated text onto its neighbour.
- A line's **`call`** and **`note`** are overlaid from `calls` and `lineNotes`, each keyed by the
  **canonical (English) text verbatim** (`{ "Sugar Syrup": "Suikersiroop" }`, `{ "Chilled":
  "gekoeld" }`). These are the only overlays not keyed by an id, because a line has none: it has no
  `key`, its position shifts when a line is added (the trap the variation overlay fell into), and its
  `ingredientId` is not unique within a recipe (the Zombie pours three dark rums). The wording is
  also what decides the Dutch, so the same English text reads the same in every recipe. The authored
  source is `scripts/translations-nl-lines.mjs` (`NL_CALLS`, `NL_LINE_NOTES`): brands stay as they
  are (Campari, Cointreau), a brand that qualifies a type keeps the Dutch base name in front
  ("Maraschinolikeur (Luxardo)"), a call that only restates its base reads as the Dutch base name,
  and a note is a lower-case fragment after the "·". The seed itself stays English: a call or note
  written in Dutch there would show Dutch on the English page. Editing either in the seed orphans
  its Dutch entry, which rule 20 below turns into a red build. Only the recipe page reads `note`
  (`· note` after each line); it and the search box are the only readers of `call` (`call ?? name`
  on each line and in the "missing" summary). The cards, the guest menu and Ontdek list base `name`s.
- **A stale overlay can never corrupt display:** if the overlay `version` ≠ the catalog `version` (or
  the overlay is missing), the canonical English catalog is returned unchanged. The same holds per
  *entry*: an id with no overlay entry keeps its canonical English text.
- **Version parity is stamped, not earned — so coverage is gated instead.** `build-catalog.mjs`
  writes the current catalog `version` onto whatever `scripts/translations-nl.json` contains, so an
  **incomplete** overlay still passes the version gate and falls back to English for what it does not
  cover. The fallback is per *field*, not per entry: a cocktail with a Dutch name and no Dutch notes
  renders Dutch everywhere except its "Tips" block. Three rules in `validate-seed.mjs` close that by
  construction:
  - **rule 17** — every base needs an entry in `scripts/translations-nl-ingredients.mjs`. It counts
    entries, never differences: a brand or loanword (Campari, gin, grenadine) legitimately repeats
    the English name.
  - **rule 18** — whatever the English catalog carries for a cocktail (description, instructions,
    notes, garnish, each variation by key), the Dutch overlay carries too. Fields the canonical does
    not have are never demanded out of nothing. It resolves the text through
    `scripts/translations-nl-text.mjs`, the **same** merge the harvester emits from, so the gate can
    neither demand text that would never ship nor pass text that does.
  - **rule 20**: every distinct `call` and `note` a built recipe line carries needs an entry in
    `scripts/translations-nl-lines.mjs`. Like rule 17 it counts entries, never differences, and it
    warns on an entry no line uses any more (usually English text that was edited).

  To close a gap: author in `scripts/translations-nl-ingredients.mjs` /
  `scripts/translations-nl-lines.mjs` / `scripts/seed-data.mjs` /
  `scripts/translations-nl-cocktails.json`, then `npm run build:catalog && npm run build:translations
  && npm run build:catalog` — the harvester reads the built catalog, so the build runs first and
  again afterwards to re-stamp `catalog.nl.json`.
- **Dutch is never dropped silently.** The harvester merges the curated `scripts/seed-data.mjs` set
  with the `scripts/translations-nl-cocktails.json` supplement **per field**, so a supplement can add
  variations to a cocktail the curated set already covers (skipping the whole entry is what once made
  moving text into the supplement a no-op). A variation key the catalog does not have **fails** the
  run rather than being quietly discarded, and `--check` in CI keeps `scripts/translations-nl.json`
  from going stale. Never hand-edit `scripts/translations-nl.json` or `frontend/public/catalog.nl.json`
  — both are generated; author in `seed-data.mjs` or the supplement.

---

## Status & history

The two-level model shipped over commits `966b7ef`, `81e085a`, and `a5e798a` (July 2026). It replaced
an earlier design where 90 cocktails fragmented into 152 hyper-specific ingredients — nearly two per
drink, versus roughly one canonical base per drink today — and the backend ran
a **separate** Mongo `$aggregate` makeable query over ObjectIds — a second, diverging id space that
broke matching. Today the frontend, the offline bundle, and the backend all share **one slug id space**
and **one** `computeMakeable` engine (the backend `$aggregate` was deleted), asserted by a cross-sink
CI check.

**Open (post-launch):** **runtime** id remapping (a `replacedBy` tombstone that prunes or rewrites a
stale id already sitting in someone's `barkaart.cabinet`/`barkaart.favorites` — the build-time gate
below exists, the runtime half does not), **bundled cocktail images**
(the `image` field type exists but no images are bundled yet — pending licensing), abv/dietary flags,
and narrowing `Cocktail.tags` from `string[]` to the typed `CocktailTag[]` — which first needs
`mocktail` added to `CocktailTag`/`COCKTAIL_TAGS`: the seed tags 54 cocktails with it and it is not a
member of the union today.
