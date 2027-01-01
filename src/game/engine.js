import {
  BASE_ACTIONS,
  GATHER_SPOTS,
  MARKET_PRICES,
  PROFESSION_MAP,
  QUEST_MAP,
  QUESTS,
  RESOURCES,
  SAVE_VERSION,
  UPGRADE_MAP
} from './data.js';

export class GameError extends Error {}

const STAT_KEYS = [
  'woodGathered',
  'oreGathered',
  'grainGathered',
  'clayGathered',
  'mealsCooked',
  'upgradesBought',
  'trades',
  'shellGamesPlayed',
  'shellGamesWon'
];

function fail(message) {
  throw new GameError(message);
}

function clamp(value, minimum = 0, maximum = 100) {
  return Math.min(maximum, Math.max(minimum, value));
}

function changeNeed(state, key, amount) {
  state.needs[key] = clamp(state.needs[key] + amount);
}

function addLog(state, message) {
  state.log.push({ day: state.day, message });
  if (state.log.length > 40) {
    state.log.splice(0, state.log.length - 40);
  }
}

function complete(state, message) {
  addLog(state, message);
  return { state, message };
}

function requireActions(state, amount = 1) {
  if (state.actions < amount) {
    fail('Dafür reichen die Aktionen heute nicht mehr. Beende den Tag oder ruhe dich aus.');
  }
}

function getUpgradeEffect(state, effect) {
  return state.house.upgrades.reduce((total, upgradeId) => {
    return total + (UPGRADE_MAP[upgradeId]?.effects[effect] ?? 0);
  }, 0);
}

function assertCost(state, cost) {
  for (const [resource, amount] of Object.entries(cost)) {
    if (state.resources[resource] < amount) {
      fail(`Es fehlt an ${RESOURCES[resource].name}.`);
    }
  }
}

export function createInitialState(name, professionId) {
  const cleanName = String(name ?? '').trim();
  if (cleanName.length < 2 || cleanName.length > 20) {
    fail('Der Name muss zwischen 2 und 20 Zeichen lang sein.');
  }
  if (!PROFESSION_MAP[professionId]) {
    fail('Bitte wähle einen gültigen Beruf aus.');
  }

  return {
    version: SAVE_VERSION,
    player: { name: cleanName, profession: professionId },
    day: 1,
    actions: BASE_ACTIONS,
    resources: { wood: 2, ore: 0, grain: 4, clay: 0, coins: 10 },
    needs: { hunger: 75, energy: 80, fun: 60 },
    house: { upgrades: [] },
    stats: Object.fromEntries(STAT_KEYS.map((key) => [key, 0])),
    claimedQuests: [],
    log: [{ day: 1, message: `${cleanName} beginnt ein neues Abenteuer in Dorfpfad.` }]
  };
}

export function isValidState(state) {
  if (!state || state.version !== SAVE_VERSION || !state.player || !state.resources || !state.needs) {
    return false;
  }
  if (typeof state.player.name !== 'string' || !PROFESSION_MAP[state.player.profession]) {
    return false;
  }
  if (!Number.isFinite(state.day) || !Number.isFinite(state.actions) || state.day < 1 || state.actions < 0) {
    return false;
  }
  if (!Object.keys(RESOURCES).every((key) => Number.isFinite(state.resources[key]) && state.resources[key] >= 0)) {
    return false;
  }
  if (!['hunger', 'energy', 'fun'].every((key) => Number.isFinite(state.needs[key]) && state.needs[key] >= 0 && state.needs[key] <= 100)) {
    return false;
  }
  if (!state.house || !Array.isArray(state.house.upgrades) || !state.house.upgrades.every((id) => UPGRADE_MAP[id])) {
    return false;
  }
  if (!state.stats || !STAT_KEYS.every((key) => Number.isFinite(state.stats[key]) && state.stats[key] >= 0)) {
    return false;
  }
  if (!Array.isArray(state.claimedQuests) || !state.claimedQuests.every((id) => QUEST_MAP[id])) {
    return false;
  }
  return Array.isArray(state.log) && state.log.every((entry) => {
    return entry && Number.isFinite(entry.day) && typeof entry.message === 'string';
  });
}

export function getMaxActions(state) {
  return BASE_ACTIONS + getUpgradeEffect(state, 'maxActions');
}

export function getGatherYield(state, resource) {
  if (!GATHER_SPOTS[resource]) {
    fail('Dieser Sammelort existiert nicht.');
  }
  const professionBonus = PROFESSION_MAP[state.player.profession].bonuses[resource] ?? 0;
  const tiredPenalty = state.needs.hunger < 25 || state.needs.energy < 25 ? 1 : 0;
  return Math.max(1, 3 + professionBonus + getUpgradeEffect(state, 'gatherBonus') - tiredPenalty);
}

export function getQuests(state) {
  return QUESTS.map((quest) => ({
    ...quest,
    complete: state.stats[quest.requirement.stat] >= quest.requirement.value,
    claimed: state.claimedQuests.includes(quest.id)
  }));
}

export function gather(state, resource) {
  if (!GATHER_SPOTS[resource]) {
    fail('Dieser Sammelort existiert nicht.');
  }
  requireActions(state);
  if (state.needs.energy < 6) {
    fail('Du bist zu müde. Ruhe dich zu Hause aus oder beende den Tag.');
  }

  const amount = getGatherYield(state, resource);
  const next = structuredClone(state);
  next.actions -= 1;
  changeNeed(next, 'energy', -6);
  changeNeed(next, 'hunger', -4);
  next.resources[resource] += amount;
  next.stats[`${resource}Gathered`] += amount;
  return complete(next, `${GATHER_SPOTS[resource].verb}: +${amount} ${RESOURCES[resource].name}.`);
}

