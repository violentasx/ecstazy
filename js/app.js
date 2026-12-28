(function () {
  const CFG = window.BikiniSlot.CONFIG;
  const SVG = window.BikiniSlot.SYMBOLS_SVG;
  const AudioFX = window.BikiniSlot.Audio;
  const Particles = window.BikiniSlot.Particles;
  const Engine = window.BikiniSlot.Engine;

  // Persistent state
  const STORAGE_KEY = 'bikini_hunters_2_state_v1';

  const state = {
    balance: CFG.INITIAL_BALANCE,
    betIndex: CFG.DEFAULT_BET_INDEX,
    boosterId: 'NONE',
    turbo: false,
    autoplay: false,
    busy: false,

    // Board state
    grid: null,
    mults: Engine.createEmptyMultipliers(),
    roundWin: 0,

    // Bonus state
    inBonus: false,
    bonusMode: null,
    freeSpinsLeft: 0,
    activeUpgrades: [],
    bonusTotalWin: 0,

    // Extra Spin state
    extraSpinOffer: null // { cost, multsSnapshot }
  };

  // DOM refs
  const els = {
    reelFrame: document.getElementById('reelFrame'),
    reelGrid: document.getElementById('reelGrid'),
    fxCanvas: document.getElementById('fxCanvas'),
    winTicker: document.getElementById('winTicker'),
    balanceVal: document.getElementById('balanceVal'),
    betVal: document.getElementById('betVal'),
    effectiveCostNote: document.getElementById('effectiveCostNote'),
    winVal: document.getElementById('winVal'),
    btnBetDown: document.getElementById('btnBetDown'),
    btnBetUp: document.getElementById('btnBetUp'),
    btnSpin: document.getElementById('btnSpin'),
    spinBtnText: document.getElementById('spinBtnText'),
    btnAuto: document.getElementById('btnAuto'),
    btnTurbo: document.getElementById('btnTurbo'),
    btnExtraSpin: document.getElementById('btnExtraSpin'),
    extraSpinCostVal: document.getElementById('extraSpinCostVal'),
    btnOpenBonusBuy: document.getElementById('btnOpenBonusBuy'),
    btnOpenBoosters: document.getElementById('btnOpenBoosters'),
    activeBoosterTag: document.getElementById('activeBoosterTag'),
    btnPaytable: document.getElementById('btnPaytable'),
    btnMute: document.getElementById('btnMute'),
    muteIcon: document.getElementById('muteIcon'),
    btnTopUp: document.getElementById('btnTopUp'),
    modePill: document.getElementById('modePill'),
    freeSpinsPill: document.getElementById('freeSpinsPill'),
    freeSpinsLeft: document.getElementById('freeSpinsLeft'),
    activeUpgradesBar: document.getElementById('activeUpgradesBar'),

    stageOverlay: document.getElementById('stageOverlay'),
    overlayKicker: document.getElementById('overlayKicker'),
    overlayTitle: document.getElementById('overlayTitle'),
    overlayDesc: document.getElementById('overlayDesc'),
    overlayUpgrades: document.getElementById('overlayUpgrades'),
    overlayActionBtn: document.getElementById('overlayActionBtn'),

    dlgBonusBuy: document.getElementById('dlgBonusBuy'),
    bonusBuyGrid: document.getElementById('bonusBuyGrid'),
    dlgBoosters: document.getElementById('dlgBoosters'),
    boostersGrid: document.getElementById('boostersGrid'),
    dlgPaytable: document.getElementById('dlgPaytable'),
    paytableBody: document.getElementById('paytableBody')
  };

  let cellEls = [];

  function fmt(num) {
    return '€' + Number(num || 0).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function currentBet() {
    return CFG.BETS[state.betIndex];
  }

  function currentBooster() {
    return CFG.BOOSTERS.find((b) => b.id === state.boosterId) || CFG.BOOSTERS[0];
  }

  function spinCost() {
    return +(currentBet() * currentBooster().costMult).toFixed(2);
  }

  function sleep(ms) {
    const adjusted = state.turbo ? Math.max(40, Math.floor(ms * 0.44)) : ms;
    return new Promise((resolve) => setTimeout(resolve, adjusted));
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        balance: state.balance,
        betIndex: state.betIndex
      }));
    } catch (_) {}
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.balance === 'number' && parsed.balance >= 0) {
          state.balance = +parsed.balance.toFixed(2);
        }
        if (typeof parsed.betIndex === 'number' && parsed.betIndex >= 0 && parsed.betIndex < CFG.BETS.length) {
          state.betIndex = parsed.betIndex;
        }
      }
    } catch (_) {}
  }

  function setTicker(text, isWin = false) {
    els.winTicker.textContent = text;
    els.winTicker.classList.toggle('ticker-win', isWin);
  }

  function multTierClass(m) {
    if (m >= 4096) return 'mult-tier-4';
    if (m >= 256) return 'mult-tier-3';
    if (m >= 16) return 'mult-tier-2';
    if (m >= 2) return 'mult-tier-1';
    return '';
  }

  function buildGridDOM() {
    els.reelGrid.innerHTML = '';
    cellEls = [];
    for (let r = 0; r < CFG.ROWS; r++) {
      const rowArr = [];
      for (let c = 0; c < CFG.COLS; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.r = r;
        cell.dataset.c = c;
        cell.innerHTML = `<span class="cell-mult hidden"></span><div class="sym-wrap"></div>`;
        els.reelGrid.appendChild(cell);
        rowArr.push(cell);
      }
      cellEls.push(rowArr);
    }
  }

  function getCellCenter(r, c) {
    const cell = cellEls[r][c];
    const frameRect = els.reelFrame.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();
    return {
      x: cellRect.left - frameRect.left + cellRect.width / 2,
      y: cellRect.top - frameRect.top + cellRect.height / 2,
      top: cellRect.top - frameRect.top,
      bottom: cellRect.bottom - frameRect.top
    };
  }

  function renderCell(r, c, opts = {}) {
    const cellEl = cellEls[r][c];
    const sym = state.grid[r][c];
    const mult = state.mults[r][c];
    const upgradedBomb = state.activeUpgrades.includes('UPGRADED_BOMB');

    cellEl.classList.remove('mult-tier-1', 'mult-tier-2', 'mult-tier-3', 'mult-tier-4', 'is-winning', 'is-popping', 'is-xways', 'is-scatter-glow');
    const tierCls = multTierClass(mult);
    if (tierCls) cellEl.classList.add(tierCls);

    const multBadge = cellEl.querySelector('.cell-mult');
    if (mult >= 2) {
      multBadge.textContent = `x${mult.toLocaleString('en-US')}`;
      multBadge.classList.remove('hidden');
      if (opts.popMult) {
        multBadge.classList.remove('mult-pop');
        void multBadge.offsetWidth;
        multBadge.classList.add('mult-pop');
      }
    } else {
      multBadge.classList.add('hidden');
    }

    const wrap = cellEl.querySelector('.sym-wrap');
    if (!sym) {
      wrap.innerHTML = '';
      return;
    }

    wrap.innerHTML = SVG.get(sym.id, upgradedBomb);
    if (sym.id === 'BONUS') {
      cellEl.classList.add('is-scatter-glow');
    }

    if (opts.drop) {
      wrap.classList.remove('sym-drop');
      void wrap.offsetWidth;
      wrap.style.animationDelay = `${(opts.delayMs || 0)}ms`;
      wrap.classList.add('sym-drop');
    } else {
      wrap.style.animationDelay = '0ms';
      wrap.classList.remove('sym-drop');
    }
  }

  function renderFullGrid(dropAnim = false) {
    for (let c = 0; c < CFG.COLS; c++) {
      for (let r = 0; r < CFG.ROWS; r++) {
        renderCell(r, c, {
          drop: dropAnim,
          delayMs: dropAnim ? c * (state.turbo ? 16 : 36) + (CFG.ROWS - 1 - r) * 14 : 0
        });
      }
    }
  }

  function shakeFrame() {
    els.reelFrame.classList.remove('shake');
    void els.reelFrame.offsetWidth;
    els.reelFrame.classList.add('shake');
  }

  function updateHUD() {
    els.balanceVal.textContent = fmt(state.balance);
    els.betVal.textContent = fmt(currentBet());

    const booster = currentBooster();
    if (booster.id !== 'NONE') {
      els.effectiveCostNote.textContent = `(${fmt(spinCost())})`;
      els.activeBoosterTag.textContent = `${booster.name} (${booster.costMult}x)`;
      els.btnOpenBoosters.classList.add('booster-on');
    } else {
      els.effectiveCostNote.textContent = '';
      els.activeBoosterTag.textContent = 'IŠJUNGTA';
      els.btnOpenBoosters.classList.remove('booster-on');
    }

    els.winVal.textContent = fmt(state.inBonus ? state.bonusTotalWin : state.roundWin);

    // Bonus visuals
    document.body.classList.toggle('bonus-active', state.inBonus);
    if (state.inBonus && state.bonusMode) {
      els.modePill.textContent = state.bonusMode.name.toUpperCase();
      els.freeSpinsPill.classList.remove('hidden');
      els.freeSpinsLeft.textContent = String(state.freeSpinsLeft);
      els.activeUpgradesBar.innerHTML = state.activeUpgrades
        .map((id) => `<span class="upgrade-chip">✦ ${CFG.UPGRADES[id].short}</span>`)
        .join('');
    } else {
      els.modePill.textContent = booster.id !== 'NONE' ? booster.name.toUpperCase() : 'BAZINIS ŽAIDIMAS';
      els.freeSpinsPill.classList.add('hidden');
      els.activeUpgradesBar.innerHTML = '';
    }

    // Extra Spin button visibility
    if (!state.busy && !state.inBonus && state.extraSpinOffer && state.balance >= state.extraSpinOffer.cost) {
      els.btnExtraSpin.classList.remove('hidden');
      els.extraSpinCostVal.textContent = fmt(state.extraSpinOffer.cost);
    } else {
      els.btnExtraSpin.classList.add('hidden');
    }

    // Controls disable state
    const lockControls = state.busy || state.inBonus;
    els.btnSpin.disabled = state.busy;
    els.spinBtnText.textContent = state.inBonus ? 'BONUS' : (state.busy ? '...' : 'SPIN');
    els.btnBetDown.disabled = lockControls || state.betIndex <= 0;
    els.btnBetUp.disabled = lockControls || state.betIndex >= CFG.BETS.length - 1;
    els.btnOpenBonusBuy.disabled = lockControls;
    els.btnOpenBoosters.disabled = lockControls;

    saveState();
  }

  function showOverlay({ kicker, title, desc = '', upgrades = [], buttonText = null, autoHideMs = 0 }) {
    return new Promise((resolve) => {
      els.overlayKicker.textContent = kicker;
      els.overlayTitle.textContent = title;
      els.overlayDesc.textContent = desc;
      els.overlayUpgrades.innerHTML = upgrades
        .map((id) => `<div class="overlay-upgrade-badge">✦ ${CFG.UPGRADES[id].name} — ${CFG.UPGRADES[id].short}</div>`)
        .join('');

      els.stageOverlay.classList.remove('hidden');

      if (buttonText) {
        els.overlayActionBtn.textContent = buttonText;
        els.overlayActionBtn.classList.remove('hidden');
        const handler = () => {
          els.overlayActionBtn.removeEventListener('click', handler);
          els.stageOverlay.classList.add('hidden');
          AudioFX.click();
          resolve();
        };
        els.overlayActionBtn.addEventListener('click', handler);
      } else {
        els.overlayActionBtn.classList.add('hidden');
        setTimeout(() => {
          els.stageOverlay.classList.add('hidden');
          resolve();
        }, autoHideMs || 1800);
      }
    });
  }

  /**
   * Core resolution loop for a single spin (base, extra, or free spin).
   * Returns { totalSpinWin, hitMaxWin }.
   */
  async function runCascadeLoop(spinOptions, maxWinRemaining) {
    let cascadeStep = 0;
    let totalSpinWin = 0;
    let hitMaxWin = false;

    while (true) {
      // 1. Resolve xWays / Infectious xWays
      const xwaysEvents = Engine.resolveXWays(state.grid, state.mults, state.activeUpgrades);
      if (xwaysEvents.length > 0) {
        for (const ev of xwaysEvents) {
          AudioFX.xWaysReveal(ev.infectious);
          const cellEl = cellEls[ev.r][ev.c];
          cellEl.classList.add('is-xways');
          const origin = getCellCenter(ev.r, ev.c);
          Particles.burst(origin.x, origin.y, ev.infectious ? '#f0abfc' : '#22d3ee', 20, 4.5);
          Particles.floatText(origin.x, origin.y - 10, `${ev.infectious ? 'INFECTIOUS ' : ''}x${ev.boost}`, ev.infectious ? '#f0abfc' : '#67e8f9', 16);

          renderCell(ev.r, ev.c, { popMult: true });

          if (ev.infectious && ev.infectedCells.length > 0) {
            setTicker(`⚡ INFECTIOUS xWAYS! Užkrėsta ${ev.infectedCells.length} papildomų simbolių (×${ev.boost})!`, true);
            for (const target of ev.infectedCells) {
              const pt = getCellCenter(target.r, target.c);
              Particles.lightning(origin.x, origin.y, pt.x, pt.y, '#e879f9');
              renderCell(target.r, target.c, { popMult: true });
            }
          } else {
            setTicker(`✨ xWays® atskleidė ${CFG.SYMBOLS[ev.revealedId].name} (daugiklis ×${ev.boost})!`, true);
          }
        }
        await sleep(520);
      }

      // 2. Collect +1 / +2 Shots in Free Spins
      if (state.inBonus) {
        const shots = Engine.collectShots(state.grid);
        if (shots.length > 0) {
          let added = 0;
          for (const s of shots) {
            added += s.spinsAdded;
            const pt = getCellCenter(s.r, s.c);
            Particles.burst(pt.x, pt.y, '#4ade80', 18, 4);
            Particles.floatText(pt.x, pt.y, `+${s.spinsAdded} SPIN`, '#86efac', 18);
          }
          state.freeSpinsLeft += added;
          AudioFX.extraSpin();
          setTicker(`🎯 +${added} papildom${added === 1 ? 'as sukimas' : 'i sukimai'}!`, true);
          updateHUD();
          await sleep(360);
          Engine.collapseAndRefill(state.grid, spinOptions);
          renderFullGrid(true);
          await sleep(360);
          continue;
        }
      }

      // 3. Evaluate Scatter Pays Wins
      const evalRes = Engine.evaluateWins(state.grid, state.mults, currentBet());
      if (evalRes.wins.length > 0) {
        cascadeStep++;
        AudioFX.cascadeWin(cascadeStep);

        let stepWin = evalRes.totalWin;
        if (stepWin >= maxWinRemaining) {
          stepWin = maxWinRemaining;
          hitMaxWin = true;
        }
        totalSpinWin = +(totalSpinWin + stepWin).toFixed(2);
        maxWinRemaining = +(maxWinRemaining - stepWin).toFixed(2);

        if (state.inBonus) {
          state.bonusTotalWin = +(state.bonusTotalWin + stepWin).toFixed(2);
        } else {
          state.roundWin = +(state.roundWin + stepWin).toFixed(2);
        }
        updateHUD();

        // Highlight winning cells
        for (const w of evalRes.wins) {
          for (const p of w.positions) {
            cellEls[p.r][p.c].classList.add('is-winning');
          }
        }

        const summaryText = evalRes.wins
          .map((w) => `${w.count}× ${CFG.SYMBOLS[w.symbolId].sizeLabel} Bikini${w.effectiveMult > 1 ? ` (×${w.effectiveMult})` : ''} = ${fmt(w.payout)}`)
          .join('  •  ');
        setTicker(summaryText, true);

        await sleep(520);

        // Pop animation + particles
        for (const w of evalRes.wins) {
          const symColor = CFG.SYMBOLS[w.symbolId].color;
          for (const p of w.positions) {
            cellEls[p.r][p.c].classList.remove('is-winning');
            cellEls[p.r][p.c].classList.add('is-popping');
            const pt = getCellCenter(p.r, p.c);
            Particles.burst(pt.x, pt.y, symColor, 10, 4.2);
          }
          const mid = w.positions[Math.floor(w.positions.length / 2)];
          const midPt = getCellCenter(mid.r, mid.c);
          Particles.floatText(midPt.x, midPt.y, fmt(w.payout), '#fef08a', 20);
        }

        if (stepWin >= currentBet() * 15) {
          shakeFrame();
        }

        await sleep(260);

        if (hitMaxWin) {
          return { totalSpinWin, hitMaxWin: true };
        }

        // Remove symbols & double position multipliers
        const updatedMults = Engine.applyWinRemovalAndMultipliers(state.grid, state.mults, evalRes.removedCells);
        for (const m of updatedMults) {
          renderCell(m.r, m.c, { popMult: true });
        }

        await sleep(160);

        // Collapse & drop new symbols
        const dropped = Engine.collapseAndRefill(state.grid, spinOptions);
        for (let r = 0; r < CFG.ROWS; r++) {
          for (let c = 0; c < CFG.COLS; c++) {
            const isNew = dropped.some((d) => d.r === r && d.c === c);
            renderCell(r, c, { drop: isNew, delayMs: isNew ? c * 22 : 0 });
          }
        }
        AudioFX.reelDrop(2);
        await sleep(360);
        continue;
      }

      // 4. No wins remain -> Detonate Bombs!
      const bombEvents = Engine.resolveBombs(state.grid, state.mults, state.activeUpgrades);
      if (bombEvents.length > 0) {
        for (const b of bombEvents) {
          AudioFX.bombExplode(b.upgraded);
          shakeFrame();
          const topCell = getCellCenter(0, b.c);
          const bottomRow = b.upgraded ? CFG.ROWS - 1 : b.r;
          const botCell = getCellCenter(bottomRow, b.c);
          Particles.bombBeam(topCell.x, topCell.top, botCell.bottom, b.upgraded);

          setTicker(
            b.upgraded
              ? '💥 UPGRADED MEGA BOMB! Sprogsta visas stulpelis (aukštyn ir žemyn)!'
              : '💣 BOMBA! Sprogsta simboliai viršuje ir kelia stulpelio daugiklius!',
            true
          );

          for (const aff of b.affected) {
            const pt = getCellCenter(aff.r, aff.c);
            Particles.floatText(pt.x, pt.y, `x${aff.newMult}`, '#fed7aa', 16);
            renderCell(aff.r, aff.c, { popMult: true });
          }
        }

        await sleep(520);

        const dropped = Engine.collapseAndRefill(state.grid, spinOptions);
        for (let r = 0; r < CFG.ROWS; r++) {
          for (let c = 0; c < CFG.COLS; c++) {
            const isNew = dropped.some((d) => d.r === r && d.c === c);
            renderCell(r, c, { drop: isNew, delayMs: isNew ? c * 22 : 0 });
          }
        }
        AudioFX.reelDrop(3);
        await sleep(380);
        continue;
      }

      // Nothing left to resolve
      break;
    }

    return { totalSpinWin, hitMaxWin };
  }

  async function celebrateWinTier(winAmount) {
    const bet = currentBet();
    const mult = winAmount / bet;
    if (mult >= CFG.MAX_WIN_MULT) {
      AudioFX.bigWin();
      Particles.celebrationConfetti();
      await showOverlay({
        kicker: '🏆 MAX WIN PASIEKTAS (40,000x)!',
        title: fmt(bet * CFG.MAX_WIN_MULT),
        desc: 'Pasiekei maksimalią 40,000x laimėjimo ribą!',
        buttonText: 'ATSIIMTI'
      });
    } else if (mult >= 100) {
      AudioFX.bigWin();
      Particles.celebrationConfetti();
      await showOverlay({
        kicker: '🔥 SUPER MEGA WIN!',
        title: fmt(winAmount),
        desc: `${mult.toFixed(1)}x tavo statymo!`,
        autoHideMs: state.turbo ? 1200 : 2100
      });
    } else if (mult >= 35) {
      AudioFX.bigWin();
      Particles.celebrationConfetti();
      await showOverlay({
        kicker: '💎 MEGA WIN!',
        title: fmt(winAmount),
        desc: `${mult.toFixed(1)}x tavo statymo!`,
        autoHideMs: state.turbo ? 1000 : 1800
      });
    } else if (mult >= 15) {
      AudioFX.bigWin();
      await showOverlay({
        kicker: '✨ BIG WIN!',
        title: fmt(winAmount),
        desc: `${mult.toFixed(1)}x tavo statymo!`,
        autoHideMs: state.turbo ? 900 : 1500
      });
    }
  }

  /**
   * Run a full Free Spins bonus session.
   */
  async function startBonusSession(modeConfig) {
    const bet = currentBet();
    const maxWinCap = +(bet * CFG.MAX_WIN_MULT).toFixed(2);

    state.inBonus = true;
    state.bonusMode = modeConfig;
    state.bonusTotalWin = 0;
    state.extraSpinOffer = null;

    const upgrades = Engine.pickRandomUpgrades(
      modeConfig.upgradesCount,
      modeConfig.fixedUpgrades || []
    );
    state.activeUpgrades = upgrades;

    let spins = modeConfig.spins;
    if (upgrades.includes('EXTRA_SPIN_BOOST')) {
      spins += 2;
    }
    state.freeSpinsLeft = spins;

    // Reset board multipliers for bonus & apply Extra Multipliers upgrade if won
    state.mults = Engine.createEmptyMultipliers();
    if (upgrades.includes('EXTRA_MULTIPLIERS')) {
      Engine.seedExtraBonusMultipliers(state.mults, 5);
    }

    AudioFX.bonusTrigger();
    Particles.celebrationConfetti();
    updateHUD();

    await showOverlay({
      kicker: `🔥 ${modeConfig.badge} AKTYVUOTAS!`,
      title: modeConfig.name,
      desc: `${spins} nemokami sukimai su išliekančiais pozicijų daugikliais iki x16,384!`,
      upgrades,
      buttonText: 'PRADĖTI BONUSĄ'
    });

    let hitMaxWin = false;

    while (state.freeSpinsLeft > 0 && !hitMaxWin) {
      state.freeSpinsLeft--;
      updateHUD();
      AudioFX.spinStart();
      setTicker(`${modeConfig.name} — liko ${state.freeSpinsLeft} suk.`, false);

      const spinOpts = {
        isBonus: true,
        upgrades: state.activeUpgrades,
        guaranteedEachSpin: modeConfig.guaranteedEachSpin || null
      };

      state.grid = Engine.generateInitialGrid(spinOpts);
      renderFullGrid(true);
      for (let c = 0; c < CFG.COLS; c++) {
        setTimeout(() => AudioFX.reelDrop(c), c * (state.turbo ? 18 : 38));
      }
      await sleep(420);

      const remainingCap = Math.max(0, +(maxWinCap - state.bonusTotalWin).toFixed(2));
      const res = await runCascadeLoop(spinOpts, remainingCap);
      if (res.hitMaxWin) {
        hitMaxWin = true;
        break;
      }
      await sleep(320);
    }

    // Credit bonus winnings
    const finalBonusWin = Math.min(maxWinCap, state.bonusTotalWin);
    state.balance = +(state.balance + finalBonusWin).toFixed(2);
    state.roundWin = finalBonusWin;

    // Compute Extra Spin offer after bonus (using persisted multipliers)
    const extraCost = !hitMaxWin ? Engine.calculateExtraSpinCost(state.mults, bet) : 0;
    const canOfferExtra = extraCost > 0 && extraCost <= finalBonusWin;

    state.inBonus = false;
    state.bonusMode = null;
    state.activeUpgrades = [];
    state.freeSpinsLeft = 0;
    updateHUD();

    AudioFX.bigWin();
    Particles.celebrationConfetti();

    await showOverlay({
      kicker: hitMaxWin ? '🏆 MAX WIN 40,000x!' : '🎉 BONUSAS BAIGTAS!',
      title: fmt(finalBonusWin),
      desc: `${(finalBonusWin / bet).toFixed(1)}x tavo statymo!`,
      buttonText: 'TĘSTI'
    });

    if (canOfferExtra) {
      state.extraSpinOffer = {
        cost: extraCost,
        multsSnapshot: Engine.cloneMultipliers(state.mults)
      };
      setTicker(`⚡ EXTRA SPIN prieinamas už ${fmt(extraCost)} — išsaugok visus lentos daugiklius!`, true);
    } else {
      state.extraSpinOffer = null;
    }

    updateHUD();
  }

  /**
   * Perform a standard base spin or an Extra Spin.
   */
  async function performSpin(isExtraSpin = false) {
    if (state.busy || state.inBonus) return;

    const bet = currentBet();
    let cost = spinCost();

    if (isExtraSpin) {
      if (!state.extraSpinOffer) return;
      cost = state.extraSpinOffer.cost;
    }

    if (state.balance < cost) {
      state.autoplay = false;
      els.btnAuto.setAttribute('aria-pressed', 'false');
      setTicker('Nepakanka demo balanso! Paspausk „+€“ viršuje, kad papildytum.', false);
      updateHUD();
      return;
    }

    state.busy = true;
    state.balance = +(state.balance - cost).toFixed(2);
    state.roundWin = 0;

    if (isExtraSpin) {
      state.mults = Engine.cloneMultipliers(state.extraSpinOffer.multsSnapshot);
      state.extraSpinOffer = null;
      AudioFX.extraSpin();
      setTicker('⚡ EXTRA SPIN! Visi pozicijų daugikliai išsaugoti!', true);
    } else {
      state.extraSpinOffer = null;
      state.mults = Engine.seedBaseMultipliers(state.boosterId);
      AudioFX.spinStart();
      setTicker('Sukama...', false);
    }

    updateHUD();

    const spinOpts = {
      isBonus: false,
      boosterId: isExtraSpin ? 'NONE' : state.boosterId
    };

    state.grid = Engine.generateInitialGrid(spinOpts);
    renderFullGrid(true);

    // Count scatters sound on drop
    const initialScatters = Engine.countBonuses(state.grid);
    for (let c = 0; c < CFG.COLS; c++) {
      setTimeout(() => AudioFX.reelDrop(c), c * (state.turbo ? 18 : 38));
    }
    if (initialScatters.length > 0) {
      setTimeout(() => AudioFX.scatterLand(initialScatters.length), state.turbo ? 140 : 280);
    }

    await sleep(420);

    const maxWinCap = +(bet * CFG.MAX_WIN_MULT).toFixed(2);
    const res = await runCascadeLoop(spinOpts, maxWinCap);

    // Credit base win
    if (res.totalSpinWin > 0) {
      state.balance = +(state.balance + res.totalSpinWin).toFixed(2);
    }

    // Check Bonus Trigger (3+ BONUS scatters on final grid)
    const scatters = Engine.countBonuses(state.grid);
    const triggeredMode = !res.hitMaxWin ? Engine.resolveBonusModeForScatters(scatters.length) : null;

    if (res.hitMaxWin) {
      await celebrateWinTier(maxWinCap);
    } else if (triggeredMode) {
      setTicker(`🎉 ${scatters.length}× MEGA BONUS SCATTER! Aktyvuojamas ${triggeredMode.name}!`, true);
      AudioFX.bonusTrigger();
      for (const s of scatters) {
        const pt = getCellCenter(s.r, s.c);
        Particles.burst(pt.x, pt.y, '#fde047', 24, 5.5);
      }
      await sleep(700);
      await startBonusSession(triggeredMode);
    } else {
      if (res.totalSpinWin > 0) {
        await celebrateWinTier(res.totalSpinWin);
      } else {
        setTicker('Pabandyk dar kartą — arba išbandyk Bonus Buy / Booster!', false);
      }

      // Check Extra Spin offer (when cost <= round win)
      const extraCost = Engine.calculateExtraSpinCost(state.mults, bet);
      if (extraCost > 0 && extraCost <= res.totalSpinWin) {
        state.extraSpinOffer = {
          cost: extraCost,
          multsSnapshot: Engine.cloneMultipliers(state.mults)
        };
        setTicker(`⚡ Laimėjai ${fmt(res.totalSpinWin)}! Gali įjungti EXTRA SPIN už ${fmt(extraCost)} ir išsaugoti daugiklius!`, true);
      }
    }

    state.busy = false;
    updateHUD();

    // Autoplay continuation
    if (state.autoplay && !state.inBonus) {
      if (triggeredMode) {
        // Pause autoplay after a bonus completes so user can enjoy
        state.autoplay = false;
        els.btnAuto.setAttribute('aria-pressed', 'false');
      } else if (state.balance >= spinCost()) {
        setTimeout(() => {
          if (state.autoplay && !state.busy) performSpin(false);
        }, state.turbo ? 240 : 580);
      } else {
        state.autoplay = false;
        els.btnAuto.setAttribute('aria-pressed', 'false');
      }
    }
  }

  /**
   * Direct Bonus Buy purchase handler.
   */
  async function purchaseBonus(modeId) {
    if (state.busy || state.inBonus) return;
    const mode = CFG.BONUS_MODES[modeId];
    if (!mode) return;
    const cost = +(currentBet() * mode.costMult).toFixed(2);
    if (state.balance < cost) {
      setTicker(`Nepakanka balanso! Reikia ${fmt(cost)}.`, false);
      return;
    }

    els.dlgBonusBuy.close();
    state.autoplay = false;
    els.btnAuto.setAttribute('aria-pressed', 'false');
    state.busy = true;
    state.balance = +(state.balance - cost).toFixed(2);
    updateHUD();

    const actualMode = modeId === 'LUCKY_DRAW' ? Engine.resolveLuckyDrawMode() : mode;
    await startBonusSession(actualMode);

    state.busy = false;
    updateHUD();
  }

  function renderBonusBuyModal() {
    const bet = currentBet();
    const order = ['BIKINI_HUNT', 'SUNSET_EYE', 'BIG_SPLASH', 'LUCKY_DRAW', 'XWAYS_JUICER', 'BOMB_JUICER'];
    els.bonusBuyGrid.innerHTML = order.map((id) => {
      const m = CFG.BONUS_MODES[id];
      const price = +(bet * m.costMult).toFixed(2);
      const canAfford = state.balance >= price;
      return `
        <div class="offer-card">
          <div>
            <span class="offer-badge">${m.badge}</span>
            <h3 class="offer-title" style="margin-top:8px">${m.name}</h3>
            <p class="offer-desc" style="margin-top:6px">${m.desc}</p>
          </div>
          <button class="offer-action" type="button" data-buy-mode="${id}" ${canAfford ? '' : 'disabled'}>
            PIRKTI — ${fmt(price)} (${m.costMult}x)
          </button>
        </div>
      `;
    }).join('');
  }

  function renderBoostersModal() {
    const bet = currentBet();
    els.boostersGrid.innerHTML = CFG.BOOSTERS.map((b) => {
      const selected = state.boosterId === b.id;
      const price = +(bet * b.costMult).toFixed(2);
      return `
        <div class="offer-card ${selected ? 'selected' : ''}">
          <div>
            <span class="offer-badge">${b.costMult}x STATYMO</span>
            <h3 class="offer-title" style="margin-top:8px">${b.name}</h3>
            <p class="offer-desc" style="margin-top:6px">${b.desc}</p>
          </div>
          <button class="offer-action" type="button" data-select-booster="${b.id}">
            ${selected ? '✓ AKTYVUS' : `PASIRINKTI (${fmt(price)} / suk.)`}
          </button>
        </div>
      `;
    }).join('');
  }

  function renderPaytableModal() {
    const bet = currentBet();
    const regularCards = CFG.REGULAR_IDS.slice().reverse().map((id) => {
      const s = CFG.SYMBOLS[id];
      return `
        <div class="pt-card">
          <div class="pt-icon">${SVG.get(id)}</div>
          <div class="pt-name">${s.name} (${s.sizeLabel})</div>
          <div class="pt-pays">
            8–9: <strong>${fmt(bet * s.pays[8])}</strong><br/>
            10–11: <strong>${fmt(bet * s.pays[10])}</strong><br/>
            12+: <strong>${fmt(bet * s.pays[12])}</strong>
          </div>
        </div>
      `;
    }).join('');

    const specials = [
      { id: 'BONUS', title: 'Mega Auksinis Bikini (SCATTER)', desc: '3 = Bikini Hunt (7 suk. + 1 Upgrade), 4 = Sunset Eye (8 suk. + 2 Upgrades), 5+ = Big Beach (10 suk. + 3 Upgrades).' },
      { id: 'WILD', title: 'WILD', desc: 'Pakeičia visus įprastus bikini simbolius laiminčiose kombinacijose.' },
      { id: 'XWAYS', title: 'xWays®', desc: 'Atskleidžia vieną iš bikini simbolių ir padidina savo langelio daugiklį ×2, ×4 arba ×8.' },
      { id: 'IXWAYS', title: 'Infectious xWays®', desc: 'Atskleidžia simbolį, padidina savo daugiklį ir užkrečia VISUS kitus tokius pačius simbolius lentoje!' },
      { id: 'BOMB', title: 'Bomba / Upgraded Bomb', desc: 'Sprogsta pasibaigus laimėjimams: išvalo simbolius virš savęs (Upgraded – visą stulpelį) ir kelia daugiklius ×2, ×4, ×8, ×16...' }
    ];

    const specialCards = specials.map((sp) => `
      <div class="pt-card">
        <div class="pt-icon">${SVG.get(sp.id)}</div>
        <div class="pt-name">${sp.title}</div>
        <div class="pt-pays">${sp.desc}</div>
      </div>
    `).join('');

    els.paytableBody.innerHTML = `
      <div class="paytable-section-title">👙 Bikini simboliai (kuo didesnis dydis – tuo didesnė išmoka)</div>
      <div class="paytable-symbols">${regularCards}</div>

      <div class="paytable-section-title">⚡ Specialūs simboliai</div>
      <div class="paytable-symbols">${specialCards}</div>

      <div class="paytable-section-title">🎯 Pagrindinės taisyklės</div>
      <div class="rules-list">
        <div class="rule-box">
          <h4>Scatter Pays & Kaskados</h4>
          8 ar daugiau vienodų simbolių bet kurioje 6×5 tinklelio vietoje sukuria laimėjimą. Laimėję simboliai išnyksta, o iš viršaus krenta nauji.
        </div>
        <div class="rule-box">
          <h4>Pozicijų daugikliai iki x16,384</h4>
          Kiekvienas pašalintas laimintis simbolis palieka x2 daugiklį; kiti laimėjimai toje pačioje vietoje jį dvigubina (x2 → x4 → x8 → ... → x16,384). Bonuso metu daugikliai nenusinulina!
        </div>
        <div class="rule-box">
          <h4>Extra Spin & Max Win 40,000x</h4>
          Po laiminčio raundo gali nusipirkti Extra Spin ir išsaugoti aktyvius daugiklius (jei kaina ≤ laimėjimui). Maksimalus vieno raundo laimėjimas – 40,000x statymo.
        </div>
      </div>
    `;
  }

  function bindEvents() {
    els.btnSpin.addEventListener('click', () => performSpin(false));
    els.btnExtraSpin.addEventListener('click', () => performSpin(true));

    els.btnBetDown.addEventListener('click', () => {
      if (state.betIndex > 0) {
        state.betIndex--;
        AudioFX.click();
        updateHUD();
      }
    });

    els.btnBetUp.addEventListener('click', () => {
      if (state.betIndex < CFG.BETS.length - 1) {
        state.betIndex++;
        AudioFX.click();
        updateHUD();
      }
    });

    els.btnTurbo.addEventListener('click', () => {
      state.turbo = !state.turbo;
      els.btnTurbo.setAttribute('aria-pressed', String(state.turbo));
      AudioFX.click();
    });

    els.btnAuto.addEventListener('click', () => {
      state.autoplay = !state.autoplay;
      els.btnAuto.setAttribute('aria-pressed', String(state.autoplay));
      AudioFX.click();
      if (state.autoplay && !state.busy && !state.inBonus) {
        performSpin(false);
      }
    });

    els.btnMute.addEventListener('click', () => {
      const next = !AudioFX.isMuted();
      AudioFX.setMuted(next);
      els.btnMute.setAttribute('aria-pressed', String(next));
      els.muteIcon.textContent = next ? '🔇' : '🔊';
    });

    els.btnTopUp.addEventListener('click', () => {
      state.balance = +(state.balance + 10000).toFixed(2);
      AudioFX.extraSpin();
      setTicker('Demo balansas papildytas +€10,000.00!', true);
      updateHUD();
    });

    els.btnOpenBonusBuy.addEventListener('click', () => {
      AudioFX.click();
      renderBonusBuyModal();
      els.dlgBonusBuy.showModal();
    });

    els.btnOpenBoosters.addEventListener('click', () => {
      AudioFX.click();
      renderBoostersModal();
      els.dlgBoosters.showModal();
    });

    els.btnPaytable.addEventListener('click', () => {
      AudioFX.click();
      renderPaytableModal();
      els.dlgPaytable.showModal();
    });

    // Dialog backdrop & close buttons
    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.dataset.closeDialog);
        if (dlg) dlg.close();
        AudioFX.click();
      });
    });

    [els.dlgBonusBuy, els.dlgBoosters, els.dlgPaytable].forEach((dlg) => {
      dlg.addEventListener('click', (e) => {
        if (e.target === dlg) dlg.close();
      });
    });

    els.bonusBuyGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-buy-mode]');
      if (btn) purchaseBonus(btn.dataset.buyMode);
    });

    els.boostersGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-select-booster]');
      if (btn) {
        state.boosterId = btn.dataset.selectBooster;
        AudioFX.click();
        els.dlgBoosters.close();
        updateHUD();
      }
    });

    // Spacebar spin shortcut
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        const anyOpen = els.dlgBonusBuy.open || els.dlgBoosters.open || els.dlgPaytable.open;
        if (anyOpen) return;
        if (!els.stageOverlay.classList.contains('hidden')) {
          if (!els.overlayActionBtn.classList.contains('hidden')) {
            e.preventDefault();
            els.overlayActionBtn.click();
          }
          return;
        }
        e.preventDefault();
        if (!state.busy && !state.inBonus) performSpin(false);
      }
    });
  }

  function init() {
    loadState();
    buildGridDOM();
    Particles.init(els.fxCanvas);
    state.grid = Engine.generateInitialGrid({ isBonus: false, boosterId: 'NONE' });
    renderFullGrid(true);
    bindEvents();
    updateHUD();
  }

  init();
})();
