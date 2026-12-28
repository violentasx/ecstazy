window.BikiniSlot = window.BikiniSlot || {};

/**
 * Symbol renderer using local images from paveiksleliaislot/
 * Mapping:
 *   Low Pay (B1..B5):  1.jpg, 2.jpg, 4.jpg, 5.jpg, 6.jpg
 *   High Pay (H1..H5): 7.jpg, 8.jpg, 9.jpg, 10.jpg, 11.jpg
 *   WILD:              13.jpg (with golden WILD frame & badge)
 *   XWAYS / IXWAYS:    14.jpg (with electric xWays / Infectious xWays frame & badge)
 *   BONUS (Scatter):   15.jpg (with animated electric lightning frame!)
 *   BOMB / SHOT1 / SHOT2: crisp tactical vector icons
 */
window.BikiniSlot.SYMBOLS_SVG = (function () {
  const IMG_DIR = 'paveiksleliaislot';

  const IMAGE_MAP = {
    B1: { file: '1.jpg',  tier: 'low',  size: 'XS',   border: '#34d399', glow: 'rgba(52, 211, 153, 0.35)' },
    B2: { file: '2.jpg',  tier: 'low',  size: 'S',    border: '#38bdf8', glow: 'rgba(56, 189, 248, 0.35)' },
    B3: { file: '4.jpg',  tier: 'low',  size: 'S+',   border: '#facc15', glow: 'rgba(250, 204, 21, 0.35)' },
    B4: { file: '5.jpg',  tier: 'low',  size: 'M',    border: '#fb7185', glow: 'rgba(251, 113, 133, 0.38)' },
    B5: { file: '6.jpg',  tier: 'low',  size: 'M+',   border: '#c084fc', glow: 'rgba(192, 132, 252, 0.38)' },
    H1: { file: '7.jpg',  tier: 'high', size: 'L',    border: '#10b981', glow: 'rgba(16, 185, 129, 0.55)' },
    H2: { file: '8.jpg',  tier: 'high', size: 'L+',   border: '#60a5fa', glow: 'rgba(96, 165, 250, 0.55)' },
    H3: { file: '9.jpg',  tier: 'high', size: 'XL',   border: '#f472b6', glow: 'rgba(244, 114, 182, 0.6)' },
    H4: { file: '10.jpg', tier: 'high', size: 'XXL',  border: '#ef4444', glow: 'rgba(239, 68, 68, 0.65)' },
    H5: { file: '11.jpg', tier: 'high', size: 'XXXL', border: '#fbbf24', glow: 'rgba(251, 191, 36, 0.78)' },
    WILD:   { file: '13.jpg', tier: 'special' },
    XWAYS:  { file: '14.jpg', tier: 'special' },
    IXWAYS: { file: '14.jpg', tier: 'special' },
    BONUS:  { file: '15.jpg', tier: 'scatter' }
  };

  // Preload all images in browser to prevent flicker during cascades
  if (typeof Image !== 'undefined') {
    const uniqueFiles = Array.from(new Set(Object.values(IMAGE_MAP).map((m) => m.file)));
    uniqueFiles.forEach((file) => {
      const img = new Image();
      img.src = `${IMG_DIR}/${file}`;
    });
  }

  const cache = {};

  function buildRegularCard(id, meta) {
    const src = `${IMG_DIR}/${meta.file}`;
    const isHigh = meta.tier === 'high';
    return `
      <div class="sym-card sym-card-${meta.tier}" style="--sym-border:${meta.border}; --sym-glow:${meta.glow};">
        <img class="sym-img" src="${src}" alt="${id}" draggable="false" loading="eager" />
        <span class="sym-size-tag ${isHigh ? 'sym-size-high' : ''}">${meta.size}</span>
      </div>
    `;
  }

  function buildWildCard() {
    return `
      <div class="sym-card sym-card-wild">
        <img class="sym-img" src="${IMG_DIR}/${IMAGE_MAP.WILD.file}" alt="WILD" draggable="false" loading="eager" />
        <div class="sym-ribbon sym-ribbon-wild">★ WILD ★</div>
      </div>
    `;
  }

  function buildXWaysCard(infectious) {
    const cls = infectious ? 'sym-card-ixways' : 'sym-card-xways';
    const label = infectious ? '⚡ INFECTIOUS xWAYS' : 'xWAYS ×2•4•8';
    return `
      <div class="sym-card ${cls}">
        <img class="sym-img" src="${IMG_DIR}/${IMAGE_MAP.XWAYS.file}" alt="xWays" draggable="false" loading="eager" />
        <div class="sym-ribbon ${infectious ? 'sym-ribbon-ixways' : 'sym-ribbon-xways'}">${label}</div>
      </div>
    `;
  }

  function buildBonusLightningCard() {
    return `
      <div class="sym-card sym-card-bonus">
        <img class="sym-img" src="${IMG_DIR}/${IMAGE_MAP.BONUS.file}" alt="BONUS" draggable="false" loading="eager" />
        <!-- Animated electric lightning border SVG -->
        <svg class="lightning-frame" viewBox="0 0 120 120" preserveAspectRatio="none" aria-hidden="true">
          <rect x="2" y="2" width="116" height="116" rx="12" fill="none" class="lt-base-border"/>
          <!-- Layer A jagged lightning bolts around all 4 edges -->
          <g class="lt-layer lt-layer-a">
            <polyline points="6,4 22,2 30,8 46,2 60,7 76,2 90,8 106,2 116,5"/>
            <polyline points="116,6 118,24 112,36 118,52 113,68 118,86 112,102 116,115"/>
            <polyline points="115,116 98,118 84,112 68,118 52,113 36,118 20,112 5,116"/>
            <polyline points="4,115 2,96 8,82 2,64 7,48 2,32 8,18 4,5"/>
          </g>
          <!-- Layer B alternating lightning bolts -->
          <g class="lt-layer lt-layer-b">
            <polyline points="5,6 18,9 34,2 50,8 66,2 82,9 98,2 114,7"/>
            <polyline points="114,6 111,20 118,38 112,58 118,76 111,94 117,114"/>
            <polyline points="114,114 94,111 78,118 60,112 42,118 24,111 6,115"/>
            <polyline points="6,114 9,92 2,74 8,54 2,36 9,20 5,6"/>
          </g>
          <!-- Corner electric arcs -->
          <g class="lt-sparks">
            <circle cx="6" cy="6" r="3.2"/>
            <circle cx="114" cy="6" r="3.2"/>
            <circle cx="114" cy="114" r="3.2"/>
            <circle cx="6" cy="114" r="3.2"/>
          </g>
        </svg>
        <div class="sym-ribbon sym-ribbon-bonus">⚡ BONUS ⚡</div>
      </div>
    `;
  }

  function buildVectorSpecials() {
    cache.BOMB = `
      <svg viewBox="0 0 120 120" class="sym-svg" aria-hidden="true">
        <defs>
          <radialGradient id="g_bomb_bg" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stop-color="#7c2d12"/>
            <stop offset="100%" stop-color="#1c1917"/>
          </radialGradient>
          <radialGradient id="g_bomb_body" cx="35%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#57534e"/>
            <stop offset="55%" stop-color="#1c1917"/>
            <stop offset="100%" stop-color="#09090b"/>
          </radialGradient>
        </defs>
        <rect x="4" y="4" width="112" height="112" rx="18" fill="url(#g_bomb_bg)" stroke="#f97316" stroke-width="3.5"/>
        <path d="M 65 36 Q 76 18 90 22" fill="none" stroke="#fdba74" stroke-width="4" stroke-linecap="round"/>
        <polygon points="92,12 96,20 105,21 98,26 100,34 92,29 84,34 86,26 79,21 88,20" fill="#fde047" stroke="#ef4444" stroke-width="1.5"/>
        <rect x="50" y="32" width="20" height="10" rx="3" fill="#78716c" stroke="#111827" stroke-width="2"/>
        <circle cx="58" cy="70" r="32" fill="url(#g_bomb_body)" stroke="#f97316" stroke-width="2.5"/>
        <ellipse cx="47" cy="57" rx="9" ry="5" transform="rotate(-30 47 57)" fill="#fff" opacity="0.25"/>
        <path d="M 58 51 L 70 66 L 63 66 L 63 85 L 53 85 L 53 66 L 46 66 Z" fill="#fb923c" stroke="#fef08a" stroke-width="1.6"/>
        <text x="60" y="108" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="11" letter-spacing="1" fill="#fed7aa">BOMB ↑</text>
      </svg>
    `;

    cache.BOMB_UPGRADED = `
      <svg viewBox="0 0 120 120" class="sym-svg" aria-hidden="true">
        <defs>
          <radialGradient id="g_ubomb_bg" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stop-color="#9333ea"/>
            <stop offset="65%" stop-color="#4c1d95"/>
            <stop offset="100%" stop-color="#1e1b4b"/>
          </radialGradient>
        </defs>
        <rect x="4" y="4" width="112" height="112" rx="18" fill="url(#g_ubomb_bg)" stroke="#fde047" stroke-width="3.8"/>
        <path d="M 65 34 Q 76 16 90 20" fill="none" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
        <polygon points="92,10 96,19 106,20 98,26 100,35 92,29 84,35 86,26 78,20 88,19" fill="#fef08a" stroke="#ec4899" stroke-width="1.6"/>
        <circle cx="58" cy="68" r="32" fill="#18181b" stroke="#fde047" stroke-width="3"/>
        <path d="M 58 43 L 69 55 L 63 55 L 63 81 L 69 81 L 58 93 L 47 81 L 53 81 L 53 55 L 47 55 Z" fill="#f472b6" stroke="#fef08a" stroke-width="1.6"/>
        <text x="60" y="109" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="10.5" letter-spacing="0.8" fill="#fde047">MEGA BOMB ↕</text>
      </svg>
    `;

    cache.SHOT1 = `
      <svg viewBox="0 0 120 120" class="sym-svg" aria-hidden="true">
        <rect x="4" y="4" width="112" height="112" rx="18" fill="#064e3b" stroke="#4ade80" stroke-width="3.5"/>
        <circle cx="60" cy="52" r="30" fill="#10b981" stroke="#bbf7d0" stroke-width="2.5"/>
        <text x="60" y="63" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="34" fill="#ffffff">+1</text>
        <text x="60" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="15" letter-spacing="1" fill="#86efac">SPIN</text>
      </svg>
    `;

    cache.SHOT2 = `
      <svg viewBox="0 0 120 120" class="sym-svg" aria-hidden="true">
        <rect x="4" y="4" width="112" height="112" rx="18" fill="#365314" stroke="#a3e635" stroke-width="3.8"/>
        <circle cx="60" cy="52" r="31" fill="#84cc16" stroke="#fef08a" stroke-width="2.8"/>
        <text x="60" y="63" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="34" fill="#111827">+2</text>
        <text x="60" y="102" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="15" letter-spacing="1" fill="#d9f99d">SPINS</text>
      </svg>
    `;
  }

  function init() {
    ['B1', 'B2', 'B3', 'B4', 'B5', 'H1', 'H2', 'H3', 'H4', 'H5'].forEach((id) => {
      cache[id] = buildRegularCard(id, IMAGE_MAP[id]);
    });
    cache.WILD = buildWildCard();
    cache.XWAYS = buildXWaysCard(false);
    cache.IXWAYS = buildXWaysCard(true);
    cache.BONUS = buildBonusLightningCard();
    buildVectorSpecials();
  }

  init();

  return {
    get(id, upgradedBomb = false) {
      if (id === 'BOMB' && upgradedBomb) return cache.BOMB_UPGRADED;
      return cache[id] || cache.B1;
    }
  };
})();
