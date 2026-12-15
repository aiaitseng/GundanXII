/**
 * MS ARCHIVE — Dual-MS 5-Axis Radar Chart & Performance Differential Heatmap
 * Pure ES6+ JavaScript (Zero TypeScript syntax).
 */

export const RADAR_AXES = [
  { key: 'output', label: '核融 / 動力出力' },
  { key: 'mobility', label: '機動推力反應' },
  { key: 'armor', label: '裝甲結構防禦' },
  { key: 'firepower', label: '火力壓制規模' },
  { key: 'psycho', label: '感應 / 系統共鳴' },
];

export function computeEffectiveSuitStats(suit, isOverdrive, activeTuningIds = [], tuningMods = []) {
  const baseRatings = { ...suit.ratings };
  let output = isOverdrive ? suit.overdriveOutput : suit.output;
  let thruster = isOverdrive ? suit.overdriveThruster : suit.thruster;
  let weight = suit.weight;

  if (isOverdrive && suit.overdriveBoost) {
    Object.keys(baseRatings).forEach((k) => {
      baseRatings[k] = Math.min(100, baseRatings[k] + (suit.overdriveBoost[k] || 0));
    });
  }

  const modAcc = {
    mobility: 0,
    firepower: 0,
    armor: 0,
    psycho: 0,
    outputRating: 0,
    outputMul: 1,
    thrusterMul: 1,
    weightAdd: 0,
  };

  activeTuningIds.forEach((modId) => {
    const mod = tuningMods.find((m) => m.id === modId);
    if (!mod) return;
    const res = mod.apply({
      mobility: baseRatings.mobility + modAcc.mobility,
      firepower: baseRatings.firepower + modAcc.firepower,
      armor: baseRatings.armor + modAcc.armor,
      psycho: baseRatings.psycho + modAcc.psycho,
      outputRating: baseRatings.output + modAcc.outputRating,
      outputMul: modAcc.outputMul,
      thrusterMul: modAcc.thrusterMul,
      weightAdd: modAcc.weightAdd,
    });
    if (res.mobility !== undefined) modAcc.mobility = res.mobility - baseRatings.mobility;
    if (res.firepower !== undefined) modAcc.firepower = res.firepower - baseRatings.firepower;
    if (res.armor !== undefined) modAcc.armor = res.armor - baseRatings.armor;
    if (res.psycho !== undefined) modAcc.psycho = res.psycho - baseRatings.psycho;
    if (res.outputRating !== undefined) modAcc.outputRating = res.outputRating - baseRatings.output;
    if (res.outputMul !== undefined) modAcc.outputMul = res.outputMul;
    if (res.thrusterMul !== undefined) modAcc.thrusterMul = res.thrusterMul;
    if (res.weightAdd !== undefined) modAcc.weightAdd = res.weightAdd;
  });

  return {
    output: Math.round(output * modAcc.outputMul),
    thruster: Math.round(thruster * modAcc.thrusterMul),
    weight: Number((weight + modAcc.weightAdd).toFixed(1)),
    ratings: {
      output: Math.min(100, baseRatings.output + modAcc.outputRating),
      mobility: Math.min(100, baseRatings.mobility + modAcc.mobility),
      armor: Math.min(100, baseRatings.armor + modAcc.armor),
      firepower: Math.min(100, baseRatings.firepower + modAcc.firepower),
      psycho: Math.min(100, baseRatings.psycho + modAcc.psycho),
    },
  };
}

