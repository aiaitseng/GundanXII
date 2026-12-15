/**
 * MS ARCHIVE — 1:1 Scale Elevation Comparator
 * Pure ES6+ JavaScript (Zero TypeScript syntax).
 */

import { getNormalizedSuitSilhouette } from './svg-art.js';

export function renderScaleComparison({ stageEl, metricsEl, previewEl, suitA, suitB }) {
  if (!stageEl || !suitA || !suitB) return;

  const maxH = Math.max(28, Math.ceil(Math.max(suitA.height, suitB.height) / 2) * 2 + 2);
  const viewH = 310;
  const baselineY = 278;
  const usablePx = 240;
  const pxPerMeter = usablePx / maxH;

  const ticks = [];
  for (let m = 0; m <= maxH; m += 5) {
    const y = baselineY - m * pxPerMeter;
    ticks.push(`
      <line x1="46" y1="${y.toFixed(1)}" x2="730" y2="${y.toFixed(1)}" stroke="rgba(56, 189, 248, ${m === 0 ? 0.55 : 0.14})" stroke-width="${m === 0 ? 1.5 : 1}" />
      <text x="38" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#94a3b8" font-size="11" font-family="IBM Plex Mono">${m}m</text>
    `);
  }

  // Human reference 1.75m
  const humanPx = 1.75 * pxPerMeter;
  const humanX = 115;

  // Suit A (normalized silhouette height ~106 units)
  const scaleA = (suitA.height * pxPerMeter) / 106;
  const scaleB = (suitB.height * pxPerMeter) / 106;

  const topYA = baselineY - suitA.height * pxPerMeter;
  const topYB = baselineY - suitB.height * pxPerMeter;

  stageEl.innerHTML = `
    <svg viewBox="0 0 760 ${viewH}" aria-label="1:1 機體高度比例圖：${suitA.code} ${suitA.height}m 對比 ${suitB.code} ${suitB.height}m">
      ${ticks.join('')}
      <!-- Human 1.75m benchmark -->
      <g transform="translate(${humanX}, ${baselineY})">
        <line x1="0" y1="0" x2="0" y2="${(-humanPx).toFixed(1)}" stroke="#fde68a" stroke-width="3" stroke-linecap="round" />
        <circle cx="0" cy="${(-humanPx - 2).toFixed(1)}" r="2.2" fill="#fde68a" />
        <text x="0" y="18" text-anchor="middle" fill="#fde68a" font-size="11" font-family="IBM Plex Mono">人體 1.75m</text>
      </g>

      <!-- Suit A -->
      <line x1="230" y1="${topYA.toFixed(1)}" x2="380" y2="${topYA.toFixed(1)}" stroke="#38bdf8" stroke-width="1" stroke-dasharray="4 3" />
      <text x="305" y="${(topYA - 7).toFixed(1)}" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="700" font-family="IBM Plex Mono">${suitA.code} · ${suitA.height.toFixed(2)} m</text>
      <g transform="translate(305, ${baselineY}) scale(${scaleA.toFixed(3)})">
        ${getNormalizedSuitSilhouette(suitA.id, '#38bdf8', 'rgba(56, 189, 248, 0.2)')}
      </g>

      <!-- Suit B -->
      <line x1="485" y1="${topYB.toFixed(1)}" x2="635" y2="${topYB.toFixed(1)}" stroke="#f87171" stroke-width="1" stroke-dasharray="4 3" />
      <text x="560" y="${(topYB - 7).toFixed(1)}" text-anchor="middle" fill="#f87171" font-size="12" font-weight="700" font-family="IBM Plex Mono">${suitB.code} · ${suitB.height.toFixed(2)} m</text>
      <g transform="translate(560, ${baselineY}) scale(${scaleB.toFixed(3)})">
        ${getNormalizedSuitSilhouette(suitB.id, '#f87171', 'rgba(248, 113, 113, 0.2)')}
      </g>
    </svg>
  `;

  if (metricsEl) {
    const heightDiff = suitA.height - suitB.height;
    const weightDiff = suitA.weight - suitB.weight;
    const twrA = Math.round(suitA.thruster / suitA.weight);
    const twrB = Math.round(suitB.thruster / suitB.weight);

    metricsEl.innerHTML = `
      <div class="scale-metric-box">
        <span class="scale-metric-label">高度差 (A - B)</span>
        <span class="scale-metric-value">${heightDiff >= 0 ? '+' : ''}${heightDiff.toFixed(2)} m</span>
      </div>
      <div class="scale-metric-box">
        <span class="scale-metric-label">本體淨重差 (A - B)</span>
        <span class="scale-metric-value">${weightDiff >= 0 ? '+' : ''}${weightDiff.toFixed(1)} t</span>
      </div>
      <div class="scale-metric-box">
        <span class="scale-metric-label">${suitA.code} 基準推重比</span>
        <span class="scale-metric-value">${twrA.toLocaleString()} kg/t</span>
      </div>
      <div class="scale-metric-box">
        <span class="scale-metric-label">${suitB.code} 基準推重比</span>
        <span class="scale-metric-value">${twrB.toLocaleString()} kg/t</span>
      </div>
    `;
  }

  if (previewEl) {
    previewEl.textContent = `${suitA.code} vs ${suitB.code}`;
  }
}
