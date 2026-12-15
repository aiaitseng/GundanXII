/**
 * MS ARCHIVE — Main Application Controller
 * Pure ES6+ Vanilla JavaScript (Zero TypeScript syntax, zero framework runtime).
 */

import { FIELD_TUNING_MODS, MOBILE_SUITS } from './data/suits.js';
import { ERA_TIMELINE } from './data/timeline.js';
import { createBattleSimulator } from './modules/battle-simulator.js';
import { createHangarLauncher } from './modules/hangar-launch.js';
import { MAINTENANCE_TASKS, renderMaintenancePanel } from './modules/maintenance.js';
import {
  computeEffectiveSuitStats,
  drawRadarChart,
  getHoveredAxis,
  RADAR_AXES,
  renderSpecMatrixAndHeatmap,
} from './modules/radar-heatmap.js';
import { renderScaleComparison } from './modules/scale-comparator.js';
import { renderSquadBuilder, SQUAD_PRESETS } from './modules/squad-builder.js';
import {
  getNormalizedSuitSilhouette,
  renderKillRadiusRadarOverlayHtml,
  renderTechnicalBlueprintHtml,
} from './modules/svg-art.js';

const STORAGE_KEY = 'ms_archive_state_v1';

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const persisted = loadPersistedState();

const state = {
  filter: 'all',
  search: '',
  sort: 'era',
  cardView: 'photo', // 'photo' | 'blueprint'
  favorites: Array.isArray(persisted.favorites) ? persisted.favorites : ['rx-78-2', 'rx-0'],
  cardRadarOpen: {},
  cardWeaponIdx: {},
  unitA: 'rx-78-2',
  unitB: 'msn-04',
  overdriveA: false,
  overdriveB: false,
  scaleA: 'rx-78-2',
  scaleB: 'rx-105',
  heatmapMode: 'diff',
  hoveredAxis: -1,
  activeEra: '0079',
  maintenanceSuitId: 'rx-78-2',
  maintenanceChecked: persisted.maintenanceChecked || {},
  tuningBySuit: persisted.tuningBySuit || {},
  squadIds: Array.isArray(persisted.squadIds) && persisted.squadIds.length === 3
    ? persisted.squadIds
    : ['rx-93', 'msz-006', 'rx-78-2'],
  modalSuitId: null,
  modalOverdrive: false,
  modalVisual: 'photo',
};

function savePersistedState() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        favorites: state.favorites,
        maintenanceChecked: state.maintenanceChecked,
        tuningBySuit: state.tuningBySuit,
        squadIds: state.squadIds,
      })
    );
  } catch {
    // Ignore storage quota issues
  }
}

function getSuit(id) {
  return MOBILE_SUITS.find((s) => s.id === id) || MOBILE_SUITS[0];
}

function getEffectiveStats(suit, isOverdrive) {
  const mods = state.tuningBySuit[suit.id] || [];
  return computeEffectiveSuitStats(suit, isOverdrive, mods, FIELD_TUNING_MODS);
}

/* ==========================================================================
   DOM References
   ========================================================================== */
