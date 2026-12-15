/**
 * MS ARCHIVE — Bespoke Mobile Suit SVG Silhouettes, Blueprints & Weapon Kill-Radius Radar
 * Pure ES6+ JavaScript (Zero TypeScript syntax).
 */

export function getNormalizedSuitSilhouette(suitId, stroke = '#38bdf8', fill = 'rgba(56, 189, 248, 0.14)') {
  const baseHumanoid = `
    <g stroke="${stroke}" stroke-width="1.6" fill="${fill}" stroke-linejoin="round" stroke-linecap="round">
      <!-- Head & V-Fin -->
      <path d="M-8,-88 L-4,-98 L4,-98 L8,-88 L7,-79 L-7,-79 Z" />
      <polyline points="-18,-96 -3,-89 0,-93 3,-89 18,-96" fill="none" />
      <!-- Chest & Waist -->
      <polygon points="-16,-78 16,-78 13,-52 -13,-52" />
      <polygon points="-11,-52 11,-52 9,-41 -9,-41" />
      <polygon points="-14,-41 14,-41 16,-24 4,-24 2,-36 -2,-36 -4,-24 -16,-24" />
      <!-- Shoulders & Arms -->
      <polygon points="-16,-78 -30,-74 -29,-58 -15,-60" />
      <polygon points="16,-78 30,-74 29,-58 15,-60" />
      <rect x="-27" y="-58" width="9" height="26" rx="2" />
      <rect x="18" y="-58" width="9" height="26" rx="2" />
      <!-- Legs & Feet -->
      <polygon points="-13,-24 -3,-24 -4,-4 -15,-4" />
      <polygon points="3,-24 13,-24 15,-4 4,-4" />
      <polygon points="-16,-4 -3,-4 -2,0 -18,0" />
      <polygon points="3,-4 16,-4 18,0 2,0" />
    </g>
  `;

  const accessories = {
    'rx-78-2': `
      <g stroke="${stroke}" stroke-width="1.4" fill="none">
        <line x1="-10" y1="-82" x2="-15" y2="-104" />
        <line x1="10" y1="-82" x2="15" y2="-104" />
        <polygon points="-36,-64 -26,-64 -26,-26 -31,-20 -36,-26" fill="${fill}" />
      </g>
    `,
    'ms-06s': `
      <g stroke="${stroke}" stroke-width="1.6" fill="${fill}">
        <path d="M-8,-88 Q0,-96 8,-88 L8,-79 L-8,-79 Z" />
        <line x1="0" y1="-95" x2="0" y2="-106" />
        <circle cx="-24" cy="-70" r="9" />
        <polygon points="-31,-76 -38,-82 -29,-73" />
        <rect x="17" y="-76" width="14" height="20" rx="2" />
      </g>
    `,
    'msn-02': `
      <g stroke="${stroke}" stroke-width="1.6" fill="${fill}">
        <path d="M-9,-90 L0,-102 L9,-90 L8,-79 L-8,-79 Z" />
        <polygon points="-24,-78 24,-78 19,-46 -19,-46" />
        <polygon points="-26,-46 26,-46 38,0 -38,0" />
        <line x1="-18" y1="-10" x2="-18" y2="0" />
        <line x1="0" y1="-10" x2="0" y2="0" />
        <line x1="18" y1="-10" x2="18" y2="0" />
        <polygon points="-36,-54 -25,-54 -26,-30 -38,-30" />
        <polygon points="25,-54 36,-54 38,-30 26,-30" />
      </g>
    `,
    'msz-006': `
      <g stroke="${stroke}" stroke-width="1.4" fill="${fill}">
        <polygon points="-14,-74 -44,-52 -40,-42 -13,-60" />
        <polygon points="14,-74 44,-52 40,-42 13,-60" />
        <line x1="0" y1="-82" x2="0" y2="-103" />
      </g>
    `,
    'rx-93': `
      <g stroke="${stroke}" stroke-width="1.4" fill="${fill}">
        <polygon points="-14,-76 -38,-96 -44,-36 -18,-56" />
        <line x1="-22" y1="-84" x2="-24" y2="-48" />
        <line x1="-29" y1="-89" x2="-32" y2="-44" />
        <line x1="-35" y1="-93" x2="-39" y2="-40" />
      </g>
    `,
    'msn-04': `
      <g stroke="${stroke}" stroke-width="1.6" fill="${fill}">
        <polygon points="-16,-78 -36,-72 -34,-50 -16,-58" />
        <polygon points="16,-78 36,-72 34,-50 16,-58" />
        <polygon points="-18,-76 -34,-94 -20,-84" />
        <polygon points="18,-76 34,-94 20,-84" />
        <polygon points="-18,-36 18,-36 24,-10 5,-10 4,-26 -4,-26 -5,-10 -24,-10" />
      </g>
    `,
    'rx-93-v2': `
      <g stroke="${stroke}" stroke-width="1.4" fill="${fill}">
        <polygon points="-14,-74 -42,-98 -44,-44 -16,-56" />
        <polygon points="14,-74 42,-98 44,-44 16,-56" />
      </g>
    `,
    'rx-0': `
      <g stroke="${stroke}" stroke-width="1.4" fill="none">
        <line x1="-2" y1="-94" x2="-14" y2="-108" />
        <line x1="2" y1="-94" x2="14" y2="-108" />
        <polygon points="-35,-65 -25,-65 -25,-22 -30,-16 -35,-22" fill="${fill}" />
      </g>
    `,
    'rx-0-2': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <polygon points="-14,-78 -24,-96 -8,-84 8,-84 24,-96 14,-78" />
        <polygon points="-36,-66 -25,-66 -25,-18 -31,-10 -36,-18" />
      </g>
    `,
    'msn-06s': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <polygon points="-14,-74 -46,-88 -42,-40 -14,-56" />
        <polygon points="14,-74 46,-88 42,-40 14,-56" />
        <line x1="0" y1="-94" x2="0" y2="-107" />
      </g>
    `,
    'rx-105': `
      <g stroke="${stroke}" stroke-width="1.6" fill="${fill}">
        <polygon points="-14,-82 -44,-92 -34,-54 -14,-60" />
        <polygon points="14,-82 44,-92 34,-54 14,-60" />
        <polygon points="-10,-78 0,-94 10,-78" />
      </g>
    `,
    'zgmf-x10a': `
      <g stroke="${stroke}" stroke-width="1.4" fill="${fill}">
        <polygon points="-12,-74 -52,-96 -48,-36 -14,-58" />
        <polygon points="12,-74 52,-96 48,-36 14,-58" />
        <line x1="-18" y1="-72" x2="-46" y2="-84" />
        <line x1="18" y1="-72" x2="46" y2="-84" />
      </g>
    `,
    'mbf-p02kai': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <polygon points="-12,-74 -42,-92 -28,-46 -12,-58" />
        <polygon points="12,-74 42,-92 28,-46 12,-58" />
        <line x1="-30" y1="-34" x2="36" y2="-88" stroke-width="2" />
      </g>
    `,
    'zgmf-x42s-revo': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <polygon points="-12,-74 -54,-92 -42,-28 -14,-56" />
        <polygon points="12,-74 54,-92 42,-28 14,-56" />
      </g>
    `,
    'zgmf-a262pd-p': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <polygon points="-12,-74 -56,-98 -50,-26 -14,-56" />
        <polygon points="12,-74 56,-98 50,-26 14,-56" />
        <polygon points="-24,-84 0,-102 24,-84 0,-74" fill="none" />
      </g>
    `,
    'xxxg-00w0': `
      <g stroke="${stroke}" stroke-width="1.4" fill="${fill}">
        <path d="M-12,-76 Q-46,-106 -54,-38 Q-36,-48 -14,-56 Z" />
        <path d="M12,-76 Q46,-106 54,-38 Q36,-48 14,-56 Z" />
      </g>
    `,
    'gf13-017nj2': `
      <g stroke="${stroke}" stroke-width="1.5" fill="none">
        <circle cx="0" cy="-64" r="34" stroke-dasharray="6 4" />
        <circle cx="0" cy="-64" r="26" />
      </g>
    `,
    'wd-m01': `
      <g stroke="${stroke}" stroke-width="1.5" fill="none">
        <path d="M-16,-84 Q0,-76 16,-84" stroke-width="2.2" />
        <path d="M-14,-74 Q-48,-96 -46,-36" stroke-dasharray="4 4" />
        <path d="M14,-74 Q48,-96 46,-36" stroke-dasharray="4 4" />
      </g>
    `,
    'gn-001': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <circle cx="0" cy="-66" r="6" />
        <line x1="28" y1="-44" x2="36" y2="-10" stroke-width="2.4" />
      </g>
    `,
    'gn-0000-010': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <polygon points="-28,-74 -40,-62 -28,-48 -16,-62" />
        <polygon points="28,-74 40,-62 28,-48 16,-62" />
        <circle cx="0" cy="-66" r="5" />
      </g>
    `,
    'asw-g-08': `
      <g stroke="${stroke}" stroke-width="1.5" fill="${fill}">
        <polyline points="-22,-98 -4,-88 0,-94 4,-88 22,-98" fill="none" />
        <path d="M10,-52 Q36,-40 42,-78" fill="none" />
        <line x1="-34" y1="-28" x2="-34" y2="-92" stroke-width="2.4" />
      </g>
    `,
    'xvx-016rn': `
      <g stroke="${stroke}" stroke-width="1.4" fill="${fill}">
        <polygon points="-14,-74 -44,-82 -34,-44 -14,-56" />
        <polygon points="14,-74 44,-82 34,-44 14,-56" />
        <circle cx="0" cy="-66" r="5" />
      </g>
    `,
  };

  if (suitId === 'msn-02') {
    return accessories['msn-02'];
  }
  return baseHumanoid + (accessories[suitId] || '');
}

export function renderTechnicalBlueprintHtml(suit) {
  const accentMap = {
    uc: '#38bdf8',
    ce: '#a78bfa',
    au: '#fbbf24',
  };
  const stroke = suit.faction === 'zeon' || suit.faction === 'neo-zeon' || suit.faction === 'sleeves'
    ? '#f87171'
    : accentMap[suit.universe] || '#38bdf8';
  const fill = `${stroke}22`;

  return `
    <div class="suit-blueprint-stage">
      <div class="blueprint-top-bar">
        <span>${suit.code}</span>
        <span>${suit.era} · ${suit.tacticalRole}</span>
      </div>
      <div class="blueprint-svg-wrap">
        <svg viewBox="-72 -114 144 124" aria-hidden="true">
          <line x1="-65" y1="0" x2="65" y2="0" stroke="rgba(148, 163, 184, 0.35)" stroke-width="1" stroke-dasharray="3 3" />
          <line x1="-58" y1="-100" x2="-58" y2="0" stroke="rgba(56, 189, 248, 0.3)" stroke-width="0.9" />
          <text x="-55" y="-92" fill="rgba(148, 163, 184, 0.75)" font-size="6.5" font-family="IBM Plex Mono">${suit.height.toFixed(1)}m</text>
          ${getNormalizedSuitSilhouette(suit.id, stroke, fill)}
        </svg>
      </div>
      <div class="blueprint-bottom-bar">
        <span>${suit.output.toLocaleString()} kW</span>
        <span>${suit.armor.split('(')[0].trim()}</span>
      </div>
    </div>
  `;
}

const RADAR_PALETTE = [
  { fill: 'rgba(248, 113, 113, 0.24)', stroke: '#f87171' },
  { fill: 'rgba(56, 189, 248, 0.22)', stroke: '#38bdf8' },
  { fill: 'rgba(251, 191, 36, 0.20)', stroke: '#fbbf24' },
  { fill: 'rgba(52, 211, 153, 0.20)', stroke: '#34d399' },
];

export function renderKillRadiusRadarOverlayHtml(suit, activeIndex = 0) {
  const weapons = suit.weaponProfiles || [];
  const selected = weapons[activeIndex] || weapons[0];
  const cx = 100;
  const cy = 96;
  const maxR = 76;

  const rings = [0.25, 0.5, 0.75, 1]
    .map((f) => `<circle cx="${cx}" cy="${cy}" r="${(maxR * f).toFixed(1)}" fill="none" stroke="rgba(56, 189, 248, 0.2)" stroke-width="0.9" stroke-dasharray="3 3" />`)
    .join('');

  const sectors = weapons
    .map((w, idx) => {
      const pal = RADAR_PALETTE[idx % RADAR_PALETTE.length];
      const rInner = Math.max(4, (w.zoneStart / 100) * maxR);
      const rOuter = Math.max(rInner + 6, (w.zoneEnd / 100) * maxR);
      const isFocused = idx === activeIndex;
      const opacity = isFocused ? '0.95' : '0.3';

      if (w.arcDegrees >= 350) {
        return `<circle cx="${cx}" cy="${cy}" r="${((rInner + rOuter) / 2).toFixed(1)}" fill="none" stroke="${pal.stroke}" stroke-width="${(rOuter - rInner).toFixed(1)}" opacity="${isFocused ? 0.35 : 0.12}" />`;
      }

      const halfRad = ((w.arcDegrees / 2) * Math.PI) / 180;
      const startAngle = -Math.PI / 2 - halfRad;
      const endAngle = -Math.PI / 2 + halfRad;
      const largeArc = w.arcDegrees > 180 ? 1 : 0;

      const x1 = cx + rOuter * Math.cos(startAngle);
      const y1 = cy + rOuter * Math.sin(startAngle);
      const x2 = cx + rOuter * Math.cos(endAngle);
      const y2 = cy + rOuter * Math.sin(endAngle);
      const x3 = cx + rInner * Math.cos(endAngle);
      const y3 = cy + rInner * Math.sin(endAngle);
      const x4 = cx + rInner * Math.cos(startAngle);
      const y4 = cy + rInner * Math.sin(startAngle);

      const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rOuter.toFixed(1)} ${rOuter.toFixed(1)} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rInner.toFixed(1)} ${rInner.toFixed(1)} 0 ${largeArc} 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
      return `<path d="${d}" fill="${pal.fill}" stroke="${pal.stroke}" stroke-width="1.2" opacity="${opacity}" />`;
    })
    .join('');

  return `
    <div class="radar-overlay-head">
      <span>WEAPON KILL-RADIUS</span>
      <span>${selected ? selected.rangeLabel : ''}</span>
    </div>
    <svg class="radar-overlay-svg" viewBox="0 0 200 185" aria-hidden="true">
      ${rings}
      <line x1="${cx}" y1="14" x2="${cx}" y2="178" stroke="rgba(56, 189, 248, 0.2)" stroke-width="0.8" />
      <line x1="18" y1="${cy}" x2="182" y2="${cy}" stroke="rgba(56, 189, 248, 0.2)" stroke-width="0.8" />
      ${sectors}
      <circle cx="${cx}" cy="${cy}" r="3.5" fill="#fde68a" />
    </svg>
    <div class="radar-overlay-foot">
      ${selected ? `${selected.role} · ${selected.name}` : ''}
    </div>
  `;
}
