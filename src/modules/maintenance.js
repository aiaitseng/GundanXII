/**
 * MS ARCHIVE — Pre-Sortie Maintenance Checklist & Field Tuning
 * Pure ES6+ JavaScript (Zero TypeScript syntax).
 */

import { FIELD_TUNING_MODS } from '../data/suits.js';

export const MAINTENANCE_TASKS = [
  {
    id: 'sensor',
    code: 'CHK-01',
    title: '複合光學感應器歸零',
    desc: '校準主攝影機、雷射測距儀與米諾夫斯基干擾環境雷達。',
    getRef: (s) => (s.psychoFrame ? '感應架構：光學 + 精神感應共振調校' : '感應架構：標準複合光學掃描'),
  },
  {
    id: 'thruster',
    code: 'CHK-02',
    title: '主推進噴嘴積碳清理',
    desc: '清除推進噴口殘留物並測試姿勢制御微調噴射閥門開度。',
    getRef: (s) => `額定總推力：${s.thruster.toLocaleString()} kg`,
  },
  {
    id: 'frame',
    code: 'CHK-03',
    title: '可動骨架液壓致動潤滑',
    desc: '檢視四肢關節驅動軸、動力管線封環與耐衝擊扭力表現。',
    getRef: (s) => `規格：全高 ${s.height.toFixed(2)} m · 本體重 ${s.weight.toFixed(1)} t`,
  },
  {
    id: 'reactor',
    code: 'CHK-04',
    title: '主反應爐冷卻迴路巡檢',
    desc: '確認核心熱核 / GN / 亞哈反應爐額定電力輸出與熱管理穩定。',
    getRef: (s) => `額定出力：${s.output.toLocaleString()} kW`,
  },
  {
    id: 'armor',
    code: 'CHK-05',
    title: '外裝甲接縫與氣密鎖確認',
    desc: '檢測駕駛艙氣密閉鎖系統與高剛性裝甲模組固定螺栓扭力。',
    getRef: (s) => `裝甲材料：${s.armor}`,
  },
  {
    id: 'firecontrol',
    code: 'CHK-06',
    title: '武裝能源電容與火控鎖定',
    desc: '檢驗光束步槍 E-CAP、軍刀充能槽及安全擊發迴路同步性。',
    getRef: (s) => `標準武裝數：${s.armaments.length} 組現役掛載`,
  },
];

export function renderMaintenancePanel({
  suit,
  checkedMap,
  tuningIds,
  effectiveStats,
  els,
  onToggleTask,
  onToggleTuning,
  onLaunch,
}) {
  const doneCount = MAINTENANCE_TASKS.filter((t) => checkedMap[t.id]).length;
  const pct = Math.round((doneCount / MAINTENANCE_TASKS.length) * 100);
  const isReady = doneCount === MAINTENANCE_TASKS.length;

  els.progressText.textContent = `${doneCount} / ${MAINTENANCE_TASKS.length} 項已完成 (${pct}%)`;
  els.progressFill.style.width = `${pct}%`;

  els.checklist.innerHTML = MAINTENANCE_TASKS.map((t) => {
    const checked = Boolean(checkedMap[t.id]);
    return `
      <button type="button" class="maint-item ${checked ? 'is-checked' : ''}" data-task-id="${t.id}" aria-pressed="${checked}">
        <span class="maint-box" aria-hidden="true">${checked ? '✓' : ''}</span>
        <div>
          <span class="maint-title">${t.code} · ${t.title}</span>
          <span class="maint-desc">${t.desc}（${t.getRef(suit)}）</span>
        </div>
      </button>
    `;
  }).join('');

  els.checklist.querySelectorAll('.maint-item').forEach((btn) => {
    btn.addEventListener('click', () => onToggleTask(btn.dataset.taskId));
  });

  // Field Tuning Grid
  els.tuningGrid.innerHTML = FIELD_TUNING_MODS.map((mod) => {
    const active = tuningIds.includes(mod.id);
    return `
      <button type="button" class="tuning-card" data-mod-id="${mod.id}" aria-pressed="${active}">
        <span class="tuning-name">${active ? '✓ 已安裝：' : ''}${mod.name}</span>
        <span class="tuning-effect">${mod.effect}</span>
      </button>
    `;
  }).join('');

  els.tuningGrid.querySelectorAll('.tuning-card').forEach((btn) => {
    btn.addEventListener('click', () => onToggleTuning(btn.dataset.modId));
  });

  // Right Readiness Report
  const twr = Math.round(effectiveStats.thruster / effectiveStats.weight);
  els.report.innerHTML = `
    <div class="report-header">
      <h3 class="matrix-heading" style="margin:0">${suit.code} 出擊檢查報告</h3>
      <span class="report-status ${isReady ? 'is-ready' : ''}">${isReady ? '● 許可出擊' : '▲ 整備作業中'}</span>
    </div>
    <p class="archive-count-text">
      駕駛員：${suit.pilot} · 紀元：${suit.era} · 改裝套件：${tuningIds.length} 項已掛載
    </p>
    <div class="report-spec-list">
      <div class="report-spec-row">
        <span>調校後反應爐出力</span>
        <strong class="tabular">${effectiveStats.output.toLocaleString()} kW</strong>
      </div>
      <div class="report-spec-row">
        <span>調校後基準總推力</span>
        <strong class="tabular">${effectiveStats.thruster.toLocaleString()} kg</strong>
      </div>
      <div class="report-spec-row">
        <span>出廠淨重 / 推重比</span>
        <strong class="tabular">${effectiveStats.weight.toFixed(1)} t · ${twr.toLocaleString()} kg/t</strong>
      </div>
      <div class="report-spec-row">
        <span>整備項目完成度</span>
        <strong class="tabular">${doneCount} / 6 (${pct}%)</strong>
      </div>
    </div>
    <p class="compare-summary-note" style="margin-top:0;margin-bottom:16px">
      ${
        isReady
          ? '全數六項系統檢測正常！電磁彈射軌道預熱完畢，隨時可發動格納庫彈射出擊序列。'
          : '請勾選完成全數 6 項整備檢查（或點擊「一鍵完成整備」）以解除彈射軌道安全鎖。'
      }
    </p>
    <button type="button" id="trigger-launch-btn" class="btn-primary" style="width:100%" ${isReady ? '' : 'disabled'}>
      ${isReady ? '啟動格納庫彈射出擊動畫' : '尚有未完成整備項目'}
    </button>
  `;

  const launchBtn = document.getElementById('trigger-launch-btn');
  if (launchBtn) {
    launchBtn.addEventListener('click', () => {
      if (isReady) onLaunch(suit);
    });
  }
}
