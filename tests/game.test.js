import test from 'node:test';
import assert from 'node:assert/strict';

import {
  GameError,
  buyUpgrade,
  claimQuest,
  cookMeal,
  createInitialState,
  endDay,
  gather,
  getChapters,
  getGatherYield,
  getMaxActions,
  isValidState,
  migrateState,
  playShellGame,
  redeemReward,
  rest,
  trade
} from '../src/game/engine.js';

function makeState(profession = 'waldlaeufer') {
  return createInitialState('Testheld', profession);
}

function makeRichState() {
  const state = makeState();
  state.resources = { wood: 30, ore: 20, grain: 10, clay: 20, coins: 40 };
  return state;
}

test('creates a valid original state', () => {
  const state = makeState();
  assert.equal(state.player.name, 'Testheld');
  assert.equal(state.day, 1);
  assert.equal(state.actions, 6);
  assert.equal(isValidState(state), true);
  assert.equal(isValidState({ ...state, resources: { ...state.resources, wood: -1 } }), false);
  assert.throws(() => createInitialState('X', 'waldlaeufer'), GameError);
  assert.throws(() => createInitialState('Testheld', 'unbekannt'), GameError);
});

test('gathers resources with profession bonus and spends needs', () => {
  const result = gather(makeState(), 'wood');
  assert.equal(result.state.resources.wood, 7);
  assert.equal(result.state.stats.woodGathered, 5);
  assert.equal(result.state.actions, 5);
  assert.equal(result.state.needs.energy, 74);
  assert.equal(result.state.needs.hunger, 71);
  assert.equal(getGatherYield(makeState('baecker'), 'grain'), 5);
  assert.equal(getGatherYield(makeState('handwerker'), 'ore'), 4);
  assert.equal(getGatherYield(makeState('handwerker'), 'clay'), 4);
});

test('rejects gathering without actions or energy', () => {
  const withoutActions = { ...makeState(), actions: 0 };
  const withoutEnergy = makeState();
  withoutEnergy.needs.energy = 5;
  assert.throws(() => gather(withoutActions, 'wood'), /Aktionen/);
  assert.throws(() => gather(withoutEnergy, 'wood'), /müde/);
});

test('cooks a meal and rests without mutating the previous state', () => {
  const state = makeState();
  state.needs.hunger = 40;
  state.needs.energy = 50;
  const cooked = cookMeal(state);
  assert.equal(cooked.state.resources.grain, 2);
  assert.equal(cooked.state.needs.hunger, 65);
  assert.equal(cooked.state.stats.mealsCooked, 1);
  assert.equal(state.resources.grain, 4);

  const rested = rest(state);
  assert.equal(rested.state.needs.energy, 80);
  assert.equal(rested.state.actions, 5);
  assert.equal(state.needs.energy, 50);
});

test('buys house upgrades once and applies their effects', () => {
  const state = makeRichState();
  const result = buyUpgrade(state, 'werkbank');
  assert.deepEqual(result.state.house.upgrades, ['werkbank']);
  assert.equal(result.state.resources.wood, 22);
  assert.equal(result.state.resources.ore, 16);
  assert.equal(result.state.resources.coins, 34);
  assert.equal(getGatherYield(result.state, 'ore'), 4);
  assert.deepEqual(state.house.upgrades, []);
  assert.throws(() => buyUpgrade(result.state, 'werkbank'), /bereits/);
});

test('adds a daily action with the roof garden', () => {
  const result = buyUpgrade(makeRichState(), 'garten');
  assert.equal(getMaxActions(result.state), 7);
  assert.equal(result.state.actions, 6);
  const nextDay = endDay({ ...result.state, actions: 0 });
  assert.equal(nextDay.state.actions, 7);
});

test('buys and sells at market prices', () => {
  const state = makeState();
  const bought = trade(state, 'wood', 'buy');
  assert.equal(bought.state.resources.wood, 3);
  assert.equal(bought.state.resources.coins, 6);
  const sold = trade(bought.state, 'wood', 'sell');
  assert.equal(sold.state.resources.wood, 2);
  assert.equal(sold.state.resources.coins, 8);
  assert.equal(sold.state.stats.trades, 2);
  assert.throws(() => trade({ ...state, resources: { ...state.resources, coins: 0 } }, 'ore', 'buy'), /Münzen/);
});

test('resolves shell game wins and losses with injectable randomness', () => {
  const won = playShellGame(makeState(), 1, () => 0.5);
  assert.equal(won.state.resources.coins, 12);
  assert.equal(won.state.stats.shellGamesWon, 1);
  assert.equal(won.state.needs.fun, 72);
  assert.equal(won.state.actions, 5);
  assert.equal(won.state.points.balance, 1);

  const lost = playShellGame(makeState(), 2, () => 0);
  assert.equal(lost.state.resources.coins, 9);
  assert.equal(lost.state.stats.shellGamesWon, 0);
  assert.equal(lost.state.needs.fun, 64);
});

