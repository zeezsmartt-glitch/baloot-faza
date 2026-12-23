'use strict';
/* اختبارات محرك البلوت: قواعد + محاكاة مباريات روبوتات كاملة.
   التشغيل: node test.js — يخرج بكود غير صفري عند أي فشل. */
const B = require('./baloot');

let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; }
  else { failed++; console.error('✗ فشل:', name, extra !== undefined ? JSON.stringify(extra) : ''); }
}
function eq(name, a, b) { check(name, JSON.stringify(a) === JSON.stringify(b), { a, b }); }
const C = id => B.parseCard(id);
const hand = ids => ids.split(' ').map(C);

/* ---------- الورق والقيم ---------- */
const deck = B.createDeck();
check('32 ورقة فريدة', deck.length === 32 && new Set(deck.map(c => c.id)).size === 32);
eq('مجموع بنط الصن 120', deck.reduce((s, c) => s + B.cardValue(c, { type: 'sun' }), 0), 120);
eq('مجموع بنط الحكم 152', deck.reduce((s, c) => s + B.cardValue(c, { type: 'hokm', suit: 'S' }), 0), 152);
check('قوة الحكم J>9>A', B.cardStrength(C('S-J'), { type: 'hokm', suit: 'S' }) >
  B.cardStrength(C('S-9'), { type: 'hokm', suit: 'S' }) &&
  B.cardStrength(C('S-9'), { type: 'hokm', suit: 'S' }) >
  B.cardStrength(C('S-A'), { type: 'hokm', suit: 'S' }));
check('قوة الصن A>10>K', B.cardStrength(C('S-A'), { type: 'sun' }) >
  B.cardStrength(C('S-10'), { type: 'sun' }) &&
  B.cardStrength(C('S-10'), { type: 'sun' }) > B.cardStrength(C('S-K'), { type: 'sun' }));

/* ---------- قانونية اللعب ---------- */
const hokmS = { type: 'hokm', suit: 'S', bidderSeat: 0 };
const sun = { type: 'sun', suit: null, bidderSeat: 0 };
// التزام اللون
eq('التزام اللون', B.legalCards(hand('H-7 S-J D-A'), [{ seat: 1, card: C('H-A') }], hokmS, 2), ['H-7']);
// الشريك كاسب ولا لون: ممنوع القطع
{
  const trick = [{ seat: 0, card: C('H-A') }, { seat: 1, card: C('H-7') }];
  eq('لا قطع والشريك كاسب', B.legalCards(hand('S-J D-7 C-8'), trick, hokmS, 2).sort(), ['C-8', 'D-7']);
  eq('قطع اضطراري إن لا غير حكم', B.legalCards(hand('S-J S-7'), trick, hokmS, 2).sort(), ['S-7', 'S-J']);
}
// الخصم كاسب ولا لون: قطع واجب
{
  const trick = [{ seat: 1, card: C('H-A') }];
  eq('قطع واجب ضد الخصم', B.legalCards(hand('S-7 D-A C-K'), trick, hokmS, 2), ['S-7']);
}
// علو واجب إن أمكن
{
  const trick = [{ seat: 1, card: C('H-A') }, { seat: 2, card: C('S-9') }];
  // مقعد 3 شريكه 1 كاسب؟ لا: الكاسب 2 (خصم 3) — علو فوق 9 يعني J فقط
  eq('علو فوق حكم الخصم', B.legalCards(hand('S-J S-A D-7'), trick, hokmS, 3), ['S-J']);
  eq('أصغر حكم إن لا علو', B.legalCards(hand('S-8 S-7 D-7'), trick, hokmS, 3), ['S-7']);
}
// صن: أي ورقة عند عدم اللون
eq('صن بلا لون: الكل قانوني',
  B.legalCards(hand('S-J D-7'), [{ seat: 1, card: C('H-A') }], sun, 2).sort(), ['D-7', 'S-J']);

