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
  getGatherYield,
  getMaxActions,
  isValidState,
  playShellGame,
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
