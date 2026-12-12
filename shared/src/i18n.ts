/**
 * Runtime internationalization for both clients (Angular web + Expo mobile).
 *
 * `Locale` is the single language axis for the whole product: it selects the catalog display
 * overlay (see {@link applyCatalogTranslations}) AND the UI chrome strings below. English is the
 * canonical id space; Dutch is the default display language.
 *
 * All user-facing chrome lives in one place — {@link UI_STRINGS} — so the two apps stay in step and
 * every concept has exactly one wording per language (no more "kast" vs "bar", or four spellings of
 * "you're missing an ingredient"). Interpolated / pluralized phrases are functions so word order can
 * differ per language.
 */

/** Display language. English is the canonical id space; a Dutch overlay carries the same `version`. */
export type Locale = 'en' | 'nl';

/** The languages offered in the in-app switcher, in display order. */
export const LOCALES: readonly Locale[] = ['nl', 'en'];

/** Default display language when nothing is stored. */
export const DEFAULT_LOCALE: Locale = 'nl';

/** Short native name for each language, for the switcher. */
export const LOCALE_NAMES: Record<Locale, string> = {
  nl: 'Nederlands',
  en: 'English',
};

/** Two-letter code shown on a compact toggle. */
export const LOCALE_SHORT: Record<Locale, string> = {
  nl: 'NL',
  en: 'EN',
};

/** One step of the manual install on iOS: `lead`, then the button's name in bold, then `tail`. */
export interface InstallStep {
  lead: string;
  label: string;
  tail: string;
}