/* ---------- المشاريع ---------- */
{
  const d = B.detectProjects(hand('H-7 H-8 H-9 D-A C-K S-Q D-K D-7'), sun);
  check('سرا', d.projects.some(p => p.kind === 'sira' && p.score === 2), d.projects);
  const d2 = B.detectProjects(hand('H-7 H-8 H-9 H-10 D-A C-K S-Q D-7'), sun);
  check('خمسين', d2.projects.some(p => p.kind === 'khamsin' && p.score === 5), d2.projects);
  const d3 = B.detectProjects(hand('H-7 H-8 H-9 H-10 H-J D-A C-K S-Q'), sun);
  check('مية متسلسلة', d3.projects.some(p => p.kind === 'miya' && p.score === 10), d3.projects);
  const d4 = B.detectProjects(hand('S-A H-A D-A C-A H-7 D-8 C-9 S-7'), sun);
  check('مية أربعة آصات', d4.projects.some(p => p.kind === 'miya'), d4.projects);
  const d5 = B.detectProjects(hand('S-J H-J D-J C-J H-7 D-8 C-9 S-7'), sun);
  check('أربعمية صن', d5.projects.some(p => p.kind === 'arbamia' && p.score === 40), d5.projects);
  const d6 = B.detectProjects(hand('S-J H-J D-J C-J H-7 D-8 C-9 S-7'), hokmS);
  check('لا أربعمية في الحكم', !d6.projects.some(p => p.kind === 'arbamia'), d6.projects);
  const d7 = B.detectProjects(hand('S-K S-Q H-7 D-8 C-9 H-10 D-7 C-8'), hokmS);
  check('بلوت K+Q حكم', d7.baloot && d7.baloot.score === 2, d7);
  // تعارض: خمسين ضد سرا → الخمسين فقط؛ تساوي → لفريق المشتري
  const hands = [
    hand('H-7 H-8 H-9 H-10 D-A C-K S-Q D-7'), // مقعد0 خمسين
    hand('D-9 D-10 D-J S-A C-A H-A S-7 C-7'), // مقعد1 سرا
    hand('S-8 H-K D-K C-K S-10 H-Q D-Q C-Q'),
    hand('S-9 H-J D-8 C-8 S-A C-10 H-7 C-9'),
  ];
  const r = B.resolveProjects(hands, { type: 'sun', suit: null, bidderSeat: 1 });
  check('الأعلى فقط يحسب', r.winningTeam === 0 && r.scoreByTeam[1] === 0 && r.scoreByTeam[0] >= 5, r.scoreByTeam);
  const tieHands = [
    hand('H-7 H-8 H-9 D-A C-K S-Q D-K D-7'),
    hand('D-9 D-10 D-J S-A C-A H-K S-7 C-7'),
    hand('S-8 H-K D-K C-8 S-10 H-Q D-Q C-Q'),
    hand('S-9 H-J D-8 C-8 S-A C-10 H-7 C-9'),
  ];
  const rt = B.resolveProjects(tieHands, { type: 'sun', suit: null, bidderSeat: 1 });
  check('تساوي المشاريع للمشتري', rt.winningTeam === 1, rt.winningTeam);
}

