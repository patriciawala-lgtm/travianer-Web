import {
  GATHER_SPOTS,
  MARKET_PRICES,
  PROFESSIONS,
  PROFESSION_MAP,
  RESOURCES,
  REWARDS,
  UPGRADES
} from './game/data.js';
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
  getQuests,
  migrateState,
  playShellGame,
  redeemReward,
  rest,
  trade
} from './game/engine.js';

const SAVE_KEY = 'dorfpfad-save-v2';
const LEGACY_SAVE_KEY = 'dorfpfad-save-v1';
const TABS = [
  { id: 'village', label: 'Dorf', icon: '🏘️' },
  { id: 'house', label: 'Zuhause', icon: '🏠' },
  { id: 'market', label: 'Markt', icon: '⚖️' },
  { id: 'tavern', label: 'Taverne', icon: '🍺' },
  { id: 'quests', label: 'Kapitel', icon: '📜' },
  { id: 'rewards', label: 'Prämien', icon: '🎁' }
];
const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };

const app = document.querySelector('#app');
let state = loadGame();
let activeTab = 'village';
let selectedSpot = 'wood';
let notice = null;
let noticeTimer;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

function disabled(condition) {
  return condition ? 'disabled' : '';
}

function loadGame() {
  try {
    const saved = localStorage.getItem(SAVE_KEY) ?? localStorage.getItem(LEGACY_SAVE_KEY);
    if (!saved) return null;
    const migrated = migrateState(JSON.parse(saved));
    if (migrated) {
      localStorage.setItem(SAVE_KEY, JSON.stringify(migrated));
      localStorage.removeItem(LEGACY_SAVE_KEY);
      return migrated;
    }
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(LEGACY_SAVE_KEY);
  } catch {
    return null;
  }
  return null;
}

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

function showNotice(text, type = 'success') {
  notice = { text, type };
  render();
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    notice = null;
    render();
  }, 4500);
}

function applyResult(result) {
  state = result.state;
  const saved = saveGame();
  showNotice(
    saved ? result.message : `${result.message} Der lokale Spielstand konnte nicht gespeichert werden.`,
    saved ? 'success' : 'error'
  );
}

function errorMessage(error) {
  return error instanceof GameError ? error.message : 'Das hat leider nicht funktioniert. Bitte versuche es erneut.';
}

function renderNotice() {
  if (!notice) return '';
  return `<div class="notice ${escapeHtml(notice.type)}" role="status">${escapeHtml(notice.text)}</div>`;
}

function renderStart() {
  return `
    <main class="start-screen" id="main-content">
      <section class="start-card">
        <div class="start-logo" aria-hidden="true">🏡</div>
        <p class="eyebrow">Ein eigenständiges Dorfabenteuer</p>
        <h1>Dorfpfad</h1>
        <p class="start-intro">Eine kleine Erbschaft, ein verschlafenes Dorf und fünf Kapitel voller Möglichkeiten: Baue dir ein Zuhause, sammle Dorfpunkte und schreibe deine eigene Dorflegende.</p>
        ${renderNotice()}
        <form id="start-form" class="start-form">
          <label class="field-label" for="player-name">Wie soll dich das Dorf nennen?</label>
          <input id="player-name" name="name" value="Robin" minlength="2" maxlength="20" autocomplete="nickname" required>
          <fieldset>
            <legend>Wähle deine Berufung</legend>
            <div class="profession-grid">
              ${PROFESSIONS.map((profession, index) => `
                <label class="profession-card">
                  <input type="radio" name="profession" value="${profession.id}" ${index === 0 ? 'checked' : ''}>
                  <span class="profession-icon" aria-hidden="true">${profession.icon}</span>
                  <strong>${profession.name}</strong>
                  <span>${profession.description}</span>
                </label>
              `).join('')}
            </div>
          </fieldset>
          <button class="button primary big" type="submit">Abenteuer starten</button>
        </form>
        <p class="save-hint">Dein Spielstand wird nur lokal in diesem Browser gespeichert.</p>
      </section>
    </main>
  `;
}