/** The full shape of the UI string table. Both apps consume the same keys. */
export interface UiStrings {
  /** Brand + generic words reused across screens. */
  common: {
    appName: string;
    tagline: string;
    cocktails: string;
    edit: string;
    delete: string;
    cancel: string;
    save: string;
    saving: string;
    add: string;
    back: string;
    next: string;
    ok: string;
    close: string;
    none: string;
    /** A variation's byline: it is a recipe of the named cocktail with one ingredient swapped. */
    variationOf: (name: string) => string;
    optional: string;
    loading: string;
    ingredientsWord: string;
  };
  /** Top navigation / bottom tab bar. */
  nav: {
    home: string;
    discover: string;
    myBar: string;
    cocktails: string;
    technique: string;
    surpriseMe: string;
    lightMode: string;
    darkMode: string;
    toggleTheme: string;
    /**
     * Accessible name of the language toggle, which shows only a code ("EN"). It starts with that
     * code, so someone using speech input can say what they see (WCAG 2.5.3, label in name).
     */
    toggleLanguage: (code: string, language: string) => string;
    menu: string;
    brandHome: string;
    install: string;
    account: string;
    login: string;
  };
  /**
   * The "Ontdek" home screen: one drink picked for the day, what the bar makes, and a row of
   * things to learn that need no bottle. Nothing here counts up as the bar grows, and nothing
   * names a bottle to buy.
   */
  home: {
    /** First run, before the bar holds anything. */
    welcome: string;
    heroTitle: string;
    heroLede: string;
    buildBar: string;
    browseFirst: string;
    howTitle: string;
    howSteps: readonly { title: string; body: string }[];
    classicsTitle: string;
    /** The eyebrow over the day's pick; changes with the hour, so the screen feels like a menu. */
    greeting: (hour: number) => string;
    pickToday: string;
    /** When nothing in the bar is complete yet, the pick comes from the whole menu instead. */
    pickFromMenu: string;
    pickAnother: string;
    toRecipe: string;
    cocktailsCount: (n: number) => string;
    learnTitle: string;
    learnLede: string;
    techniqueEyebrow: string;
    drillLine: (seconds: number | null) => string;
    toLesson: string;
    familyEyebrow: string;
    familyExamples: (names: readonly string[]) => string;
    toFamily: string;
  };
  /**
   * The technique lessons — the reason to open the app that is not a bottle. Every drill is
   * alcohol-free, and there is deliberately no progress vocabulary here: no "completed", no level.
   */
  technique: {
    intro: string;
    why: string;
    how: string;
    wrong: string;
    tell: string;
    practise: string;
    /** Label above the drill's kit. */
    youNeed: string;
    seconds: (n: number) => string;
    usedIn: string;
    usedInCount: (n: number) => string;
    noMethod: string;
    notFound: string;
    allLessons: string;
  };
  /**
   * Structural families — the template underneath a drink (sour, highball, spirit-forward…). One
   * line on every recipe, plus a small section of its own so that line has somewhere to lead.
   */
  family: {
    eyebrow: string;
    title: string;
    intro: string;
    ratio: string;
    about: string;
    othersInFamily: (n: number) => string;
    inFamily: (n: number) => string;
    recipesIn: string;
    allFamilies: string;
    notFound: string;
  };
  /** "Did you know?" trivia — on the home card, and on the recipe or ingredient it belongs to. */
  facts: {
    eyebrow: string;
    next: string;
    readMore: (name: string) => string;
  };
  /** First-run wizard. */
  wizard: {
    step: (n: number, total: number) => string;
    progressLabel: string;
    skip: string;
    emptyCategory: string;
    back: string;
    next: string;
    finish: string;
    staplesTitle: string;
    staplesHint: string;
    spiritsTitle: string;
    spiritsHint: string;
    /** The garnish pane: last, and the only step whose ticks never change what you can make. */
    garnishTitle: string;
    garnishHint: string;
    searchPlaceholder: string;
    searchResults: string;
    searchEmpty: string;
    showAll: (n: number) => string;
    showLess: string;
    /** Live payoff under the buttons: what the ticks so far already buy you. */
    makeable: (n: number) => string;
    almost: (n: number) => string;
    nothingYet: string;
  };
  /** "Mijn bar" — the stock editor (route/component was "Mijn kast"/Cabinet). */
  bar: {
    title: string;
    sub: string;
    youCanMake: (n: number) => string;
    selected: (n: number) => string;
    /** The bar's settings (the analytics switch). They live here, not on the home screen. */
    settingsTitle: string;
    shareStats: string;
    shareStatsHint: string;
    /** The button beside the "Mijn bar" title that (re)runs the first-run wizard. */
    startWizard: string;
    /** Mijn bar's link to the page where you tick what you have, and that page's title. */
    editIngredients: string;
    ingredientsTitle: string;
    /** The makeable list on Mijn bar: its family chips, "show all" and the empty state. */
    filterLabel: string;
    filterAll: string;
    filterAlcoholFree: string;
    noneInFilter: string;
    showAll: (n: number) => string;
    showFewer: string;
    emptyTitle: string;
    emptyBody: string;
  };
  /** Cocktail list. */
  list: {
    title: string;
    searchPlaceholder: string;
    onlyFavorites: string;
    new: string;
    edit: string;
    delete: string;
    emptyTitle: string;
    emptyFavorites: string;
    emptySearch: string;
    emptyAlcoholFree: string;
    filterBySpirit: string;
    alcoholFree: string;
    sortBy: string;
    sortNameAsc: string;
    sortNameDesc: string;
    sortDifficulty: string;
    clearFilters: string;
    confirmDelete: (name: string) => string;
    deleted: string;
  };
  /** Cocktail detail. */
  detail: {
    /** The back link: it returns to wherever you came from, so it cannot name a page. */
    back: string;
    garnishPrefix: string;
    /** Under the garnish heading: these lines never decide whether you can make the drink. */
    garnishNote: string;
    favorite: string;
    saveFavorite: string;
    print: string;
    edit: string;
    /** Plain statement; the banner draws its own check icon, so no ✓ in the string. */
    haveAll: string;
    youStillMiss: (names: string) => string;
    addToBar: string;
    ingredients: string;
    /** The servings stepper: the group's name, and its two buttons. */
    servings: string;
    less: string;
    more: string;
    glasses: (n: number) => string;
    optional: string;
    /** Accessible name of the check mark on an ingredient line you already have; not shown as text. */
    inBar: string;
    /** Under a recipe line a substitute covers: which of your own ingredients stands in. */
    usingFromBar: (name: string) => string;
    add: string;
    preparation: string;
    noInstructions: string;
    tips: string;
    variations: string;
    viewRecipe: string;
    notFoundTitle: string;
    backToCollection: string;
    confirmDelete: (name: string) => string;
    deleted: string;
  };
  /** Cocktail card (grid tile). */
  card: {
    removeFavorite: string;
    addFavorite: string;
    makeNow: string;
    /** "Nu te maken", when a substitute covers one of the lines. */
    makeNowWith: (name: string) => string;
    /** The quiet line on a card that shows no status, naming the substitute it uses. */
    withIngredient: (name: string) => string;
    missName: (name: string) => string;
    missMany: (n: number) => string;
  };
  /** Cocktail editor form (admin). */
  form: {
    backToCocktails: string;
    editTitle: string;
    newTitle: string;
    name: string;
    nameRequired: string;
    description: string;
    imageUrl: string;
    imageUrlPlaceholder: string;
    imageUrlHint: string;
    glass: string;
    none: string;
    method: string;
    difficulty: string;
    garnish: string;
    garnishPlaceholder: string;
    servings: string;
    tags: string;
    removeTag: (tag: string) => string;
    newTagPlaceholder: string;
    ingredients: string;
    removeLine: string;
    noIngredients: string;
    ingredient: string;
    amount: string;
    unit: string;
    optional: string;
    addLine: string;
    preparation: string;
    preparationPlaceholder: string;
    preparationHint: string;
    saving: string;
    save: string;
    cancel: string;
    updated: string;
    saved: string;
  };
  /** Ingredient catalog / editor. */
  ingredients: {
    eyebrow: string;
    title: string;
    ledeAdmin: string;
    ledeUser: string;
    name: string;
    category: string;
    none: string;
    staple: string;
    update: string;
    add: string;
    cancel: string;
    loading: string;
    stapleTag: string;
    /** On an ingredient with no tile of its own: the stock item you tick for it instead. */
    madeFromTag: (stockItem: string) => string;
    edit: string;
    delete: string;
    empty: string;
    toWizard: string;
    updated: string;
    added: string;
    confirmDelete: (name: string) => string;
    deleted: string;
  };
  /** Shared confirm dialog defaults. */
  confirm: {
    title: string;
    cancel: string;
    confirm: string;
  };
  /**
   * Flat confirmations after a cabinet change. Deliberately plain: the app states what changed and
   * never celebrates an acquisition, so there is no "+N unlocked" string here by design.
   */
  toast: {
    added: (name: string) => string;
    addedMany: (n: number) => string;
    removed: (name: string) => string;
  };
  /** API / data errors and the snackbar dismiss action. */
  errors: {
    network: string;
    invalid: string;
    notFound: string;
    exists: string;
    rateLimit: string;
    generic: string;
    readOnly: string;
    noCocktails: string;
    dismiss: string;
  };
  /**
   * The guest menu (docs/plans/gastenmenu.md): the host's screen that makes a QR code, and the
   * guest's `/menu` page it opens. Guests see names and ingredients, never a recipe.
   */
  guestMenu: {
    /** The quiet button on Mijn bar, and the host screen's heading. */
    open: string;
    hostTitle: string;
    hostIntro: string;
    backToBar: string;
    titleLabel: string;
    /** What the guest sees when the host left the title empty. */
    defaultTitle: string;
    onMenu: (n: number, total: number) => string;
    tickAll: string;
    untickAll: string;
    pickLabel: string;
    longHint: string;
    noneTicked: string;
    qrLabel: string;
    scanHint: string;
    linkLabel: string;
    copy: string;
    copied: string;
    copyManual: string;
    share: string;
    preview: string;
    hostEmptyTitle: string;
    hostEmptyBody: string;
    hostEmptyCta: string;
    /** The guest's page. */
    eyebrow: string;
    count: (n: number) => string;
    filterLabel: string;
    alcoholFree: string;
    /** Section heading for a drink without a family. */
    other: string;
    emptyTitle: string;
    emptyBody: string;
    showToBar: string;
    /** The order card's back link, named after where it goes. */
    backToMenu: string;
  };
  /** The bar that offers a newly deployed version of the app. */
  update: {
    title: string;
    body: string;
    action: string;
    busy: string;
  };
  /** The sheet that offers to put the app on a phone's home screen. */
  install: {
    title: string;
    body: string;
    install: string;
    notNow: string;
    gotIt: string;
    /** iOS has no install API, so the sheet lists Safari's own steps, named as iOS names them. */
    iosShare: InstallStep;
    iosAddToHome: InstallStep;
    iosConfirm: InstallStep;
  };
  /** The optional account screen (only when accounts are switched on). */
  account: {
    signedIn: string;
    syncing: string;
    logout: string;
    deleteAccount: string;
    login: string;
    register: string;
    intro: string;
    email: string;
    emailInvalid: string;
    password: string;
    passwordTooShort: string;
    toRegister: string;
    toLogin: string;
    signedInToast: string;
    signedOutToast: string;
    deleteMessage: string;
    deleteConfirm: string;
    deleted: string;
  };
  /** Browser tab / screen titles. */
  titles: {
    discover: string;
    buildBar: string;
    myBar: string;
    myIngredients: string;
    ingredients: string;
    newCocktail: string;
    editCocktail: string;
    cocktails: string;
    technique: string;
    families: string;
    guestMenu: string;
    guestMenuHost: string;
  };
}