/* ---------- حساب الشوط ---------- */
function capturedFrom(idsA, idsB) { return [hand(idsA), hand(idsB)]; }
{
  // صن: المشتري (فريق0) 70 بنطاً تقريباً — نبني من أوراق حقيقية بمجاميع معروفة
  // فريق0: A×4=44 + 10×2=20 + K=4 + Q=3 = 71 + آخر أكلة 10 = 81؛ الباقي للفريق1
  const all = B.createDeck();
  const team0Ids = 'S-A H-A D-A C-A S-10 H-10 S-K S-Q';
  const team0 = hand(team0Ids);
  const team1 = all.filter(c => !team0Ids.split(' ').includes(c.id));
  const r = B.scoreRound(sun, [team0, team1], [5, 3], 0, [0, 0]);
  eq('بنط الأكلات صن', r.trickPoints, [81, 49]);
  eq('تقريب صن مجموع 13', r.points[0] + r.points[1], 13);
  check('نجاح المشتري', !r.buyerFell);
  // سقوط: المشتري 65 بالضبط
  const t0 = hand('S-A H-A D-A C-A S-10 H-10'); // 64... +؟ نضبط بالحساب المباشر أدناه
  const rest = all.filter(c => !t0.some(x => x.id === c.id));
  const r2 = B.scoreRound(sun, [t0, rest], [4, 4], 1, [5, 2]);
  check('سقوط عند ≤ النصف', r2.buyerFell && r2.points[0] === 0 && r2.points[1] === 13 + 2, r2);
  // كبوت صن وحكم
  const rk = B.scoreRound(sun, [all, []], [8, 0], 0, [7, 10]);
  eq('كبوت صن 44 + مشاريع المكبّت فقط', rk.points, [51, 0]);
  const rk2 = B.scoreRound(hokmS, [[], all], [0, 8], 1, [10, 2]);
  eq('كبوت حكم 25 + مشاريع المكبّت فقط', rk2.points, [0, 27]);
  check('كبوت على المشتري سقوط', rk2.buyerFell);
  // تقريب حكم: جبر من 6
  eq('تقريب حكم 86→9', B.convertPoints(86, hokmS), 9);
  eq('تقريب حكم 85→8', B.convertPoints(85, hokmS), 8);
  eq('تقريب صن 65→7', B.convertPoints(65, sun), 7);
  eq('تقريب صن 64→6', B.convertPoints(64, sun), 6);
}

/* ---------- الشراء وإعادة القسمة ---------- */
{
  const rng = B.mulberry32(42);
  const st = B.createMatch({ target: 152, dealer: 3 });
  st._rng = rng;
  B.startRound(st, rng);
  check('توزيع 5 + مكشوفة', st.hands.every(h => h.length === 5) && !!st.faceUp && st.deck.length === 11);
  const wrongSuit = B.SUITS.find(s => s !== st.faceUp.suit);
  check('حكم بلون غير المكشوفة مرفوض لفة أولى',
    !!B.applyBid(st, st.turn, 'hokm', wrongSuit).error);
  // بس الجميع لفتين → إعادة قسمة وانتقال الموزع
  const dealerBefore = st.dealer;
  let redeal = false, guard = 0;
  while (!redeal && guard++ < 20) {
    const r = B.applyBid(st, st.turn, 'pass');
    if (r.redeal) redeal = true;
  }
  check('بس الجميع = إعادة قسمة', redeal);
  eq('انتقال الموزع بعد إعادة القسمة', st.dealer, (dealerBefore + 1) % 4);
  check('يد جديدة 5 أوراق', st.hands.every(h => h.length === 5) && st.phase === 'bidding');
  // شراء حكم صحيح يكمل لثمانية
  const buyer = st.turn;
  const r = B.applyBid(st, buyer, 'hokm', st.faceUp.suit);
  check('شراء حكم لفة أولى', !r.error && st.phase === 'playing');
  check('إكمال لثمانية أوراق', st.hands.every(h => h.length === 8));
  check('المشتري أخذ المكشوفة', st.hands[buyer].length === 8);
  check('أول أكلة من يمين الموزع', st.turn === (st.dealer + 1) % 4);
}

/* ---------- محاكاة مباريات كاملة ---------- */
function playBotRound(st, rng, level) {
  // يعيد نتيجة الشوط؛ يفترض أن st في بداية شوط أو بين شوطين
  let guard = 0, redeals = 0;
  while (guard++ < 500) {
    if (st.phase === 'bidding') {
      const bid = B.botBid(st, st.turn, level, rng);
      const r = B.applyBid(st, st.turn, bid.bid, bid.suit);
      if (r.error) throw new Error('bid error: ' + r.error);
      if (r.redeal) redeals++;
    } else if (st.phase === 'playing') {
      const cardId = B.botPlay(st, st.turn, level, rng);
      const legal = B.legalCards(st.hands[st.turn], st.trick, st.contract, st.turn);
      if (!legal.includes(cardId)) throw new Error('bot illegal play ' + cardId);
      const r = B.applyPlay(st, st.turn, cardId);
      if (r.error) throw new Error('play error: ' + r.error);
    } else break;
  }
  return redeals;
}

