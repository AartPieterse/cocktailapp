import { describe, expect, it } from 'vitest';
import {
  applyCatalogTranslations,
  buildCatalog,
  type Catalog,
  type CatalogTranslations,
} from './catalog';
import { computeMakeable } from './makeable';

function makeCatalog(): Catalog {
  const content = buildCatalog(
    [
      { id: 'gin', name: 'Gin', category: 'spirit' },
      { id: 'lime-juice', name: 'Fresh Lime Juice', category: 'juice' },
      { id: 'bourbon', name: 'Bourbon', category: 'spirit' },
      { id: 'rye-whiskey', name: 'Rye Whiskey', category: 'spirit' },
    ],
    [
      {
        id: 'gimlet',
        name: 'Gimlet',
        ingredients: [
          { name: 'Gin', amount: 60, unit: 'ml' },
          { name: 'Fresh Lime Juice', amount: 20, unit: 'ml' },
        ],
      },
      {
        name: 'Old Fashioned',
        ingredients: [
          {
            name: 'Bourbon',
            call: 'Bourbon or Rye Whiskey',
            amount: 45,
            unit: 'ml',
            alternatives: ['Rye Whiskey'],
          },
        ],
      },
    ],
  );
  return { version: 'v1', schemaVersion: 1, generatedFrom: 'test', locale: 'en', ...content };
}

describe('buildCatalog', () => {
  it('honours authored ingredient + cocktail ids and resolves alternatives to ids', () => {
    const cat = makeCatalog();
    expect(cat.ingredients.map((i) => i.id).sort()).toEqual([
      'bourbon',
      'gin',
      'lime-juice',
      'rye-whiskey',
    ]);
    expect(cat.cocktails.find((c) => c.name === 'Gimlet')!.id).toBe('gimlet');
    const of = cat.cocktails.find((c) => c.name === 'Old Fashioned')!;
    expect(of.ingredients[0].alternativeIds).toEqual(['rye-whiskey']);
    expect(of.ingredients[0].call).toBe('Bourbon or Rye Whiskey');
  });

  it('throws on an unknown line ingredient', () => {
    expect(() =>
      buildCatalog(
        [{ id: 'gin', name: 'Gin' }],
        [{ name: 'X', ingredients: [{ name: 'Vodka', amount: 1, unit: 'ml' }] }],
      ),
    ).toThrow(/unknown ingredient/i);
  });

  it('resolves variation swaps (names → base ids) and makesCocktail (name → cocktail id)', () => {
    const { cocktails } = buildCatalog(
      [
        { id: 'cachaca', name: 'Cachaça', category: 'spirit' },
        { id: 'vodka', name: 'Vodka', category: 'spirit' },
        { id: 'lime-juice', name: 'Fresh Lime Juice', category: 'juice' },
      ],
      [
        {
          id: 'caipiroska',
          name: 'Caipiroska',
          ingredients: [{ name: 'Vodka', amount: 60, unit: 'ml' }],
        },
        {
          id: 'caipirinha',
          name: 'Caipirinha',
          ingredients: [{ name: 'Cachaça', amount: 60, unit: 'ml' }],
          variations: [
            {
              name: 'Caipiroska',
              description: 'Met wodka.',
              swaps: [{ from: 'Cachaça', to: 'Vodka' }],
              makesCocktail: 'Caipiroska',
            },
          ],
        },
      ],
    );
    const caipirinha = cocktails.find((c) => c.id === 'caipirinha')!;
    expect(caipirinha.variations).toEqual([
      {
        key: 'caipiroska',
        name: 'Caipiroska',
        description: 'Met wodka.',
        swaps: [{ fromId: 'cachaca', toId: 'vodka' }],
        makesCocktailId: 'caipiroska',
      },
    ]);
  });

  it('derives a variation key from its name, and keeps an authored key verbatim', () => {
    const { cocktails } = buildCatalog(
      [{ id: 'gin', name: 'Gin' }],
      [
        {
          name: 'X',
          ingredients: [{ name: 'Gin', amount: 1, unit: 'ml' }],
          variations: [
            { name: 'Kir Royal' },
            { key: 'legacy-name', name: 'Renamed Since' },
          ],
        },
      ],
    );
    expect(cocktails[0].variations!.map((v) => v.key)).toEqual(['kir-royal', 'legacy-name']);
  });

  it('throws on two variations sharing a key within one cocktail', () => {
    expect(() =>
      buildCatalog(
        [{ id: 'gin', name: 'Gin' }],
        [
          {
            name: 'X',
            ingredients: [{ name: 'Gin', amount: 1, unit: 'ml' }],
            variations: [{ name: 'Kir Royal' }, { key: 'kir-royal', name: 'Something Else' }],
          },
        ],
      ),
    ).toThrow(/two variations with the key "kir-royal"/i);
  });

  it('throws on a variation swap that references an unknown ingredient', () => {
    expect(() =>
      buildCatalog(
        [{ id: 'gin', name: 'Gin' }],
        [
          {
            name: 'X',
            ingredients: [{ name: 'Gin', amount: 1, unit: 'ml' }],
            variations: [{ name: 'V', swaps: [{ from: 'Gin', to: 'Mezcal' }] }],
          },
        ],
      ),
    ).toThrow(/unknown ingredient "Mezcal"/i);
  });
});

