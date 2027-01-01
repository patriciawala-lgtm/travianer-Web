export const SAVE_VERSION = 2;
export const BASE_ACTIONS = 6;

export const RESOURCES = {
  wood: { name: 'Holz', icon: '🪵' },
  ore: { name: 'Erz', icon: '⛏️' },
  grain: { name: 'Getreide', icon: '🌾' },
  clay: { name: 'Lehm', icon: '🧱' },
  coins: { name: 'Münzen', icon: '🪙' }
};

export const PROFESSIONS = [
  {
    id: 'waldlaeufer',
    name: 'Waldläufer',
    icon: '🏹',
    description: 'Findet bei der Holzgewinnung 2 zusätzliche Holz.',
    bonuses: { wood: 2 }
  },
  {
    id: 'baecker',
    name: 'Bäcker',
    icon: '🥖',
    description: 'Erntet 2 zusätzliches Getreide auf dem Sonnenfeld.',
    bonuses: { grain: 2 }
  },
  {
    id: 'handwerker',
    name: 'Handwerker',
    icon: '🔨',
    description: 'Gewinnt je 1 zusätzliches Erz und Lehm.',
    bonuses: { ore: 1, clay: 1 }
  }
];

export const PROFESSION_MAP = Object.fromEntries(
  PROFESSIONS.map((profession) => [profession.id, profession])
);

export const GATHER_SPOTS = {
  wood: {
    name: 'Flüsterwald',
    icon: '🌲',
    description: 'Zwischen den knorrigen Bäumen wachsen besonders feste Äste.',
    verb: 'Holz sammeln'
  },
  ore: {
    name: 'Klingende Höhle',
    icon: '⛏️',
    description: 'In den bunten Felswänden verstecken sich glänzende Erzadern.',
    verb: 'Erz abbauen'
  },
  grain: {
    name: 'Sonnenfeld',
    icon: '🌾',
    description: 'Die goldgelben Halme rascheln leise im Dorfwind.',
    verb: 'Getreide ernten'
  },
  clay: {
    name: 'Lehmkuhle',
    icon: '🧱',
    description: 'Der weiche, rote Lehm eignet sich perfekt für neue Hausideen.',
    verb: 'Lehm graben'
  }
};

export const UPGRADES = [
  {
    id: 'werkbank',
    name: 'Werkbank',
    icon: '🛠️',
    description: 'Bessere Werkzeuge bringen bei jeder Sammelaktion +1 Rohstoff.',
    cost: { wood: 8, ore: 4, coins: 6 },
    effects: { gatherBonus: 1 }
  },
  {
    id: 'garten',
    name: 'Dachgarten',
    icon: '🌻',
    description: 'Ein grünes Paradies über dem Haus: +1 Aktion pro Tag.',
    cost: { wood: 6, clay: 5, coins: 5 },
    effects: { maxActions: 1 }
  },
  {
    id: 'vorrat',
    name: 'Vorratsschrank',
    icon: '🫙',
    description: 'Greifbare Vorräte machen jede Mahlzeit um 15 Sättigung wertvoller.',
    cost: { wood: 5, ore: 2, coins: 4 },
    effects: { cookBonus: 15 }
  },
  {
    id: 'lesecke',
    name: 'Leseecke',
    icon: '🛋️',
    description: 'Ein weiches Plätzchen für Geschichten: +12 Spaß sofort und +2 pro Tag.',
    cost: { wood: 4, clay: 3, coins: 4 },
    effects: { purchaseFun: 12, dailyFun: 2 }
  }
];

export const UPGRADE_MAP = Object.fromEntries(
  UPGRADES.map((upgrade) => [upgrade.id, upgrade])
);

export const MARKET_PRICES = {
  wood: { buy: 4, sell: 2 },
  ore: { buy: 6, sell: 3 },
  grain: { buy: 3, sell: 2 },
  clay: { buy: 5, sell: 2 }
};

