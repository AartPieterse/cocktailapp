/**
 * Dutch wording for the two free-text fields of a recipe line, each keyed by its canonical
 * (English) text verbatim: `NL_CALLS` for `call` and `NL_LINE_NOTES` for `note`. The recipe page
 * shows `call ?? name` and then `· note` on every line, so without an entry here a Dutch recipe
 * reads "Sugar Syrup" or "· Chilled" under a Dutch heading, next to Dutch instructions.
 *
 * Why the English text is the key, and not the line: a recipe line has no id or key of its own,
 * its position moves whenever a line is added (the variation overlay was index-aligned once and put
 * Dutch text on the wrong drink), and its `ingredientId` is not unique within a recipe (the Zombie
 * has three dark rum lines). The wording is also what decides the Dutch: "Sugar Syrup" is
 * "Suikersiroop" in every drink that calls for it, so one entry keeps them all the same.
 *
 * The rules, in the spirit of translations-nl-ingredients.mjs:
 *   - **Every call and every note in the catalog needs an entry.** `validate-seed.mjs` (rule 20)
 *     fails the build otherwise, and warns on an entry no line uses any more. Editing a call or a
 *     note in the seed therefore fails until its new wording is added here, which is the point:
 *     the old key cannot match.
 *   - **The seed is English.** A note or call written in Dutch there shows Dutch on the English
 *     page; write it in English in the seed and put the Dutch here.
 *   - **A brand stays as it is** (Campari, Cointreau, Kahlúa, Angostura). A brand that qualifies a
 *     generic type keeps the Dutch base name in front: "Maraschinolikeur (Luxardo)".
 *   - **A call that only restates its base** reads as the Dutch base name ("Sugar Syrup" is
 *     "Suikersiroop", "Fresh Lime Juice" is "Vers limoensap").
 *   - Dutch capitalisation as in the base names: a capital at the start, then lower case except for
 *     names and the adjectives made from them ("Witte Cubaanse rum"). A note follows a "·" on the
 *     line, so it is a lower-case fragment ("gekoeld"), again except for names ("Perzische limoen").
 *   - An entry equal to the English is a deliberate answer, not a missing one; the check counts
 *     entries, never differences.
 *
 * Keep the keys in alphabetical order; the harvester emits them in this order.
 */