function renderResources() {
  return `
    <section class="resource-bar" aria-label="Vorräte">
      ${Object.entries(RESOURCES).map(([key, resource]) => `
        <div class="resource-item">
          <span aria-hidden="true">${resource.icon}</span>
          <span><strong>${state.resources[key]}</strong> ${resource.name}</span>
        </div>
      `).join('')}
    </section>
  `;
}

function renderNeeds() {
  const needs = [
    { key: 'hunger', label: 'Sättigung', icon: '🍖' },
    { key: 'energy', label: 'Energie', icon: '⚡' },
    { key: 'fun', label: 'Spaß', icon: '🎈' }
  ];
  return `
    <section class="needs-bar" aria-label="Bedürfnisse">
      ${needs.map((need) => `
        <div class="need-item">
          <div class="need-label"><span>${need.icon} ${need.label}</span><strong>${state.needs[need.key]}/100</strong></div>
          <div class="need-track" role="progressbar" aria-label="${need.label}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${state.needs[need.key]}">
            <span class="need-fill ${need.key}" style="width: ${state.needs[need.key]}%"></span>
          </div>
        </div>
      `).join('')}
    </section>
  `;
}

function renderTabs() {
  const readyQuests = getQuests(state).filter((quest) => quest.unlocked && quest.complete && !quest.claimed).length;
  return `
    <nav class="tab-bar" aria-label="Spielbereiche">
      ${TABS.map((tab) => `
        <button class="tab-button ${activeTab === tab.id ? 'active' : ''}" data-action="tab" data-tab="${tab.id}" aria-current="${activeTab === tab.id ? 'page' : 'false'}">
          <span aria-hidden="true">${tab.icon}</span> ${tab.label}
          ${tab.id === 'quests' && readyQuests > 0 ? `<span class="badge">${readyQuests}</span>` : ''}
        </button>
      `).join('')}
    </nav>
  `;
}

function villageIllustration() {
  return `
    <div class="village-scene">
      <svg viewBox="0 0 800 250" role="img" aria-label="Ein buntes Comic-Dorf mit Haus, Bäumen und Sonnenfeld">
        <rect width="800" height="250" fill="#bfe8ff"/>
        <circle cx="680" cy="55" r="38" fill="#ffd45c" stroke="#27213c" stroke-width="5"/>
        <g fill="#ffffff" stroke="#27213c" stroke-width="4">
          <path d="M85 65c5-24 40-27 50-8 20-15 48 2 43 24H75c-8-5-5-14 10-16z"/>
          <path d="M470 48c5-20 34-23 43-7 17-12 40 2 36 20h-88c-7-4-4-11 9-13z"/>
        </g>
        <path d="M0 175 Q130 120 260 175 T520 165 T800 170 V250 H0Z" fill="#8bd17c" stroke="#27213c" stroke-width="5"/>
        <path d="M510 250 Q540 195 650 170 Q710 155 800 165 V250Z" fill="#f5cf58" stroke="#27213c" stroke-width="5"/>
        <g stroke="#27213c" stroke-width="5" stroke-linejoin="round">
          <path d="M185 180V100l75-58 75 58v80z" fill="#fff1c7"/>
          <path d="M160 110l100-78 100 78z" fill="#e96b5b"/>
          <rect x="232" y="130" width="50" height="50" rx="4" fill="#7a4dbb"/>
          <rect x="198" y="112" width="25" height="25" fill="#8ed8f8"/>
          <path d="M350 180v-65l55-42 55 42v65z" fill="#ffcfda"/>
          <path d="M335 122l70-55 70 55z" fill="#7a4dbb"/>
          <rect x="390" y="140" width="32" height="40" fill="#55b8d9"/>
        </g>
        <g stroke="#27213c" stroke-width="5">
          <path d="M95 180v-65M705 180v-70"/>
          <circle cx="95" cy="90" r="48" fill="#4fae67"/>
          <circle cx="705" cy="85" r="52" fill="#4fae67"/>
        </g>
        <g fill="#e96b5b" stroke="#27213c" stroke-width="3">
          <circle cx="75" cy="80" r="8"/><circle cx="115" cy="100" r="8"/><circle cx="690" cy="70" r="8"/><circle cx="725" cy="100" r="8"/>
        </g>
      </svg>
      <span class="scene-character" aria-hidden="true">🧑‍🌾</span>
    </div>
  `;
}

