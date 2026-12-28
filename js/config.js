window.BikiniSlot = window.BikiniSlot || {};

window.BikiniSlot.CONFIG = {
  ROWS: 5,
  COLS: 6,
  MIN_WIN_COUNT: 8,
  MAX_POSITION_MULT: 16384,
  MAX_WIN_MULT: 40000,
  INITIAL_BALANCE: 10000,
  BETS: [0.20, 0.40, 0.60, 1.00, 2.00, 5.00, 10.00, 20.00, 50.00, 100.00],
  DEFAULT_BET_INDEX: 4, // 2.00

  SYMBOLS: {
    // Low-pay bikini tops (XS -> M+)
    B1: {
      id: 'B1',
      name: 'Mėtinis Sportinis Bikini',
      tier: 'low',
      sizeLabel: 'XS',
      color: '#34d399',
      accent: '#a7f3d0',
      pays: { 8: 0.25, 10: 0.70, 12: 1.80 },
      weight: 16
    },
    B2: {
      id: 'B2',
      name: 'Žydras Paplūdimio Bikini',
      tier: 'low',
      sizeLabel: 'S',
      color: '#38bdf8',
      accent: '#bae6fd',
      pays: { 8: 0.30, 10: 0.85, 12: 2.20 },
      weight: 15.5
    },
    B3: {
      id: 'B3',
      name: 'Saulėtas Geltonas Bikini',
      tier: 'low',
      sizeLabel: 'S+',
      color: '#facc15',
      accent: '#fef08a',
      pays: { 8: 0.40, 10: 1.10, 12: 2.80 },
      weight: 15
    },
    B4: {
      id: 'B4',
      name: 'Koralinis Persikinis Bikini',
      tier: 'low',
      sizeLabel: 'M',
      color: '#fb7185',
      accent: '#fecdd3',
      pays: { 8: 0.50, 10: 1.40, 12: 3.60 },
      weight: 14.5
    },
    B5: {
      id: 'B5',
      name: 'Levandų Nėrinių Bikini',
      tier: 'low',
      sizeLabel: 'M+',
      color: '#c084fc',
      accent: '#e9d5ff',
      pays: { 8: 0.65, 10: 1.80, 12: 4.50 },
      weight: 14
    },

    // High-pay bikini tops (L -> XXXL)
    H1: {
      id: 'H1',
      name: 'Smaragdinis Push-Up Bikini',
      tier: 'high',
      sizeLabel: 'L',
      color: '#10b981',
      accent: '#fde047',
      pays: { 8: 0.85, 10: 2.50, 12: 7.00 },
      weight: 12
    },
    H2: {
      id: 'H2',
      name: 'Safyrinis Glam Bikini',
      tier: 'high',
      sizeLabel: 'L+',
      color: '#3b82f6',
      accent: '#93c5fd',
      pays: { 8: 1.10, 10: 3.40, 12: 10.00 },
      weight: 11.5
    },
    H3: {
      id: 'H3',
      name: 'Neoninis Rožinis Bikini',
      tier: 'high',
      sizeLabel: 'XL',
      color: '#ec4899',
      accent: '#fbcfe8',
      pays: { 8: 1.50, 10: 4.80, 12: 15.00 },
      weight: 10.5
    },
    H4: {
      id: 'H4',
      name: 'Rubininis VIP Bikini',
      tier: 'high',
      sizeLabel: 'XXL',
      color: '#ef4444',
      accent: '#fcd34d',
      pays: { 8: 2.00, 10: 6.50, 12: 22.00 },
      weight: 9.5
    },
    H5: {
      id: 'H5',
      name: 'Juodas & Auksinis Deimantinis Bikini',
      tier: 'high',
      sizeLabel: 'XXXL',
      color: '#f59e0b',
      accent: '#fef3c7',
      pays: { 8: 3.00, 10: 10.00, 12: 40.00 },
      weight: 8.5
    },

    // Special symbols
    WILD: {
      id: 'WILD',
      name: 'WILD',
      tier: 'special',
      color: '#fbbf24',
      accent: '#fef08a',
      weight: 1.65
    },
    XWAYS: {
      id: 'XWAYS',
      name: 'xWays®',
      tier: 'special',
      color: '#22d3ee',
      accent: '#a5f3fc',
      weight: 1.65
    },
    IXWAYS: {
      id: 'IXWAYS',
      name: 'Infectious xWays®',
      tier: 'special',
      color: '#d946ef',
      accent: '#f5d0fe',
      weight: 0.45
    },
    BOMB: {
      id: 'BOMB',
      name: 'Bomba',
      tier: 'special',
      color: '#f97316',
      accent: '#fed7aa',
      weight: 0.95
    },
    BONUS: {
      id: 'BONUS',
      name: 'Mega Auksinis Bikini (SCATTER)',
      tier: 'scatter',
      color: '#eab308',
      accent: '#fef9c3',
      weight: 1.95
    },
    SHOT1: {
      id: 'SHOT1',
      name: '+1 Shot',
      tier: 'bonus_only',
      color: '#4ade80',
      accent: '#dcfce7',
      weight: 0
    },
    SHOT2: {
      id: 'SHOT2',
      name: '+2 Shots',
      tier: 'bonus_only',
      color: '#a3e635',
      accent: '#ecfccb',
      weight: 0
    }
  },

  REGULAR_IDS: ['B1', 'B2', 'B3', 'B4', 'B5', 'H1', 'H2', 'H3', 'H4', 'H5'],

  UPGRADES: {
    UPGRADED_XWAYS: {
      id: 'UPGRADED_XWAYS',
      name: 'Upgraded xWays®',
      short: 'xWays → Infectious',
      desc: 'Visi iškritę xWays simboliai automatiškai tampa Infectious xWays ir užkrečia visus tokius pačius simbolius lentoje.'
    },
    UPGRADED_BOMB: {
      id: 'UPGRADED_BOMB',
      name: 'Upgraded Bomb',
      short: 'Viso stulpelio sprogimas',
      desc: 'Bomba susprogdina simbolius tiek VIRŠ, tiek PO savimi visame būgne ir padidina viso stulpelio daugiklius.'
    },
    EXTRA_TWO_SHOTS: {
      id: 'EXTRA_TWO_SHOTS',
      name: 'Extra +2 Shots',
      short: '+1 Shot → +2 Shots',
      desc: 'Visi +1 papildomo sukimo simboliai pakeičiami į +2 Shots simbolius.'
    },
    EXTRA_MULTIPLIERS: {
      id: 'EXTRA_MULTIPLIERS',
      name: 'Extra Multipliers',
      short: '+5 Pradiniai daugikliai',
      desc: 'Pirmame bonuso sukime ant tinklelio atsitiktinai uždedami 5 papildomi pozicijų daugikliai (x2–x8).'
    },
    EXTRA_SPIN_BOOST: {
      id: 'EXTRA_SPIN_BOOST',
      name: '+2 Bonus Spins',
      short: '+2 Nemokami sukimai',
      desc: 'Prideda +2 papildomus nemokamus sukimus bonuso pradžioje.'
    }
  },

  BONUS_MODES: {
    BIKINI_HUNT: {
      id: 'BIKINI_HUNT',
      name: 'Bikini Hunt Spins',
      spins: 7,
      upgradesCount: 1,
      costMult: 80,
      scatters: 3,
      badge: '3 SCATTER',
      desc: '7 nemokami sukimai + 1 atsitiktinis Upgrade. Pozicijų daugikliai išlieka iki pat bonuso pabaigos!'
    },
    SUNSET_EYE: {
      id: 'SUNSET_EYE',
      name: 'Sunset Eye Spins',
      spins: 8,
      upgradesCount: 2,
      costMult: 240,
      scatters: 4,
      badge: '4 SCATTER',
      desc: '8 nemokami sukimai + 2 atsitiktiniai Upgrades. Didesnė xWays ir Bombų galia su išliekančiais daugikliais!'
    },
    BIG_SPLASH: {
      id: 'BIG_SPLASH',
      name: 'Big Beach Spins',
      spins: 10,
      upgradesCount: 3,
      costMult: 700,
      scatters: 5,
      badge: '5 SCATTER',
      desc: '10 nemokamų sukimų + 3 atsitiktiniai Upgrades. Maksimali ugnies ir daugiklių kombinacija!'
    },
    LUCKY_DRAW: {
      id: 'LUCKY_DRAW',
      name: 'Lucky Draw',
      spins: 0,
      upgradesCount: 0,
      costMult: 275,
      badge: 'ATSITIKTINIS',
      desc: 'Atsitiktinai parenka vieną iš trijų pagrindinių bonuso režimų (50% Bikini Hunt, 35% Sunset Eye, 15% Big Beach).'
    },
    XWAYS_JUICER: {
      id: 'XWAYS_JUICER',
      name: 'xWays Juicer Spins',
      spins: 7,
      upgradesCount: 1,
      costMult: 500,
      badge: 'JUICER',
      fixedUpgrades: ['UPGRADED_XWAYS'],
      guaranteedEachSpin: 'IXWAYS',
      desc: '7 sukimai su garantuotu Infectious xWays® kiekviename sukime + aktyviu Upgraded xWays!'
    },
    BOMB_JUICER: {
      id: 'BOMB_JUICER',
      name: 'Bomb Juicer Spins',
      spins: 7,
      upgradesCount: 1,
      costMult: 2800,
      badge: 'EXTREME JUICER',
      fixedUpgrades: ['UPGRADED_BOMB'],
      guaranteedEachSpin: 'BOMB',
      desc: '7 sukimai su garantuota Upgraded Bomb kiekviename sukime! Visas stulpelis sprogsta kas sukimą!'
    }
  },

  BOOSTERS: [
    {
      id: 'NONE',
      name: 'Išjungta (Standartinis)',
      costMult: 1,
      desc: 'Įprastas bazinis žaidimas be papildomo mokesčio.'
    },
    {
      id: 'BONUS_BOOSTER',
      name: 'Bonus Booster',
      costMult: 3,
      desc: '3x statymo – garantuoja 1 BONUS (Scatter) simbolį 2-ame būgne kiekviename sukime.'
    },
    {
      id: 'BONUS_HUNT',
      name: 'Bonus Hunt',
      costMult: 30,
      desc: '30x statymo – garantuoja BONUS simbolį pradiniame kritime ir smarkiai padidina Bonus tikimybę kaskadose.'
    },
    {
      id: 'DAY_8',
      name: 'Day 8 Spins',
      costMult: 10,
      seedMult: 8,
      seedCount: 30,
      desc: '10x statymo – pradeda sukimą su x8 daugikliais visose pozicijose!'
    },
    {
      id: 'DAY_64',
      name: 'Day 64 Spins',
      costMult: 90,
      seedMult: 64,
      seedCount: 30,
      desc: '90x statymo – pradeda sukimą su x64 daugikliais visose pozicijose!'
    },
    {
      id: 'DAY_512',
      name: 'Day 512 Spins',
      costMult: 800,
      seedMult: 512,
      seedCount: 30,
      desc: '800x statymo – pradeda sukimą su x512 daugikliais visose pozicijose!'
    },
    {
      id: 'DAY_2048',
      name: 'Day 2048 Spins',
      costMult: 4000,
      seedMult: 2048,
      seedCount: 30,
      desc: '4,000x statymo – ekstremalus režimas su x2,048 daugikliais visose pozicijose!'
    }
  ]
};