export const NL_CALLS = {
  '100% Agave Tequila': 'Tequila (100% agave)',
  'Aged Rum': 'Gerijpte rum',
  'Aged Rum (Havana Club Smoky)': 'Gerijpte rum (Havana Club Smoky)',
  'Amaro Nonino': 'Amaro Nonino',
  'Amber Jamaican Rum': 'Amberkleurige Jamaicaanse rum',
  'Amontillado Sherry': 'Amontillado sherry',
  Angostura: 'Angostura',
  'Amargo bitters': 'Amargo bitters',
  'Aromatic Bitters': 'Aromatische bitters',
  Baileys: 'Baileys',
  'Blackstrap Rum': 'Blackstrap rum',
  'Blended Aged Rum': 'Gerijpte blended rum',
  'Blended Scotch Whisky': 'Blended Scotch whisky',
  'Bourbon or Rye Whiskey': 'Bourbon of rye whiskey',
  'Brown Crème de Cacao': 'Bruine crème de cacao',
  'Brut Champagne or Prosecco': 'Brut champagne of prosecco',
  Campari: 'Campari',
  Champagne: 'Champagne',
  'Champagne (on the side)': 'Champagne (apart erbij)',
  'Cherry Brandy (Luxardo)': 'Kersenlikeur (Luxardo)',
  'Chilled Champagne': 'Gekoelde champagne',
  'Citron Vodka': 'Citroenwodka',
  'Cloudy Apple Juice': 'Troebel appelsap',
  'Coca-Cola': 'Coca-Cola',
  'Cognac or Brandy': 'Cognac of brandy',
  Cointreau: 'Cointreau',
  'Cuban Aguardiente': 'Cubaanse aguardiente',
  'Cuban Rum': 'Cubaanse rum',
  'Curaçao': 'Curaçao',
  'Demerara Rum': 'Demerara-rum',
  'Demerara Sugar Syrup': 'Demerarasiroop',
  'DOM Bénédictine': 'DOM Bénédictine',
  'Dry Gin': 'Dry gin',
  'Dry Sparkling Wine': 'Droge mousserende wijn',
  'Elderflower Liqueur or Elderflower Syrup': 'Vlierbloesemlikeur of vlierbloesemsiroop',
  'Elderflower Syrup': 'Vlierbloesemsiroop',
  'Espadín Mezcal': 'Mezcal (espadín)',
  'Fino Sherry': 'Fino sherry',
  'Fresh Cream': 'Verse room',
  'Fresh Espresso': 'Verse espresso',
  'Fresh Ginger': 'Verse gember',
  'Fresh Lime Juice': 'Vers limoensap',
  'Fresh Mint Sprigs': 'Verse munttakjes',
  'Fresh Pineapple Juice': 'Vers ananassap',
  'Freshly Squeezed Lime Juice': 'Versgeperst limoensap',
  'Gold Jamaican Rum': 'Goudkleurige Jamaicaanse rum',
  'Gold Puerto Rican Rum': 'Goudkleurige Puerto Ricaanse rum',
  'Goslings Black Seal Rum': 'Donkere rum (Goslings Black Seal)',
  'Green Crème de Menthe': 'Groene crème de menthe',
  'Honey Mix': 'Honingmix',
  'Hot Coffee': 'Hete koffie',
  'Islay Single Malt (Lagavulin 16)': 'Islay single malt (Lagavulin 16)',
  'Italian Basil': 'Italiaanse basilicum',
  'Jamaican Dark Rum': 'Donkere Jamaicaanse rum',
  'Jamaican Overproof White Rum': 'Jamaicaanse overproof witte rum',
  'Jamaican Rum': 'Jamaicaanse rum',
  'Kahlúa': 'Kahlúa',
  Lime: 'Limoen',
  'Lime, cut into wedges': 'Limoen, in partjes gesneden',
  'London Dry Gin': 'London dry gin',
  'Luxardo Maraschino': 'Maraschinolikeur (Luxardo)',
  Malibu: 'Malibu',
  'Maraschino (Luxardo)': 'Maraschinolikeur (Luxardo)',
  'Martini Bianco': 'Martini Bianco',
  'Martinique Molasses Rhum': 'Melasserum uit Martinique',
  'Mint Leaves': 'Muntblaadjes',
  'Mint Sprigs': 'Munttakjes',
  'Monin Honey Syrup': 'Honingsiroop (Monin)',
  'Old Tom Gin': 'Old Tom gin',
  'Orange Curaçao': 'Oranje curaçao',
  'Orgeat (Almond Syrup)': 'Orgeat (amandelsiroop)',
  'Palo Cortado Sherry': 'Palo cortado sherry',
  'Peach Brandy': 'Perzikbrandy',
  'Pineapple Chunks': 'Stukjes ananas',
  'Pink Grapefruit Soda': 'Roze grapefruitfrisdrank',
  'Plain Water': 'Water',
  'Plymouth Gin': 'Plymouth gin',
  'Powdered Sugar': 'Poedersuiker',
  Prosecco: 'Prosecco',
  'Raspberry Liqueur (Chambord)': 'Frambozenlikeur (Chambord)',
  'Raw Egg White': 'Rauw eiwit',
  'Raw Honey': 'Rauwe honing',
  'Red Chili Pepper': 'Rode chilipeper',
  'Reposado Tequila (100% Agave)': 'Tequila reposado (100% agave)',
  'Rhum Agricole (Martinique)': 'Rhum agricole (Martinique)',
  Rum: 'Rum',
  'Rye Whiskey or Bourbon': 'Rye whiskey of bourbon',
  'Smirnoff Vodka': 'Wodka (Smirnoff)',
  'Strong Black Tea, cooled': 'Sterke zwarte thee, afgekoeld',
  'Strong Espresso': 'Sterke espresso',
  'Sugar Cube': 'Suikerklontje',
  'Sugar Syrup': 'Suikersiroop',
  'Superfine Sugar': 'Fijne kristalsuiker',
  'Sweet Red Vermouth': 'Rode vermout',
  'Sweet Vermouth (Cinzano Rosso)': 'Rode vermout (Cinzano Rosso)',
  'Tawny Port': 'Tawny port',
  'Tequila (100% agave)': 'Tequila (100% agave)',
  'Vanilla Sugar': 'Vanillesuiker',
  'Vanilla Vodka': 'Vanillewodka',
  'White Cane Sugar': 'Witte rietsuiker',
  'White Crème de Cacao': 'Witte crème de cacao',
  'White Crème de Menthe': 'Witte crème de menthe',
  'White Cuban Rum': 'Witte Cubaanse rum',
  'White Grappa': 'Witte grappa',
  'White Peach Purée': 'Puree van witte perzik',
  'White Rum (Havana Club Profundo)': 'Witte rum (Havana Club Profundo)',
};

export const NL_LINE_NOTES = {
  '1/2 Water + 1/2 Agave Nectar': 'half water, half agavenectar',
  Chilled: 'gekoeld',
  leaves: 'blaadjes',
  muddled: 'gemuddeld',
  'Persian lime': 'Perzische limoen',
  'replace water with chamomile': 'kamille-infusie in plaats van water',
  'Shiraz or Malbec': 'shiraz of malbec',
  'thinly sliced': 'in dunne plakjes',
  'thinly sliced, muddled': 'in dunne plakjes, gemuddeld',
};