const stats = { matches: 0, rounds: 0, kapoot: 0, suqoot: 0, redeals: 0, sun: 0, hokm: 0, projects: 0 };
for (let m = 0; m < 60; m++) {
  const rng = B.mulberry32(1000 + m * 77);
  const st = B.createMatch({ target: 152, dealer: m % 4 });
  st._rng = rng;
  B.startRound(st, rng);
  let guard = 0;
  while (st.phase !== 'matchEnd' && guard++ < 200) {
    stats.redeals += playBotRound(st, rng, m % 3 === 0 ? 'hard' : 'normal');
    const last = st.lastRound;
    stats.rounds++;
    if (last.contract.type === 'sun') stats.sun++; else stats.hokm++;
    if (last.kapoot) stats.kapoot++;
    if (last.buyerFell) stats.suqoot++;
    stats.projects += last.projects.length;
    // تحققات كل شوط
    const total = B.totalTrickPoints(last.contract);
    check('مجموع بنط الشوط = ' + total,
      last.trickPoints[0] + last.trickPoints[1] === total, last.trickPoints);
    if (!last.kapoot && !last.buyerFell) {
      const base = B.roundBasePoints(last.contract);
      eq('مجموع نقاط الشوط = الأساس + المشاريع',
        last.points[0] + last.points[1],
        base + last.projectScore[0] + last.projectScore[1]);
    }
    check('الأيدي فارغة بنهاية الشوط', st.hands.every(h => h.length === 0));
    eq('مجموع الأكلات 8', st.wonTricks[0] + st.wonTricks[1], 8);
    if (st.phase === 'roundEnd') B.nextRound(st, rng);
  }
  check('انتهت المباراة بقهوة', st.phase === 'matchEnd');
  check('الفائز بلغ الهدف وتقدم', st.scores[st.matchWinner] >= 152 &&
    st.scores[st.matchWinner] > st.scores[1 - st.matchWinner], st.scores);
  stats.matches++;
}

/* بحث عن كبوت في أشواط إضافية إن لم يظهر */
let extraRounds = 0;
while (stats.kapoot === 0 && extraRounds < 4000) {
  const rng = B.mulberry32(555000 + extraRounds * 13);
  const st = B.createMatch({ target: 100000, dealer: extraRounds % 4 });
  st._rng = rng;
  B.startRound(st, rng);
  stats.redeals += playBotRound(st, rng, 'hard');
  if (st.lastRound.kapoot) stats.kapoot++;
  if (st.lastRound.buyerFell) stats.suqoot++;
  extraRounds++;
}
check('ظهر كبوت في المحاكاة', stats.kapoot > 0, stats);
check('ظهر سقوط في المحاكاة', stats.suqoot > 0, stats);
check('ظهرت إعادة قسمة أو شراء متنوع', stats.sun > 0 && stats.hokm > 0, stats);

console.log('— ملخص المحاكاة —');
console.log(`مباريات كاملة: ${stats.matches} | أشواط: ${stats.rounds} (+${extraRounds} إضافية)`);
console.log(`صن: ${stats.sun} | حكم: ${stats.hokm} | كبوت: ${stats.kapoot} | سقوط: ${stats.suqoot} | إعادة قسمة: ${stats.redeals} | مشاريع معلنة: ${stats.projects}`);
console.log(`فحوص ناجحة: ${passed} | فاشلة: ${failed}`);
process.exit(failed ? 1 : 0);
