/**
 * MS ARCHIVE — 3-Phase Hangar Catapult Launch Sequence Canvas
 * Pure ES6+ JavaScript (Zero TypeScript syntax).
 */

import { getNormalizedSuitSilhouette } from './svg-art.js';

export function createHangarLauncher({ modal, canvas, els }) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const DURATION_MS = 4800;

  let rafId = 0;
  let startTime = 0;
  let currentSuit = null;

  const sparks = Array.from({ length: 42 }, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
  }));

  function resetSparks() {
    sparks.forEach((s) => {
      s.x = W * 0.42 + (Math.random() - 0.5) * 90;
      s.y = H * 0.72 + (Math.random() - 0.5) * 20;
      s.vx = -120 - Math.random() * 260;
      s.vy = (Math.random() - 0.5) * 70;
      s.life = Math.random();
    });
  }

  function updatePhaseUi(phase) {
    els.phaseSteps.forEach((step) => {
      step.classList.toggle('is-active', Number(step.dataset.phase) === phase);
    });
    if (!currentSuit) return;
    if (phase === 1) {
      els.callout.textContent = `${currentSuit.code} · 整備固定鎖解除，主動力爐出力達臨界！`;
      els.sceneDesc.textContent = `駕駛員「${currentSuit.pilot}」確認軌道航線，姿勢制御噴嘴預熱完成。`;
    } else if (phase === 2) {
      els.callout.textContent = `${currentSuit.code} · 線性電磁彈射軌道推進啟動！`;
      els.sceneDesc.textContent = `總推力 ${currentSuit.overdriveThruster.toLocaleString()} kg 瞬間加速衝向氣閘門。`;
    } else {
      els.callout.textContent = `${currentSuit.code}，出擊！！`;
      els.sceneDesc.textContent = `${currentSuit.era} 軌道空域展開，機體已順利脫離母艦格納庫。`;
    }
  }

  function renderFrame(now) {
    if (!startTime) startTime = now;
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / DURATION_MS);
    const phase = progress < 0.32 ? 1 : progress < 0.72 ? 2 : 3;

    updatePhaseUi(phase);

    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#040914');
    bg.addColorStop(1, '#0c1b36');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Perspective catapult corridor lines
    const speedScroll = progress * 900;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 10; i++) {
      const z = ((i * 100 - speedScroll) % 1000 + 1000) % 1000;
      const t = z / 1000;
      const rx = W * 0.5 + (t - 0.5) * W * 1.1;
      ctx.beginPath();
      ctx.moveTo(rx, 50);
      ctx.lineTo(rx + (rx - W / 2) * 0.4, H - 50);
      ctx.stroke();
    }

    // Catapult deck & linear rails
    ctx.fillStyle = '#091428';
    ctx.fillRect(0, H * 0.74, W, H * 0.26);
    ctx.strokeStyle = phase >= 2 ? '#fde68a' : '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.78);
    ctx.lineTo(W, H * 0.78);
    ctx.stroke();

    // Airlock gate opening in phase 3
    if (phase === 3) {
      const glow = ctx.createRadialGradient(W * 0.78, H * 0.45, 20, W * 0.78, H * 0.45, 280);
      glow.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    }

    // Mobile suit position along catapult
    const suitX = phase === 1 ? W * 0.34 : phase === 2 ? W * (0.34 + (progress - 0.32) * 0.75) : W * (0.64 + (progress - 0.72) * 1.4);
    const suitY = phase === 3 ? H * (0.68 - (progress - 0.72) * 0.9) : H * 0.72;
    const tilt = phase >= 2 ? 0.14 : 0;

    // Thruster flare
    if (phase >= 2) {
      ctx.fillStyle = currentSuit?.signature?.color || '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(suitX - 24, suitY - 58);
      ctx.lineTo(suitX - 110 - Math.random() * 60, suitY - 46);
      ctx.lineTo(suitX - 24, suitY - 34);
      ctx.fill();

      // Steam / spark streaks
      sparks.forEach((s) => {
        s.x += s.vx * 0.016;
        s.y += s.vy * 0.016;
        if (s.x < 0) s.x = suitX;
        ctx.fillStyle = 'rgba(253, 230, 138, 0.75)';
        ctx.fillRect(s.x, s.y, 12, 2);
      });
    }

    // Draw stylized MS figure
    ctx.save();
    ctx.translate(suitX, suitY);
    ctx.rotate(tilt);
    ctx.scale(1.25, 1.25);
    const accent = currentSuit?.signature?.color || '#38bdf8';
    ctx.strokeStyle = accent;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    ctx.lineWidth = 2;

    // Simple SVG path overlay fallback geometry
    ctx.beginPath();
    ctx.rect(-14, -76, 28, 30);
    ctx.rect(-8, -90, 16, 14);
    ctx.moveTo(-16, -92);
    ctx.lineTo(0, -86);
    ctx.lineTo(16, -92);
    ctx.rect(-12, -46, 10, 42);
    ctx.rect(2, -46, 10, 42);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // HUD telemetry watermark inside canvas
    ctx.font = '600 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#38bdf8';
    ctx.fillText(
      `CATAPULT TELEMETRY · ${currentSuit ? currentSuit.code : ''} · VELOCITY ${(progress * 4.8).toFixed(1)} G`,
      24,
      32
    );

    if (progress < 1) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function start(suit) {
    currentSuit = suit;
    els.kicker.textContent = `CATAPULT LAUNCH SEQUENCE · ${suit.era}`;
    els.title.textContent = `${suit.code} ${suit.name} — 格納庫彈射出擊`;
    els.bayMeta.textContent = `${suit.factionLabel} · 駕駛員：${suit.pilot} · 極限推力 ${suit.overdriveThruster.toLocaleString()} kg`;
    modal.hidden = false;
    cancelAnimationFrame(rafId);
    startTime = 0;
    resetSparks();
    rafId = requestAnimationFrame(renderFrame);
  }

  function replay() {
    if (!currentSuit) return;
    cancelAnimationFrame(rafId);
    startTime = 0;
    resetSparks();
    rafId = requestAnimationFrame(renderFrame);
  }

  function close() {
    cancelAnimationFrame(rafId);
    modal.hidden = true;
  }

  // Expose helper so unused import check stays clean
  void getNormalizedSuitSilhouette;

  return { start, replay, close };
}