function renderVillage() {
  const spot = GATHER_SPOTS[selectedSpot];
  const yieldAmount = getGatherYield(state, selectedSpot);
  return `
    <section class="panel welcome-panel">
      <div>
        <p class="eyebrow">Tag ${state.day} in Dorfpfad</p>
        <h2>Willkommen, ${escapeHtml(state.player.name)}!</h2>
        <span class="title-badge">🏅 ${escapeHtml(state.rewards.title)}</span>
        <p>Als ${PROFESSION_MAP[state.player.profession].name} hast du heute ${state.actions} von ${getMaxActions(state)} Aktionen. Was möchtest du erleben?</p>
      </div>
      <button class="button secondary" data-action="end-day">🌙 Tag beenden</button>
    </section>
    <section class="panel">
      <div class="section-heading"><div><p class="eyebrow">Kleine Welt, große Pläne</p><h2>Dein Dorf</h2></div></div>
      ${villageIllustration()}
      <div class="location-grid">
        ${Object.entries(GATHER_SPOTS).map(([key, location]) => `
          <button class="location-card ${selectedSpot === key ? 'selected' : ''}" data-action="select-spot" data-spot="${key}" aria-pressed="${selectedSpot === key}">
            <span class="location-icon" aria-hidden="true">${location.icon}</span>
            <strong>${location.name}</strong>
            <span>${RESOURCES[key].name}</span>
          </button>
        `).join('')}
      </div>
      <div class="action-card">
        <div><span class="action-icon" aria-hidden="true">${spot.icon}</span></div>
        <div class="action-copy"><h3>${spot.name}</h3><p>${spot.description}</p><strong>Nächste Ausbeute: ${yieldAmount} ${RESOURCES[selectedSpot].name}</strong></div>
        <button class="button primary" data-action="gather" ${disabled(state.actions < 1 || state.needs.energy < 6)}>1 Aktion · ${spot.verb}</button>
      </div>
    </section>
  `;
}

function formatCost(cost) {
  return Object.entries(cost).map(([resource, amount]) => {
    return `<span class="cost ${state.resources[resource] < amount ? 'missing' : ''}">${RESOURCES[resource].icon} ${amount}</span>`;
  }).join('');
}

function renderHouse() {
  return `
    <section class="panel">
      <div class="section-heading">
        <div><p class="eyebrow">Deine eigenen vier Wände</p><h2>Zuhause auf Stufe ${state.house.upgrades.length + 1}</h2></div>
        <span class="house-badge">🏠 ${state.house.upgrades.length}/4 Erweiterungen</span>
      </div>
      <div class="house-actions">
        <div class="house-portrait" aria-hidden="true">${state.rewards.decorations.includes('lantern') ? '🏡🏮' : '🏡'}</div>
        <div><h3>Erst gemütlich, dann groß.</h3><p>Koche mit 2 Getreide oder gönne dir eine Pause. Erweiterungen bringen dauerhafte Vorteile.</p></div>
        <div class="button-row">
          <button class="button primary" data-action="cook" ${disabled(state.actions < 1 || state.resources.grain < 2)}>🍲 Kochen · 1 Aktion</button>
          <button class="button secondary" data-action="rest" ${disabled(state.actions < 1)}>😌 Ausruhen · 1 Aktion</button>
        </div>
      </div>
      <div class="upgrade-grid">
        ${UPGRADES.map((upgrade) => {
          const owned = state.house.upgrades.includes(upgrade.id);
          const affordable = Object.entries(upgrade.cost).every(([resource, amount]) => state.resources[resource] >= amount);
          return `
            <article class="upgrade-card ${owned ? 'owned' : ''}">
              <span class="upgrade-icon" aria-hidden="true">${upgrade.icon}</span>
              <h3>${upgrade.name}</h3>
              <p>${upgrade.description}</p>
              <div class="cost-row">${formatCost(upgrade.cost)}</div>
              <button class="button ${owned ? 'secondary' : 'primary'}" data-action="buy-upgrade" data-id="${upgrade.id}" ${disabled(owned || !affordable || state.actions < 1)}>
                ${owned ? '✓ Gebaut' : '1 Aktion · Bauen'}
              </button>
            </article>
          `;
        }).join('')}
      </div>
    </section>
  `;
}