test('starts a new day and restores actions', () => {
  const state = makeState();
  state.actions = 0;
  state.needs = { hunger: 50, energy: 20, fun: 50 };
  const result = endDay(state);
  assert.equal(result.state.day, 2);
  assert.equal(result.state.actions, 6);
  assert.deepEqual(result.state.needs, { hunger: 38, energy: 55, fun: 46 });
});

test('claims completed quests only once', () => {
  const state = makeState();
  assert.throws(() => claimQuest(state, 'erstes-holz'), /noch nicht/);
  state.stats.woodGathered = 5;
  const result = claimQuest(state, 'erstes-holz');
  assert.equal(result.state.resources.coins, 18);
  assert.equal(result.state.needs.fun, 65);
  assert.deepEqual(result.state.claimedQuests, ['erstes-holz']);
  assert.throws(() => claimQuest(result.state, 'erstes-holz'), /bereits/);
});

test('rejects malformed save data', () => {
  const state = makeState();
  assert.equal(isValidState({ ...state, log: [{ day: 1 }] }), false);
  assert.equal(isValidState({ ...state, house: { upgrades: ['unbekannt'] } }), false);
  assert.equal(isValidState({ ...state, stats: { ...state.stats, trades: -2 } }), false);
});

test('unlocks chapters and awards quest and chapter points', () => {
  const state = makeState();
  const chapters = getChapters(state);
  assert.equal(chapters.length, 5);
  assert.equal(chapters[0].unlocked, true);
  assert.equal(chapters[1].unlocked, false);

  state.stats.woodGathered = 5;
  state.stats.mealsCooked = 1;
  const first = claimQuest(state, 'erstes-holz');
  const second = claimQuest(first.state, 'erstes-essen');
  assert.deepEqual(second.state.claimedChapters, ['ankunft']);
  assert.equal(second.state.points.balance, 11);
  assert.equal(second.state.points.earned, 11);
  assert.equal(second.state.resources.coins, 29);
  assert.equal(getChapters(second.state)[1].unlocked, true);
});

test('rejects quests from locked chapters', () => {
  const state = makeState();
  state.stats.upgradesBought = 1;
  assert.throws(() => claimQuest(state, 'erstes-upgrade'), /vorherige Kapitel/);
});

test('awards points for gathering milestones', () => {
  const state = makeState();
  state.stats.woodGathered = 9;
  const result = gather(state, 'wood');
  assert.equal(result.state.points.balance, 1);
  assert.equal(result.state.points.earned, 1);
  assert.match(result.message, /Sammelmeilenstein/);
});

test('redeems rewards and applies their effects', () => {
  const state = makeState();
  state.points = { balance: 40, earned: 40 };
  const titled = redeemReward(state, 'titel-dorffreund');
  assert.equal(titled.state.rewards.title, 'Dorffreund');
  assert.equal(titled.state.points.balance, 35);
  assert.throws(() => redeemReward(titled.state, 'titel-dorffreund'), /bereits/);

  const colored = redeemReward(titled.state, 'farbe-sonnenuntergang');
  assert.equal(colored.state.rewards.color, 'sunset');
  const boosted = redeemReward(colored.state, 'bonus-aktion');
  assert.equal(boosted.state.points.balance, 9);
  assert.equal(boosted.state.rewards.bonusActions, 1);
  assert.equal(boosted.state.actions, 7);
  assert.equal(getMaxActions(boosted.state), 7);

  const tea = redeemReward(boosted.state, 'kraeutertee');
  const moreTea = redeemReward(tea.state, 'kraeutertee');
  assert.equal(moreTea.state.points.balance, 1);
  assert.equal(moreTea.state.rewards.redeemed, 5);
  assert.throws(() => redeemReward(moreTea.state, 'deko-glueckslaterne'), /Dorfpunkte/);
});

test('migrates legacy saves without losing progress', () => {
  const legacy = makeState();
  legacy.version = 1;
  legacy.claimedQuests = ['erstes-holz', 'erstes-essen'];
  delete legacy.claimedChapters;
  delete legacy.points;
  delete legacy.rewards;

  const migrated = migrateState(legacy);
  assert.equal(migrated.version, 2);
  assert.deepEqual(migrated.claimedChapters, ['ankunft']);
  assert.deepEqual(migrated.points, { balance: 0, earned: 0 });
  assert.equal(migrated.rewards.title, 'Neuling');
  assert.equal(isValidState(migrated), true);
  assert.equal(legacy.version, 1);
  assert.equal(migrateState({ ...legacy, version: 99 }), null);
});