describe('applyCatalogTranslations', () => {
  const translations: CatalogTranslations = {
    version: 'v1',
    ingredients: { gin: { name: 'Gin' }, 'lime-juice': { name: 'Vers limoensap' } },
    cocktails: { gimlet: { name: 'Gimlet', description: 'Fris en scherp' } },
  };

  it('overlays ingredient names, cocktail fields, and denormalized line names', () => {
    const out = applyCatalogTranslations(makeCatalog(), translations);
    expect(out.locale).toBe('nl');
    expect(out.ingredients.find((i) => i.id === 'lime-juice')!.name).toBe('Vers limoensap');
    const gimlet = out.cocktails.find((c) => c.id === 'gimlet')!;
    expect(gimlet.description).toBe('Fris en scherp');
    // The line's denormalized name follows the ingredient overlay so missing[] reads in Dutch…
    expect(gimlet.ingredients.find((l) => l.ingredientId === 'lime-juice')!.name).toBe('Vers limoensap');
  });

  it('propagates translated names into computeMakeable missing[]', () => {
    const out = applyCatalogTranslations(makeCatalog(), translations);
    const [gimlet] = computeMakeable(out.cocktails, ['gin'], 1);
    expect(gimlet.missing).toEqual([{ ingredientId: 'lime-juice', name: 'Vers limoensap' }]);
  });

  it('ignores a version-mismatched overlay (English fallback)', () => {
    const stale = { ...translations, version: 'nope' };
    const out = applyCatalogTranslations(makeCatalog(), stale);
    expect(out.locale).toBe('en');
    expect(out.ingredients.find((i) => i.id === 'lime-juice')!.name).toBe('Fresh Lime Juice');
  });

  it('is a no-op when no overlay is given', () => {
    const cat = makeCatalog();
    expect(applyCatalogTranslations(cat, null)).toBe(cat);
  });

  it('overlays variation name/description by key, leaving swaps/ids intact', () => {
    const content = buildCatalog(
      [
        { id: 'cachaca', name: 'Cachaça', category: 'spirit' },
        { id: 'vodka', name: 'Vodka', category: 'spirit' },
      ],
      [
        {
          id: 'caipirinha',
          name: 'Caipirinha',
          ingredients: [{ name: 'Cachaça', amount: 60, unit: 'ml' }],
          variations: [{ name: 'Caipiroska', description: 'With vodka.', swaps: [{ from: 'Cachaça', to: 'Vodka' }] }],
        },
      ],
    );
    const cat: Catalog = { version: 'v1', schemaVersion: 1, generatedFrom: 't', locale: 'en', ...content };
    const out = applyCatalogTranslations(cat, {
      version: 'v1',
      ingredients: {},
      cocktails: {
        caipirinha: { variations: { caipiroska: { name: 'Caipiroska', description: 'Met wodka.' } } },
      },
    });
    const v = out.cocktails.find((c) => c.id === 'caipirinha')!.variations![0];
    expect(v.description).toBe('Met wodka.');
    expect(v.swaps).toEqual([{ fromId: 'cachaca', toId: 'vodka' }]);
  });

  describe('line calls and notes', () => {
    /**
     * Two drinks sharing one wording, a drink with two lines on one base, a line with both a call
     * and a note, and a call and a note with no entry.
     */
    function callCatalog(): Catalog {
      const content = buildCatalog(
        [
          { id: 'white-rum', name: 'White Rum', category: 'spirit' },
          { id: 'dark-rum', name: 'Dark Rum', category: 'spirit' },
          { id: 'simple-syrup', name: 'Simple Syrup', category: 'syrup' },
          { id: 'lime-juice', name: 'Fresh Lime Juice', category: 'juice' },
        ],
        [
          {
            id: 'daiquiri',
            name: 'Daiquiri',
            ingredients: [
              { name: 'White Rum', call: 'White Cuban Rum', amount: 60, unit: 'ml' },
              { name: 'Fresh Lime Juice', amount: 20, unit: 'ml', note: 'Persian lime' },
              { name: 'Simple Syrup', call: 'Sugar Syrup', amount: 15, unit: 'ml' },
            ],
          },
          {
            id: 'zombie',
            name: 'Zombie',
            ingredients: [
              { name: 'Dark Rum', call: 'Jamaican Dark Rum', amount: 45, unit: 'ml' },
              { name: 'Dark Rum', call: 'Demerara Rum', amount: 30, unit: 'ml', note: 'Chilled' },
              { name: 'Simple Syrup', call: 'Sugar Syrup', amount: 10, unit: 'ml' },
              { name: 'White Rum', call: 'constructor', amount: 5, unit: 'ml', note: 'toString' },
            ],
          },
        ],
      );
      return { version: 'v1', schemaVersion: 1, generatedFrom: 't', locale: 'en', ...content };
    }
    const overlay: CatalogTranslations = {
      version: 'v1',
      ingredients: { 'white-rum': { name: 'Witte rum' }, 'simple-syrup': { name: 'Suikersiroop' } },
      cocktails: {},
      calls: {
        'White Cuban Rum': 'Witte Cubaanse rum',
        'Sugar Syrup': 'Suikersiroop',
        'Jamaican Dark Rum': 'Donkere Jamaicaanse rum',
        'Demerara Rum': 'Demerara-rum',
      },
      lineNotes: { 'Persian lime': 'Perzische limoen', Chilled: 'gekoeld' },
    };
    const lines = (cat: Catalog, id: string) => cat.cocktails.find((c) => c.id === id)!.ingredients;

    it('overlays each line call by its canonical wording, the same in every recipe', () => {
      const out = applyCatalogTranslations(callCatalog(), overlay);
      expect(lines(out, 'daiquiri').map((l) => l.call)).toEqual([
        'Witte Cubaanse rum',
        undefined,
        'Suikersiroop',
      ]);
      expect(lines(out, 'zombie')[2].call).toBe('Suikersiroop');
    });

    it('tells apart two lines on the same base, which an ingredientId key could not', () => {
      const [jamaican, demerara] = lines(applyCatalogTranslations(callCatalog(), overlay), 'zombie');
      expect(jamaican).toMatchObject({ ingredientId: 'dark-rum', call: 'Donkere Jamaicaanse rum' });
      expect(demerara).toMatchObject({ ingredientId: 'dark-rum', call: 'Demerara-rum' });
    });

    it('overlays each line note by its canonical text, with or without a call beside it', () => {
      const out = applyCatalogTranslations(callCatalog(), overlay);
      expect(lines(out, 'daiquiri')[1]).toMatchObject({ name: 'Fresh Lime Juice', note: 'Perzische limoen' });
      expect(lines(out, 'zombie')[1]).toMatchObject({ call: 'Demerara-rum', note: 'gekoeld' });
      expect(lines(out, 'daiquiri')[0].note).toBeUndefined();
    });

    it('keeps the canonical call and note where the overlay has no entry, never a prototype key', () => {
      const out = applyCatalogTranslations(callCatalog(), overlay);
      expect(lines(out, 'zombie')[3]).toMatchObject({
        name: 'Witte rum',
        call: 'constructor',
        note: 'toString',
      });
    });

    it('moves only display text: ids and matching stay canonical', () => {
      const cat = callCatalog();
      const out = applyCatalogTranslations(cat, overlay);
      expect(lines(out, 'daiquiri').map((l) => l.ingredientId)).toEqual(
        lines(cat, 'daiquiri').map((l) => l.ingredientId),
      );
      expect(computeMakeable(out.cocktails, ['white-rum', 'simple-syrup'], 1).map((r) => r.cocktail.id)).toEqual(
        computeMakeable(cat.cocktails, ['white-rum', 'simple-syrup'], 1).map((r) => r.cocktail.id),
      );
      // The input catalog is not mutated: English stays exactly as it was.
      expect(lines(cat, 'daiquiri')[0].call).toBe('White Cuban Rum');
      expect(lines(cat, 'daiquiri')[1].note).toBe('Persian lime');
    });

    it('leaves every call and note English when the overlay is stale', () => {
      const stale = applyCatalogTranslations(callCatalog(), { ...overlay, version: 'nope' });
      expect(lines(stale, 'daiquiri')[2].call).toBe('Sugar Syrup');
      expect(lines(stale, 'daiquiri')[1].note).toBe('Persian lime');
    });

    it('treats calls and notes as independent, optional parts of the overlay', () => {
      const { calls: _calls, ...withoutCalls } = overlay;
      const noCalls = applyCatalogTranslations(callCatalog(), withoutCalls);
      expect(lines(noCalls, 'daiquiri')[2]).toMatchObject({ name: 'Suikersiroop', call: 'Sugar Syrup' });
      expect(lines(noCalls, 'daiquiri')[1].note).toBe('Perzische limoen');
      const { lineNotes: _notes, ...withoutNotes } = overlay;
      const noNotes = applyCatalogTranslations(callCatalog(), withoutNotes);
      expect(lines(noNotes, 'zombie')[1]).toMatchObject({ call: 'Demerara-rum', note: 'Chilled' });
    });
  });

  // Regression: the overlay used to be index-aligned, so inserting a variation above a translated
  // one silently moved its Dutch text onto the wrong drink. Keys make that impossible.
  it('keeps each variation its own Dutch text when the array is reordered', () => {
    const build = (names: string[]) =>
      buildCatalog(
        [{ id: 'gin', name: 'Gin' }],
        [
          {
            id: 'spritz',
            name: 'Spritz',
            ingredients: [{ name: 'Gin', amount: 1, unit: 'ml' }],
            variations: names.map((name) => ({ name })),
          },
        ],
      );
    const overlay: CatalogTranslations = {
      version: 'v1',
      ingredients: {},
      cocktails: {
        spritz: {
          variations: {
            'campari-spritz': { description: 'Met Campari.' },
            'cynar-spritz': { description: 'Met Cynar.' },
          },
        },
      },
    };
    const translate = (names: string[]) => {
      const content = build(names);
      const cat: Catalog = { version: 'v1', schemaVersion: 1, generatedFrom: 't', locale: 'en', ...content };
      const out = applyCatalogTranslations(cat, overlay);
      return new Map(
        out.cocktails[0].variations!.map((v) => [v.key, v.description]),
      );
    };
    const asAuthored = translate(['Campari Spritz', 'Cynar Spritz']);
    const reordered = translate(['Select Spritz', 'Cynar Spritz', 'Campari Spritz']);
    expect(asAuthored.get('campari-spritz')).toBe('Met Campari.');
    expect(reordered.get('campari-spritz')).toBe('Met Campari.');
    expect(reordered.get('cynar-spritz')).toBe('Met Cynar.');
    expect(reordered.get('select-spritz')).toBeUndefined();
  });
});