function renderMarket() {
  return `
    <section class="panel">
      <div class="section-heading"><div><p class="eyebrow">Feilschen erlaubt</p><h2>Dorfmarkt</h2></div><span class="house-badge">🪙 ${state.resources.coins} Münzen</span></div>
      <p class="panel-intro">Handel kostet keine Aktion. Kaufe fehlende Rohstoffe oder verkaufe Überschüsse für deine nächsten Bauprojekte.</p>
      <div class="market-list">
        ${Object.entries(MARKET_PRICES).map(([resource, prices]) => `
          <article class="market-row">
            <div class="market-name"><span aria-hidden="true">${RESOURCES[resource].icon}</span><div><strong>${RESOURCES[resource].name}</strong><small>Vorrat: ${state.resources[resource]}</small></div></div>
            <div class="market-prices"><span>Kauf: 🪙 ${prices.buy}</span><span>Verkauf: 🪙 ${prices.sell}</span></div>
            <div class="button-row">
              <button class="button small primary" data-action="trade" data-resource="${resource}" data-direction="buy" ${disabled(state.resources.coins < prices.buy)}>Kaufen</button>
              <button class="button small secondary" data-action="trade" data-resource="${resource}" data-direction="sell" ${disabled(state.resources[resource] < 1)}>Verkaufen</button>
            </div>
          </article>
        `).join('')}
      </div>
    </section>
  `;
}

function renderTavern() {
  return `
    <section class="panel tavern-panel">
      <div class="section-heading"><div><p class="eyebrow">Ein Spielchen gefällig?</p><h2>Die quietschende Eule</h2></div><span class="house-badge">🍺 Dorf-Taverne</span></div>
      <div class="tavern-layout">
        <div class="tavern-copy">
          <span class="tavern-icon" aria-hidden="true">🧙</span>
          <h3>Der Glückskobold und die drei Becher</h3>
          <p>Unter einem Becher versteckt sich ein frecher Glückskobold. Setze 1 Münze und 1 Aktion. Errätst du seinen Becher, erhältst du 3 Münzen, 12 Spaß und 1 Dorfpunkt. Auch ein Fehlversuch bringt 4 Spaß.</p>
          <p><strong>Gespielt:</strong> ${state.stats.shellGamesPlayed} · <strong>Gewonnen:</strong> ${state.stats.shellGamesWon}</p>
        </div>
        <div class="cup-game">
          ${[0, 1, 2].map((cup) => `
            <button class="cup-button" data-action="shell" data-cup="${cup}" ${disabled(state.actions < 1 || state.resources.coins < 1)} aria-label="Becher ${cup + 1} wählen">
              <span aria-hidden="true">🥤</span><strong>Becher ${cup + 1}</strong>
            </button>
          `).join('')}
        </div>
      </div>
    </section>
  `;
}

function renderQuestCard(quest) {
  const progress = Math.min(quest.progress, quest.requirement.value);
  return `
    <article class="quest-card ${quest.claimed ? 'claimed' : ''} ${quest.complete && !quest.claimed ? 'ready' : ''}">
      <div class="quest-marker" aria-hidden="true">${quest.claimed ? '✓' : quest.complete ? '!' : '📜'}</div>
      <div class="quest-copy"><h3>${quest.title}</h3><p>${quest.description}</p><strong>Belohnung: ${quest.rewardText}</strong></div>
      <div class="quest-progress"><span>${progress}/${quest.requirement.value}</span><button class="button small primary" data-action="claim-quest" data-id="${quest.id}" ${disabled(!quest.unlocked || !quest.complete || quest.claimed)}>${quest.claimed ? 'Abgeholt' : 'Belohnung'}</button></div>
    </article>
  `;
}

