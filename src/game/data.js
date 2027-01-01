export const SAVE_VERSION = 1;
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
    rewards: { coins: 8, needs: { fun: 5 } },
    rewardText: '8 Münzen und 5 Spaß'
  },
  {
    id: 'erstes-essen',
    title: 'Etwas Warmes',
    description: 'Koche deine erste Mahlzeit zu Hause.',
    requirement: { stat: 'mealsCooked', value: 1 },
    rewards: { coins: 6, resources: { wood: 2 } },
    rewardText: '6 Münzen und 2 Holz'
  },
  {
    id: 'erstes-upgrade',
    title: 'Ein echtes Zuhause',
    description: 'Baue eine beliebige Erweiterung für dein Haus.',
    requirement: { stat: 'upgradesBought', value: 1 },
    rewards: { coins: 10, needs: { energy: 10 } },
    rewardText: '10 Münzen und 10 Energie'
  },
  {
    id: 'handelstalent',
    title: 'Handelstalent',
    description: 'Schließe 3 Geschäfte auf dem Marktplatz ab.',
    requirement: { stat: 'trades', value: 3 },
    rewards: { coins: 5, resources: { grain: 3 } },
    rewardText: '5 Münzen und 3 Getreide'
  },
  {
    id: 'glueckskobold',
    title: 'Der Glückskobold',
    description: 'Gewinne einmal das Becherspiel in der Taverne.',
    requirement: { stat: 'shellGamesWon', value: 1 },
    rewards: { coins: 8, needs: { fun: 10 } },
    rewardText: '8 Münzen und 10 Spaß'
  }
];

export const QUEST_MAP = Object.fromEntries(QUESTS.map((quest) => [quest.id, quest]));