export function cookMeal(state) {
  requireActions(state);
  if (state.resources.grain < 2) {
    fail('Zum Kochen brauchst du 2 Getreide.');
  }

  const next = structuredClone(state);
  const nutrition = 25 + getUpgradeEffect(next, 'cookBonus');
  next.actions -= 1;
  next.resources.grain -= 2;
  next.stats.mealsCooked += 1;
  changeNeed(next, 'hunger', nutrition);
  changeNeed(next, 'fun', 2);
  return complete(next, `Frisch gekocht: +${nutrition} Sättigung und +2 Spaß.`);
}

export function rest(state) {
  requireActions(state);
  const next = structuredClone(state);
  next.actions -= 1;
  changeNeed(next, 'energy', 30);
  changeNeed(next, 'hunger', -3);
  changeNeed(next, 'fun', 2);
  return complete(next, 'Eine kleine Pause: +30 Energie und +2 Spaß.');
}

export function buyUpgrade(state, upgradeId) {
  const upgrade = UPGRADE_MAP[upgradeId];
  if (!upgrade) {
    fail('Diese Hauserweiterung existiert nicht.');
  }
  if (state.house.upgrades.includes(upgradeId)) {
    fail('Diese Erweiterung hast du bereits gebaut.');
  }
  requireActions(state);
  assertCost(state, upgrade.cost);

  const next = structuredClone(state);
  next.actions -= 1;
  for (const [resource, amount] of Object.entries(upgrade.cost)) {
    next.resources[resource] -= amount;
  }
  next.house.upgrades.push(upgradeId);
  next.stats.upgradesBought += 1;
  changeNeed(next, 'fun', upgrade.effects.purchaseFun ?? 0);
  next.actions += upgrade.effects.maxActions ?? 0;
  return complete(next, `${upgrade.name} wurde gebaut. Dein Zuhause ist jetzt Stufe ${next.house.upgrades.length + 1}.`);
}

export function trade(state, resource, direction, quantity = 1) {
  const prices = MARKET_PRICES[resource];
  if (!prices || !['buy', 'sell'].includes(direction)) {
    fail('Dieser Handel ist nicht verfügbar.');
  }
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    fail('Die Handelsmenge muss zwischen 1 und 10 liegen.');
  }

  const total = prices[direction] * quantity;
  if (direction === 'buy' && state.resources.coins < total) {
    fail('Dafür reichen deine Münzen nicht.');
  }
  if (direction === 'sell' && state.resources[resource] < quantity) {
    fail(`Du hast nicht genug ${RESOURCES[resource].name} zu verkaufen.`);
  }

  const next = structuredClone(state);
  if (direction === 'buy') {
    next.resources.coins -= total;
    next.resources[resource] += quantity;
  } else {
    next.resources[resource] -= quantity;
    next.resources.coins += total;
  }
  next.stats.trades += 1;
  const text = direction === 'buy' ? 'gekauft' : 'verkauft';
  return complete(next, `${quantity} ${RESOURCES[resource].name} für ${total} Münzen ${text}.`);
}

export function playShellGame(state, choice, random = Math.random) {
  if (!Number.isInteger(choice) || choice < 0 || choice > 2) {
    fail('Bitte wähle einen der drei Becher.');
  }
  requireActions(state);
  if (state.resources.coins < 1) {
    fail('Für das Becherspiel brauchst du 1 Münze.');
  }

  const winningCup = Math.min(2, Math.floor(random() * 3));
  const won = choice === winningCup;
  const next = structuredClone(state);
  next.actions -= 1;
  next.resources.coins -= 1;
  next.stats.shellGamesPlayed += 1;
  changeNeed(next, 'energy', -2);

  if (won) {
    next.resources.coins += 3;
    next.stats.shellGamesWon += 1;
    changeNeed(next, 'fun', 12);
    return complete(next, `Becher ${choice + 1} war richtig! Du gewinnst 3 Münzen und 12 Spaß.`);
  }

  changeNeed(next, 'fun', 4);
  return complete(next, `Der Glückskobold saß unter Becher ${winningCup + 1}. Trostpreis: +4 Spaß.`);
}

export function endDay(state) {
  const next = structuredClone(state);
  next.day += 1;
  next.actions = getMaxActions(next);
  changeNeed(next, 'energy', 35);
  changeNeed(next, 'hunger', -12);
  changeNeed(next, 'fun', -4 + getUpgradeEffect(next, 'dailyFun'));
  return complete(next, `Tag ${next.day} beginnt. Deine Aktionen wurden aufgefüllt.`);
}

export function claimQuest(state, questId) {
  const quest = QUEST_MAP[questId];
  if (!quest) {
    fail('Diese Quest existiert nicht.');
  }
  if (state.claimedQuests.includes(questId)) {
    fail('Diese Belohnung wurde bereits abgeholt.');
  }
  if (state.stats[quest.requirement.stat] < quest.requirement.value) {
    fail('Die Quest ist noch nicht abgeschlossen.');
  }

  const next = structuredClone(state);
  for (const [resource, amount] of Object.entries(quest.rewards.resources ?? {})) {
    next.resources[resource] += amount;
  }
  for (const [need, amount] of Object.entries(quest.rewards.needs ?? {})) {
    changeNeed(next, need, amount);
  }
  next.resources.coins += quest.rewards.coins ?? 0;
  next.claimedQuests.push(questId);
  return complete(next, `Quest „${quest.title}“ abgeschlossen: ${quest.rewardText}.`);
}