function renderQuests() {
  const chapters = getChapters(state);
  const claimedQuests = chapters.flatMap((chapter) => chapter.quests).filter((quest) => quest.claimed).length;
  return `
    <section class="panel">
      <div class="section-heading"><div><p class="eyebrow">Fünf Kapitel, eine Dorfgeschichte</p><h2>Deine Kapitel</h2></div><span class="house-badge">⭐ ${state.points.balance} Dorfpunkte</span></div>
      <p class="panel-intro">Schließe alle Quests eines Kapitels ab, um das nächste freizuschalten. Die Kapitelprämie erhältst du automatisch. <strong>${claimedQuests}/10 Quests abgeschlossen.</strong></p>
      <div class="chapter-list">
        ${chapters.map((chapter) => `
          <section class="chapter-card ${chapter.completed ? 'completed' : ''} ${!chapter.unlocked ? 'locked' : ''}">
            <header class="chapter-header">
              <div class="chapter-number" aria-hidden="true">${chapter.completed ? '✓' : chapter.unlocked ? chapter.number : '🔒'}</div>
              <div><p class="eyebrow">Kapitel ${chapter.number}</p><h3>${chapter.title}</h3><p>${chapter.description}</p></div>
              <span class="house-badge">${chapter.completed ? '✓ Abgeschlossen' : chapter.unlocked ? `${chapter.quests.filter((quest) => quest.claimed).length}/${chapter.quests.length} Quests` : 'Gesperrt'}</span>
            </header>
            ${chapter.unlocked ? `
              <div class="quest-list">${chapter.quests.map(renderQuestCard).join('')}</div>
              <div class="chapter-reward"><strong>Kapitelprämie:</strong> ${chapter.rewardText} ${chapter.completed ? '· ✓ Erhalten' : ''}</div>
            ` : `<p class="chapter-lock">🔒 ${chapter.lockedText}</p>`}
          </section>
        `).join('')}
      </div>
    </section>
  `;
}

function renderRewards() {
  return `
    <section class="panel">
      <div class="section-heading"><div><p class="eyebrow">Deine Punkte werden zu etwas Besonderem</p><h2>Prämienladen</h2></div><span class="house-badge">⭐ ${state.points.balance} verfügbar</span></div>
      <p class="panel-intro">Sammle Dorfpunkte durch Quests, Kapitelabschlüsse, je 10 gesammelte Rohstoffe und Tavernensiege. Insgesamt verdient: <strong>${state.points.earned} Punkte</strong>.</p>
      <div class="reward-grid">
        ${REWARDS.map((reward) => {
          const owned = state.rewards.owned.includes(reward.id);
          const unavailable = !reward.repeatable && owned;
          return `
            <article class="reward-card ${unavailable ? 'owned' : ''}">
              <span class="reward-icon" aria-hidden="true">${reward.icon}</span>
              <h3>${reward.name}</h3>
              <p>${reward.description}</p>
              <div class="reward-cost">⭐ ${reward.cost} ${reward.cost === 1 ? 'Dorfpunkt' : 'Dorfpunkte'}</div>
              <button class="button ${unavailable ? 'secondary' : 'primary'}" data-action="redeem-reward" data-id="${reward.id}" ${disabled(unavailable || state.points.balance < reward.cost)}>${unavailable ? '✓ Eingelöst' : 'Prämie einlösen'}</button>
            </article>
          `;
        }).join('')}
      </div>
      <div class="profile-summary">
        <strong>Deine aktiven Prämien</strong>
        <span>🏅 Titel: ${escapeHtml(state.rewards.title)}</span>
        <span>🎨 Farbmotiv: ${state.rewards.color === 'sunset' ? 'Sonnenuntergang' : 'Standard'}</span>
        <span>🏮 Dekorationen: ${state.rewards.decorations.length}</span>
        <span>✨ Bonusaktionen pro Tag: ${state.rewards.bonusActions}</span>
      </div>
    </section>
  `;
}