/** "A", "A en B", "A, B en C" — a list the way a sentence says it. */
function joinNames(names: readonly string[], and: string): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
}

const nl: UiStrings = {
  common: {
    appName: 'Barkaart',
    tagline: 'wat kun je maken?',
    cocktails: 'Cocktails',
    edit: 'Bewerk',
    delete: 'Verwijder',
    cancel: 'Annuleren',
    save: 'Opslaan',
    saving: 'Bezig…',
    add: 'Toevoegen',
    back: 'Terug',
    next: 'Volgende',
    ok: 'Oké',
    close: 'Sluiten',
    none: 'Geen',
    variationOf: (name) => `Variatie op ${name}`,
    optional: 'optioneel',
    loading: 'Laden…',
    ingredientsWord: 'ingrediënten',
  },
  nav: {
    home: 'Home',
    discover: 'Ontdek',
    myBar: 'Mijn bar',
    cocktails: 'Cocktails',
    technique: 'Techniek',
    surpriseMe: 'Verras me',
    lightMode: 'Lichte modus',
    darkMode: 'Donkere modus',
    toggleTheme: 'Wissel thema',
    toggleLanguage: (code, language) => `${code}, wissel naar ${language}`,
    menu: 'Menu',
    brandHome: 'Barkaart home',
    install: 'Installeer Barkaart',
    account: 'Account',
    login: 'Inloggen',
  },
  home: {
    welcome: 'Welkom bij Barkaart',
    heroTitle: 'Wat staat er<br />in jouw bar?',
    heroLede:
      'Vink aan wat je in huis hebt (sterke drank, mixers, dat ene flesje achterin), en Barkaart laat meteen zien welke cocktails je <em>nu</em> kunt maken.',
    buildBar: 'Stel je bar samen',
    browseFirst: 'Bekijk cocktails',
    howTitle: 'Zo werkt het',
    howSteps: [
      {
        title: 'Vink aan wat je hebt',
        body: 'Sterke drank, sappen, siropen, dat ene flesje achterin. Een minuut werk, en je kunt het altijd bijwerken.',
      },
      {
        title: 'Zie wat je kunt maken',
        body: 'Barkaart zet de recepten klaar die compleet zijn met wat er al staat.',
      },
      {
        title: 'Leer de vorm',
        body: 'Elke klassieker is een van negen vormen. Ken je de vorm, dan heb je het recept niet meer nodig.',
      },
    ],
    classicsTitle: 'Een paar klassiekers om mee te beginnen',
    greeting: (h) =>
      h < 6 ? 'Nog wakker?' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond',
    pickToday: 'Op de kaart vandaag',
    pickFromMenu: 'Uit de kaart vandaag',
    pickAnother: 'Iets anders',
    toRecipe: 'Naar het recept',
    cocktailsCount: (n) => `${n} ${n === 1 ? 'cocktail' : 'cocktails'}`,
    learnTitle: 'Achter de bar',
    learnLede: 'Elke dag iets anders, en er komt geen fles aan te pas.',
    techniqueEyebrow: 'Techniek van de dag',
    drillLine: (s) =>
      s === null ? 'Met een oefening zonder fles' : `Met een oefening van ${s} seconden, zonder fles`,
    toLesson: 'Naar de les',
    familyEyebrow: 'De vorm van de dag',
    familyExamples: (names) => `Bijvoorbeeld ${joinNames(names, 'en')}.`,
    toFamily: 'Bekijk de familie',
  },
  technique: {
    intro: 'Zes technieken waarmee je elk recept kunt maken. Elke methode heeft een oefening.',
    why: 'Waarom',
    how: 'Zo doe je het',
    wrong: 'Waar het misgaat',
    tell: 'Hoe je weet dat het goed is',
    practise: 'Oefenen',
    youNeed: 'Je hebt nodig',
    seconds: (n) => `${n} seconden`,
    usedIn: 'Recepten waarin je dit gebruikt',
    usedInCount: (n) => `${n} ${n === 1 ? 'recept' : 'recepten'}`,
    noMethod: 'Geldt voor elk recept',
    notFound: 'Deze les bestaat niet.',
    allLessons: 'Alle lessen',
  },
  family: {
    eyebrow: 'De vorm',
    title: 'Families',
    intro:
      'Bijna elke klassieker is één van negen vormen. Ken je de vorm, dan kun je erbinnen improviseren zonder recept.',
    ratio: 'Verhouding',
    about: 'Wat het is',
    othersInFamily: (n) => (n === 1 ? 'Nog 1 in deze familie ›' : `Nog ${n} in deze familie ›`),
    inFamily: (n) => `${n} ${n === 1 ? 'recept' : 'recepten'}`,
    recipesIn: 'Recepten in deze familie',
    allFamilies: 'Alle families',
    notFound: 'Deze familie bestaat niet.',
  },
  facts: {
    eyebrow: 'Wist je dat?',
    next: 'Nog een weetje →',
    readMore: (name) => `Bekijk ${name} ›`,
  },
  wizard: {
    step: (n, total) => `Stap ${n} van ${total}`,
    progressLabel: 'Voortgang',
    skip: 'Overslaan',
    emptyCategory: 'Niets in deze categorie past bij wat je hebt gekozen. Tik op “toon alles”.',
    back: 'Terug',
    next: 'Volgende',
    finish: 'Klaar, toon mijn bar',
    staplesTitle: 'Dit heb je vast al in huis',
    staplesHint: 'Suiker, siroop, bruiswater… vink aan wat klopt. We hebben alvast wat aangevinkt.',
    spiritsTitle: 'Welke sterke drank staat er?',
    spiritsHint: 'Begin hier: daarna vragen we alleen nog naar wat bij je sterke drank past.',
    garnishTitle: 'En voor de garnering?',
    garnishHint: 'Nooit nodig om een drankje te maken, wel leuk om te weten wat je in huis hebt.',
    searchPlaceholder: 'Zoek een ingrediënt…',
    searchResults: 'Zoekresultaten',
    searchEmpty: 'Niets gevonden.',
    showAll: (n) => `Toon alles (${n} meer)`,
    showLess: 'Toon minder',
    makeable: (n) => `Hiermee maak je al ${n} ${n === 1 ? 'cocktail' : 'cocktails'}`,
    almost: (n) =>
      `${n} ${n === 1 ? 'cocktail is' : 'cocktails zijn'} nog één ingrediënt van je af`,
    nothingYet: 'Vink aan wat je in huis hebt.',
  },
  bar: {
    title: 'Mijn bar',
    sub: 'Vink aan wat je in huis hebt',
    youCanMake: (n) => `Je kunt ${n} ${n === 1 ? 'cocktail' : 'cocktails'} maken`,
    selected: (n) => `${n} ${n === 1 ? 'ingrediënt' : 'ingrediënten'} geselecteerd`,
    settingsTitle: 'Instellingen',
    shareStats: 'Anonieme statistieken delen',
    shareStatsHint:
      'Alleen tellingen van welke recepten en ingrediënten gebruikt worden, zonder iets dat naar jou te herleiden is.',
    startWizard: 'Start wizard',
    editIngredients: 'Ingrediënten bijwerken',
    ingredientsTitle: 'Ingrediënten',
    filterLabel: 'Filter op familie',
    filterAll: 'Alles',
    filterAlcoholFree: 'Zonder alcohol',
    noneInFilter: 'Niets in deze selectie.',
    showAll: (n) => `Toon alle ${n}`,
    showFewer: 'Toon minder',
    emptyTitle: 'Nog niks helemaal compleet.',
    emptyBody: 'Vink aan wat je in huis hebt, dan zie je hier wat je ermee kunt maken.',
  },
  list: {
    title: 'Alle cocktails',
    searchPlaceholder: 'Zoek op naam of ingrediënt…',
    onlyFavorites: 'Alleen favorieten',
    new: 'Nieuw',
    edit: 'Bewerk',
    delete: 'Verwijder',
    emptyTitle: 'Niets gevonden',
    emptyFavorites: 'Je hebt nog geen favorieten. Tik op het hartje van een cocktail.',
    emptySearch: 'Pas je zoekopdracht of filters aan.',
    emptyAlcoholFree: 'Nog geen alcoholvrije recepten in de collectie.',
    filterBySpirit: 'Filter op basissterk',
    alcoholFree: 'Alcoholvrij',
    sortBy: 'Sorteer op',
    sortNameAsc: 'Naam A–Z',
    sortNameDesc: 'Naam Z–A',
    sortDifficulty: 'Moeilijkheid',
    clearFilters: 'Wis filters',
    confirmDelete: (name) => `Cocktail "${name}" verwijderen?`,
    deleted: 'Cocktail verwijderd',
  },
  detail: {
    back: 'Terug',
    garnishPrefix: 'Garnering',
    garnishNote: 'niet nodig om te maken',
    favorite: 'Favoriet',
    saveFavorite: 'Bewaar',
    print: 'Print',
    edit: 'Bewerk',
    haveAll: 'Je hebt alles in huis',
    youStillMiss: (names) => `Je mist nog ${names}`,
    addToBar: '+ Toevoegen aan mijn bar',
    ingredients: 'Ingrediënten',
    servings: 'Aantal glazen',
    less: 'Minder',
    more: 'Meer',
    glasses: (n) => `${n} ${n === 1 ? 'glas' : 'glazen'}`,
    optional: 'optioneel',
    inBar: 'In je bar',
    usingFromBar: (name) => `Met ${name} uit je bar`,
    add: '+ Toevoegen',
    preparation: 'Bereiding',
    noInstructions: 'Geen instructies opgegeven.',
    tips: 'Tips',
    variations: 'Variaties',
    viewRecipe: 'Bekijk recept ›',
    notFoundTitle: 'Deze cocktail bestaat niet (meer)',
    backToCollection: 'Terug naar de collectie',
    confirmDelete: (name) => `Cocktail "${name}" verwijderen?`,
    deleted: 'Cocktail verwijderd',
  },
  card: {
    removeFavorite: 'Verwijder uit favorieten',
    addFavorite: 'Voeg toe aan favorieten',
    makeNow: 'Nu te maken',
    makeNowWith: (name) => `Nu te maken, met ${name}`,
    withIngredient: (name) => `met ${name}`,
    missName: (name) => `Mist ${name}`,
    missMany: (n) => `Mist ${n} ingrediënten`,
  },
  form: {
    backToCocktails: 'Cocktails',
    editTitle: 'Cocktail bewerken',
    newTitle: 'Nieuwe cocktail',
    name: 'Naam',
    nameRequired: 'Naam is verplicht',
    description: 'Omschrijving',
    imageUrl: 'Afbeelding-URL (optioneel)',
    imageUrlPlaceholder: 'https://…',
    imageUrlHint: 'Leeg laten? Dan tonen we een stijlvol standaardbeeld.',
    glass: 'Glas',
    none: 'Geen',
    method: 'Methode',
    difficulty: 'Niveau',
    garnish: 'Garnering',
    garnishPlaceholder: 'bv. schijfje limoen',
    servings: 'Aantal glazen',
    tags: 'Tags',
    removeTag: (tag) => `verwijder ${tag}`,
    newTagPlaceholder: 'Nieuwe tag…',
    ingredients: 'Ingrediënten',
    removeLine: 'verwijder',
    noIngredients: 'Nog geen ingrediënten toegevoegd.',
    ingredient: 'Ingrediënt',
    amount: 'Hoeveelheid',
    unit: 'Eenheid',
    optional: 'Optioneel',
    addLine: 'Toevoegen',
    preparation: 'Bereiding',
    preparationPlaceholder: 'Eén stap per regel',
    preparationHint: 'Eén stap per regel.',
    saving: 'Bezig…',
    save: 'Opslaan',
    cancel: 'Annuleren',
    updated: 'Cocktail bijgewerkt',
    saved: 'Cocktail opgeslagen',
  },
  ingredients: {
    eyebrow: 'De catalogus',
    title: 'Ingrediënten',
    ledeAdmin:
      'De bouwstenen van je bar. Markeer wat de meeste mensen in huis hebben als basis. Die staan vooraan in de wizard.',
    ledeUser: 'De bouwstenen van je bar: alle ingrediënten in de catalogus.',
    name: 'Naam',
    category: 'Categorie',
    none: 'Geen',
    staple: 'Basis',
    update: 'Bijwerken',
    add: 'Toevoegen',
    cancel: 'Annuleren',
    loading: 'Laden…',
    stapleTag: 'basis',
    madeFromTag: (stockItem) => `in je bar via ${stockItem}`,
    edit: 'bewerk',
    delete: 'verwijder',
    empty: 'Nog geen ingrediënten. Voeg je eerste hierboven toe.',
    toWizard: 'Naar de wizard',
    updated: 'Ingrediënt bijgewerkt',
    added: 'Ingrediënt toegevoegd',
    confirmDelete: (name) => `Ingrediënt "${name}" verwijderen?`,
    deleted: 'Ingrediënt verwijderd',
  },
  confirm: {
    title: 'Bevestigen',
    cancel: 'Annuleren',
    confirm: 'Verwijderen',
  },
  toast: {
    added: (name) => `${name} staat nu in je bar`,
    addedMany: (n) => `${n} ingrediënten toegevoegd`,
    removed: (name) => `${name} staat niet meer in je bar`,
  },
  errors: {
    network: 'Geen verbinding met de server. Draait de backend?',
    invalid: 'Ongeldige invoer.',
    notFound: 'Niet gevonden.',
    exists: 'Bestaat al.',
    rateLimit: 'Even rustig aan, te veel verzoeken.',
    generic: 'Er ging iets mis. Probeer het opnieuw.',
    readOnly: 'De catalogus is alleen-lezen in deze omgeving.',
    noCocktails: 'Er zijn nog geen cocktails.',
    dismiss: 'Sluiten',
  },
  guestMenu: {
    open: 'Gastenmenu',
    hostTitle: 'Gastenmenu',
    hostIntro:
      'Vink aan wat je vanavond wilt schenken. Gasten scannen de code en kiezen op hun eigen telefoon. Hun keuze laten ze aan jou zien.',
    backToBar: 'Mijn bar',
    titleLabel: 'Titel van de kaart',
    defaultTitle: 'Menukaart',
    onMenu: (n, total) => `${n} van ${total} op de kaart`,
    tickAll: 'Alles aanvinken',
    untickAll: 'Alles uitvinken',
    pickLabel: 'Wat op de kaart staat',
    longHint: 'Een kortere kaart geeft een eenvoudigere code, en die scant makkelijker.',
    noneTicked: 'Vink minstens één drankje aan, dan verschijnt hier de code.',
    qrLabel: 'QR-code naar de menukaart',
    scanHint: 'Gasten scannen de code met hun camera. Ze moeten op hetzelfde wifinetwerk zitten als deze bar.',
    linkLabel: 'Link naar de menukaart',
    copy: 'Kopieer link',
    copied: 'Gekopieerd',
    copyManual: 'Kopiëren lukt hier niet automatisch. De link is geselecteerd, kopieer hem zelf.',
    share: 'Deel',
    preview: 'Bekijk de kaart',
    hostEmptyTitle: 'Nog niets om op de kaart te zetten.',
    hostEmptyBody: 'Vink aan wat je in huis hebt, dan staat hier wat je kunt schenken.',
    hostEmptyCta: 'Ingrediënten bijwerken',
    eyebrow: 'Menukaart',
    count: (n) => `${n} ${n === 1 ? 'drankje' : 'drankjes'}`,
    filterLabel: 'Filter de kaart',
    alcoholFree: 'Alcoholvrij',
    other: 'Overig',
    emptyTitle: 'Deze kaart is leeg.',
    emptyBody: 'Vraag de bar om een nieuwe code.',
    showToBar: 'Laat dit zien aan de bar',
    backToMenu: 'Menukaart',
  },
  update: {
    title: 'Nieuwe versie beschikbaar',
    body: 'Vernieuw om de laatste Barkaart te laden.',
    action: 'Vernieuwen',
    busy: 'Bezig…',
  },
  install: {
    title: 'Installeer Barkaart',
    body: 'Zet Barkaart op je beginscherm: snel te openen en werkt offline.',
    install: 'Installeren',
    notNow: 'Niet nu',
    gotIt: 'Begrepen',
    iosShare: { lead: 'Tik op', label: 'Delen', tail: 'onderin je scherm.' },
    iosAddToHome: { lead: 'Kies', label: 'Zet op beginscherm', tail: '.' },
    iosConfirm: { lead: 'Tik op', label: 'Voeg toe', tail: '. Klaar.' },
  },
  account: {
    signedIn: 'Ingelogd',
    syncing: 'Je bar en favorieten synchroniseren over je apparaten.',
    logout: 'Uitloggen',
    deleteAccount: 'Account verwijderen',
    login: 'Inloggen',
    register: 'Account aanmaken',
    intro:
      'Sla je bar en favorieten op en synchroniseer ze over je apparaten. Optioneel: de app werkt ook zonder account.',
    email: 'E-mailadres',
    emailInvalid: 'Voer een geldig e-mailadres in.',
    password: 'Wachtwoord',
    passwordTooShort: 'Minstens 8 tekens.',
    toRegister: 'Nog geen account? Maak er een aan',
    toLogin: 'Al een account? Log in',
    signedInToast: 'Je bent ingelogd. Synchroniseren gestart.',
    signedOutToast: 'Uitgelogd. Je bar blijft op dit apparaat bewaard.',
    deleteMessage:
      'Weet je zeker dat je je account en alle gesynchroniseerde gegevens definitief wilt verwijderen? Dit kan niet ongedaan worden gemaakt.',
    deleteConfirm: 'Verwijderen',
    deleted: 'Account verwijderd.',
  },
  titles: {
    discover: 'Ontdek · Barkaart',
    buildBar: 'Stel je bar samen · Barkaart',
    myBar: 'Mijn bar · Barkaart',
    myIngredients: 'Mijn ingrediënten · Barkaart',
    ingredients: 'Ingrediënten · Barkaart',
    newCocktail: 'Nieuwe cocktail · Barkaart',
    editCocktail: 'Cocktail bewerken · Barkaart',
    cocktails: 'Cocktails · Barkaart',
    technique: 'Techniek · Barkaart',
    families: 'Families · Barkaart',
    guestMenu: 'Menukaart · Barkaart',
    guestMenuHost: 'Gastenmenu · Barkaart',
  },
};

