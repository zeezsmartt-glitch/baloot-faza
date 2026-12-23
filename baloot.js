'use strict';
/* محرك بلوت سعودية — قابل للاختبار، بلا اعتماديات.
   المقاعد 0..3، الفريق = seat % 2 (الشريك seat+2). */

const SUITS = ['S', 'H', 'D', 'C'];
const RANKS = ['7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
const RANK_IDX = Object.fromEntries(RANKS.map((r, i) => [r, i]));

// قيم البنط والقوة
const SUN_VALUE = { A: 11, '10': 10, K: 4, Q: 3, J: 2, '9': 0, '8': 0, '7': 0 };
const TRUMP_VALUE = { J: 20, '9': 14, A: 11, '10': 10, K: 4, Q: 3, '8': 0, '7': 0 };
const SUN_STRENGTH = { A: 7, '10': 6, K: 5, Q: 4, J: 3, '9': 2, '8': 1, '7': 0 };
const TRUMP_STRENGTH = { J: 7, '9': 6, A: 5, '10': 4, K: 3, Q: 2, '8': 1, '7': 0 };

const PROJECT_DEFS = {
  sira:    { name: 'سرا',    points: 20,  score: 2 },
  khamsin: { name: 'خمسين',  points: 50,  score: 5 },
  miya:    { name: 'مية',    points: 100, score: 10 },
  arbamia: { name: 'أربعمية', points: 400, score: 40 },
  baloot:  { name: 'بلوت',   points: 20,  score: 2 },
};

function cardId(suit, rank) { return suit + '-' + rank; }
function parseCard(id) {
  const [suit, rank] = String(id).split('-');
  if (!SUITS.includes(suit) || !RANKS.includes(rank)) return null;
  return { id, suit, rank };
}
function makeCard(suit, rank) { return { id: cardId(suit, rank), suit, rank }; }

function createDeck() {
  const deck = [];
  for (const s of SUITS) for (const r of RANKS) deck.push(makeCard(s, r));
  return deck;
}
function shuffle(deck, rng = Math.random) {
  const d = deck.slice();
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}
// RNG حتمي للاختبارات
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isTrump(card, contract) {
  return contract && contract.type === 'hokm' && card.suit === contract.suit;
}
function cardValue(card, contract) {
  return isTrump(card, contract) ? TRUMP_VALUE[card.rank] : SUN_VALUE[card.rank];
}
function cardStrength(card, contract) {
  return isTrump(card, contract) ? TRUMP_STRENGTH[card.rank] : SUN_STRENGTH[card.rank];
}
function totalTrickPoints(contract) { return contract.type === 'sun' ? 130 : 162; }
function roundBasePoints(contract) { return contract.type === 'sun' ? 13 : 16; }

/* ---------- المشاريع ---------- */
// كل المشاريع المرشحة في يد (بدون بلوت — يُحسب منفصلاً)
function projectCandidates(hand, contract) {
  const cands = [];
  // متسلسلات بنفس اللون
  for (const suit of SUITS) {
    const idxs = hand.filter(c => c.suit === suit).map(c => RANK_IDX[c.rank]).sort((a, b) => a - b);
    let run = [];
    const flush = () => {
      if (run.length >= 3) {
        // كل المتسلسلات الفرعية بطول 3..5 (الأطول أفضل لكن قد يتداخل مع أربعة)
        for (let len = 3; len <= Math.min(run.length, 5); len++) {
          for (let s = 0; s + len <= run.length; s++) {
            const cards = run.slice(s, s + len).map(i => cardId(suit, RANKS[i]));
            const kind = len === 3 ? 'sira' : len === 4 ? 'khamsin' : 'miya';
            cands.push({ kind, cards, points: PROJECT_DEFS[kind].points, score: PROJECT_DEFS[kind].score });
          }
        }
      }
      run = [];
    };
    for (const i of idxs) {
      if (run.length && i === run[run.length - 1] + 1) run.push(i);
      else { flush(); run = [i]; }
    }
    flush();
  }
  // أربعة من نفس الرتبة
  for (const rank of RANKS) {
    const cards = hand.filter(c => c.rank === rank);
    if (cards.length !== 4) continue;
    if (rank === 'J' && contract.type === 'sun') {
      cands.push({ kind: 'arbamia', cards: cards.map(c => c.id), points: 400, score: 40 });
    } else if (['A', '10', 'K', 'Q'].includes(rank)) {
      cands.push({ kind: 'miya', cards: cards.map(c => c.id), points: 100, score: 10 });
    }
  }
  return cands;
}

// أفضل تركيبة مشاريع غير متداخلة في يد واحدة (+ بلوت منفصل)
function detectProjects(hand, contract, rules) {
  const enabled = k => !rules || !rules.projects || rules.projects[k] !== false;
  const cands = projectCandidates(hand, contract).filter(c=>enabled(c.kind));
  let best = { list: [], points: 0, score: 0 };
  const n = cands.length;
  // بحث شامل (المرشحات قليلة عادة) مع تقليم
  function search(i, used, list, points, score) {
    if (points > best.points || (points === best.points && score > best.score)) {
      best = { list: list.slice(), points, score };
    }
    if (i >= n) return;
    // حد أعلى تقريبي للتقليم
    search(i + 1, used, list, points, score);
    const c = cands[i];
    if (c.cards.every(id => !used.has(id))) {
      c.cards.forEach(id => used.add(id));
      list.push(c);
      search(i + 1, used, list, points + c.points, score + c.score);
      list.pop();
      c.cards.forEach(id => used.delete(id));
    }
  }
  search(0, new Set(), [], 0, 0);

  const projects = best.list.map(c => ({
    kind: c.kind, name: PROJECT_DEFS[c.kind].name,
    points: c.points, score: c.score, cards: c.cards,
  }));
  // بلوت: K+Q من لون الحكم
  let baloot = null;
  if (contract.type === 'hokm' && enabled('baloot')) {
    const ids = hand.map(c => c.id);
    if (ids.includes(cardId(contract.suit, 'K')) && ids.includes(cardId(contract.suit, 'Q'))) {
      baloot = {
        kind: 'baloot', name: 'بلوت', points: 20, score: 2,
        cards: [cardId(contract.suit, 'K'), cardId(contract.suit, 'Q')],
      };
    }
  }
  return { projects, baloot, topPoints: projects.length ? Math.max(...projects.map(p => p.points)) : 0 };
}

/* حسم تعارض المشاريع بين الفريقين:
   الأعلى فقط يحسب مشاريعه، والتساوي لفريق المشتري. البلوت يحسب دائماً لصاحبه. */
function resolveProjects(hands, contract, rules) {
  const perSeat = hands.map(h => detectProjects(h, contract, rules));
  const teamTop = [0, 0];
  perSeat.forEach((d, seat) => { teamTop[seat % 2] = Math.max(teamTop[seat % 2], d.topPoints); });
  const buyerTeam = contract.bidderSeat % 2;
  let winningTeam = null;
  if (teamTop[0] > 0 || teamTop[1] > 0) {
    if (teamTop[0] === teamTop[1]) winningTeam = buyerTeam;
    else winningTeam = teamTop[0] > teamTop[1] ? 0 : 1;
  }
  const scoreByTeam = [0, 0];
  const counted = perSeat.map((d, seat) => {
    const list = [];
    if (winningTeam === seat % 2) list.push(...d.projects);
    if (d.baloot) list.push(d.baloot);
    list.forEach(p => { scoreByTeam[seat % 2] += p.score; });
    return list;
  });
  return { perSeat, counted, winningTeam, teamTop, scoreByTeam };
}

/* ---------- قوانين اللعب ---------- */
function trickWinner(trick, contract) {
  // trick: [{seat, card}] — يعيد {seat, card} الفائز الحالي
  if (!trick.length) return null;
  const leadSuit = trick[0].card.suit;
  let best = trick[0];
  for (const play of trick.slice(1)) {
    const c = play.card, b = best.card;
    const cT = isTrump(c, contract), bT = isTrump(b, contract);
    if (cT && !bT) best = play;
    else if (cT && bT && cardStrength(c, contract) > cardStrength(b, contract)) best = play;
    else if (!cT && !bT && c.suit === leadSuit && b.suit === leadSuit &&
             cardStrength(c, contract) > cardStrength(b, contract)) best = play;
  }
  return best;
}

function legalCards(hand, trick, contract, seat) {
  if (!trick.length) return hand.map(c => c.id);
  const leadSuit = trick[0].card.suit;
  const follow = hand.filter(c => c.suit === leadSuit);
  if (follow.length) return follow.map(c => c.id);
  // لا لون عنده
  if (contract.type === 'sun') return hand.map(c => c.id);
  const trumps = hand.filter(c => isTrump(c, contract));
  const nonTrumps = hand.filter(c => !isTrump(c, contract));
  const winner = trickWinner(trick, contract);
  const partnerWinning = winner && winner.seat % 2 === seat % 2;
  if (partnerWinning) {
    // لا قطع إن الشريك كاسب إلا إن لا غير حكم
    return (nonTrumps.length ? nonTrumps : trumps).map(c => c.id);
  }
  // الخصم كاسب: قطع واجب، علو إن أمكن وإلا أصغر حكم
  if (!trumps.length) return hand.map(c => c.id);
  const winnerIsTrump = isTrump(winner.card, contract);
  if (winnerIsTrump) {
    const higher = trumps.filter(c => cardStrength(c, contract) > cardStrength(winner.card, contract));
    if (higher.length) return higher.map(c => c.id);
    const smallest = trumps.slice().sort((a, b) => cardStrength(a, contract) - cardStrength(b, contract))[0];
    return [smallest.id];
  }
  return trumps.map(c => c.id);
}

/* ---------- حساب نقاط الشوط ---------- */
function convertPoints(trickPts, contract) {
  // تقريب سعودي: صن جبر من 5، حكم جبر من 6
  const threshold = contract.type === 'sun' ? 5 : 6;
  const whole = Math.floor(trickPts / 10);
  return whole + (trickPts % 10 >= threshold ? 1 : 0);
}

/* captured: [بطاقات الفريق0, بطاقات الفريق1]، wonTricks [n,n]،
   projectScore: [نقاط مشاريع محسوبة لكل فريق] (شاملة البلوت) */
function scoreRound(contract, captured, wonTricks, lastTrickTeam, projectScore, rules) {
  const pts = [0, 1].map(t =>
    captured[t].reduce((s, c) => s + cardValue(c, contract), 0) + (lastTrickTeam === t ? 10 : 0));
  const total = totalTrickPoints(contract);
  const buyerTeam = contract.bidderSeat % 2;
  const other = 1 - buyerTeam;
  const base = roundBasePoints(contract);
  const result = {
    trickPoints: pts, total, kapoot: false, kapootTeam: null,
    buyerFell: false, points: [0, 0], note: '',
  };
  // كبوت
  const kapootTeam = wonTricks[0] === 8 ? 0 : wonTricks[1] === 8 ? 1 : null;
  if (kapootTeam !== null) {
    result.kapoot = true;
    result.kapootTeam = kapootTeam;
    result.buyerFell = kapootTeam !== buyerTeam;
    result.points[kapootTeam] = (contract.type === 'sun' ? ((rules&&rules.kapootSunPoints)||44) : ((rules&&rules.kapootHokmPoints)||25)) + projectScore[kapootTeam];
    result.note = 'كبوت';
    return result;
  }
  // سقوط المشتري: بنط أكله ≤ النصف
  if (pts[buyerTeam] * 2 <= total) {
    result.buyerFell = true;
    result.points[other] = base + projectScore[other];
    result.note = 'سقوط المشتري';
    return result;
  }
  let a = convertPoints(pts[0], contract);
  let b = convertPoints(pts[1], contract);
  // ضبط المجموع على الأساس (13/16): الزيادة تُخصم من غير المشتري عند التساوي،
  // وإلا ممن كسره أصغر؛ والنقص يُضاف للمشتري إن كان كسره الأقرب للجبر.
  if (a + b > base) {
    const excess = a + b - base;
    const rem = [pts[0] % 10, pts[1] % 10];
    let deductTeam;
    if (rem[0] === rem[1]) deductTeam = other;
    else deductTeam = rem[0] < rem[1] ? 0 : 1;
    if (deductTeam === 0) a -= excess; else b -= excess;
  } else if (a + b < base) {
    const missing = base - a - b;
    const rem = [pts[0] % 10, pts[1] % 10];
    let addTeam;
    if (rem[0] === rem[1]) addTeam = buyerTeam;
    else addTeam = rem[0] > rem[1] ? 0 : 1;
    if (addTeam === 0) a += missing; else b += missing;
  }
  result.points = [a + projectScore[0], b + projectScore[1]];
  result.note = 'نجاح المشتري';
  return result;
}

/* ---------- حالة المباراة ---------- */
let eventSeq = 1;
function makeEvent(type, seat) { return { id: eventSeq++, type, seat: seat ?? null }; }

function createMatch(opts = {}) {
  return {
    target: opts.target || 152,
    rules: opts.rules || null,
    scores: [0, 0],
    dealer: opts.dealer ?? 3,
    round: 0,
    phase: 'idle', // bidding | playing | roundEnd | matchEnd
    hands: [[], [], [], []],
    deck: [],
    faceUp: null,
    turn: null,
    bidRound: 1,
    bids: [],
    passesInRound: 0,
    contract: null,
    trick: [],
    lastTrick: null,
    wonTricks: [0, 0],
    captured: [[], []],
    playedCards: [],
    projects: null,          // نتيجة resolveProjects
    projectsAnnounced: [],   // [{seat, kind, name, points}]
    announcedSeats: {},      // seat -> true بعد إعلان مشاريعه
    balootPlayed: {},        // seat -> عدد ورقتي البلوت الملعوبة
    roundHistory: [],
    roundWinner: null,
    matchWinner: null,
    lastRound: null,
    events: [],
  };
}

function sortHand(hand, contract) {
  const suitOrder = { S: 0, H: 1, D: 2, C: 3 };
  return hand.slice().sort((a, b) =>
    suitOrder[a.suit] - suitOrder[b.suit] ||
    cardStrength(b, contract || { type: 'sun' }) - cardStrength(a, contract || { type: 'sun' }));
}

function startRound(state, rng = Math.random) {
  state.round++;
  state.phase = 'bidding';
  state.contract = null;
  state.bids = [];
  state.bidRound = 1;
  state.passesInRound = 0;
  state.trick = [];
  state.lastTrick = null;
  state.wonTricks = [0, 0];
  state.captured = [[], []];
  state.playedCards = [];
  state.projects = null;
  state.projectsAnnounced = [];
  state.announcedSeats = {};
  state.balootPlayed = {};
  state.roundWinner = null;
  const deck = shuffle(createDeck(), rng);
  state.hands = [[], [], [], []];
  // توزيع 5 لكل لاعب بدءاً ممن بعد الموزع
  for (let i = 0; i < 20; i++) {
    const seat = (state.dealer + 1 + (i % 4)) % 4;
    state.hands[seat].push(deck[i]);
  }
  state.faceUp = deck[20];
  state.deck = deck.slice(21); // 11 ورقة
  state.hands = state.hands.map(h => sortHand(h, null));
  state.turn = (state.dealer + 1) % 4;
  state.events.push(makeEvent('deal', state.dealer));
  return state;
}

function validBids(state, seat) {
  if (state.phase !== 'bidding' || state.turn !== seat) return [];
  const opts = [{ bid: 'pass' }, { bid: 'sun' }];
  if (state.bidRound === 1) opts.push({ bid: 'hokm', suit: state.faceUp.suit });
  else for (const s of SUITS) if (s !== state.faceUp.suit) opts.push({ bid: 'hokm', suit: s });
  return opts;
}

function applyBid(state, seat, bid, suit) {
  if (state.phase !== 'bidding') return { error: 'ليست مرحلة شراء' };
  if (state.turn !== seat) return { error: 'ليس دورك' };
  const valid = validBids(state, seat);
  if (!valid.some(v => v.bid === bid && (bid !== 'hokm' || v.suit === suit))) {
    return { error: 'شراء غير صالح' };
  }
  state.bids.push({ seat, bid, suit: bid === 'hokm' ? suit : null });
  if (bid !== 'pass') {
    state.contract = { type: bid, suit: bid === 'hokm' ? suit : null, bidderSeat: seat };
    state.events.push(makeEvent(bid, seat));
    finishDeal(state);
    return { ok: true, contract: state.contract };
  }
  state.events.push(makeEvent('pass', seat));
  state.passesInRound++;
  if (state.passesInRound >= 4) {
    if (state.bidRound === 1) {
      state.bidRound = 2;
      state.passesInRound = 0;
      state.turn = (state.dealer + 1) % 4;
      return { ok: true, secondRound: true };
    }
    // بس الجميع: إعادة قسمة وانتقال الموزع
    state.dealer = (state.dealer + 1) % 4;
    state.events.push(makeEvent('redeal', state.dealer));
    startRound(state, state._rng || Math.random);
    return { ok: true, redeal: true };
  }
  state.turn = (seat + 1) % 4;
  return { ok: true };
}

function finishDeal(state) {
  const bidder = state.contract.bidderSeat;
  state.hands[bidder].push(state.faceUp);
  const rest = state.deck.slice();
  // إكمال لثمانية: المشتري يحتاج ورقتين والباقون ثلاثاً
  let idx = 0;
  for (let k = 0; k < 4; k++) {
    const seat = (state.dealer + 1 + k) % 4;
    const need = 8 - state.hands[seat].length;
    for (let i = 0; i < need; i++) state.hands[seat].push(rest[idx++]);
  }
  state.deck = [];
  state.hands = state.hands.map(h => sortHand(h, state.contract));
  state.projects = resolveProjects(state.hands, state.contract, state.rules);
  state.phase = 'playing';
  state.turn = (state.dealer + 1) % 4; // أول أكلة من يمين الموزع
}

function applyPlay(state, seat, cardIdToPlay) {
  if (state.phase !== 'playing') return { error: 'ليست مرحلة لعب' };
  if (state.turn !== seat) return { error: 'ليس دورك' };
  const hand = state.hands[seat];
  const card = hand.find(c => c.id === cardIdToPlay);
  if (!card) return { error: 'الورقة ليست في يدك' };
  const legal = legalCards(hand, state.trick, state.contract, seat);
  if (!legal.includes(cardIdToPlay)) return { error: 'لعب غير قانوني' };

  state.hands[seat] = hand.filter(c => c.id !== cardIdToPlay);
  state.trick.push({ seat, card });
  state.playedCards.push(card);
  state.events.push(makeEvent('play', seat));

  // إعلان المشاريع عند أول أكلة يلعب فيها صاحبها
  if (!state.announcedSeats[seat] && state.projects) {
    state.announcedSeats[seat] = true;
    for (const p of state.projects.counted[seat]) {
      if (p.kind === 'baloot') continue; // البلوت عند ثاني ورقتيه
      state.projectsAnnounced.push({ seat, kind: p.kind, name: p.name, points: p.points });
      state.events.push(makeEvent(p.kind, seat));
    }
  }
  // بلوت عند لعب ثاني ورقتيه
  if (state.projects) {
    const baloot = state.projects.counted[seat].find(p => p.kind === 'baloot');
    if (baloot && baloot.cards.includes(cardIdToPlay)) {
      state.balootPlayed[seat] = (state.balootPlayed[seat] || 0) + 1;
      if (state.balootPlayed[seat] === 2) {
        state.projectsAnnounced.push({ seat, kind: 'baloot', name: 'بلوت', points: 20 });
        state.events.push(makeEvent('baloot', seat));
      }
    }
  }

  if (state.trick.length < 4) {
    state.turn = (seat + 1) % 4;
    return { ok: true };
  }
  // اكتملت الأكلة
  const winner = trickWinner(state.trick, state.contract);
  const team = winner.seat % 2;
  state.wonTricks[team]++;
  state.captured[team].push(...state.trick.map(p => p.card));
  state.lastTrick = { plays: state.trick.map(p => ({ seat: p.seat, card: p.card })), winnerSeat: winner.seat };
  state.events.push(makeEvent('collect', winner.seat));
  const isLastTrick = state.hands.every(h => h.length === 0);
  state.trick = [];
  if (!isLastTrick) {
    state.turn = winner.seat;
    return { ok: true, trickWinner: winner.seat };
  }
  // نهاية الشوط
  const scored = scoreRound(state.contract, state.captured, state.wonTricks, team,
    state.projects ? state.projects.scoreByTeam : [0, 0], state.rules);
  state.scores[0] += scored.points[0];
  state.scores[1] += scored.points[1];
  state.roundWinner = scored.points[0] === scored.points[1] ? null
    : (scored.points[0] > scored.points[1] ? 0 : 1);
  const historyEntry = {
    round: state.round,
    contract: { ...state.contract },
    points: scored.points.slice(),
    trickPoints: scored.trickPoints.slice(),
    projects: state.projectsAnnounced.map(p => ({ ...p })),
    projectScore: state.projects ? state.projects.scoreByTeam.slice() : [0, 0],
    kapoot: scored.kapoot, buyerFell: scored.buyerFell,
    note: scored.note,
    scoresAfter: state.scores.slice(),
  };
  state.roundHistory.push(historyEntry);
  state.lastRound = historyEntry;
  if (scored.kapoot) state.events.push(makeEvent('kapoot', scored.kapootTeam));
  if (scored.buyerFell && !scored.kapoot) state.events.push(makeEvent('suqoot', state.contract.bidderSeat));
  state.turn = null;
  // قهوة: بلوغ الهدف مع عدم التعادل (التمديد عند التعادل)
  const [a, b] = state.scores;
  if ((a >= state.target || b >= state.target) && a !== b) {
    state.phase = 'matchEnd';
    state.matchWinner = a > b ? 0 : 1;
    state.events.push(makeEvent('qahwa', state.matchWinner));
  } else {
    state.phase = 'roundEnd';
  }
  return { ok: true, roundEnd: true, scored };
}

function nextRound(state, rng = Math.random) {
  if (state.phase !== 'roundEnd') return { error: 'الشوط لم ينته' };
  state.dealer = (state.dealer + 1) % 4;
  startRound(state, rng);
  return { ok: true };
}

/* ---------- الروبوتات ---------- */
function evaluateBidHand(hand, faceUp, contractType, suit) {
  // تقدير قوة اليد (5 أوراق + المكشوفة إن اشترى) لعقد مفترض
  const contract = { type: contractType, suit, bidderSeat: 0 };
  const cards = hand.concat([faceUp]);
  let score = 0;
  for (const c of cards) {
    const v = cardValue(c, contract);
    score += v * 0.55;
    if (isTrump(c, contract)) {
      score += 4;
      if (c.rank === 'J') score += 16;
      if (c.rank === '9') score += 10;
    } else {
      if (c.rank === 'A') score += 7;
      if (c.rank === '10') score += 3.5;
    }
  }
  // طول لون جانبي قوي / قصر لون (للقطع)
  const bySuit = {};
  cards.forEach(c => { bySuit[c.suit] = (bySuit[c.suit] || 0) + 1; });
  if (contractType === 'hokm') {
    const trumpCount = bySuit[suit] || 0;
    score += Math.max(0, trumpCount - 2) * 5;
    const voids = SUITS.filter(s => s !== suit && !bySuit[s]).length;
    score += voids * 4;
  } else {
    const aces = cards.filter(c => c.rank === 'A').length;
    score += aces * 3;
    const tens = cards.filter(c => c.rank === '10').length;
    score += tens * 1.5;
  }
  // مشاريع محتملة
  const proj = detectProjects(cards, contract);
  score += proj.projects.reduce((s, p) => s + p.score, 0) * 1.2;
  return score;
}

function botBid(state, seat, level = 'normal', rng = Math.random) {
  const hand = state.hands[seat];
  const faceUp = state.faceUp;
  const threshold = level === 'easy' ? 62 : level === 'hard' ? 46 : 52;
  const jitter = level === 'easy' ? (rng() - 0.5) * 30 : (rng() - 0.5) * 8;
  let best = { bid: 'pass', score: threshold + jitter };
  const sunScore = evaluateBidHand(hand, faceUp, 'sun', null) + 7;
  if (sunScore > best.score) best = { bid: 'sun', score: sunScore };
  const suits = state.bidRound === 1 ? [faceUp.suit] : SUITS.filter(s => s !== faceUp.suit);
  for (const suit of suits) {
    // في اللفة الثانية لا يأخذ لون المكشوفة حكماً لكنه يأخذ الورقة نفسها
    const s = evaluateBidHand(hand, faceUp, 'hokm', suit) + 3; // الحكم أسهل قليلاً
    if (s > best.score) best = { bid: 'hokm', suit, score: s };
  }
  return best.bid === 'pass' ? { bid: 'pass' } : { bid: best.bid, suit: best.suit || null };
}

function botPlay(state, seat, level = 'normal', rng = Math.random) {
  const hand = state.hands[seat];
  const contract = state.contract;
  const legalIds = legalCards(hand, state.trick, contract, seat);
  const legal = hand.filter(c => legalIds.includes(c.id));
  if (legal.length === 1) return legal[0].id;
  if (level === 'easy' && rng() < 0.55) {
    return legal[Math.floor(rng() * legal.length)].id;
  }
  const trick = state.trick;
  const trickPoints = trick.reduce((s, p) => s + cardValue(p.card, contract), 0);
  const isLast = trick.length === 3;
  const winner = trick.length ? trickWinner(trick, contract) : null;
  const partnerWinning = winner && winner.seat % 2 === seat % 2;
  const playedIds = new Set(state.playedCards.map(c => c.id));

  function scoreCard(card) {
    const v = cardValue(card, contract);
    const str = cardStrength(card, contract);
    const trump = isTrump(card, contract);
    let s = 0;
    if (!trick.length) {
      // قيادة: آص جانبي، أو حكم قوي إن العقد لنا، وتجنب قيادة 10 بلا حماية
      if (!trump && card.rank === 'A') s += 60;
      else if (trump && (card.rank === 'J' || card.rank === '9')) {
        s += contract.bidderSeat % 2 === seat % 2 ? 55 : 25;
      } else if (!trump && card.rank === '10') {
        const hasAce = hand.some(c => c.suit === card.suit && c.rank === 'A');
        const acePlayed = playedIds.has(cardId(card.suit, 'A'));
        s += hasAce || acePlayed ? 45 : 5;
      } else if (trump) s += 8 + str;
      else s += 20 - v; // قيادة صغيرة آمنة
      // لا تقُد من لون شريكك المحتمل... تبسيط: فضّل الألوان الطويلة
      s += hand.filter(c => c.suit === card.suit).length * 2;
      return s;
    }
    const wouldWin = (() => {
      const sim = trick.concat([{ seat, card }]);
      return trickWinner(sim, contract).seat === seat;
    })();
    if (partnerWinning) {
      // مرّر نقاطاً للشريك إن كان كاسباً بأمان (أخير، أو قطع، أو آص اللون)
      const partnerCard = winner.card;
      const secure = isLast || isTrump(partnerCard, contract) ||
        (partnerCard.rank === 'A' && partnerCard.suit === trick[0].card.suit);
      if (secure) s += v * 3 - str;         // أعطِ النقاط
      else s += (11 - v) * 2 - str;          // احتفظ بالنقاط
      if (trump) s -= 40;                    // لا تهدر الحكم
      return s;
    }
    // الخصم كاسب
    if (wouldWin) {
      const gain = trickPoints + v;
      const cheapness = (trump ? 14 : 0) + str * 2 + v;
      if (isLast) s += 50 + gain * 2 - cheapness;
      else if (gain >= 14) s += 35 + gain - cheapness;
      else s += 10 - cheapness * 0.6;        // لا تهدر ورقة كبيرة على أكلة فارغة
      // آص يكسب أكلة فيها نقاط: جيد
      if (!trump && card.rank === 'A') s += trickPoints;
    } else {
      // تخلّص من الأقل قيمة مع الاحتفاظ بالحكم والنقاط
      s += 30 - v * 3 - str * 1.5;
      if (trump) s -= 35;
      if (card.rank === '10' || card.rank === 'A') s -= 25;
    }
    return s;
  }

  let bestCard = legal[0], bestScore = -Infinity;
  for (const card of legal) {
    const s = scoreCard(card) + (level === 'hard' ? 0 : rng() * 4);
    if (s > bestScore) { bestScore = s; bestCard = card; }
  }
  return bestCard.id;
}

module.exports = {
  SUITS, RANKS, PROJECT_DEFS,
  createDeck, shuffle, mulberry32, parseCard, makeCard, cardId,
  isTrump, cardValue, cardStrength, totalTrickPoints, roundBasePoints,
  detectProjects, resolveProjects, trickWinner, legalCards,
  convertPoints, scoreRound,
  createMatch, startRound, validBids, applyBid, applyPlay, nextRound,
  evaluateBidHand, botBid, botPlay, sortHand,
};