function renderLog() {
  return `
    <section class="panel log-panel">
      <div class="section-heading"><div><p class="eyebrow">Was bisher geschah</p><h2>Dorfchronik</h2></div></div>
      <ol class="log-list">
        ${state.log.slice(-8).reverse().map((entry) => `<li><span>Tag ${entry.day}</span><p>${escapeHtml(entry.message)}</p></li>`).join('')}
      </ol>
    </section>
  `;
}

function renderActiveTab() {
  if (activeTab === 'house') return renderHouse();
  if (activeTab === 'market') return renderMarket();
  if (activeTab === 'tavern') return renderTavern();
  if (activeTab === 'quests') return renderQuests();
  if (activeTab === 'rewards') return renderRewards();
  return renderVillage();
}

function renderGame() {
  return `
    <a class="skip-link" href="#main-content">Zum Inhalt springen</a>
    <div class="game-shell ${state.rewards.color === 'sunset' ? 'theme-sunset' : ''}">
      <header class="topbar">
        <div class="brand"><span aria-hidden="true">🏡</span><div><strong>Dorfpfad</strong><small>Ein Dorf. Deine Geschichte.</small></div></div>
        <div class="day-chip">Tag <strong>${state.day}</strong><span>•</span><strong>${state.actions}/${getMaxActions(state)}</strong> Aktionen</div>
        <div class="points-chip" title="Dorfpunkte für den Prämienladen">⭐ <strong>${state.points.balance}</strong> Punkte</div>
        <button class="button small ghost" data-action="reset">Neues Spiel</button>
      </header>
      ${renderResources()}
      ${renderNeeds()}
      ${renderTabs()}
      ${renderNotice()}
      <main class="content" id="main-content">${renderActiveTab()}</main>
      <div class="content">${renderLog()}</div>
      <footer>Ein eigenständiger Prototyp mit originaler Comic-Grafik · Spielstand lokal im Browser</footer>
    </div>
  `;
}

function render() {
  app.innerHTML = state ? renderGame() : renderStart();
}

app.addEventListener('submit', (event) => {
  if (event.target.id !== 'start-form') return;
  event.preventDefault();
  const data = new FormData(event.target);
  try {
    state = createInitialState(String(data.get('name') ?? ''), String(data.get('profession') ?? ''));
    activeTab = 'village';
    const saved = saveGame();
    showNotice(
      saved ? 'Dein Abenteuer beginnt. Viel Spaß in Dorfpfad!' : 'Das Abenteuer beginnt, aber der lokale Spielstand konnte nicht gespeichert werden.',
      saved ? 'success' : 'error'
    );
  } catch (error) {
    showNotice(errorMessage(error), 'error');
  }
});

app.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;

  if (action === 'tab') {
    activeTab = button.dataset.tab;
    notice = null;
    render();
    return;
  }
  if (action === 'select-spot') {
    selectedSpot = button.dataset.spot;
    notice = null;
    render();
    return;
  }
  if (action === 'reset') {
    if (!window.confirm('Möchtest du wirklich ein neues Spiel beginnen? Der aktuelle lokale Spielstand wird gelöscht.')) return;
    try {
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(LEGACY_SAVE_KEY);
    } catch {
      showNotice('Der lokale Spielstand konnte nicht gelöscht werden.', 'error');
      return;
    }
    state = null;
    activeTab = 'village';
    notice = null;
    window.clearTimeout(noticeTimer);
    render();
    return;
  }

  try {
    if (action === 'gather') applyResult(gather(state, selectedSpot));
    if (action === 'cook') applyResult(cookMeal(state));
    if (action === 'rest') applyResult(rest(state));
    if (action === 'end-day') applyResult(endDay(state));
    if (action === 'buy-upgrade') applyResult(buyUpgrade(state, button.dataset.id));
    if (action === 'trade') applyResult(trade(state, button.dataset.resource, button.dataset.direction));
    if (action === 'shell') applyResult(playShellGame(state, Number(button.dataset.cup)));
    if (action === 'claim-quest') applyResult(claimQuest(state, button.dataset.id));
    if (action === 'redeem-reward') applyResult(redeemReward(state, button.dataset.id));
  } catch (error) {
    showNotice(errorMessage(error), 'error');
  }
});

render();
