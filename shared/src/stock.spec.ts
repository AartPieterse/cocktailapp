import { describe, expect, it } from 'vitest';
import type { Ingredient } from './ingredient';
import { isStockItem, madeFromIndex, stockOf, toStockIds } from './stock';

function ing(id: string, extra: Partial<Ingredient> = {}): Ingredient {
  return { id, name: id, ...extra };
}

const pantry: Ingredient[] = [
  ing('coffee'),
  ing('espresso', { madeFrom: 'coffee' }),
  ing('cold-brew', { madeFrom: 'coffee' }),
  ing('gin'),
];

describe('stock items', () => {
  it('resolves a made-from id to its stock item, and anything else to itself', () => {
    const of = stockOf(pantry);
    expect(of('espresso')).toBe('coffee');
    expect(of('coffee')).toBe('coffee');
    expect(of('gin')).toBe('gin');
    expect(of('no-longer-in-the-catalog')).toBe('no-longer-in-the-catalog');
  });

  it('only stock items get a tile', () => {
    expect(pantry.filter(isStockItem).map((i) => i.id)).toEqual(['coffee', 'gin']);
  });

  it('folds a cabinet onto stock items without duplicates', () => {
    expect(toStockIds(['espresso', 'gin', 'coffee', 'cold-brew'], pantry)).toEqual(['coffee', 'gin']);
  });

  it('indexes what each stock item covers', () => {
    const index = madeFromIndex(pantry);
    expect(index.get('coffee')?.map((i) => i.id)).toEqual(['espresso', 'cold-brew']);
    expect(index.has('gin')).toBe(false);
  });
});
