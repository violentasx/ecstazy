window.BikiniSlot = window.BikiniSlot || {};

/**
 * Pure slot math engine implementing Duck Hunters 2 rules:
 * - 6x5 Scatter Pays (8+ matching symbols + Wild substitution)
 * - Cascading reels + escalating Position Multipliers (x2 -> x4 -> ... -> x16,384)
 * - xWays & Infectious xWays (spreads boost to all matching symbols on grid)
 * - Standard Bomb (clears upward + escalating vertical multipliers)
 * - Upgraded Bomb (clears upward AND downward across entire reel)
 * - Free Spins (Bikini Hunt / Sunset Eye / Big Beach / xWays Juicer / Bomb Juicer) + Upgrades
 * - Extra Spin offer when cost <= round win
 * - 40,000x Max Win cap
 */
window.BikiniSlot.Engine = (function () {
  const CFG = window.BikiniSlot.CONFIG;

  function createEmptyMultipliers() {
    return Array.from({ length: CFG.ROWS }, () => Array(CFG.COLS).fill(1));
  }

  function cloneMultipliers(mults) {
    return mults.map((row) => row.slice());
  }

  function pickWeighted(items) {
    let total = 0;
    for (const item of items) total += item.weight;
    let r = Math.random() * total;
    for (const item of items) {
      r -= item.weight;
      if (r <= 0) return item.id;
    }
    return items[items.length - 1].id;
  }

  function buildPool(options = {}) {
    const {
      isBonus = false,
      upgrades = [],
      boosterId = 'NONE',
      allowBonus = true
    } = options;

    const pool = [];
    for (const id of CFG.REGULAR_IDS) {
      pool.push({ id, weight: CFG.SYMBOLS[id].weight });
    }

    const upgradedXways = upgrades.includes('UPGRADED_XWAYS');
    pool.push({ id: 'WILD', weight: isBonus ? 2.6 : CFG.SYMBOLS.WILD.weight });

    if (upgradedXways) {
      pool.push({ id: 'IXWAYS', weight: isBonus ? 3.2 : 2.2 });
    } else {
      pool.push({ id: 'XWAYS', weight: isBonus ? 2.8 : CFG.SYMBOLS.XWAYS.weight });
      pool.push({ id: 'IXWAYS', weight: isBonus ? 0.95 : CFG.SYMBOLS.IXWAYS.weight });
    }

    pool.push({ id: 'BOMB', weight: isBonus ? 1.4 : CFG.SYMBOLS.BOMB.weight });

    if (!isBonus && allowBonus) {
      let bonusWeight = CFG.SYMBOLS.BONUS.weight;
      if (boosterId === 'BONUS_HUNT') bonusWeight = 6.2;
      else if (boosterId === 'BONUS_BOOSTER') bonusWeight = 2.6;
      pool.push({ id: 'BONUS', weight: bonusWeight });
    }

    if (isBonus) {
      const shotId = upgrades.includes('EXTRA_TWO_SHOTS') ? 'SHOT2' : 'SHOT1';
      pool.push({ id: shotId, weight: 1.5 });
    }

    return pool;
  }

  function columnHasBonus(grid, col) {
    for (let r = 0; r < CFG.ROWS; r++) {
      if (grid[r][col] && grid[r][col].id === 'BONUS') return true;
    }
    return false;
  }

  function generateSymbol(options, grid, col) {
    const allowBonus = !options.isBonus && !columnHasBonus(grid, col);
    const pool = buildPool({ ...options, allowBonus });
    const id = pickWeighted(pool);
    return {
      id,
      xwaysBoost: 0,
      uid: Math.random().toString(36).slice(2, 9)
    };
  }

  function generateInitialGrid(options = {}) {
    const grid = Array.from({ length: CFG.ROWS }, () => Array(CFG.COLS).fill(null));

    for (let c = 0; c < CFG.COLS; c++) {
      for (let r = 0; r < CFG.ROWS; r++) {
        grid[r][c] = generateSymbol(options, grid, c);
      }
    }

    // Apply Booster guarantees on base spin
    if (!options.isBonus) {
      if (options.boosterId === 'BONUS_BOOSTER') {
        if (!columnHasBonus(grid, 1)) {
          const rr = Math.floor(Math.random() * CFG.ROWS);
          grid[rr][1] = { id: 'BONUS', xwaysBoost: 0, uid: 'bb_' + Math.random() };
        }
      } else if (options.boosterId === 'BONUS_HUNT') {
        const hasAny = grid.some((row) => row.some((cell) => cell.id === 'BONUS'));
        if (!hasAny) {
          const rc = Math.floor(Math.random() * CFG.COLS);
          const rr = Math.floor(Math.random() * CFG.ROWS);
          grid[rr][rc] = { id: 'BONUS', xwaysBoost: 0, uid: 'bh_' + Math.random() };
        }
      }
    }

    // Apply Juicer bonus spin guarantees
    if (options.isBonus && options.guaranteedEachSpin) {
      const targetId = options.guaranteedEachSpin;
      const alreadyHas = grid.some((row) => row.some((cell) => cell.id === targetId));
      if (!alreadyHas) {
        const rr = Math.floor(Math.random() * CFG.ROWS);
        const rc = Math.floor(Math.random() * CFG.COLS);
        grid[rr][rc] = { id: targetId, xwaysBoost: 0, uid: 'jc_' + Math.random() };
      }
    }

    return grid;
  }

  function seedBaseMultipliers(boosterId) {
    const mults = createEmptyMultipliers();
    const booster = CFG.BOOSTERS.find((b) => b.id === boosterId);

    if (booster && booster.seedMult) {
      for (let r = 0; r < CFG.ROWS; r++) {
        for (let c = 0; c < CFG.COLS; c++) {
          mults[r][c] = booster.seedMult;
        }
      }
      return mults;
    }

    // Random pre-seeded base spin multipliers (~28% chance)
    if (Math.random() < 0.28) {
      const count = 1 + Math.floor(Math.random() * 4);
      for (let i = 0; i < count; i++) {
        const r = Math.floor(Math.random() * CFG.ROWS);
        const c = Math.floor(Math.random() * CFG.COLS);
        mults[r][c] = Math.random() < 0.78 ? 2 : 4;
      }
    }
    return mults;
  }

  function seedExtraBonusMultipliers(mults, count = 5) {
    const seeded = [];
    const available = [];
    for (let r = 0; r < CFG.ROWS; r++) {
      for (let c = 0; c < CFG.COLS; c++) {
        available.push({ r, c });
      }
    }
    for (let i = 0; i < count && available.length > 0; i++) {
      const idx = Math.floor(Math.random() * available.length);
      const { r, c } = available.splice(idx, 1)[0];
      const boost = Math.random() < 0.65 ? 2 : (Math.random() < 0.75 ? 4 : 8);
      mults[r][c] = mults[r][c] === 1 ? boost : Math.min(CFG.MAX_POSITION_MULT, mults[r][c] * boost);
      seeded.push({ r, c, value: mults[r][c] });
    }
    return seeded;
  }

  function boostMultiplier(current, factor) {
    if (current <= 1) return Math.min(CFG.MAX_POSITION_MULT, factor);
    return Math.min(CFG.MAX_POSITION_MULT, current * factor);
  }

  /**
   * Resolve all XWAYS and IXWAYS symbols currently on the grid.
   * Returns list of reveal events for animation.
   */
  function resolveXWays(grid, mults, upgrades = []) {
    const events = [];
    const upgraded = upgrades.includes('UPGRADED_XWAYS');

    for (let r = 0; r < CFG.ROWS; r++) {
      for (let c = 0; c < CFG.COLS; c++) {
        const cell = grid[r][c];
        if (!cell) continue;
        if (cell.id === 'XWAYS' || cell.id === 'IXWAYS') {
          const infectious = cell.id === 'IXWAYS' || upgraded;

          // Pick a regular symbol, biased toward what's already on the board for exciting hits
          const counts = {};
          for (let rr = 0; rr < CFG.ROWS; rr++) {
            for (let cc = 0; cc < CFG.COLS; cc++) {
              const cid = grid[rr][cc] && grid[rr][cc].id;
              if (CFG.REGULAR_IDS.includes(cid)) {
                counts[cid] = (counts[cid] || 0) + 1;
              }
            }
          }
          const weightedRegulars = CFG.REGULAR_IDS.map((id) => ({
            id,
            weight: 1 + (counts[id] || 0) * 1.4
          }));
          const revealedId = pickWeighted(weightedRegulars);

          const roll = Math.random();
          const boost = roll < 0.60 ? 2 : (roll < 0.88 ? 4 : 8);

          grid[r][c] = {
            id: revealedId,
            xwaysBoost: boost,
            uid: 'xw_' + Math.random().toString(36).slice(2, 8)
          };
          mults[r][c] = boostMultiplier(mults[r][c], boost);

          const infectedCells = [];
          if (infectious) {
            for (let rr = 0; rr < CFG.ROWS; rr++) {
              for (let cc = 0; cc < CFG.COLS; cc++) {
                if (rr === r && cc === c) continue;
                if (grid[rr][cc] && grid[rr][cc].id === revealedId) {
                  mults[rr][cc] = boostMultiplier(mults[rr][cc], boost);
                  infectedCells.push({ r: rr, c: cc, newMult: mults[rr][cc] });
                }
              }
            }
          }

          events.push({
            r,
            c,
            infectious,
            revealedId,
            boost,
            newMult: mults[r][c],
            infectedCells
          });
        }
      }
    }

    return events;
  }

  /**
   * Find and collect +1 / +2 Shot symbols during Free Spins.
   */
  function collectShots(grid) {
    const shots = [];
    for (let r = 0; r < CFG.ROWS; r++) {
      for (let c = 0; c < CFG.COLS; c++) {
        const cell = grid[r][c];
        if (cell && (cell.id === 'SHOT1' || cell.id === 'SHOT2')) {
          shots.push({
            r,
            c,
            id: cell.id,
            spinsAdded: cell.id === 'SHOT2' ? 2 : 1
          });
          grid[r][c] = null;
        }
      }
    }
    return shots;
  }

  /**
   * Evaluate Scatter Pays wins (8+ matching symbols + Wild substitution).
   */
  function evaluateWins(grid, mults, bet) {
    const posBySymbol = {};
    const wilds = [];

    for (let r = 0; r < CFG.ROWS; r++) {
      for (let c = 0; c < CFG.COLS; c++) {
        const cell = grid[r][c];
        if (!cell) continue;
        if (cell.id === 'WILD') {
          wilds.push({ r, c });
        } else if (CFG.REGULAR_IDS.includes(cell.id)) {
          if (!posBySymbol[cell.id]) posBySymbol[cell.id] = [];
          posBySymbol[cell.id].push({ r, c });
        }
      }
    }

    const wins = [];
    const removeSet = new Set();

    for (const symId of Object.keys(posBySymbol)) {
      const symPos = posBySymbol[symId];
      const totalCount = symPos.length + wilds.length;
      if (totalCount >= CFG.MIN_WIN_COUNT) {
        const pays = CFG.SYMBOLS[symId].pays;
        let baseMult = pays[8];
        if (totalCount >= 12) baseMult = pays[12];
        else if (totalCount >= 10) baseMult = pays[10];

        const allWinningPos = symPos.concat(wilds);
        let multSum = 0;
        for (const p of allWinningPos) {
          const m = mults[p.r][p.c];
          if (m >= 2) multSum += m;
          removeSet.add(`${p.r},${p.c}`);
        }
        const effectiveMult = multSum > 0 ? multSum : 1;
        const payout = +(bet * baseMult * effectiveMult).toFixed(2);

        wins.push({
          symbolId: symId,
          count: totalCount,
          baseMult,
          effectiveMult,
          payout,
          positions: allWinningPos
        });
      }
    }

    const removedCells = Array.from(removeSet).map((key) => {
      const [r, c] = key.split(',').map(Number);
      return { r, c };
    });

    return {
      wins,
      removedCells,
      totalWin: +wins.reduce((acc, w) => acc + w.payout, 0).toFixed(2)
    };
  }

  /**
   * Remove winning cells and double/create position multipliers on those spots.
   */
  function applyWinRemovalAndMultipliers(grid, mults, removedCells) {
    const updatedMults = [];
    for (const { r, c } of removedCells) {
      grid[r][c] = null;
      mults[r][c] = boostMultiplier(mults[r][c], 2);
      updatedMults.push({ r, c, value: mults[r][c] });
    }
    return updatedMults;
  }

  /**
   * Detonate Bomb symbols when no winning combinations remain.
   * Standard Bomb: clears itself & regular symbols directly ABOVE on same reel,
   * boosting multipliers vertically (x2, x4, x8, x16, x32...).
   * Upgraded Bomb: clears itself & regular symbols BOTH ABOVE AND BELOW on entire reel!
   */
  function resolveBombs(grid, mults, upgrades = []) {
    const upgraded = upgrades.includes('UPGRADED_BOMB');
    const bombs = [];
    for (let c = 0; c < CFG.COLS; c++) {
      for (let r = CFG.ROWS - 1; r >= 0; r--) {
        if (grid[r][c] && grid[r][c].id === 'BOMB') {
          bombs.push({ r, c });
        }
      }
    }
    if (bombs.length === 0) return [];

    const events = [];
    for (const b of bombs) {
      if (!grid[b.r][b.c] || grid[b.r][b.c].id !== 'BOMB') continue;

      const affected = [];
      const rowStart = 0;
      const rowEnd = upgraded ? CFG.ROWS - 1 : b.r;

      for (let row = rowStart; row <= rowEnd; row++) {
        const dist = Math.abs(b.r - row);
        const seedBoost = Math.pow(2, dist + 1); // 2, 4, 8, 16, 32 on empty cells
        const cur = mults[row][b.c];
        const nextVal = cur <= 1 ? seedBoost : Math.min(CFG.MAX_POSITION_MULT, Math.max(seedBoost, cur * 2));
        mults[row][b.c] = nextVal;

        const target = grid[row][b.c];
        let cleared = false;
        if (target && target.id !== 'BONUS') {
          grid[row][b.c] = null;
          cleared = true;
        }
        affected.push({
          r: row,
          c: b.c,
          boost: seedBoost,
          newMult: mults[row][b.c],
          cleared
        });
      }

      events.push({
        r: b.r,
        c: b.c,
        upgraded,
        affected
      });
    }

    return events;
  }

  /**
   * Gravity drop existing symbols down and refill top empty slots.
   */
  function collapseAndRefill(grid, options = {}) {
    const newPositions = [];
    for (let c = 0; c < CFG.COLS; c++) {
      let writeRow = CFG.ROWS - 1;
      for (let r = CFG.ROWS - 1; r >= 0; r--) {
        if (grid[r][c] !== null) {
          if (writeRow !== r) {
            grid[writeRow][c] = grid[r][c];
            grid[r][c] = null;
          }
          writeRow--;
        }
      }
      for (let r = writeRow; r >= 0; r--) {
        grid[r][c] = generateSymbol(options, grid, c);
        newPositions.push({ r, c });
      }
    }
    return newPositions;
  }

  function countBonuses(grid) {
    const positions = [];
    for (let r = 0; r < CFG.ROWS; r++) {
      for (let c = 0; c < CFG.COLS; c++) {
        if (grid[r][c] && grid[r][c].id === 'BONUS') {
          positions.push({ r, c });
        }
      }
    }
    return positions;
  }

  function pickRandomUpgrades(count, fixed = []) {
    const chosen = fixed.slice();
    const allIds = Object.keys(CFG.UPGRADES).filter((id) => !chosen.includes(id));
    while (chosen.length < count && allIds.length > 0) {
      const idx = Math.floor(Math.random() * allIds.length);
      chosen.push(allIds.splice(idx, 1)[0]);
    }
    return chosen;
  }

  function resolveBonusModeForScatters(scatterCount) {
    if (scatterCount >= 5) return CFG.BONUS_MODES.BIG_SPLASH;
    if (scatterCount === 4) return CFG.BONUS_MODES.SUNSET_EYE;
    if (scatterCount === 3) return CFG.BONUS_MODES.BIKINI_HUNT;
    return null;
  }

  function resolveLuckyDrawMode() {
    const r = Math.random();
    if (r < 0.50) return CFG.BONUS_MODES.BIKINI_HUNT;
    if (r < 0.85) return CFG.BONUS_MODES.SUNSET_EYE;
    return CFG.BONUS_MODES.BIG_SPLASH;
  }

  /**
   * Extra Spin cost calculation based on current board multipliers.
   * Only offered if cost <= lastRoundWin.
   */
  function calculateExtraSpinCost(mults, bet) {
    let activeSum = 0;
    let activeCells = 0;
    for (let r = 0; r < CFG.ROWS; r++) {
      for (let c = 0; c < CFG.COLS; c++) {
        if (mults[r][c] >= 2) {
          activeSum += mults[r][c];
          activeCells++;
        }
      }
    }
    if (activeCells === 0) return 0;
    const multFactor = Math.max(1.5, Math.pow(activeSum, 0.72) * 0.42);
    const raw = bet * multFactor;
    return Math.max(bet, +(Math.round(raw * 10) / 10).toFixed(2));
  }

  return {
    createEmptyMultipliers,
    cloneMultipliers,
    generateInitialGrid,
    seedBaseMultipliers,
    seedExtraBonusMultipliers,
    resolveXWays,
    collectShots,
    evaluateWins,
    applyWinRemovalAndMultipliers,
    resolveBombs,
    collapseAndRefill,
    countBonuses,
    pickRandomUpgrades,
    resolveBonusModeForScatters,
    resolveLuckyDrawMode,
    calculateExtraSpinCost
  };
})();