const els = {
  heroHangarFrame: document.getElementById('hero-hangar-frame'),
  heroScanBtn: document.getElementById('hero-scan-btn'),
  hangarHudStatus: document.getElementById('hangar-hud-status'),
  filterTabs: document.querySelectorAll('.filter-tab'),
  favCountBadge: document.getElementById('fav-count-badge'),
  searchInput: document.getElementById('suit-search'),
  sortSelect: document.getElementById('suit-sort'),
  viewToggleBtns: document.querySelectorAll('.view-toggle-btn'),
  archiveCountText: document.getElementById('archive-count-text'),
  suitGrid: document.getElementById('suit-grid'),
  emptyState: document.getElementById('empty-state'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),

  scaleSelectA: document.getElementById('scale-select-a'),
  scaleSelectB: document.getElementById('scale-select-b'),
  scaleSwapBtn: document.getElementById('scale-swap-btn'),
  scaleStage: document.getElementById('scale-stage'),
  scaleMetrics: document.getElementById('scale-metrics'),
  scalePairPreview: document.getElementById('scale-pair-preview'),
  sendToSimBtn: document.getElementById('send-to-sim-btn'),

  selectUnitA: document.getElementById('select-unit-a'),
  selectUnitB: document.getElementById('select-unit-b'),
  toggleOverdriveA: document.getElementById('toggle-overdrive-a'),
  toggleOverdriveB: document.getElementById('toggle-overdrive-b'),
  radarCanvas: document.getElementById('radar-canvas'),
  radarTooltip: document.getElementById('radar-tooltip'),
  legendA: document.getElementById('legend-name-a'),
  legendB: document.getElementById('legend-name-b'),
  thA: document.getElementById('th-unit-a'),
  thB: document.getElementById('th-unit-b'),
  tableBody: document.getElementById('compare-table-body'),
  summaryNote: document.getElementById('compare-summary-note'),
  heatmapScaleA: document.getElementById('heatmap-scale-a'),
  heatmapScaleB: document.getElementById('heatmap-scale-b'),
  heatmapBody: document.getElementById('heatmap-body'),
  heatmapSummary: document.getElementById('heatmap-summary'),
  heatmapModeTabs: document.querySelectorAll('.heatmap-mode-tab'),

  simSelectA: document.getElementById('sim-select-a'),
  simSelectB: document.getElementById('sim-select-b'),
  simCanvas: document.getElementById('sim-canvas'),
  simCtrlBtns: document.querySelectorAll('.sim-ctrl-btn'),
  simStartBtn: document.getElementById('sim-start-btn'),
  simResetBtn: document.getElementById('sim-reset-btn'),
  simSoundBtn: document.getElementById('sim-sound-btn'),
  simCmdBtns: document.querySelectorAll('.sim-cmd-btn'),

  squadSlots: document.getElementById('squad-slots'),
  squadAnalysis: document.getElementById('squad-analysis'),
  presetBtns: document.querySelectorAll('[data-preset]'),

  maintSelect: document.getElementById('maintenance-suit-select'),
  maintCheckAll: document.getElementById('maintenance-check-all'),
  maintResetBtn: document.getElementById('maintenance-reset-btn'),
  maintProgressText: document.getElementById('maintenance-progress-text'),
  maintProgressFill: document.getElementById('maintenance-progress-fill'),
  maintChecklist: document.getElementById('maintenance-checklist'),
  tuningGrid: document.getElementById('tuning-grid'),
  maintReport: document.getElementById('maintenance-report'),

  timelineTabs: document.querySelectorAll('.timeline-tab'),
  timelineDetail: document.getElementById('timeline-detail'),

  modal: document.getElementById('suit-modal'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalFavBtn: document.getElementById('modal-fav-btn'),
  modalMeta: document.getElementById('modal-meta'),
  modalTitle: document.getElementById('modal-title'),
  modalMediaFrame: document.getElementById('modal-media-frame'),
  modalImg: document.getElementById('modal-img'),
  modalBlueprintLayer: document.getElementById('modal-blueprint-layer'),
  modalRadarOverlay: document.getElementById('modal-radar-overlay'),
  modalVisualTabs: document.querySelectorAll('.visual-tab'),
  modalSignatureEffect: document.getElementById('signature-effect'),
  modalFallbackCode: document.getElementById('modal-fallback-code'),
  modalModeToggle: document.getElementById('modal-mode-toggle'),
  modalModeDesc: document.getElementById('modal-mode-desc'),
  hotspotMap: document.getElementById('hotspot-map'),
  hotspotDetail: document.getElementById('hotspot-detail'),
  hotspotList: document.getElementById('hotspot-list'),
  modalSummary: document.getElementById('modal-summary'),
  modalSpecs: document.getElementById('modal-specs'),
  modalArmaments: document.getElementById('modal-armaments'),
  modalEngBox: document.getElementById('modal-engineering-box'),
  modalAssignA: document.getElementById('modal-assign-a'),
  modalAssignB: document.getElementById('modal-assign-b'),
  modalAssignScale: document.getElementById('modal-assign-scale'),
  modalAssignSim: document.getElementById('modal-assign-sim'),
  modalAssignMaint: document.getElementById('modal-assign-maint'),

  launchModal: document.getElementById('launch-modal'),
  launchCanvas: document.getElementById('launch-canvas'),
  launchCloseBtn: document.getElementById('launch-modal-close-btn'),
  launchCloseBottomBtn: document.getElementById('launch-close-bottom-btn'),
  launchReplayBtn: document.getElementById('launch-replay-btn'),
};

/* ==========================================================================
   Hero Hangar Interactive Scan & Pointer Parallax
   ========================================================================== */
function initHeroHangar() {
  if (!els.heroHangarFrame) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  els.heroHangarFrame.addEventListener('pointermove', (e) => {
    if (reduced.matches) return;
    const rect = els.heroHangarFrame.getBoundingClientRect();
    const px = (e.clientX - rect.left - rect.width / 2) * 0.018;
    const py = (e.clientY - rect.top - rect.height / 2) * 0.018;
    els.heroHangarFrame.style.setProperty('--pan-x', `${px.toFixed(1)}px`);
    els.heroHangarFrame.style.setProperty('--pan-y', `${py.toFixed(1)}px`);
  });
  els.heroHangarFrame.addEventListener('pointerleave', () => {
    els.heroHangarFrame.style.setProperty('--pan-x', '0px');
    els.heroHangarFrame.style.setProperty('--pan-y', '0px');
  });

  if (els.heroScanBtn) {
    els.heroScanBtn.addEventListener('click', () => {
      els.heroHangarFrame.classList.remove('is-scanning');
      void els.heroHangarFrame.offsetWidth;
      els.heroHangarFrame.classList.add('is-scanning');
      els.hangarHudStatus.textContent = 'RX-78-2 · 月神鈦裝甲掃描完成 · 磁氣覆膜正常';
    });
  }
}

/* ==========================================================================
   Archive Filtering, Sorting & Cards Rendering
   ========================================================================== */
function getFilteredSuits() {
  const q = state.search.trim().toLowerCase();
  const list = MOBILE_SUITS.filter((s) => {
    if (state.filter === 'uc' && s.universe !== 'uc') return false;
    if (state.filter === 'ce' && s.universe !== 'ce') return false;
    if (state.filter === 'au' && s.universe !== 'au') return false;
    if (state.filter === 'psycho' && !s.psychoFrame) return false;
    if (state.filter === 'favorites' && !state.favorites.includes(s.id)) return false;

    if (!q) return true;
    const hay = [
      s.code,
      s.name,
      s.era,
      s.factionLabel,
      s.pilot,
      s.kitGrade,
      s.tacticalRole,
      s.armor,
      ...s.armaments,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  list.sort((a, b) => {
    if (state.sort === 'output') return b.output - a.output;
    if (state.sort === 'height') return b.height - a.height;
    if (state.sort === 'cost') return b.cost - a.cost;
    if (state.sort === 'twr') return b.thruster / b.weight - a.thruster / a.weight;
    return a.eraNumber - b.eraNumber;
  });

  return list;
}

function toggleFavorite(suitId) {
  if (state.favorites.includes(suitId)) {
    state.favorites = state.favorites.filter((id) => id !== suitId);
  } else {
    state.favorites = [...state.favorites, suitId];
  }
  savePersistedState();
  renderArchive();
  if (state.modalSuitId === suitId) {
    syncModalFavButton();
  }
}

function renderArchive() {
  if (els.favCountBadge) {
    els.favCountBadge.textContent = String(state.favorites.length);
  }
  const suits = getFilteredSuits();
  els.archiveCountText.textContent = `目前顯示 ${suits.length} / ${MOBILE_SUITS.length} 具機動戰士檔案`;

  if (suits.length === 0) {
    els.suitGrid.innerHTML = '';
    els.emptyState.hidden = false;
    return;
  }

  els.emptyState.hidden = true;
  els.suitGrid.innerHTML = suits
    .map((suit) => {
      const stats = getEffectiveStats(suit, false);
      const isFav = state.favorites.includes(suit.id);
      const isRadar = Boolean(state.cardRadarOpen[suit.id]);
      const showPhoto = state.cardView === 'photo' && Boolean(suit.image);
      const twr = Math.round(stats.thruster / stats.weight);
      const wIdx = state.cardWeaponIdx[suit.id] || 0;

      return `
        <article class="suit-card" data-suit-id="${suit.id}">
          <div class="suit-card-media">
            ${
              showPhoto
                ? `<img src="${suit.image}" alt="${suit.code} ${suit.name}" referrerpolicy="no-referrer" loading="lazy" />`
                : renderTechnicalBlueprintHtml(suit)
            }
            <div class="card-media-controls">
              <button type="button" class="card-mini-btn is-fav" data-action="fav" aria-pressed="${isFav}">
                ${isFav ? '★ 已收藏' : '☆ 收藏'}
              </button>
              <button type="button" class="card-mini-btn" data-action="radar" aria-pressed="${isRadar}">
                射界雷達
              </button>
            </div>
            <div class="card-range-radar-overlay" ${isRadar ? '' : 'hidden'}>
              ${renderKillRadiusRadarOverlayHtml(suit, wIdx)}
            </div>
          </div>
          <div class="suit-card-body">
            <p class="suit-card-meta">${suit.era} · ${suit.factionLabel} · ${suit.pilot}</p>
            <div class="suit-card-title-row">
              <h3 class="suit-card-code">${suit.code}</h3>
              <span class="suit-card-cost">${suit.cost} PT</span>
            </div>
            <p class="suit-card-name">${suit.name}</p>
            <p class="suit-card-summary">${suit.summary}</p>
            <div class="suit-spec-strip">
              <div class="suit-spec-item">
                <span class="suit-spec-label">反應爐出力</span>
                <span class="suit-spec-val">${stats.output.toLocaleString()} kW</span>
              </div>
              <div class="suit-spec-item">
                <span class="suit-spec-label">推重比</span>
                <span class="suit-spec-val">${twr.toLocaleString()} kg/t</span>
              </div>
              <div class="suit-spec-item">
                <span class="suit-spec-label">頭頂全高</span>
                <span class="suit-spec-val">${suit.height.toFixed(1)} m</span>
              </div>
            </div>
            <div class="suit-card-actions">
              <button type="button" class="btn-primary btn-sm" data-action="open">檢視完整技術履歷</button>
              <button type="button" class="btn-outline btn-sm" data-action="sim">模擬對戰</button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  els.suitGrid.querySelectorAll('.suit-card').forEach((card) => {
    const suitId = card.dataset.suitId;
    card.querySelector('[data-action="open"]').addEventListener('click', () => openSuitModal(suitId));
    card.querySelector('[data-action="fav"]').addEventListener('click', () => toggleFavorite(suitId));
    card.querySelector('[data-action="radar"]').addEventListener('click', () => {
      state.cardRadarOpen[suitId] = !state.cardRadarOpen[suitId];
      renderArchive();
    });
    card.querySelector('[data-action="sim"]').addEventListener('click', () => {
      els.simSelectA.value = suitId;
      simulator.resetBattle(suitId, els.simSelectB.value);
      document.getElementById('simulator').scrollIntoView({ behavior: 'smooth' });
    });
  });
}

/* ==========================================================================
   Select Dropdowns Population
   ========================================================================== */
function populateAllSelects() {
  const optionsHtml = MOBILE_SUITS.map(
    (s) => `<option value="${s.id}">${s.code} · ${s.name} (${s.era})</option>`
  ).join('');

  [
    els.scaleSelectA,
    els.scaleSelectB,
    els.selectUnitA,
    els.selectUnitB,
    els.simSelectA,
    els.simSelectB,
    els.maintSelect,
  ].forEach((sel) => {
    if (sel) sel.innerHTML = optionsHtml;
  });

  els.scaleSelectA.value = state.scaleA;
  els.scaleSelectB.value = state.scaleB;
  els.selectUnitA.value = state.unitA;
  els.selectUnitB.value = state.unitB;
  els.simSelectA.value = state.unitA;
  els.simSelectB.value = state.unitB;
  els.maintSelect.value = state.maintenanceSuitId;
}

/* ==========================================================================
   Comparator & Scale Rendering
   ========================================================================== */
function refreshScale() {
  renderScaleComparison({
    stageEl: els.scaleStage,
    metricsEl: els.scaleMetrics,
    previewEl: els.scalePairPreview,
    suitA: getSuit(state.scaleA),
    suitB: getSuit(state.scaleB),
  });
}

function refreshComparator() {
  const suitA = getSuit(state.unitA);
  const suitB = getSuit(state.unitB);
  const statsA = getEffectiveStats(suitA, state.overdriveA);
  const statsB = getEffectiveStats(suitB, state.overdriveB);

  els.toggleOverdriveA.setAttribute('aria-pressed', String(state.overdriveA));
  els.toggleOverdriveA.textContent = state.overdriveA ? '極限出力中' : '標準出力';
  els.toggleOverdriveB.setAttribute('aria-pressed', String(state.overdriveB));
  els.toggleOverdriveB.textContent = state.overdriveB ? '極限出力中' : '標準出力';

  drawRadarChart(els.radarCanvas, statsA, statsB, suitA, suitB, state.hoveredAxis);
  renderSpecMatrixAndHeatmap({
    suitA,
    suitB,
    statsA,
    statsB,
    overdriveA: state.overdriveA,
    overdriveB: state.overdriveB,
    heatmapMode: state.heatmapMode,
    hoveredAxis: state.hoveredAxis,
    els,
    onHoverAxis: (idx) => {
      if (state.hoveredAxis !== idx) {
        state.hoveredAxis = idx;
        refreshComparator();
      }
    },
  });
}

/* ==========================================================================
   Combat Simulator & Hangar Launch Init
   ========================================================================== */
const simulator = createBattleSimulator({
  canvas: els.simCanvas,
  els: {
    nameA: document.getElementById('sim-hud-name-a'),
    nameB: document.getElementById('sim-hud-name-b'),
    hpTextA: document.getElementById('sim-hud-hp-a'),
    hpTextB: document.getElementById('sim-hud-hp-b'),
    hpFillA: document.getElementById('sim-hp-fill-a'),
    hpFillB: document.getElementById('sim-hp-fill-b'),
    enA: document.getElementById('sim-en-text-a'),
    enB: document.getElementById('sim-en-text-b'),
    stateA: document.getElementById('sim-state-a'),
    stateB: document.getElementById('sim-state-b'),
    clock: document.getElementById('sim-clock'),
    rangeReadout: document.getElementById('sim-range-readout'),
    bannerOverlay: document.getElementById('sim-banner-overlay'),
    winnerKicker: document.getElementById('sim-winner-kicker'),
    winnerTitle: document.getElementById('sim-winner-title'),
    winnerStats: document.getElementById('sim-winner-stats'),
    logList: document.getElementById('sim-log-list'),
    startBtn: els.simStartBtn,
    soundBtn: els.simSoundBtn,
    ctrlBtns: els.simCtrlBtns,
  },
  getSuit,
  getEffectiveStats,
});

const launcher = createHangarLauncher({
  modal: els.launchModal,
  canvas: els.launchCanvas,
  els: {
    kicker: document.getElementById('launch-modal-kicker'),
    title: document.getElementById('launch-modal-title'),
    bayMeta: document.getElementById('launch-bay-meta'),
    callout: document.getElementById('launch-callout'),
    sceneDesc: document.getElementById('launch-scene-desc'),
    phaseSteps: document.querySelectorAll('.launch-phase-step'),
  },
});

/* ==========================================================================
   Squad Builder & Maintenance Rendering
   ========================================================================== */
function refreshSquad() {
  renderSquadBuilder({
    slotsEl: els.squadSlots,
    analysisEl: els.squadAnalysis,
    squadIds: state.squadIds,
    suits: MOBILE_SUITS,
    getSuit,
    onChangeSlot: (slotIdx, suitId) => {
      state.squadIds[slotIdx] = suitId;
      savePersistedState();
      refreshSquad();
    },
    onOpenSuit: openSuitModal,
  });
}

function refreshMaintenance() {
  const suit = getSuit(state.maintenanceSuitId);
  const checkedMap = state.maintenanceChecked[suit.id] || {};
  const tuningIds = state.tuningBySuit[suit.id] || [];
  const effectiveStats = getEffectiveStats(suit, false);

  renderMaintenancePanel({
    suit,
    checkedMap,
    tuningIds,
    effectiveStats,
    els: {
      progressText: els.maintProgressText,
      progressFill: els.maintProgressFill,
      checklist: els.maintChecklist,
      tuningGrid: els.tuningGrid,
      report: els.maintReport,
    },
    onToggleTask: (taskId) => {
      const cur = state.maintenanceChecked[suit.id] || {};
      state.maintenanceChecked[suit.id] = { ...cur, [taskId]: !cur[taskId] };
      savePersistedState();
      refreshMaintenance();
    },
    onToggleTuning: (modId) => {
      const cur = state.tuningBySuit[suit.id] || [];
      const next = cur.includes(modId) ? cur.filter((id) => id !== modId) : [...cur, modId];
      state.tuningBySuit[suit.id] = next;
      savePersistedState();
      refreshMaintenance();
      renderArchive();
      refreshComparator();
    },
    onLaunch: (targetSuit) => launcher.start(targetSuit),
  });
}

/* ==========================================================================
   Engineering Timeline
   ========================================================================== */
function renderTimeline() {
  const info = ERA_TIMELINE[state.activeEra];
  if (!info || !els.timelineDetail) return;

  els.timelineDetail.innerHTML = `
    <p class="timeline-era-kicker">${info.kicker}</p>
    <h3 class="timeline-era-title">${info.title}</h3>
    <p class="timeline-era-prose">${info.prose}</p>
    <div class="timeline-facts">
      <div class="fact-box">
        <span class="fact-label">關鍵技術突破</span>
        <span class="fact-value">${info.breakthrough}</span>
      </div>
      <div class="fact-box">
        <span class="fact-label">代表性機體</span>
        <span class="fact-value">${info.representative}</span>
      </div>
      <div class="fact-box">
        <span class="fact-label">裝甲材料世代</span>
        <span class="fact-value">${info.armorGen}</span>
      </div>
    </div>
    <button type="button" class="btn-outline" id="timeline-jump-btn">${info.unitLabel}</button>
  `;

  document.getElementById('timeline-jump-btn').addEventListener('click', () => openSuitModal(info.unitId));
}

/* ==========================================================================
   Technical Dossier Modal + Weapon Hotspot Explorer
   ========================================================================== */
function syncModalFavButton() {
  const isFav = state.favorites.includes(state.modalSuitId);
  els.modalFavBtn.setAttribute('aria-pressed', String(isFav));
  els.modalFavBtn.textContent = isFav ? '★ 已收藏機體' : '☆ 收藏機體';
}

function getWeaponAnchor(w, idx) {
  const txt = `${w.role} ${w.name}`;
  if (/頭|火神/.test(txt)) return [50, 16];
  if (/感應|子機|飛彈/.test(txt)) return [80, 28];
  if (/盾|防/.test(txt)) return [20, 58];
  if (w.tier === 'melee') return [78, 66];
  if (/胸|腹|掌/.test(txt)) return [50, 44];
  return [
    [22, 32],
    [78, 48],
    [22, 66],
    [50, 82],
  ][idx % 4];
}

function renderModalVisual(suit) {
  const hasPhoto = Boolean(suit.image);
  const mode = !hasPhoto && state.modalVisual === 'photo' ? 'blueprint' : state.modalVisual;

  els.modalVisualTabs.forEach((t) => {
    t.classList.toggle('is-active', t.dataset.modalVisual === mode);
    if (t.dataset.modalVisual === 'photo') t.disabled = !hasPhoto;
  });

  els.modalImg.hidden = mode !== 'photo';
  els.modalBlueprintLayer.hidden = mode !== 'blueprint';
  els.modalRadarOverlay.hidden = mode !== 'radar';

  if (mode === 'photo' && hasPhoto) {
    els.modalImg.src = suit.image;
    els.modalImg.alt = `${suit.code} ${suit.name}`;
  } else if (mode === 'blueprint') {
    els.modalBlueprintLayer.innerHTML = renderTechnicalBlueprintHtml(suit);
  } else {
    els.modalRadarOverlay.innerHTML = renderKillRadiusRadarOverlayHtml(suit, 0);
  }

  // Overdrive signature effect overlay
  const sig = suit.signature;
  els.modalSignatureEffect.hidden = !state.modalOverdrive;
  if (state.modalOverdrive && sig) {
    els.modalMediaFrame.style.setProperty('--signature-color', sig.color);
    els.modalSignatureEffect.innerHTML = `
      <svg class="signature-art" viewBox="0 0 320 240" aria-hidden="true">
        <circle cx="160" cy="120" r="82" stroke-dasharray="10 8" />
        <circle cx="160" cy="120" r="54" />
        <path d="M40 120 H280 M160 20 V220" opacity="0.4" />
      </svg>
      <span class="signature-label">${sig.label}</span>
    `;
  }
}

function renderModalContent() {
  const suit = getSuit(state.modalSuitId);
  if (!suit) return;

  const stats = getEffectiveStats(suit, state.modalOverdrive);
  const twr = Math.round(stats.thruster / stats.weight);

  els.modalMeta.textContent = `${suit.era} · ${suit.factionLabel} · ${suit.kitGrade}`;
  els.modalTitle.textContent = `${suit.code} — ${suit.name}`;
  els.modalSummary.textContent = suit.summary;
  syncModalFavButton();
  renderModalVisual(suit);

  els.modalModeToggle.setAttribute('aria-pressed', String(state.modalOverdrive));
  els.modalModeToggle.textContent = state.modalOverdrive ? '切回標準作戰模式' : '啟動極限出力模式';
  els.modalModeDesc.textContent = state.modalOverdrive ? suit.modeOverdriveLabel : suit.modeStandardLabel;

  els.modalSpecs.innerHTML = `
    <div class="modal-spec-item"><dt>專屬駕駛員</dt><dd>${suit.pilot}</dd></div>
    <div class="modal-spec-item"><dt>頭頂全高 / 淨重</dt><dd>${suit.height.toFixed(2)} m / ${stats.weight.toFixed(1)} t</dd></div>
    <div class="modal-spec-item"><dt>目前反應爐出力</dt><dd>${stats.output.toLocaleString()} kW</dd></div>
    <div class="modal-spec-item"><dt>目前推力 / 推重比</dt><dd>${stats.thruster.toLocaleString()} kg (${twr.toLocaleString()} kg/t)</dd></div>
    <div class="modal-spec-item"><dt>裝甲材質</dt><dd>${suit.armor}</dd></div>
    <div class="modal-spec-item"><dt>製造廠商 / Cost</dt><dd>${suit.manufacturer} · ${suit.cost} PT</dd></div>
  `;

  els.modalArmaments.innerHTML = suit.armaments.map((a) => `<li>${a}</li>`).join('');
  els.modalEngBox.innerHTML = `<strong>工程設計筆記：</strong>${suit.engineeringNote}`;

  // Weapon Hotspot Explorer
  els.hotspotMap.innerHTML =
    `<svg viewBox="-72 -114 144 124" aria-hidden="true">${getNormalizedSuitSilhouette(suit.id, '#38bdf8', 'rgba(56,189,248,0.18)')}</svg>` +
    suit.weaponProfiles
      .map((w, idx) => {
        const [x, y] = getWeaponAnchor(w, idx);
        return `<button type="button" class="weapon-hotspot" data-hotspot="${idx}" style="left:${x}%;top:${y}%" aria-pressed="${idx === 0}">${idx + 1}</button>`;
      })
      .join('');

  els.hotspotList.innerHTML = suit.weaponProfiles
    .map((w, idx) => `<button type="button" data-hotspot="${idx}" aria-pressed="${idx === 0}">${idx + 1} ${w.role}</button>`)
    .join('');

  const selectHotspot = (idx) => {
    const w = suit.weaponProfiles[idx];
    if (!w) return;
    els.hotspotDetail.innerHTML = `
      <span class="hotspot-category">${w.role}</span>
      <h4>${w.name}</h4>
      <p>${w.note}</p>
      <p class="hotspot-range">有效交戰射程：${w.rangeLabel}</p>
    `;
    document.querySelectorAll('[data-hotspot]').forEach((b) => {
      b.setAttribute('aria-pressed', String(Number(b.dataset.hotspot) === idx));
    });
    if (state.modalVisual === 'radar') {
      els.modalRadarOverlay.innerHTML = renderKillRadiusRadarOverlayHtml(suit, idx);
    }
  };

  selectHotspot(0);
  document.querySelector('.weapon-explorer').onclick = (e) => {
    const btn = e.target.closest('[data-hotspot]');
    if (btn) selectHotspot(Number(btn.dataset.hotspot));
  };
}

function openSuitModal(suitId) {
  const suit = getSuit(suitId);
  state.modalSuitId = suit.id;
  state.modalOverdrive = false;
  state.modalVisual = suit.image ? 'photo' : 'blueprint';
  els.modal.hidden = false;
  renderModalContent();
}

function closeSuitModal() {
  els.modal.hidden = true;
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */
function bindEvents() {
  // Archive filters & search
  els.filterTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.filter = tab.dataset.filter;
      els.filterTabs.forEach((t) => {
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', String(t === tab));
      });
      renderArchive();
    });
  });

  els.searchInput.addEventListener('input', (e) => {
    state.search = e.target.value;
    renderArchive();
  });

  els.sortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderArchive();
  });

  els.viewToggleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.cardView = btn.dataset.cardView;
      els.viewToggleBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderArchive();
    });
  });

  els.resetFiltersBtn.addEventListener('click', () => {
    state.filter = 'all';
    state.search = '';
    els.searchInput.value = '';
    els.filterTabs.forEach((t) => {
      const active = t.dataset.filter === 'all';
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
    });
    renderArchive();
  });

  // Scale Comparator
  els.scaleSelectA.addEventListener('change', (e) => {
    state.scaleA = e.target.value;
    refreshScale();
  });
  els.scaleSelectB.addEventListener('change', (e) => {
    state.scaleB = e.target.value;
    refreshScale();
  });
  els.scaleSwapBtn.addEventListener('click', () => {
    const tmp = state.scaleA;
    state.scaleA = state.scaleB;
    state.scaleB = tmp;
    els.scaleSelectA.value = state.scaleA;
    els.scaleSelectB.value = state.scaleB;
    refreshScale();
  });
  els.sendToSimBtn.addEventListener('click', () => {
    els.simSelectA.value = state.scaleA;
    els.simSelectB.value = state.scaleB;
    simulator.resetBattle(state.scaleA, state.scaleB);
    document.getElementById('simulator').scrollIntoView({ behavior: 'smooth' });
  });

  // Radar & Heatmap Comparator
  els.selectUnitA.addEventListener('change', (e) => {
    state.unitA = e.target.value;
    refreshComparator();
  });
  els.selectUnitB.addEventListener('change', (e) => {
    state.unitB = e.target.value;
    refreshComparator();
  });
  els.toggleOverdriveA.addEventListener('click', () => {
    state.overdriveA = !state.overdriveA;
    refreshComparator();
  });
  els.toggleOverdriveB.addEventListener('click', () => {
    state.overdriveB = !state.overdriveB;
    refreshComparator();
  });

  els.heatmapModeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.heatmapMode = tab.dataset.heatmapMode;
      els.heatmapModeTabs.forEach((t) => {
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', String(t === tab));
      });
      refreshComparator();
    });
  });

  els.radarCanvas.addEventListener('mousemove', (e) => {
    const axisIdx = getHoveredAxis(els.radarCanvas, e.clientX, e.clientY);
    if (axisIdx !== state.hoveredAxis) {
      state.hoveredAxis = axisIdx;
      refreshComparator();
    }
    if (axisIdx >= 0) {
      const suitA = getSuit(state.unitA);
      const suitB = getSuit(state.unitB);
      const statsA = getEffectiveStats(suitA, state.overdriveA);
      const statsB = getEffectiveStats(suitB, state.overdriveB);
      const axis = RADAR_AXES[axisIdx];
      els.radarTooltip.hidden = false;
      els.radarTooltip.style.left = `${e.clientX + 14}px`;
      els.radarTooltip.style.top = `${e.clientY + 14}px`;
      els.radarTooltip.innerHTML = `
        <strong>${axis.label}</strong><br />
        <span style="color:#38bdf8">${suitA.code}</span>: ${statsA.ratings[axis.key]} 分<br />
        <span style="color:#f87171">${suitB.code}</span>: ${statsB.ratings[axis.key]} 分
      `;
    } else {
      els.radarTooltip.hidden = true;
    }
  });

  els.radarCanvas.addEventListener('mouseleave', () => {
    state.hoveredAxis = -1;
    els.radarTooltip.hidden = true;
    refreshComparator();
  });

  // Battle Simulator
  els.simSelectA.addEventListener('change', () => simulator.resetBattle(els.simSelectA.value, els.simSelectB.value));
  els.simSelectB.addEventListener('change', () => simulator.resetBattle(els.simSelectA.value, els.simSelectB.value));
  els.simStartBtn.addEventListener('click', () => simulator.start());
  els.simResetBtn.addEventListener('click', () => simulator.resetBattle(els.simSelectA.value, els.simSelectB.value));
  els.simSoundBtn.addEventListener('click', () => simulator.toggleSound());
  els.simCtrlBtns.forEach((btn) => {
    btn.addEventListener('click', () => simulator.setControlMode(btn.dataset.simControl));
  });
  els.simCmdBtns.forEach((btn) => {
    btn.addEventListener('click', () => simulator.triggerManualCommand(btn.dataset.cmd));
  });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (!els.modal.hidden && e.key === 'Escape') closeSuitModal();
    if (!els.launchModal.hidden && e.key === 'Escape') launcher.close();
    if (els.modal.hidden && els.launchModal.hidden) {
      if (e.key === '1') simulator.triggerManualCommand('melee');
      if (e.key === '2') simulator.triggerManualCommand('beam');
      if (e.key === '3') simulator.triggerManualCommand('special');
      if (e.key === '4') simulator.triggerManualCommand('overdrive');
      if (e.code === 'Space' && simulator.isRunning()) {
        e.preventDefault();
        simulator.triggerManualCommand('evade');
      }
    }
  });

  // Squad Presets
  els.presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = SQUAD_PRESETS[btn.dataset.preset];
      if (!preset) return;
      state.squadIds = [...preset];
      savePersistedState();
      refreshSquad();
    });
  });

  // Maintenance
  els.maintSelect.addEventListener('change', (e) => {
    state.maintenanceSuitId = e.target.value;
    refreshMaintenance();
  });
  els.maintCheckAll.addEventListener('click', () => {
    const suit = getSuit(state.maintenanceSuitId);
    const allDone = {};
    MAINTENANCE_TASKS.forEach((t) => {
      allDone[t.id] = true;
    });
    state.maintenanceChecked[suit.id] = allDone;
    savePersistedState();
    refreshMaintenance();
  });
  els.maintResetBtn.addEventListener('click', () => {
    const suit = getSuit(state.maintenanceSuitId);
    state.maintenanceChecked[suit.id] = {};
    savePersistedState();
    refreshMaintenance();
  });

  // Timeline
  els.timelineTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.activeEra = tab.dataset.era;
      els.timelineTabs.forEach((t) => {
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', String(t === tab));
      });
      renderTimeline();
    });
  });

  // Modal controls
  els.modalCloseBtn.addEventListener('click', closeSuitModal);
  els.modal.addEventListener('click', (e) => {
    if (e.target === els.modal) closeSuitModal();
  });
  els.modalFavBtn.addEventListener('click', () => {
    if (state.modalSuitId) toggleFavorite(state.modalSuitId);
  });
  els.modalModeToggle.addEventListener('click', () => {
    state.modalOverdrive = !state.modalOverdrive;
    renderModalContent();
  });
  els.modalVisualTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.modalVisual = tab.dataset.modalVisual;
      renderModalVisual(getSuit(state.modalSuitId));
    });
  });
  els.modalAssignA.addEventListener('click', () => {
    state.unitA = state.modalSuitId;
    els.selectUnitA.value = state.unitA;
    refreshComparator();
    closeSuitModal();
    document.getElementById('comparator').scrollIntoView({ behavior: 'smooth' });
  });
  els.modalAssignB.addEventListener('click', () => {
    state.unitB = state.modalSuitId;
    els.selectUnitB.value = state.unitB;
    refreshComparator();
    closeSuitModal();
    document.getElementById('comparator').scrollIntoView({ behavior: 'smooth' });
  });
  els.modalAssignScale.addEventListener('click', () => {
    state.scaleA = state.modalSuitId;
    els.scaleSelectA.value = state.scaleA;
    refreshScale();
    closeSuitModal();
    document.getElementById('scale-comparator').scrollIntoView({ behavior: 'smooth' });
  });
  els.modalAssignSim.addEventListener('click', () => {
    els.simSelectA.value = state.modalSuitId;
    simulator.resetBattle(state.modalSuitId, els.simSelectB.value);
    closeSuitModal();
    document.getElementById('simulator').scrollIntoView({ behavior: 'smooth' });
  });
  els.modalAssignMaint.addEventListener('click', () => {
    state.maintenanceSuitId = state.modalSuitId;
    els.maintSelect.value = state.maintenanceSuitId;
    refreshMaintenance();
    closeSuitModal();
    document.getElementById('maintenance').scrollIntoView({ behavior: 'smooth' });
  });

  // Launch Modal
  els.launchCloseBtn.addEventListener('click', () => launcher.close());
  els.launchCloseBottomBtn.addEventListener('click', () => launcher.close());
  els.launchReplayBtn.addEventListener('click', () => launcher.replay());
  els.launchModal.addEventListener('click', (e) => {
    if (e.target === els.launchModal) launcher.close();
  });
}

/* ==========================================================================
   Initialize Application
   ========================================================================== */
function init() {
  populateAllSelects();
  initHeroHangar();
  bindEvents();
  renderArchive();
  refreshScale();
  refreshComparator();
  simulator.resetBattle(state.unitA, state.unitB);
  refreshSquad();
  refreshMaintenance();
  renderTimeline();
}

init();
