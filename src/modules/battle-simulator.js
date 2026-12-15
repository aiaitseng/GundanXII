/**
 * MS ARCHIVE — Real-Time Interactive Tactical Combat Simulator
 * Pure ES6+ JavaScript (HTML5 Canvas + Web Audio API Synthesizer).
 */

export function createBattleSimulator({
  canvas,
  els,
  getSuit,
  getEffectiveStats,
}) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  let audioCtx = null;
  let soundEnabled = false;
  let controlMode = 'auto'; // 'auto' | 'manual'
  let rafId = 0;
  let running = false;
  let lastTs = 0;

  const stars = Array.from({ length: 65 }, (_, i) => ({
    x: (i * 149) % W,
    y: (i * 97) % (H - 60),
    r: (i % 3) * 0.55 + 0.6,
    speed: 12 + (i % 5) * 6,
  }));

  const state = {
    suitA: null,
    suitB: null,
    elapsed: 0,
    winner: null,
    fighters: { a: null, b: null },
    projectiles: [],
    slashes: [],
    particles: [],
    popups: [],
  };

  function playSfx(type) {
    if (!soundEnabled) return;
    try {
      if (!audioCtx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtor) return;
        audioCtx = new AudioCtor();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'beam') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(920, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
        osc.start(now);
        osc.stop(now + 0.18);
      } else if (type === 'melee') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(340, now);
        osc.frequency.exponentialRampToValueAtTime(780, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(140, now + 0.22);
        gain.gain.setValueAtTime(0.11, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
        osc.start(now);
        osc.stop(now + 0.24);
      } else if (type === 'overdrive') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.35);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === 'hit') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(48, now + 0.15);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.start(now);
        osc.stop(now + 0.17);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.12);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
        osc.start(now);
        osc.stop(now + 0.14);
      }
    } catch {
      // Ignore Web Audio errors when blocked
    }
  }

  function addLog(text, side = '') {
    const li = document.createElement('li');
    li.className = `sim-log-item ${side ? `is-${side}` : ''}`;
    const mm = String(Math.floor(state.elapsed / 60)).padStart(2, '0');
    const ss = String(Math.floor(state.elapsed % 60)).padStart(2, '0');
    li.textContent = `[${mm}:${ss}] ${text}`;
    els.logList.prepend(li);
    while (els.logList.children.length > 25) {
      els.logList.removeChild(els.logList.lastChild);
    }
  }

  function makeFighter(side, suit) {
    const baseStats = getEffectiveStats(suit, false);
    const overStats = getEffectiveStats(suit, true);
    const maxHp = 820 + baseStats.ratings.armor * 6;
    return {
      side,
      suit,
      baseStats,
      overStats,
      x: side === 'a' ? 185 : W - 185,
      y: H * 0.56,
      vx: 0,
      vy: 0,
      hp: maxHp,
      maxHp,
      en: 100,
      overdrive: false,
      overdriveTimer: 0,
      evadeTimer: 0,
      cooldowns: { melee: 0, beam: 0, special: 0, evade: 0 },
      aiThink: 0.35,
      hitFlash: 0,
      damageDealt: 0,
    };
  }

  function resetBattle(suitIdA, suitIdB) {
    running = false;
    cancelAnimationFrame(rafId);
    state.suitA = getSuit(suitIdA);
    state.suitB = getSuit(suitIdB);
    state.elapsed = 0;
    state.winner = null;
    state.fighters.a = makeFighter('a', state.suitA);
    state.fighters.b = makeFighter('b', state.suitB);
    state.projectiles = [];
    state.slashes = [];
    state.particles = [];
    state.popups = [];
    els.bannerOverlay.hidden = true;
    els.logList.innerHTML = '';
    els.startBtn.textContent = '開始演練';
    addLog(`戰場初始化完成：${state.suitA.code} vs ${state.suitB.code}`);
    syncHud();
    renderArena(0);
  }

  function syncHud() {
    const fa = state.fighters.a;
    const fb = state.fighters.b;
    if (!fa || !fb) return;

    const pctA = Math.max(0, Math.round((fa.hp / fa.maxHp) * 100));
    const pctB = Math.max(0, Math.round((fb.hp / fb.maxHp) * 100));
    els.nameA.textContent = fa.suit.code;
    els.nameB.textContent = fb.suit.code;
    els.hpTextA.textContent = `${pctA}% (${Math.max(0, Math.round(fa.hp))})`;
    els.hpTextB.textContent = `${pctB}% (${Math.max(0, Math.round(fb.hp))})`;
    els.hpFillA.style.width = `${pctA}%`;
    els.hpFillB.style.width = `${pctB}%`;
    els.enA.textContent = Math.round(fa.en);
    els.enB.textContent = Math.round(fb.en);
    els.stateA.textContent = fa.overdrive ? '極限覺醒中' : fa.evadeTimer > 0 ? '高速閃避' : '作戰巡航';
    els.stateB.textContent = fb.overdrive ? '極限覺醒中' : fb.evadeTimer > 0 ? '高速閃避' : '作戰巡航';

    const mm = String(Math.floor(state.elapsed / 60)).padStart(2, '0');
    const ss = String(Math.floor(state.elapsed % 60)).padStart(2, '0');
    els.clock.textContent = `${mm}:${ss}`;
    const distMeters = Math.round(Math.abs(fb.x - fa.x) * 3.2);
    els.rangeReadout.textContent = `接戰距離 ${distMeters.toLocaleString()} m`;
  }

  function spawnParticles(x, y, color, count = 12, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        color,
        r: 1.8 + Math.random() * 2.4,
      });
    }
  }

  function spawnPopup(x, y, text, color) {
    state.popups.push({ x, y: y - 34, text, color, life: 0.9 });
  }

  function applyDamage(attacker, target, baseDamage, label) {
    if (target.evadeTimer > 0 && Math.random() < 0.72) {
      spawnPopup(target.x, target.y, 'MISS', '#94a3b8');
      addLog(`${target.suit.code} 閃避了 ${attacker.suit.code} 的 ${label}`, target.side);
      return;
    }
    const defStats = target.overdrive ? target.overStats : target.baseStats;
    const mitigation = 1 - defStats.ratings.armor * 0.0032;
    const finalDmg = Math.max(18, Math.round(baseDamage * mitigation));
    target.hp = Math.max(0, target.hp - finalDmg);
    target.hitFlash = 0.16;
    attacker.damageDealt += finalDmg;
    playSfx('hit');
    spawnParticles(target.x, target.y, target.side === 'a' ? '#38bdf8' : '#f87171', 14, 180);
    spawnPopup(target.x, target.y, `-${finalDmg}`, '#fde68a');
    addLog(`${attacker.suit.code} 以 ${label} 命中，造成 ${finalDmg} 傷害`, attacker.side);
  }

  function executeAction(fighter, opponent, cmd) {
    if (state.winner) return;
    const stats = fighter.overdrive ? fighter.overStats : fighter.baseStats;
    const dir = opponent.x >= fighter.x ? 1 : -1;

    if (cmd === 'overdrive') {
      if (fighter.overdrive || fighter.en < 45) return;
      fighter.en -= 45;
      fighter.overdrive = true;
      fighter.overdriveTimer = 10.0;
      playSfx('overdrive');
      spawnParticles(fighter.x, fighter.y, fighter.suit.signature?.color || '#fde68a', 26, 220);
      spawnPopup(fighter.x, fighter.y, 'OVERDRIVE!', fighter.suit.signature?.color || '#fde68a');
      addLog(`${fighter.suit.code} 啟動「${fighter.suit.signature?.label || '極限覺醒'}」！`, fighter.side);
      return;
    }

    if (cmd === 'evade') {
      if (fighter.cooldowns.evade > 0 || fighter.en < 18) return;
      fighter.en -= 18;
      fighter.cooldowns.evade = 2.0;
      fighter.evadeTimer = 0.55;
      fighter.vx = -dir * 260 + (Math.random() - 0.5) * 80;
      fighter.vy = (fighter.y > H * 0.55 ? -1 : 1) * 180;
      playSfx('evade');
      spawnParticles(fighter.x, fighter.y, '#94a3b8', 10, 120);
      return;
    }

    if (cmd === 'melee') {
      if (fighter.cooldowns.melee > 0 || fighter.en < 16) return;
      fighter.en -= 16;
      fighter.cooldowns.melee = 1.4;
      fighter.x += dir * Math.min(180, Math.max(40, Math.abs(opponent.x - fighter.x) - 54));
      fighter.y += (opponent.y - fighter.y) * 0.55;
      playSfx('melee');
      state.slashes.push({
        x: fighter.x + dir * 32,
        y: fighter.y,
        dir,
        life: 0.25,
        color: fighter.side === 'a' ? '#38bdf8' : '#f87171',
      });
      if (Math.hypot(opponent.x - fighter.x, opponent.y - fighter.y) < 125) {
        const meleePower = 95 + stats.ratings.mobility * 0.75 + stats.ratings.firepower * 0.35;
        applyDamage(fighter, opponent, meleePower, '近戰格鬥斬擊');
      } else {
        addLog(`${fighter.suit.code} 發動近戰突刺，但距離未達！`, fighter.side);
      }
      return;
    }

    if (cmd === 'beam') {
      if (fighter.cooldowns.beam > 0 || fighter.en < 14) return;
      fighter.en -= 14;
      fighter.cooldowns.beam = 1.1;
      playSfx('beam');
      const ang = Math.atan2(opponent.y - fighter.y, opponent.x - fighter.x);
      state.projectiles.push({
        side: fighter.side,
        x: fighter.x + dir * 28,
        y: fighter.y - 8,
        vx: Math.cos(ang) * 560,
        vy: Math.sin(ang) * 560,
        damage: 78 + stats.ratings.firepower * 0.65,
        color: fighter.side === 'a' ? '#38bdf8' : '#f87171',
        label: '主力光束射擊',
        r: 5,
      });
      return;
    }

    if (cmd === 'special') {
      if (fighter.cooldowns.special > 0 || fighter.en < 34) return;
      fighter.en -= 34;
      fighter.cooldowns.special = 3.2;
      playSfx('beam');
      const count = fighter.suit.psychoFrame ? 4 : 2;
      const specName = fighter.suit.weaponProfiles[fighter.suit.weaponProfiles.length - 1]?.name || '重型全齊射';
      for (let i = 0; i < count; i++) {
        const spreadY = (i - (count - 1) / 2) * 24;
        const ang = Math.atan2(opponent.y + spreadY - fighter.y, opponent.x - fighter.x);
        state.projectiles.push({
          side: fighter.side,
          x: fighter.x + dir * 24,
          y: fighter.y - 20 + spreadY * 0.4,
          vx: Math.cos(ang) * 480,
          vy: Math.sin(ang) * 480,
          damage: (65 + stats.ratings.psycho * 0.55 + stats.ratings.output * 0.4) / (count * 0.55),
          color: fighter.suit.signature?.color || '#fde68a',
          label: specName,
          r: 6.5,
        });
      }
      addLog(`${fighter.suit.code} 釋放「${specName}」`, fighter.side);
    }
  }

  function updateFighter(f, opp, dt, allowAi) {
    const stats = f.overdrive ? f.overStats : f.baseStats;
    f.en = Math.min(100, f.en + (12 + stats.ratings.output * 0.08) * dt);
    if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
    if (f.evadeTimer > 0) f.evadeTimer = Math.max(0, f.evadeTimer - dt);
    if (f.overdriveTimer > 0) {
      f.overdriveTimer -= dt;
      if (f.overdriveTimer <= 0) f.overdrive = false;
    }
    Object.keys(f.cooldowns).forEach((k) => {
      if (f.cooldowns[k] > 0) f.cooldowns[k] = Math.max(0, f.cooldowns[k] - dt);
    });

    // Subtle organic hover & spacing
    const idealDist = f.suit.tacticalRole.includes('近戰') ? 130 : 340;
    const dx = opp.x - f.x;
    const dist = Math.abs(dx);
    const speedFactor = 0.65 + stats.ratings.mobility * 0.008;

    if (allowAi) {
      if (dist > idealDist + 55) f.vx += Math.sign(dx) * 180 * speedFactor * dt;
      else if (dist < idealDist - 55) f.vx -= Math.sign(dx) * 160 * speedFactor * dt;
      f.vy += Math.sin(state.elapsed * 2.2 + (f.side === 'a' ? 0 : 2)) * 90 * dt;

      f.aiThink -= dt;
      if (f.aiThink <= 0) {
        f.aiThink = 0.42 + Math.random() * 0.45;
        if (!f.overdrive && f.hp < f.maxHp * 0.65 && f.en >= 50) {
          executeAction(f, opp, 'overdrive');
        } else if (dist < 140 && f.cooldowns.melee <= 0 && f.en >= 20) {
          executeAction(f, opp, 'melee');
        } else if (f.cooldowns.special <= 0 && f.en >= 38 && Math.random() < 0.45) {
          executeAction(f, opp, 'special');
        } else if (f.cooldowns.beam <= 0 && f.en >= 16) {
          executeAction(f, opp, 'beam');
        } else if (f.cooldowns.evade <= 0 && Math.random() < 0.28) {
          executeAction(f, opp, 'evade');
        }
      }
    } else {
      // Gentle hover for manual fighter
      f.vy += Math.sin(state.elapsed * 1.8) * 45 * dt;
    }

    f.vx *= 0.92;
    f.vy *= 0.9;
    f.x = Math.max(70, Math.min(W - 70, f.x + f.vx * dt));
    f.y = Math.max(95, Math.min(H - 70, f.y + f.vy * dt));
  }

  function stepSimulation(dt) {
    state.elapsed += dt;
    const fa = state.fighters.a;
    const fb = state.fighters.b;

    updateFighter(fa, fb, dt, controlMode === 'auto');
    updateFighter(fb, fa, dt, true);

    // Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const p = state.projectiles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const target = p.side === 'a' ? fb : fa;
      const attacker = p.side === 'a' ? fa : fb;
      if (Math.hypot(p.x - target.x, p.y - target.y) < 34) {
        applyDamage(attacker, target, p.damage, p.label);
        state.projectiles.splice(i, 1);
        continue;
      }
      if (p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) {
        state.projectiles.splice(i, 1);
      }
    }

    // Slashes & particles
    state.slashes = state.slashes.filter((s) => (s.life -= dt) > 0);
    state.particles = state.particles.filter((pt) => {
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      return pt.life > 0;
    });
    state.popups = state.popups.filter((pp) => {
      pp.y -= 28 * dt;
      pp.life -= dt;
      return pp.life > 0;
    });

    if (fa.hp <= 0 || fb.hp <= 0) {
      const winner = fa.hp > 0 ? fa : fb;
      const loser = fa.hp > 0 ? fb : fa;
      state.winner = winner;
      running = false;
      els.startBtn.textContent = '重新演練';
      els.bannerOverlay.hidden = false;
      els.winnerKicker.textContent = 'TACTICAL SIMULATION COMPLETE';
      els.winnerTitle.textContent = `${winner.suit.code} 獲勝`;
      els.winnerStats.textContent = `剩餘裝甲 ${Math.round((winner.hp / winner.maxHp) * 100)}% · 總輸出傷害 ${winner.damageDealt} · 擊墜 ${loser.suit.code}`;
      addLog(`演練結束：${winner.suit.code} 獲得戰術勝利！`, winner.side);
    }

    syncHud();
  }

  function drawFighterSprite(f) {
    const isA = f.side === 'a';
    const primary = f.hitFlash > 0 ? '#ffffff' : isA ? '#38bdf8' : '#f87171';
    const fill = f.overdrive ? (f.suit.signature?.color || primary) + '44' : primary + '22';

    ctx.save();
    ctx.translate(f.x, f.y);
    if (!isA) ctx.scale(-1, 1);

    // Overdrive aura ring
    if (f.overdrive) {
      ctx.beginPath();
      ctx.arc(0, -10, 44 + Math.sin(state.elapsed * 12) * 3, 0, Math.PI * 2);
      ctx.strokeStyle = f.suit.signature?.color || '#fde68a';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Thruster flame
    ctx.beginPath();
    ctx.moveTo(-18, -14);
    ctx.lineTo(-42 - Math.random() * 12, -8);
    ctx.lineTo(-18, -2);
    ctx.fillStyle = f.overdrive ? '#fde68a' : primary;
    ctx.fill();

    // Stylized Gundam / MS torso, V-fin, wings/shoulder, legs
    ctx.strokeStyle = primary;
    ctx.fillStyle = fill;
    ctx.lineWidth = 2;

    // Wing / backpack
    ctx.beginPath();
    ctx.moveTo(-8, -28);
    ctx.lineTo(-34, -44);
    ctx.lineTo(-28, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Torso
    ctx.beginPath();
    ctx.rect(-11, -30, 22, 26);
    ctx.fill();
    ctx.stroke();

    // Head + V-fin
    ctx.beginPath();
    ctx.rect(-6, -42, 12, 11);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -44);
    ctx.lineTo(0, -38);
    ctx.lineTo(12, -44);
    ctx.stroke();

    // Rifle arm & legs
    ctx.beginPath();
    ctx.moveTo(8, -22);
    ctx.lineTo(28, -20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(-10, 24);
    ctx.moveTo(6, -4);
    ctx.lineTo(10, 24);
    ctx.stroke();

    ctx.restore();

    // Label below MS
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = isA ? '#bae6fd' : '#fecaca';
    ctx.textAlign = 'center';
    ctx.fillText(f.suit.code, f.x, f.y + 44);
  }

  function renderArena(dt) {
    ctx.clearRect(0, 0, W, H);

    // Deep space background gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#040914');
    bg.addColorStop(1, '#0b1730');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Moving starfield
    stars.forEach((s) => {
      s.x = (s.x - s.speed * dt + W) % W;
      ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    // Tactical floor horizon grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 60) {
      ctx.beginPath();
      ctx.moveTo(x, H - 56);
      ctx.lineTo(x + (x - W / 2) * 0.35, H);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, H - 56);
    ctx.lineTo(W, H - 56);
    ctx.stroke();

    const fa = state.fighters.a;
    const fb = state.fighters.b;
    if (fa && fb) {
      // Tactical range line
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.beginPath();
      ctx.moveTo(fa.x, fa.y);
      ctx.lineTo(fb.x, fb.y);
      ctx.stroke();
      ctx.setLineDash([]);

      drawFighterSprite(fa);
      drawFighterSprite(fb);
    }

    // Beam projectiles
    state.projectiles.forEach((p) => {
      ctx.save();
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.r;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
      ctx.stroke();
      ctx.restore();
    });

    // Saber slash arcs
    state.slashes.forEach((s) => {
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 4;
      ctx.globalAlpha = Math.max(0, s.life * 4);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 44, s.dir > 0 ? -1.1 : Math.PI - 1.1, s.dir > 0 ? 1.1 : Math.PI + 1.1);
      ctx.stroke();
      ctx.restore();
    });

    // Particles
    state.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Floating damage text
    state.popups.forEach((pp) => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pp.life);
      ctx.font = '700 14px "IBM Plex Mono", monospace';
      ctx.fillStyle = pp.color;
      ctx.textAlign = 'center';
      ctx.fillText(pp.text, pp.x, pp.y);
      ctx.restore();
    });
  }

  function loop(ts) {
    if (!running) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    stepSimulation(dt);
    renderArena(dt);
    if (running) rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (state.winner) {
      resetBattle(state.suitA.id, state.suitB.id);
    }
    if (running) {
      running = false;
      els.startBtn.textContent = '繼續演練';
      cancelAnimationFrame(rafId);
      return;
    }
    running = true;
    lastTs = 0;
    els.startBtn.textContent = '暫停演練';
    rafId = requestAnimationFrame(loop);
  }

  function setControlMode(mode) {
    controlMode = mode;
    els.ctrlBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.simControl === mode);
    });
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    els.soundBtn.setAttribute('aria-pressed', String(soundEnabled));
    els.soundBtn.textContent = soundEnabled ? '音效：開啟' : '音效：關閉';
  }

  function triggerManualCommand(cmd) {
    if (!running) start();
    if (state.fighters.a && state.fighters.b) {
      executeAction(state.fighters.a, state.fighters.b, cmd);
    }
  }

  return {
    resetBattle,
    start,
    setControlMode,
    toggleSound,
    triggerManualCommand,
    isRunning: () => running,
  };
}
