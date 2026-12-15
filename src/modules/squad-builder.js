/**
 * MS ARCHIVE — 3-Unit Strike Team Squad Builder (LocalStorage Persisted)
 * Pure ES6+ JavaScript (Zero TypeScript syntax).
 */

import { getNormalizedSuitSilhouette } from './svg-art.js';

export const SQUAD_PRESETS = {
  'uc-londo': ['rx-93', 'msz-006', 'rx-78-2'],
  'zeon-char': ['msn-04', 'msn-06s', 'ms-06s'],
  'ce-archangel': ['zgmf-a262pd-p', 'zgmf-x42s-revo', 'mbf-p02kai'],
  'au-stars': ['gn-0000-010', 'asw-g-08', 'xvx-016rn'],
};

const SLOT_ROLES = [
  { key: 'vanguard', label: '01 · 前衛領隊機 (Vanguard)' },
  { key: 'support', label: '02 · 中遠程火力支援 (Support)' },
  { key: 'interceptor', label: '03 · 高機動游擊 (Interceptor)' },
];

const COST_LIMIT = 10000;

export function renderSquadBuilder({
  slotsEl,
  analysisEl,
  squadIds,
  suits,
  getSuit,
  onChangeSlot,
  onOpenSuit,
}) {
  if (!slotsEl || !analysisEl) return;

  const selectedSuits = squadIds.map((id) => getSuit(id) || suits[0]);

  slotsEl.innerHTML = SLOT_ROLES.map((role, idx) => {
    const suit = selectedSuits[idx];
    const options = suits
      .map(
        (s) =>
          `<option value="${s.id}" ${s.id === suit.id ? 'selected' : ''}>${s.code} · ${s.name} (${s.cost})</option>`
      )
      .join('');
    const twr = Math.round(suit.thruster / suit.weight);

    return `
      <article class="squad-slot-card">
        <span class="squad-slot-role">${role.label}</span>
        <select class="compare-select squad-slot-select" data-slot-idx="${idx}" aria-label="${role.label}">
          ${options}
        </select>
        <div class="squad-slot-preview">
          <svg viewBox="-72 -114 144 124" aria-hidden="true">
            ${getNormalizedSuitSilhouette(suit.id, '#38bdf8', 'rgba(56, 189, 248, 0.18)')}
          </svg>
        </div>
        <div class="squad-slot-stats">
          <span>定位：<strong>${suit.tacticalRole}</strong></span>
          <span>Cost：<strong class="tabular">${suit.cost}</strong></span>
          <span>出力：<strong class="tabular">${suit.output.toLocaleString()} kW</strong></span>
          <span>推重比：<strong class="tabular">${twr.toLocaleString()}</strong></span>
        </div>
        <button type="button" class="btn-outline btn-sm squad-inspect-btn" data-suit-id="${suit.id}">
          檢視機體履歷
        </button>
      </article>
    `;
  }).join('');

  slotsEl.querySelectorAll('.squad-slot-select').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      onChangeSlot(Number(e.target.dataset.slotIdx), e.target.value);
    });
  });

  slotsEl.querySelectorAll('.squad-inspect-btn').forEach((btn) => {
    btn.addEventListener('click', () => onOpenSuit(btn.dataset.suitId));
  });

  // Compute squad analytics
  const totalCost = selectedSuits.reduce((sum, s) => sum + s.cost, 0);
  const totalOutput = selectedSuits.reduce((sum, s) => sum + s.output, 0);
  const totalWeight = selectedSuits.reduce((sum, s) => sum + s.weight, 0);
  const psychoCount = selectedSuits.filter((s) => s.psychoFrame).length;

  const tierScore = (tier) => {
    const count = selectedSuits.reduce(
      (acc, s) => acc + s.weaponProfiles.filter((w) => w.tier === tier).length,
      0
    );
    return Math.min(100, count * 28 + 16);
  };

  const meleeCov = tierScore('melee');
  const shortCov = tierScore('short');
  const midCov = tierScore('mid');
  const longCov = tierScore('long');
  const overBudget = totalCost > COST_LIMIT;

  analysisEl.innerHTML = `
    <div class="squad-budget-head">
      <span class="selector-label">小隊總出擊 Cost 預算</span>
      <span class="squad-budget-val ${overBudget ? 'is-over' : ''}">${totalCost.toLocaleString()} / ${COST_LIMIT.toLocaleString()} PT</span>
    </div>
    <p class="archive-count-text">
      ${overBudget ? '警告：已超過標準特遣艦隊 10,000 PT 預算編制上限，建議調整一具中階機體。' : '編制符合聯邦 / 軌道特遣艦隊出擊 Cost 規範，可隨時整備發進。'}
    </p>

    <div class="report-spec-list">
      <div class="report-spec-row">
        <span>總反應爐合算出力</span>
        <strong class="tabular">${totalOutput.toLocaleString()} kW</strong>
      </div>
      <div class="report-spec-row">
        <span>母艦彈射總載重</span>
        <strong class="tabular">${totalWeight.toFixed(1)} t</strong>
      </div>
      <div class="report-spec-row">
        <span>感應 / 共振聯網機數</span>
        <strong class="tabular">${psychoCount} / 3 具</strong>
      </div>
    </div>

    <div class="squad-coverage-list">
      <div class="coverage-row">
        <span>零距離格鬥</span>
        <div class="coverage-track"><div class="coverage-fill" style="width:${meleeCov}%"></div></div>
        <span class="tabular">${meleeCov}%</span>
      </div>
      <div class="coverage-row">
        <span>近距攔截網</span>
        <div class="coverage-track"><div class="coverage-fill" style="width:${shortCov}%"></div></div>
        <span class="tabular">${shortCov}%</span>
      </div>
      <div class="coverage-row">
        <span>中程光束線</span>
        <div class="coverage-track"><div class="coverage-fill" style="width:${midCov}%"></div></div>
        <span class="tabular">${midCov}%</span>
      </div>
      <div class="coverage-row">
        <span>長程與感應砲</span>
        <div class="coverage-track"><div class="coverage-fill" style="width:${longCov}%"></div></div>
        <span class="tabular">${longCov}%</span>
      </div>
    </div>

    <div class="squad-synergy-box">
      <strong>戰術綜效評估：</strong>
      ${
        psychoCount >= 2
          ? '隊伍具備雙重以上感應 / 數據共鳴機體，能構成跨距立體包夾與全方位電子支援防壁。'
          : longCov >= 70 && meleeCov >= 70
          ? '遠近射程均衡覆蓋，適合應對多波次艦隊戰與王牌一對一突破。'
          : '編組偏向特定距離特化，建議善用領隊機掩護切入優勢交戰距離。'
      }
    </div>
  `;
}