const en: UiStrings = {
  common: {
    appName: 'Barkaart',
    tagline: 'what can you make?',
    cocktails: 'Cocktails',
    edit: 'Edit',
    delete: 'Delete',
    cancel: 'Cancel',
    save: 'Save',
    saving: 'Saving…',
    add: 'Add',
    back: 'Back',
    next: 'Next',
    ok: 'OK',
    close: 'Close',
    none: 'None',
    variationOf: (name) => `Variation of ${name}`,
    optional: 'optional',
    loading: 'Loading…',
    ingredientsWord: 'ingredients',
  },
  nav: {
    home: 'Home',
    discover: 'Discover',
    myBar: 'My bar',
    cocktails: 'Cocktails',
    technique: 'Technique',
    surpriseMe: 'Surprise me',
    lightMode: 'Light mode',
    darkMode: 'Dark mode',
    toggleTheme: 'Toggle theme',
    toggleLanguage: (code, language) => `${code}, switch to ${language}`,
    menu: 'Menu',
    brandHome: 'Barkaart home',
    install: 'Install Barkaart',
    account: 'Account',
    login: 'Log in',
  },
  home: {
    welcome: 'Welcome to Barkaart',
    heroTitle: "What's in<br />your bar?",
    heroLede:
      "Tick what you have on hand (spirits, mixers, that one bottle at the back), and Barkaart shows you right away which cocktails you can make <em>now</em>.",
    buildBar: 'Build your bar',
    browseFirst: 'Browse cocktails',
    howTitle: 'How it works',
    howSteps: [
      {
        title: 'Tick what you have',
        body: 'Spirits, juices, syrups, that one bottle at the back. A minute of work, and you can update it any time.',
      },
      {
        title: 'See what you can make',
        body: 'Barkaart lines up the recipes that are complete with what is already there.',
      },
      {
        title: 'Learn the shape',
        body: 'Every classic is one of nine shapes. Know the shape and you no longer need the recipe.',
      },
    ],
    classicsTitle: 'A few classics to start with',
    greeting: (h) =>
      h < 6 ? 'Still up?' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening',
    pickToday: 'On the menu today',
    pickFromMenu: 'From the menu today',
    pickAnother: 'Something else',
    toRecipe: 'See the recipe',
    cocktailsCount: (n) => `${n} ${n === 1 ? 'cocktail' : 'cocktails'}`,
    learnTitle: 'Behind the bar',
    learnLede: 'Something different every day, and no bottle involved.',
    techniqueEyebrow: 'Technique of the day',
    drillLine: (s) =>
      s === null ? 'With a drill that needs no bottle' : `With a ${s}-second drill that needs no bottle`,
    toLesson: 'Open the lesson',
    familyEyebrow: 'Shape of the day',
    familyExamples: (names) => `For example ${joinNames(names, 'and')}.`,
    toFamily: 'See the family',
  },
  technique: {
    intro: 'Six techniques that make every recipe. Each method has a drill.',
    why: 'Why',
    how: 'How to do it',
    wrong: 'Where it goes wrong',
    tell: 'How you know it worked',
    practise: 'Practise',
    youNeed: 'You need',
    seconds: (n) => `${n} seconds`,
    usedIn: 'Recipes that use this',
    usedInCount: (n) => `${n} ${n === 1 ? 'recipe' : 'recipes'}`,
    noMethod: 'Applies to every recipe',
    notFound: 'No such lesson.',
    allLessons: 'All lessons',
  },
  family: {
    eyebrow: 'The shape',
    title: 'Families',
    intro:
      'Almost every classic is one of nine shapes. Know the shape and you can improvise inside it without a recipe.',
    ratio: 'Ratio',
    about: 'What it is',
    othersInFamily: (n) => (n === 1 ? '1 more in this family ›' : `${n} more in this family ›`),
    inFamily: (n) => `${n} ${n === 1 ? 'recipe' : 'recipes'}`,
    recipesIn: 'Recipes in this family',
    allFamilies: 'All families',
    notFound: 'That family does not exist.',
  },
  facts: {
    eyebrow: 'Did you know?',
    next: 'Another one →',
    readMore: (name) => `See ${name} ›`,
  },
  wizard: {
    step: (n, total) => `Step ${n} of ${total}`,
    progressLabel: 'Progress',
    skip: 'Skip',
    emptyCategory: 'Nothing here fits what you picked. Tap “show all”.',
    back: 'Back',
    next: 'Next',
    finish: 'Done, show my bar',
    staplesTitle: 'You probably have these already',
    staplesHint: "Sugar, syrup, soda water… tick what's right. We've pre-checked a few.",
    spiritsTitle: 'Which spirits do you have?',
    spiritsHint: 'Start here: after this we only ask about what goes with your spirits.',
    garnishTitle: 'And for the garnish?',
    garnishHint: "Never needed to make a drink, but good to know what's in the house.",
    searchPlaceholder: 'Search an ingredient…',
    searchResults: 'Search results',
    searchEmpty: 'Nothing found.',
    showAll: (n) => `Show all (${n} more)`,
    showLess: 'Show less',
    makeable: (n) => `That already makes ${n} ${n === 1 ? 'cocktail' : 'cocktails'}`,
    almost: (n) => `${n} ${n === 1 ? 'cocktail is' : 'cocktails are'} one ingredient away`,
    nothingYet: 'Tick what you have on hand.',
  },
  bar: {
    title: 'My bar',
    sub: 'Tick what you have on hand',
    youCanMake: (n) => `You can make ${n} ${n === 1 ? 'cocktail' : 'cocktails'}`,
    selected: (n) => `${n} ${n === 1 ? 'ingredient' : 'ingredients'} selected`,
    settingsTitle: 'Settings',
    shareStats: 'Share anonymous statistics',
    shareStatsHint:
      'Only counts of which recipes and ingredients get used, with nothing that can be traced back to you.',
    startWizard: 'Start wizard',
    editIngredients: 'Update ingredients',
    ingredientsTitle: 'Ingredients',
    filterLabel: 'Filter by family',
    filterAll: 'All',
    filterAlcoholFree: 'Alcohol-free',
    noneInFilter: 'Nothing in this selection.',
    showAll: (n) => `Show all ${n}`,
    showFewer: 'Show fewer',
    emptyTitle: 'Nothing quite complete yet.',
    emptyBody: 'Tick what you have at home and you will see here what it makes.',
  },
  list: {
    title: 'All cocktails',
    searchPlaceholder: 'Search by name or ingredient…',
    onlyFavorites: 'Favorites only',
    new: 'New',
    edit: 'Edit',
    delete: 'Delete',
    emptyTitle: 'Nothing found',
    emptyFavorites: "You don't have any favorites yet. Tap the heart on a cocktail.",
    emptySearch: 'Try adjusting your search or filters.',
    emptyAlcoholFree: 'No alcohol-free recipes in the collection yet.',
    filterBySpirit: 'Filter by base spirit',
    alcoholFree: 'Alcohol-free',
    sortBy: 'Sort by',
    sortNameAsc: 'Name A–Z',
    sortNameDesc: 'Name Z–A',
    sortDifficulty: 'Difficulty',
    clearFilters: 'Clear filters',
    confirmDelete: (name) => `Delete cocktail "${name}"?`,
    deleted: 'Cocktail deleted',
  },
  detail: {
    back: 'Back',
    garnishPrefix: 'Garnish',
    garnishNote: 'not needed to make it',
    favorite: 'Favorite',
    saveFavorite: 'Save',
    print: 'Print',
    edit: 'Edit',
    haveAll: 'You have everything you need',
    youStillMiss: (names) => `You're still missing ${names}`,
    addToBar: '+ Add to my bar',
    ingredients: 'Ingredients',
    servings: 'Servings',
    less: 'Less',
    more: 'More',
    glasses: (n) => `${n} ${n === 1 ? 'glass' : 'glasses'}`,
    optional: 'optional',
    inBar: 'In your bar',
    usingFromBar: (name) => `Using ${name} from your bar`,
    add: '+ Add',
    preparation: 'Method',
    noInstructions: 'No instructions provided.',
    tips: 'Tips',
    variations: 'Variations',
    viewRecipe: 'View recipe ›',
    notFoundTitle: "This cocktail doesn't exist (anymore)",
    backToCollection: 'Back to the collection',
    confirmDelete: (name) => `Delete cocktail "${name}"?`,
    deleted: 'Cocktail deleted',
  },
  card: {
    removeFavorite: 'Remove from favorites',
    addFavorite: 'Add to favorites',
    makeNow: 'Make now',
    makeNowWith: (name) => `Make now, with ${name}`,
    withIngredient: (name) => `with ${name}`,
    missName: (name) => `Missing ${name}`,
    missMany: (n) => `Missing ${n} ingredients`,
  },
  form: {
    backToCocktails: 'Cocktails',
    editTitle: 'Edit cocktail',
    newTitle: 'New cocktail',
    name: 'Name',
    nameRequired: 'Name is required',
    description: 'Description',
    imageUrl: 'Image URL (optional)',
    imageUrlPlaceholder: 'https://…',
    imageUrlHint: "Leave it blank and we'll show a stylish default image.",
    glass: 'Glass',
    none: 'None',
    method: 'Method',
    difficulty: 'Difficulty',
    garnish: 'Garnish',
    garnishPlaceholder: 'e.g. lime wheel',
    servings: 'Servings',
    tags: 'Tags',
    removeTag: (tag) => `remove ${tag}`,
    newTagPlaceholder: 'New tag…',
    ingredients: 'Ingredients',
    removeLine: 'remove',
    noIngredients: 'No ingredients added yet.',
    ingredient: 'Ingredient',
    amount: 'Amount',
    unit: 'Unit',
    optional: 'Optional',
    addLine: 'Add',
    preparation: 'Method',
    preparationPlaceholder: 'One step per line',
    preparationHint: 'One step per line.',
    saving: 'Saving…',
    save: 'Save',
    cancel: 'Cancel',
    updated: 'Cocktail updated',
    saved: 'Cocktail saved',
  },
  ingredients: {
    eyebrow: 'The catalog',
    title: 'Ingredients',
    ledeAdmin:
      'The building blocks of your bar. Mark what most people have on hand as a staple. Those come first in the wizard.',
    ledeUser: 'The building blocks of your bar: every ingredient in the catalog.',
    name: 'Name',
    category: 'Category',
    none: 'None',
    staple: 'Staple',
    update: 'Update',
    add: 'Add',
    cancel: 'Cancel',
    loading: 'Loading…',
    stapleTag: 'staple',
    madeFromTag: (stockItem) => `in your bar via ${stockItem}`,
    edit: 'edit',
    delete: 'delete',
    empty: 'No ingredients yet. Add your first one above.',
    toWizard: 'Go to the wizard',
    updated: 'Ingredient updated',
    added: 'Ingredient added',
    confirmDelete: (name) => `Delete ingredient "${name}"?`,
    deleted: 'Ingredient deleted',
  },
  confirm: {
    title: 'Confirm',
    cancel: 'Cancel',
    confirm: 'Delete',
  },
  toast: {
    added: (name) => `${name} is now in your bar`,
    addedMany: (n) => `${n} ingredients added`,
    removed: (name) => `${name} is no longer in your bar`,
  },
  errors: {
    network: 'No connection to the server. Is the backend running?',
    invalid: 'Invalid input.',
    notFound: 'Not found.',
    exists: 'Already exists.',
    rateLimit: 'Easy now, too many requests.',
    generic: 'Something went wrong. Please try again.',
    readOnly: 'The catalog is read-only in this environment.',
    noCocktails: 'There are no cocktails yet.',
    dismiss: 'Dismiss',
  },
  guestMenu: {
    open: 'Guest menu',
    hostTitle: 'Guest menu',
    hostIntro:
      'Tick what you want to pour tonight. Guests scan the code and choose on their own phone, then show you their pick.',
    backToBar: 'My bar',
    titleLabel: 'Menu title',
    defaultTitle: 'Menu',
    onMenu: (n, total) => `${n} of ${total} on the menu`,
    tickAll: 'Tick all',
    untickAll: 'Untick all',
    pickLabel: 'What is on the menu',
    longHint: 'A shorter menu gives a simpler code, which scans more easily.',
    noneTicked: 'Tick at least one drink and the code appears here.',
    qrLabel: 'QR code for the menu',
    scanHint: 'Guests scan the code with their camera. They need to be on the same Wi-Fi network as this bar.',
    linkLabel: 'Link to the menu',
    copy: 'Copy link',
    copied: 'Copied',
    copyManual: 'Copying does not work automatically here. The link is selected, copy it yourself.',
    share: 'Share',
    preview: 'View the menu',
    hostEmptyTitle: 'Nothing to put on the menu yet.',
    hostEmptyBody: 'Tick what you have at home and what you can pour shows up here.',
    hostEmptyCta: 'Update ingredients',
    eyebrow: 'Menu',
    count: (n) => `${n} ${n === 1 ? 'drink' : 'drinks'}`,
    filterLabel: 'Filter the menu',
    alcoholFree: 'Alcohol-free',
    other: 'Other',
    emptyTitle: 'This menu is empty.',
    emptyBody: 'Ask the bar for a new code.',
    showToBar: 'Show this to the bar',
    backToMenu: 'Menu',
  },
  update: {
    title: 'New version available',
    body: 'Refresh to load the latest Barkaart.',
    action: 'Refresh',
    busy: 'Refreshing…',
  },
  install: {
    title: 'Install Barkaart',
    body: 'Put Barkaart on your home screen: quick to open and works offline.',
    install: 'Install',
    notNow: 'Not now',
    gotIt: 'Got it',
    iosShare: { lead: 'Tap', label: 'Share', tail: 'at the bottom of your screen.' },
    iosAddToHome: { lead: 'Choose', label: 'Add to Home Screen', tail: '.' },
    iosConfirm: { lead: 'Tap', label: 'Add', tail: '. Done.' },
  },
  account: {
    signedIn: 'Logged in',
    syncing: 'Your bar and favorites sync across your devices.',
    logout: 'Log out',
    deleteAccount: 'Delete account',
    login: 'Log in',
    register: 'Create account',
    intro:
      'Save your bar and favorites and sync them across your devices. Optional: the app also works without an account.',
    email: 'Email address',
    emailInvalid: 'Enter a valid email address.',
    password: 'Password',
    passwordTooShort: 'At least 8 characters.',
    toRegister: 'No account yet? Create one',
    toLogin: 'Already have an account? Log in',
    signedInToast: 'You are logged in. Syncing has started.',
    signedOutToast: 'Logged out. Your bar stays saved on this device.',
    deleteMessage:
      'Are you sure you want to permanently delete your account and all synced data? This cannot be undone.',
    deleteConfirm: 'Delete',
    deleted: 'Account deleted.',
  },
  titles: {
    discover: 'Discover · Barkaart',
    buildBar: 'Build your bar · Barkaart',
    myBar: 'My bar · Barkaart',
    myIngredients: 'My ingredients · Barkaart',
    ingredients: 'Ingredients · Barkaart',
    newCocktail: 'New cocktail · Barkaart',
    editCocktail: 'Edit cocktail · Barkaart',
    cocktails: 'Cocktails · Barkaart',
    technique: 'Technique · Barkaart',
    families: 'Families · Barkaart',
    guestMenu: 'Menu · Barkaart',
    guestMenuHost: 'Guest menu · Barkaart',
  },
};

/** The UI string table for every supported locale. */
export const UI_STRINGS: Record<Locale, UiStrings> = { nl, en };

/** Look up the UI string table for a locale (falls back to the default locale). */
export function uiStrings(locale: Locale): UiStrings {
  return UI_STRINGS[locale] ?? UI_STRINGS[DEFAULT_LOCALE];
}
