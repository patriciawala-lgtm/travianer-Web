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
const WALK_STOPS = [
  { id: 'home', label: 'Zuhause', icon: '🏠', x: 10, y: 72, type: 'tab', target: 'house', speech: 'Hier ist es am schönsten!' },
  { id: 'wood', label: 'Flüsterwald', icon: '🌲', x: 24, y: 55, type: 'spot', target: 'wood', speech: 'Der Wald raschelt!' },
  { id: 'ore', label: 'Klingende Höhle', icon: '⛏️', x: 38, y: 72, type: 'spot', target: 'ore', speech: 'Da glitzert etwas!' },
  { id: 'grain', label: 'Sonnenfeld', icon: '🌾', x: 52, y: 54, type: 'spot', target: 'grain', speech: 'Goldige Halme!' },
  { id: 'clay', label: 'Lehmkuhle', icon: '🧱', x: 66, y: 72, type: 'spot', target: 'clay', speech: 'Lehm für neue Ideen!' },
  { id: 'market', label: 'Marktplatz', icon: '⚖️', x: 80, y: 54, type: 'tab', target: 'market', speech: 'Zeit zu feilschen!' },
  { id: 'tavern', label: 'Taverne', icon: '🍺', x: 92, y: 72, type: 'tab', target: 'tavern', speech: 'Ein Becherspiel?' }
];

const app = document.querySelector('#app');
let state = loadGame();
let activeTab = 'village';
let selectedSpot = 'wood';
let activeStop = 'home';
let heroPosition = { x: 10, y: 72 };
let heroFacing = 1;
let heroMessage = WALK_STOPS[0].speech;
let walking = null;
let notice = null;
let noticeTimer;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

function disabled(condition) {
  return condition ? 'disabled' : '';
}

function cancelWalk() {
  if (walking) {
    window.cancelAnimationFrame?.(walking.rafId);
    walking = null;
  }
}

function arriveAtStop(journey) {
  if (walking && walking !== journey) return;
  const stop = journey.stop;
  walking = null;
  heroPosition = { x: stop.x, y: stop.y };
  activeStop = stop.id;
  heroMessage = stop.speech;
  if (stop.type === 'tab') {
    activeTab = stop.target;
  } else {
    selectedSpot = stop.target;
    activeTab = 'village';
  }
  render();
}