export function drawRadarChart(canvas, statsA, statsB, suitA, suitB, hoveredAxis = -1) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const cx = W / 2;
  const cy = H / 2 + 8;
  const radius = 138;

  ctx.clearRect(0, 0, W, H);

  // Concentric pentagons
  [0.2, 0.4, 0.6, 0.8, 1.0].forEach((scale, levelIdx) => {
    ctx.beginPath();
    RADAR_AXES.forEach((_, idx) => {
      const angle = -Math.PI / 2 + (idx * Math.PI * 2) / RADAR_AXES.length;
      const x = cx + radius * scale * Math.cos(angle);
      const y = cy + radius * scale * Math.sin(angle);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.strokeStyle = levelIdx === 4 ? 'rgba(56, 189, 248, 0.42)' : 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = levelIdx === 4 ? 1.4 : 1;
    ctx.stroke();
  });

  // Spokes and axis labels
  RADAR_AXES.forEach((axis, idx) => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / RADAR_AXES.length;
    const xEnd = cx + radius * Math.cos(angle);
    const yEnd = cy + radius * Math.sin(angle);

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(xEnd, yEnd);
    ctx.strokeStyle = hoveredAxis === idx ? 'rgba(253, 230, 138, 0.85)' : 'rgba(56, 189, 248, 0.22)';
    ctx.lineWidth = hoveredAxis === idx ? 2 : 1;
    ctx.stroke();

    const lx = cx + (radius + 26) * Math.cos(angle);
    const ly = cy + (radius + 24) * Math.sin(angle);
    ctx.font = hoveredAxis === idx ? '600 13px "Noto Sans TC", sans-serif' : '500 12px "Noto Sans TC", sans-serif';
    ctx.fillStyle = hoveredAxis === idx ? '#fde68a' : '#cbd5e1';
    ctx.textAlign = Math.abs(Math.cos(angle)) < 0.15 ? 'center' : Math.cos(angle) > 0 ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(axis.label, lx, ly);
  });

  function drawSuitPolygon(ratings, stroke, fill) {
    ctx.beginPath();
    RADAR_AXES.forEach((axis, idx) => {
      const val = Math.max(0, Math.min(100, ratings[axis.key])) / 100;
      const angle = -Math.PI / 2 + (idx * Math.PI * 2) / RADAR_AXES.length;
      const x = cx + radius * val * Math.cos(angle);
      const y = cy + radius * val * Math.sin(angle);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    RADAR_AXES.forEach((axis, idx) => {
      const val = Math.max(0, Math.min(100, ratings[axis.key])) / 100;
      const angle = -Math.PI / 2 + (idx * Math.PI * 2) / RADAR_AXES.length;
      const x = cx + radius * val * Math.cos(angle);
      const y = cy + radius * val * Math.sin(angle);
      ctx.beginPath();
      ctx.arc(x, y, hoveredAxis === idx ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fillStyle = stroke;
      ctx.fill();
    });
  }

  drawSuitPolygon(statsA.ratings, '#38bdf8', 'rgba(56, 189, 248, 0.2)');
  drawSuitPolygon(statsB.ratings, '#f87171', 'rgba(248, 113, 113, 0.2)');
}

export function getHoveredAxis(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * canvas.width;
  const y = ((clientY - rect.top) / rect.height) * canvas.height;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2 + 8;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.hypot(dx, dy);
  if (dist < 18 || dist > 195) return -1;

  let angle = Math.atan2(dy, dx) + Math.PI / 2;
  if (angle < 0) angle += Math.PI * 2;
  const slice = (Math.PI * 2) / RADAR_AXES.length;
  return Math.round(angle / slice) % RADAR_AXES.length;
}

export function renderSpecMatrixAndHeatmap({
  suitA,
  suitB,
  statsA,
  statsB,
  overdriveA,
  overdriveB,
  heatmapMode,
  hoveredAxis,
  els,
  onHoverAxis,
}) {
  const twrA = Math.round(statsA.thruster / statsA.weight);
  const twrB = Math.round(statsB.thruster / statsB.weight);

  const fmtDelta = (diff, unit, dec = 0) => {
    const cls = diff > 0 ? 'delta-pos' : diff < 0 ? 'delta-neg' : 'delta-zero';
    const sign = diff > 0 ? '+' : '';
    return { cls, text: `${sign}${diff.toFixed(dec)} ${unit}` };
  };

  const rows = [
    { label: '反應爐出力', a: `${statsA.output.toLocaleString()} kW`, b: `${statsB.output.toLocaleString()} kW`, d: fmtDelta(statsA.output - statsB.output, 'kW') },
    { label: '總推力輸出', a: `${statsA.thruster.toLocaleString()} kg`, b: `${statsB.thruster.toLocaleString()} kg`, d: fmtDelta(statsA.thruster - statsB.thruster, 'kg') },
    { label: '實戰推重比', a: `${twrA.toLocaleString()} kg/t`, b: `${twrB.toLocaleString()} kg/t`, d: fmtDelta(twrA - twrB, 'kg/t') },
    { label: '頭頂全高', a: `${suitA.height.toFixed(2)} m`, b: `${suitB.height.toFixed(2)} m`, d: fmtDelta(suitA.height - suitB.height, 'm', 2) },
    { label: '本體淨重', a: `${statsA.weight.toFixed(1)} t`, b: `${statsB.weight.toFixed(1)} t`, d: fmtDelta(statsA.weight - statsB.weight, 't', 1) },
    { label: '出擊 Cost', a: `${suitA.cost} PT`, b: `${suitB.cost} PT`, d: fmtDelta(suitA.cost - suitB.cost, 'PT') },
  ];

  els.tableBody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>${r.label}</td>
        <td>${r.a}</td>
        <td>${r.b}</td>
        <td class="${r.d.cls}">${r.d.text}</td>
      </tr>`
    )
    .join('');

  els.thA.textContent = `${suitA.code}${overdriveA ? ' [極限]' : ''}`;
  els.thB.textContent = `${suitB.code}${overdriveB ? ' [極限]' : ''}`;
  els.legendA.textContent = `${suitA.code} ${overdriveA ? '(極限模式)' : '(標準)'}`;
  els.legendB.textContent = `${suitB.code} ${overdriveB ? '(極限模式)' : '(標準)'}`;
  els.scaleLabelA.textContent = `${suitA.code} 領先`;
  els.scaleLabelB.textContent = `${suitB.code} 領先`;

  const outLead = statsA.output >= statsB.output ? suitA : suitB;
  const twrDiff = twrA - twrB;
  els.summaryNote.innerHTML = `
    <strong>工程評析：</strong>
    <strong>${outLead.code}</strong> 在目前出力模式下領先 <span class="tabular">${Math.abs(statsA.output - statsB.output).toLocaleString()} kW</span>；
    機動推重比差值為 <span class="tabular">${twrDiff >= 0 ? '+' : ''}${twrDiff.toLocaleString()} kg/t</span>（${twrDiff >= 0 ? suitA.code : suitB.code} 加速性能較優）。
  `;

  // Heatmap
  let totalDiff = 0;
  els.heatmapBody.innerHTML = RADAR_AXES.map((axis, idx) => {
    const scoreA = statsA.ratings[axis.key];
    const scoreB = statsB.ratings[axis.key];
    const diff = scoreA - scoreB;
    totalDiff += diff;
    const isHi = hoveredAxis === idx ? 'is-highlighted' : '';

    const tierLabel =
      Math.abs(diff) <= 3
        ? '勢均力敵'
        : diff > 12
        ? `${suitA.code} 壓倒優勢`
        : diff > 0
        ? `${suitA.code} 小幅領先`
        : diff < -12
        ? `${suitB.code} 壓倒優勢`
        : `${suitB.code} 小幅領先`;

    if (heatmapMode === 'dual') {
      return `
        <div class="heatmap-row ${isHi}" data-axis-idx="${idx}">
          <span class="heatmap-dim-label">${axis.label}</span>
          <div class="heatmap-diff-track">
            <div class="heatmap-side-bar left"><div class="heatmap-fill-a" style="width:${scoreA}%"></div></div>
            <span class="heatmap-center-score">${scoreA} : ${scoreB}</span>
            <div class="heatmap-side-bar"><div class="heatmap-fill-b" style="width:${scoreB}%"></div></div>
          </div>
          <span class="heatmap-tier">${tierLabel}</span>
        </div>
      `;
    }

    const leftW = diff > 0 ? Math.min(100, Math.abs(diff) * 2.5) : 0;
    const rightW = diff < 0 ? Math.min(100, Math.abs(diff) * 2.5) : 0;
    return `
      <div class="heatmap-row ${isHi}" data-axis-idx="${idx}">
        <span class="heatmap-dim-label">${axis.label}</span>
        <div class="heatmap-diff-track">
          <div class="heatmap-side-bar left"><div class="heatmap-fill-a" style="width:${leftW}%"></div></div>
          <span class="heatmap-center-score">${diff > 0 ? '+' : ''}${diff}</span>
          <div class="heatmap-side-bar"><div class="heatmap-fill-b" style="width:${rightW}%"></div></div>
        </div>
        <span class="heatmap-tier">${tierLabel}</span>
      </div>
    `;
  }).join('');

  els.heatmapSummary.innerHTML = `
    綜合五維評分差值：<strong class="tabular">${totalDiff > 0 ? '+' : ''}${totalDiff}</strong> ·
    ${Math.abs(totalDiff) <= 10 ? '兩機整體戰力屬於同一級別，勝負取決於駕駛員戰術與射程控制。' : totalDiff > 0 ? `${suitA.code} 在綜合指標上佔據明顯上風。` : `${suitB.code} 在綜合指標上佔據明顯上風。`}
  `;

  els.heatmapBody.querySelectorAll('.heatmap-row').forEach((row) => {
    row.addEventListener('mouseenter', () => onHoverAxis(Number(row.dataset.axisIdx)));
    row.addEventListener('mouseleave', () => onHoverAxis(-1));
  });
}