export const QUESTS = [
  {
    id: 'erstes-holz',
    title: 'Der Wald ruft',
    description: 'Sammle insgesamt 5 Holz für die ersten Reparaturen im Dorf.',
    requirement: { stat: 'woodGathered', value: 5 },
    rewards: { coins: 8, points: 3, needs: { fun: 5 } },
    rewardText: '8 Münzen, 3 Dorfpunkte und 5 Spaß'
  },
  {
    id: 'erstes-essen',
    title: 'Etwas Warmes',
    description: 'Koche deine erste Mahlzeit zu Hause.',
    requirement: { stat: 'mealsCooked', value: 1 },
    rewards: { coins: 6, points: 3, resources: { wood: 2 } },
    rewardText: '6 Münzen, 2 Holz und 3 Dorfpunkte'
  },
  {
    id: 'erstes-upgrade',
    title: 'Ein echtes Zuhause',
    description: 'Baue eine beliebige Erweiterung für dein Haus.',
    requirement: { stat: 'upgradesBought', value: 1 },
    rewards: { coins: 10, points: 4, needs: { energy: 10 } },
    rewardText: '10 Münzen, 4 Dorfpunkte und 10 Energie'
  },
  {
    id: 'heimwerker',
    title: 'Heimwerker mit Herz',
    description: 'Baue insgesamt 3 Hauserweiterungen.',
    requirement: { stat: 'upgradesBought', value: 3 },
    rewards: { coins: 12, points: 5 },
    rewardText: '12 Münzen und 5 Dorfpunkte'
  },
  {
    id: 'handelstalent',
    title: 'Handelstalent',
    description: 'Schließe 3 Geschäfte auf dem Marktplatz ab.',
    requirement: { stat: 'trades', value: 3 },
    rewards: { coins: 5, points: 3, resources: { grain: 3 } },
    rewardText: '5 Münzen, 3 Getreide und 3 Dorfpunkte'
  },
  {
    id: 'handelprofi',
    title: 'Der Marktplatz kennt dich',
    description: 'Schließe insgesamt 8 Geschäfte ab.',
    requirement: { stat: 'trades', value: 8 },
    rewards: { coins: 10, points: 6 },
    rewardText: '10 Münzen und 6 Dorfpunkte'
  },
  {
    id: 'glueckskobold',
    title: 'Der Glückskobold',
    description: 'Gewinne einmal das Becherspiel in der Taverne.',
    requirement: { stat: 'shellGamesWon', value: 1 },
    rewards: { coins: 8, points: 4, needs: { fun: 10 } },
    rewardText: '8 Münzen, 4 Dorfpunkte und 10 Spaß'
  },
  {
    id: 'koboldlegende',
    title: 'Koboldlegende',
    description: 'Gewinne insgesamt 4 Becherspiele.',
    requirement: { stat: 'shellGamesWon', value: 4 },
    rewards: { coins: 12, points: 8 },
    rewardText: '12 Münzen und 8 Dorfpunkte'
  },
  {
    id: 'rohstoffmeister',
    title: 'Meister des Flüsterwalds',
    description: 'Sammle insgesamt 25 Holz.',
    requirement: { stat: 'woodGathered', value: 25 },
    rewards: { points: 6, resources: { ore: 5 } },
    rewardText: '5 Erz und 6 Dorfpunkte'
  },
  {
    id: 'dorflegende',
    title: 'Die Dorflegende',
    description: 'Hole insgesamt 9 Questbelohnungen ab und vollende damit dein Dorfabenteuer.',
    requirement: { stat: 'claimedQuests', value: 9 },
    rewards: { coins: 25, points: 12 },
    rewardText: '25 Münzen und 12 Dorfpunkte'
  }
];

export const QUEST_MAP = Object.fromEntries(QUESTS.map((quest) => [quest.id, quest]));

export const CHAPTERS = [
  {
    id: 'ankunft',
    number: 1,
    title: 'Ankunft in Dorfpfad',
    description: 'Die ersten Schritte in deinem neuen Zuhause.',
    questIds: ['erstes-holz', 'erstes-essen'],
    reward: { points: 5, coins: 5 },
    rewardText: '5 Dorfpunkte und 5 Münzen'
  },
  {
    id: 'zuhause',
    number: 2,
    title: 'Ein Zuhause entsteht',
    description: 'Aus vier Wänden wird ein richtiges Zuhause.',
    questIds: ['erstes-upgrade', 'heimwerker'],
    reward: { points: 6, coins: 6 },
    rewardText: '6 Dorfpunkte und 6 Münzen'
  },
  {
    id: 'markttag',
    number: 3,
    title: 'Großer Markttag',
    description: 'Der Dorfmarkt wird zu deinem zweiten Zuhause.',
    questIds: ['handelstalent', 'handelprofi'],
    reward: { points: 6, coins: 8 },
    rewardText: '6 Dorfpunkte und 8 Münzen'
  },
  {
    id: 'koboldnaechte',
    number: 4,
    title: 'Die Koboldnächte',
    description: 'In der Taverne wird aus Glück eine echte Legende.',
    questIds: ['glueckskobold', 'koboldlegende'],
    reward: { points: 8, coins: 10 },
    rewardText: '8 Dorfpunkte und 10 Münzen'
  },
  {
    id: 'dorflegende',
    number: 5,
    title: 'Die Dorflegende',
    description: 'Deine Taten werden noch lange im Dorf erzählt.',
    questIds: ['rohstoffmeister', 'dorflegende'],
    reward: { points: 10, coins: 15 },
    rewardText: '10 Dorfpunkte und 15 Münzen'
  }
];

export const CHAPTER_MAP = Object.fromEntries(CHAPTERS.map((chapter) => [chapter.id, chapter]));

export const REWARDS = [
  {
    id: 'titel-dorffreund',
    name: 'Titel: Dorffreund',
    icon: '🏅',
    description: 'Ein freundlicher Titel, der direkt unter deinem Namen erscheint.',
    cost: 5,
    effect: { title: 'Dorffreund' }
  },
  {
    id: 'farbe-sonnenuntergang',
    name: 'Farbmotiv: Sonnenuntergang',
    icon: '🎨',
    description: 'Warmes Orange und zartes Rosa für dein Dorf und dein Zuhause.',
    cost: 8,
    effect: { color: 'sunset' }
  },
  {
    id: 'deko-glueckslaterne',
    name: 'Deko: Glückslaterne',
    icon: '🏮',
    description: 'Eine leuchtende Laterne als dauerhafte Dekoration deines Hauses.',
    cost: 10,
    effect: { decoration: 'lantern' }
  },
  {
    id: 'kraeutertee',
    name: 'Kräutertee',
    icon: '🍵',
    description: 'Sofort 25 Energie. Diese Prämie kann beliebig oft eingelöst werden.',
    cost: 4,
    repeatable: true,
    effect: { energy: 25 }
  },
  {
    id: 'bonus-aktion',
    name: 'Zeitgeschenk',
    icon: '✨',
    description: 'Dauerhaft 1 zusätzliche Aktion pro Tag und sofort 1 Bonusaktion.',
    cost: 18,
    effect: { bonusActions: 1 }
  }
];

export const REWARD_MAP = Object.fromEntries(REWARDS.map((reward) => [reward.id, reward]));