function walkToStop(stopId) {
  const stop = WALK_STOPS.find((entry) => entry.id === stopId);
  if (!stop) return;
  cancelWalk();
  activeTab = 'village';
  heroMessage = `Unterwegs zu ${stop.label}!`;
  render();

  const start = { ...heroPosition };
  const targetIndex = WALK_STOPS.indexOf(stop);
  const currentIndex = Math.max(0, WALK_STOPS.findIndex((entry) => entry.id === activeStop));
  const direction = targetIndex >= currentIndex ? 1 : -1;
  const waypoints = [start];
  if (currentIndex === targetIndex) {
    waypoints.push({ x: stop.x, y: stop.y });
  } else {
    for (let index = currentIndex + direction; ; index += direction) {
      const waypoint = WALK_STOPS[index];
      waypoints.push({ x: waypoint.x, y: waypoint.y });
      if (index === targetIndex) break;
    }
  }
  const lengths = waypoints.slice(1).map((waypoint, index) => {
    return Math.hypot(waypoint.x - waypoints[index].x, waypoint.y - waypoints[index].y);
  });
  const distance = lengths.reduce((total, length) => total + length, 0);
  if (distance < 0.5) {
    arriveAtStop({ stop });
    return;
  }
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  if (reducedMotion || typeof window.requestAnimationFrame !== 'function') {
    arriveAtStop({ stop });
    return;
  }

  const journey = {
    stop,
    waypoints,
    lengths,
    distance,
    startedAt: null,
    duration: Math.max(450, Math.min(3000, distance * 35)),
    rafId: 0
  };
  walking = journey;

  const frame = (time) => {
    if (walking !== journey) return;
    if (journey.startedAt === null) journey.startedAt = time;
    const progress = Math.min(1, (time - journey.startedAt) / journey.duration);
    const eased = progress < 0.5
      ? 2 * progress * progress
      : 1 - Math.pow(-2 * progress + 2, 2) / 2;
    let remaining = eased * journey.distance;
    let segment = 0;
    while (segment < journey.lengths.length - 1 && remaining > journey.lengths[segment]) {
      remaining -= journey.lengths[segment];
      segment += 1;
    }
    const from = journey.waypoints[segment];
    const to = journey.waypoints[segment + 1];
    const localProgress = journey.lengths[segment] === 0 ? 1 : remaining / journey.lengths[segment];
    heroPosition = {
      x: from.x + (to.x - from.x) * localProgress,
      y: from.y + (to.y - from.y) * localProgress
    };
    heroFacing = to.x >= from.x ? 1 : -1;

    const hero = document.querySelector('#hero-character');
    if (hero) {
      hero.style.left = `${heroPosition.x}%`;
      hero.style.top = `${heroPosition.y}%`;
      hero.classList.toggle('facing-left', heroFacing < 0);
      hero.classList.add('is-walking');
    }

    if (progress < 1) {
      journey.rafId = window.requestAnimationFrame(frame);
    } else {
      arriveAtStop(journey);
    }
  };
  journey.rafId = window.requestAnimationFrame(frame);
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
  heroMessage = text;
  render();
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => {
    notice = null;
    if (!walking) render();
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

function heroCharacter() {
  return `
    <div id="hero-character" class="hero-character ${heroFacing < 0 ? 'facing-left' : ''}" style="left: ${heroPosition.x}%; top: ${heroPosition.y}%" aria-hidden="true">
      <div class="hero-speech">${escapeHtml(heroMessage)}</div>
      <svg class="hero-sprite" viewBox="0 0 100 160">
        <ellipse class="hero-shadow" cx="50" cy="148" rx="31" ry="8" fill="rgba(39, 33, 60, 0.25)"/>
        <g class="hero-body" stroke="#27213c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
          <g class="hero-leg hero-leg-back">
            <path d="M43 105 L37 137" fill="none"/>
            <path d="M37 137 L24 137" fill="none" stroke-width="7"/>
          </g>
          <g class="hero-leg hero-leg-front">
            <path d="M57 105 L63 137" fill="none"/>
            <path d="M63 137 L76 137" fill="none" stroke-width="7"/>
          </g>
          <g class="hero-arm hero-arm-back"><path d="M33 70 L16 96" fill="none" stroke-width="9"/></g>
          <path d="M31 62 Q50 51 69 62 L66 108 Q50 118 34 108Z" fill="#7a4dbb"/>
          <path d="M34 91 L66 91" fill="none" stroke="#ffd45c" stroke-width="7"/>
          <g class="hero-arm hero-arm-front"><path d="M67 70 L84 96" fill="none" stroke="#f4b78a" stroke-width="9"/></g>
          <circle cx="50" cy="37" r="24" fill="#f4b78a"/>
          <path d="M27 35 Q25 10 50 10 Q75 10 73 35 Q62 24 52 25 Q39 30 27 35Z" fill="#5b361f"/>
          <circle cx="41" cy="39" r="2.5" fill="#27213c" stroke="none"/>
          <circle cx="59" cy="39" r="2.5" fill="#27213c" stroke="none"/>
          <path d="M43 49 Q50 55 58 48" fill="none" stroke-width="3"/>
          <path d="M30 61 Q50 72 70 61 L66 73 Q50 80 34 72Z" fill="#ffd45c"/>
        </g>
      </svg>
    </div>
  `;
}

function villageIllustration() {
  return `
    <div class="comic-world">
      <svg class="comic-world-art" viewBox="0 0 1200 600" preserveAspectRatio="none" role="img" aria-label="Eine große originale Comic-Dorfwelt mit Haus, Wald, Höhle, Feld, Lehmkuhle, Markt und Taverne">
        <defs>
          <linearGradient id="comic-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#8ed8f8"/>
            <stop offset="1" stop-color="#e8f7ff"/>
          </linearGradient>
          <pattern id="comic-dots" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.5" fill="#27213c" opacity="0.12"/>
          </pattern>
        </defs>
        <rect width="1200" height="600" fill="url(#comic-sky)"/>
        <rect width="1200" height="600" fill="url(#comic-dots)"/>
        <g stroke="#27213c" stroke-width="5" stroke-linecap="round">
          <circle cx="1080" cy="82" r="48" fill="#ffd45c"/>
          <path d="M1080 15V0M1080 164v-18M1013 82h-18M1165 82h-18M1032 34l-13-13M1141 143l-13-13M1128 34l13-13M1019 143l13-13" fill="none"/>
        </g>
        <g fill="#ffffff" stroke="#27213c" stroke-width="5">
          <path d="M90 100c8-35 55-38 70-12 28-20 70 4 58 38H70c-12-8-7-22 20-26z"/>
          <path d="M720 82c7-28 44-30 56-10 22-16 56 3 47 30H704c-10-6-6-17 16-20z"/>
        </g>
        <path d="M0 330 L170 150 L310 330 L470 120 L680 330 L850 170 L1040 330 L1200 190 V430 H0Z" fill="#b7a4d8" stroke="#27213c" stroke-width="6" stroke-linejoin="round"/>
        <path d="M0 360 Q160 260 330 355 T660 340 T990 350 T1200 330 V600 H0Z" fill="#8bd17c" stroke="#27213c" stroke-width="6"/>
        <path d="M0 470 Q200 390 400 470 T800 455 T1200 460 V600 H0Z" fill="#63ba70" stroke="#27213c" stroke-width="6"/>
        <path d="M120 432 L288 330 L456 432 L624 324 L792 432 L960 324 L1104 432" fill="none" stroke="#27213c" stroke-width="76" stroke-linecap="round"/>
        <path d="M120 432 L288 330 L456 432 L624 324 L792 432 L960 324 L1104 432" fill="none" stroke="#f5d78e" stroke-width="62" stroke-linecap="round"/>
        <path d="M120 432 L288 330 L456 432 L624 324 L792 432 L960 324 L1104 432" fill="none" stroke="#fff4d6" stroke-width="4" stroke-dasharray="16 20" stroke-linecap="round"/>
        <g stroke="#27213c" stroke-width="6" stroke-linejoin="round">
          <path d="M45 390V260l85-70 85 70v130z" fill="#fff1c7"/>
          <path d="M25 270l105-90 105 90z" fill="#e96b5b"/>
          <rect x="105" y="320" width="50" height="70" rx="5" fill="#7a4dbb"/>
          <rect x="55" y="285" width="32" height="32" fill="#8ed8f8"/>
          <rect x="155" y="285" width="32" height="32" fill="#8ed8f8"/>
          <path d="M165 205v-55h28v75" fill="#e96b5b"/>
        </g>
        <g font-family="Trebuchet MS, sans-serif" font-size="20" font-weight="900" text-anchor="middle" fill="#27213c">
          <text x="130" y="245">ZUHAUSE</text>
          <text x="288" y="210">FLÜSTERWALD</text>
          <text x="456" y="245">HÖHLE</text>
          <text x="624" y="230">SONNENFELD</text>
          <text x="792" y="535">LEHMKUHLE</text>
          <text x="960" y="220">MARKT</text>
          <text x="1080" y="245">TAVERNE</text>
        </g>
        <g stroke="#27213c" stroke-width="6">
          <path d="M235 365v-95M300 350v-110M350 380v-80"/>
          <circle cx="235" cy="245" r="58" fill="#4fae67"/>
          <circle cx="300" cy="215" r="68" fill="#63ba70"/>
          <circle cx="350" cy="280" r="50" fill="#4fae67"/>
          <circle cx="215" cy="230" r="7" fill="#e96b5b" stroke-width="3"/>
          <circle cx="320" cy="200" r="7" fill="#ffd45c" stroke-width="3"/>
        </g>
        <g stroke="#27213c" stroke-width="6" stroke-linejoin="round">
          <path d="M385 390l70-145 85 145z" fill="#9b8aa7"/>
          <path d="M430 390v-65q25-35 50 0v65z" fill="#27213c"/>
          <path d="M405 285l50-40 45 40" fill="none" stroke="#d9cbe4"/>
        </g>
        <g stroke="#27213c" stroke-width="4" fill="none">
          <path d="M520 410q105-70 210 0M530 445q95-65 190 0M545 480q80-55 160 0" stroke="#f5d78e" stroke-width="18"/>
          <path d="M550 390v-55M580 380v-70M610 370v-75M640 375v-70M670 385v-55" stroke="#4fae67" stroke-width="8"/>
          <path d="M545 335l10-18 10 18M575 310l10-18 10 18M605 295l10-18 10 18M635 305l10-18 10 18M665 330l10-18 10 18" fill="#ffd45c"/>
        </g>
        <ellipse cx="792" cy="485" rx="95" ry="45" fill="#b97855" stroke="#27213c" stroke-width="6"/>
        <ellipse cx="792" cy="480" rx="65" ry="25" fill="#d99a73" stroke="#27213c" stroke-width="4"/>
        <g stroke="#27213c" stroke-width="6" stroke-linejoin="round">
          <path d="M875 365v-120h170v120z" fill="#fff1c7"/>
          <path d="M855 245h210l-25-65H880z" fill="#ffcfda"/>
          <path d="M880 180l20 65M930 180l10 65M980 180l-5 65M1030 180l-20 65" stroke="#7a4dbb" stroke-width="18"/>
          <rect x="900" y="300" width="120" height="65" fill="#b97855"/>
          <circle cx="925" cy="315" r="12" fill="#e96b5b"/>
          <circle cx="960" cy="315" r="12" fill="#ffd45c"/>
          <circle cx="995" cy="315" r="12" fill="#8bd17c"/>
        </g>
        <g stroke="#27213c" stroke-width="6" stroke-linejoin="round">
          <path d="M1010 400V265l75-60 75 60v135z" fill="#ffcfda"/>
          <path d="M990 275l95-80 95 80z" fill="#7a4dbb"/>
          <rect x="1045" y="325" width="45" height="75" fill="#55b8d9"/>
          <rect x="1015" y="290" width="25" height="25" fill="#ffd45c"/>
          <rect x="1100" y="290" width="25" height="25" fill="#ffd45c"/>
          <path d="M1130 225v-55h25v75" fill="#7a4dbb"/>
        </g>
        <g fill="#ffd45c" stroke="#27213c" stroke-width="3">
          <circle cx="45" cy="520" r="8"/><circle cx="180" cy="550" r="8"/><circle cx="420" cy="540" r="8"/><circle cx="920" cy="550" r="8"/><circle cx="1150" cy="520" r="8"/>
        </g>
      </svg>
      <div class="comic-caption">DORFPFAD · TAG ${state.day}</div>
      ${heroCharacter()}
    </div>
  `;
}

function renderVillage() {
  const spot = GATHER_SPOTS[selectedSpot];
  const yieldAmount = getGatherYield(state, selectedSpot);
  const atSelectedSpot = activeStop === selectedSpot;
  return `
    <section class="panel comic-panel">
      <div class="section-heading comic-heading">
        <div><p class="eyebrow">Tag ${state.day} · ${PROFESSION_MAP[state.player.profession].name}</p><h2>Willkommen, ${escapeHtml(state.player.name)}!</h2><span class="title-badge">🏅 ${escapeHtml(state.rewards.title)}</span></div>
        <button class="button secondary" data-action="end-day">🌙 Tag beenden</button>
      </div>
      ${villageIllustration()}
      <div class="walk-help"><strong>Wohin soll ${escapeHtml(state.player.name)} laufen?</strong><span>Wähle ein Ziel. Die Figur läuft sichtbar dorthin; Sammeln ist vor Ort möglich.</span></div>
      <div class="walk-grid">
        ${WALK_STOPS.map((stop) => `
          <button class="walk-stop ${activeStop === stop.id ? 'selected' : ''}" data-action="walk-to" data-stop="${stop.id}" aria-pressed="${activeStop === stop.id}">
            <span aria-hidden="true">${stop.icon}</span><strong>${stop.label}</strong><small>${stop.type === 'spot' ? 'Sammelort' : 'Besuchen'}</small>
          </button>
        `).join('')}
      </div>
      <div class="action-card">
        <div><span class="action-icon" aria-hidden="true">${spot.icon}</span></div>
        <div class="action-copy"><h3>${spot.name}</h3><p>${spot.description}</p><strong>${atSelectedSpot ? `Nächste Ausbeute: ${yieldAmount} ${RESOURCES[selectedSpot].name}` : 'Laufe zuerst mit der Figur zu diesem Sammelort.'}</strong></div>
        <button class="button primary" data-action="gather" ${disabled(!atSelectedSpot || state.actions < 1 || state.needs.energy < 6)}>${atSelectedSpot ? `1 Aktion · ${spot.verb}` : 'Erst zum Ort laufen'}</button>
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

  if (action === 'walk-to') {
    walkToStop(button.dataset.stop);
    return;
  }

  cancelWalk();
  if (action === 'tab') {
    activeTab = button.dataset.tab;
    const stop = WALK_STOPS.find((entry) => entry.type === 'tab' && entry.target === activeTab);
    if (stop) {
      activeStop = stop.id;
      heroPosition = { x: stop.x, y: stop.y };
      heroMessage = stop.speech;
    }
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
    selectedSpot = 'wood';
    activeStop = 'home';
    heroPosition = { x: 10, y: 72 };
    heroFacing = 1;
    heroMessage = WALK_STOPS[0].speech;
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