describe('buildCatalog — alcohol-free counterparts', () => {
  const ingredients = [
    { id: 'white-rum', name: 'White Rum', category: 'spirit' as const, abv: 40 },
    { id: 'lime-juice', name: 'Fresh Lime Juice', category: 'juice' as const },
  ];

  it('resolves the counterpart by name and stamps the inverse on it', () => {
    const { cocktails } = buildCatalog(ingredients, [
      {
        id: 'mojito',
        name: 'Mojito',
        alcoholFreeCounterpart: 'Virgin Mojito',
        ingredients: [{ name: 'White Rum', amount: 45, unit: 'ml' }],
      },
      {
        id: 'virgin-mojito',
        name: 'Virgin Mojito',
        ingredients: [{ name: 'Fresh Lime Juice', amount: 30, unit: 'ml' }],
      },
    ]);
    const mojito = cocktails.find((c) => c.id === 'mojito');
    const virgin = cocktails.find((c) => c.id === 'virgin-mojito');
    expect(mojito?.alcoholFreeCounterpartId).toBe('virgin-mojito');
    // Authored once on the parent; the inverse is derived so the pair cannot drift.
    expect(virgin?.alcoholFreeOfId).toBe('mojito');
    expect(virgin?.alcoholFreeCounterpartId).toBeUndefined();
  });

  it('carries abv and color through to the built catalog', () => {
    const { ingredients: out, cocktails } = buildCatalog(ingredients, [
      {
        id: 'daiquiri',
        name: 'Daiquiri',
        color: '#ECE7CF',
        ingredients: [{ name: 'White Rum', amount: 45, unit: 'ml' }],
      },
    ]);
    expect(out.find((i) => i.id === 'white-rum')?.abv).toBe(40);
    expect(out.find((i) => i.id === 'lime-juice')?.abv).toBeUndefined();
    expect(cocktails[0].color).toBe('#ECE7CF');
  });

  it('fails loud on an unknown counterpart name', () => {
    expect(() =>
      buildCatalog(ingredients, [
        {
          id: 'mojito',
          name: 'Mojito',
          alcoholFreeCounterpart: 'Nojito',
          ingredients: [{ name: 'White Rum', amount: 45, unit: 'ml' }],
        },
      ]),
    ).toThrow(/unknown alcohol-free counterpart "Nojito"/);
  });

  it('refuses two drinks claiming the same counterpart', () => {
    expect(() =>
      buildCatalog(ingredients, [
        {
          id: 'mojito',
          name: 'Mojito',
          alcoholFreeCounterpart: 'Limeade',
          ingredients: [{ name: 'White Rum', amount: 45, unit: 'ml' }],
        },
        {
          id: 'daiquiri',
          name: 'Daiquiri',
          alcoholFreeCounterpart: 'Limeade',
          ingredients: [{ name: 'White Rum', amount: 45, unit: 'ml' }],
        },
        { id: 'limeade', name: 'Limeade', ingredients: [{ name: 'Fresh Lime Juice', amount: 30, unit: 'ml' }] },
      ]),
    ).toThrow(/claimed as the alcohol-free counterpart of both/);
  });
});
