'use strict';
/* بلوت فزاع — خادم Node بلا اعتماديات.
   متغيرات البيئة: PORT, DATA_FILE, ADMIN_PASSWORD */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const B = require('./baloot');

const PORT = parseInt(process.env.PORT || '3000', 10);
const DATA_FILE = process.env.DATA_FILE || './data/db.json';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const PUBLIC_DIR = path.join(__dirname, 'public');
const BOT_NAMES = ['فزاع', 'نمر', 'صقر', 'ذيب', 'عنتر', 'سالم', 'راكان', 'ماجد', 'فيصل', 'تركي', 'بدر', 'سيف'];

/* ================= الإعدادات الافتراضية ================= */
function defaultTexts() {
  return {
    siteTitle: 'بلوت فزاع',
    siteSubtitle: 'العب البلوت السعودية مع أصدقائك أو ضد الروبوتات',
    footer: 'جميع الحقوق محفوظة لـ زاهر الفيفي',
    playInstant: 'العب الآن',
    playInstantDesc: 'مباراة فورية ضد الروبوتات',
    playFriend: 'العب مع صديق',
    playFriendDesc: 'أنشئ غرفة وشارك الرمز مع أصدقائك',
    joinRoom: 'انضم برمز',
    joinRoomDesc: 'أدخل رمز الغرفة للانضمام',
    privateRooms: 'الغرف الخاصة',
    privateRoomsDesc: 'غرفة باسمك تحجزها بالكوينز',
    createPrivate: 'حجز غرفة خاصة',
    yourName: 'اسمك في اللعبة',
    namePlaceholder: 'اكتب اسمك هنا',
    startGame: 'ابدأ اللعب',
    waitingPlayers: 'بانتظار اللاعبين…',
    shareCode: 'شارك هذا الرمز مع أصدقائك',
    copyCode: 'نسخ الرمز',
    copied: 'تم النسخ!',
    coins: 'كوينز',
    vip: 'VIP',
    vipTitle: 'عضوية VIP',
    vipDesc: 'غيّر لون الطاولة وصورة الوسط ولون اسمك',
    vipRedeem: 'تفعيل رمز VIP',
    vipCodePlaceholder: 'أدخل رمز التفعيل',
    customize: 'تخصيصي',
    tableColor: 'لون الطاولة',
    centerImage: 'صورة وسط الطاولة',
    centerOpacity: 'شفافية الصورة',
    centerSize: 'حجم الصورة',
    uploadImage: 'ارفع صورتك',
    usernameColor: 'لون الاسم',
    usernameGradient: 'تدرّج الاسم',
    usernameGlow: 'توهّج الاسم',
    save: 'حفظ',
    cancel: 'إلغاء',
    close: 'إغلاق',
    leave: 'مغادرة',
    rematch: 'إعادة المباراة',
    kick: 'طرد',
    lockRoom: 'قفل الغرفة',
    unlockRoom: 'فتح الغرفة',
    renewRoom: 'تجديد الحجز',
    closeRoom: 'إغلاق الغرفة',
    locked: 'مقفلة',
    expiresIn: 'تنتهي خلال',
    owner: 'المالك',
    host: 'المضيف',
    bot: 'روبوت',
    you: 'أنت',
    partner: 'شريكك',
    yourTurn: 'دورك!',
    waitingTurn: 'بانتظار الدور…',
    biddingTitle: 'الشراء',
    bidSun: 'صن',
    bidHokm: 'حكم',
    bidPass: 'بس',
    faceUpCard: 'الورقة المكشوفة',
    firstBidRound: 'اللفة الأولى',
    secondBidRound: 'اللفة الثانية',
    redeal: 'بس الجميع — إعادة قسمة',
    contractSun: 'صن',
    contractHokm: 'حكم',
    buyer: 'المشتري',
    scores: 'النقاط',
    us: 'لنا',
    them: 'لهم',
    round: 'الشوط',
    roundEnd: 'انتهى الشوط',
    matchEnd: 'انتهت المباراة',
    qahwa: 'قهوة!',
    youWin: 'فزت! 🏆',
    youLose: 'خسرت — حظ أوفر',
    kapoot: 'كبوت!',
    buyerFell: 'سقط المشتري',
    projects: 'المشاريع',
    lastTrick: 'آخر أكلة',
    history: 'سجل مبارياتي',
    stats: 'إحصائياتي',
    wins: 'فوز',
    losses: 'خسارة',
    games: 'مباراة',
    kapoots: 'كبوت',
    maintenanceTitle: 'الصيانة',
    maintenanceDefault: 'الموقع تحت الصيانة حالياً، نعود قريباً بإذن الله',
    notEnoughCoins: 'كوينزك لا تكفي',
    errorGeneric: 'حدث خطأ، حاول مرة أخرى',
    roomNotFound: 'الغرفة غير موجودة أو انتهت',
    roomLocked: 'الغرفة مقفلة من مالكها',
    roomFull: 'الغرفة ممتلئة',
    banned: 'تم حظر حسابك من اللعب',
    heroBadge: 'بلوت سعودية أصلية',
    featuresTitle: 'ليش بلوت فزاع؟',
    feature1Title: 'قوانين سعودية كاملة',
    feature1Desc: 'شراء بلفتين، مشاريع، بلوت، كبوت وقهوة حتى 152',
    feature2Title: 'العب مع أصدقائك',
    feature2Desc: 'غرف برمز من 6 خانات وغرف خاصة باسمك',
    feature3Title: 'كوينز وVIP',
    feature3Desc: 'اجمع الكوينز وخصّص طاولتك واسمك كالمميزين',
    howToTitle: 'كيف تلعب؟',
    howTo1: 'اكتب اسمك واختر نمط اللعب',
    howTo2: 'اشترِ صن أو حكم أو قل بس',
    howTo3: 'التزم باللون واجمع النقاط والمشاريع',
    howTo4: 'أول فريق يصل للهدف يفوز بالقهوة',
    leaderboardTitle: 'أبطال فزاع',
    emptyPrivateRooms: 'لا توجد غرف خاصة حالياً — احجز غرفتك!',
    joinPrivateHint: 'الانضمام للغرف الخاصة برمز الدعوة فقط',
  };
}
function defaultSettings() {
  return {
    maintenance: false,
    maintenanceMessage: '',
    vipEnabled: true,
    coinsEnabled: true,
    startingCoins: 500,
    privateRoomCost: 300,
    privateRoomHours: 24,
    qahwaReward: 100,
    roundReward: 10,
    kapootReward: 50,
    botRewardFactor: 0.5,
    turnTimerEnabled: true,
    turnTimerSeconds: 30,
    targetScore: 152,
    botLevel: 'normal', // easy | normal | hard
    soundsEnabled: true,
    maxPrivateRoomsPerPlayer: 3,
    projectsEnabled: true,
    projectSira: true,
    projectKhamsin: true,
    projectMiya: true,
    projectArbamia: true,
    projectBaloot: true,
    kapootSunPoints: 44,
    kapootHokmPoints: 25,
    friendRoomsEnabled: true,
    instantEnabled: true,
  };
}
function defaultSounds() {
  return {
    enabled: true,
    phrases: {
      sun: 'صن!',
      hokm: 'حكم!',
      pass: 'بس',
      sira: 'سرا!',
      khamsin: 'خمسين!',
      miya: 'مية!',
      arbamia: 'أربعمية!',
      baloot: 'بلوت!',
      qahwa: 'قهوة! ☕',
      kapoot: 'كبوت!! 🔥',
      suqoot: 'سقط المشتري!',
      deal: 'توزيع الأوراق',
      redeal: 'بس الجميع — إعادة قسمة',
      play: 'رمي ورقة',
      collect: 'جمع الأكلة',
      coins: 'كوينز جديدة! 🪙',
    },
  };
}
function defaultTheme() {
  return {
    primary: '#0b6e4f',
    primaryDark: '#06402d',
    accent: '#d4af37',
    background: '#071f16',
    surface: '#0e2e21',
    text: '#ffffff',
    font: 'Almarai',
    fontSize: 16,
    borderRadius: 16,
    centerImage: 'coffee',
    tableColor: 'green',
  };
}
const TABLE_COLORS = [
  { id: 'green', name: 'أخضر كلاسيكي', value: '#0b6e4f' },
  { id: 'emerald', name: 'زمردي', value: '#047857' },
  { id: 'navy', name: 'كحلي ملكي', value: '#1e3a5f' },
  { id: 'burgundy', name: 'عنابي', value: '#6d1f2c' },
  { id: 'purple', name: 'بنفسجي', value: '#4c1d95' },
  { id: 'black', name: 'أسود فخم', value: '#171717' },
  { id: 'brown', name: 'بني خشبي', value: '#5b3a1e' },
  { id: 'teal', name: 'فيروزي', value: '#0f766e' },
  { id: 'gold', name: 'ذهبي', value: '#92700c' },
  { id: 'red', name: 'أحمر ناري', value: '#991b1b' },
];
const USERNAME_COLORS = [
  { id: 'gold', name: 'ذهبي', value: '#f5c542' },
  { id: 'white', name: 'أبيض', value: '#ffffff' },
  { id: 'cyan', name: 'سماوي', value: '#22d3ee' },
  { id: 'pink', name: 'وردي', value: '#f472b6' },
  { id: 'lime', name: 'ليموني', value: '#a3e635' },
  { id: 'orange', name: 'برتقالي', value: '#fb923c' },
  { id: 'violet', name: 'بنفسجي', value: '#a78bfa' },
  { id: 'red', name: 'أحمر', value: '#f87171' },
];
const CENTER_PRESETS = [
  { id: 'none', name: 'بدون صورة', emoji: '', gradient: '' },
  { id: 'falcon', name: 'صقر', emoji: '🦅', gradient: 'radial-gradient(circle,#d4af3733,transparent 70%)' },
  { id: 'coffee', name: 'قهوة عربية', emoji: '☕', gradient: 'radial-gradient(circle,#92400e55,transparent 70%)' },
  { id: 'palm', name: 'نخلة', emoji: '🌴', gradient: 'radial-gradient(circle,#16a34a44,transparent 70%)' },
  { id: 'camel', name: 'جمل', emoji: '🐪', gradient: 'radial-gradient(circle,#d9770644,transparent 70%)' },
  { id: 'crown', name: 'تاج', emoji: '👑', gradient: 'radial-gradient(circle,#f5c54255,transparent 70%)' },
  { id: 'fire', name: 'نار', emoji: '🔥', gradient: 'radial-gradient(circle,#dc262655,transparent 70%)' },
  { id: 'diamond', name: 'ألماس', emoji: '💎', gradient: 'radial-gradient(circle,#22d3ee44,transparent 70%)' },
  { id: 'moon', name: 'هلال', emoji: '🌙', gradient: 'radial-gradient(circle,#eab30844,transparent 70%)' },
  { id: 'sword', name: 'سيف', emoji: '⚔️', gradient: 'radial-gradient(circle,#94a3b855,transparent 70%)' },
  { id: 'tent', name: 'خيمة', emoji: '⛺', gradient: 'radial-gradient(circle,#b4530944,transparent 70%)' },
];
const FONTS = ['Almarai', 'Rubik', 'Cairo', 'Tajawal', 'IBM Plex Sans Arabic'];
function defaultSections() {
  return { hero: true, features: true, howTo: true, privateRooms: true, leaderboard: true, history: true };
}
function defaultCustom() {
  return {
    tableColor: 'green', centerImage: 'none', centerOpacity: 0.85,
    centerSize: 55, usernameColor: 'gold', usernameGradient: false, usernameGlow: false,
  };
}

/* ================= قاعدة البيانات ================= */
function freshDb() {
  return {
    version: 1,
    config: {
      texts: defaultTexts(),
      theme: defaultTheme(),
      settings: defaultSettings(),
      sounds: defaultSounds(),
      sections: defaultSections(),
    },
    players: {},        // id -> player (يحوي token — لا يُرسل أبداً لغير صاحبه/الأدمن بلا توكن)
    rooms: {},          // id -> room
    vipCodes: {},       // code -> {createdAt, usedBy, usedAt}
    coinTransactions: [],
    history: [],
    stats: { totalGames: 0, totalRounds: 0, totalKapoot: 0, createdAt: Date.now() },
    updatedAt: Date.now(),
  };
}
let db = freshDb();
function loadDb() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.config) {
      db = Object.assign(freshDb(), parsed);
      // دمج الافتراضيات للنواقص (تحديثات مستقبلية)
      db.config.texts = Object.assign(defaultTexts(), db.config.texts);
      db.config.theme = Object.assign(defaultTheme(), db.config.theme);
      db.config.settings = Object.assign(defaultSettings(), db.config.settings);
      db.config.sounds = Object.assign(defaultSounds(), db.config.sounds);
      db.config.sounds.phrases = Object.assign(defaultSounds().phrases, db.config.sounds.phrases || {});
      db.config.sections = Object.assign(defaultSections(), db.config.sections);
      // جلسات الأدمن لا تُحفظ؛ الغرف الجارية تُستأنف عبر tick
      for (const room of Object.values(db.rooms)) room.nextBotAt = 0;
    }
  } catch (e) { /* ملف جديد */ }
}
let saveTimer = null;
function saveDb() {
  db.updatedAt = Date.now();
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      fs.mkdirSync(path.dirname(path.resolve(DATA_FILE)), { recursive: true });
      const tmp = DATA_FILE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(db));
      fs.renameSync(tmp, DATA_FILE); // كتابة ذرية
    } catch (e) { console.error('saveDb failed:', e.message); }
  }, 150);
}
function saveDbNow() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  try {
    fs.mkdirSync(path.dirname(path.resolve(DATA_FILE)), { recursive: true });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) { console.error('saveDbNow failed:', e.message); }
}
loadDb();

const S = () => db.config.settings;
const uid = (n = 12) => crypto.randomBytes(n).toString('hex');
function roomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 6 }, () => chars[crypto.randomInt(chars.length)]).join('');
  } while (Object.values(db.rooms).some(r => r.code === code));
  return code;
}
function cleanName(name) {
  if (typeof name !== 'string') return null;
  const n = name.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 20);
  return n.length >= 2 ? n : null;
}

/* ================= اللاعبون والكوينز ================= */
function playerByToken(token) {
  if (!token || typeof token !== 'string') return null;
  return Object.values(db.players).find(p => p.token === token) || null;
}
function publicPlayer(p, withToken) {
  const out = {
    id: p.id, name: p.name, coins: p.coins, vip: !!p.vip, banned: !!p.banned,
    custom: p.custom, stats: p.stats,
  };
  if (withToken) out.token = p.token;
  return out;
}
function addCoins(player, amount, reason) {
  if (!S().coinsEnabled || !amount) return 0;
  player.coins = Math.max(0, player.coins + amount);
  db.coinTransactions.unshift({
    id: uid(6), playerId: player.id, name: player.name,
    amount, balance: player.coins, reason, at: Date.now(),
  });
  if (db.coinTransactions.length > 500) db.coinTransactions.length = 500;
  if (amount > 0) player.stats.coinsEarned = (player.stats.coinsEarned || 0) + amount;
  return amount;
}

/* ================= الغرف ================= */
function newSeat(seat) {
  return {
    seat, playerId: null, name: null, isBot: false, connected: false,
    lastSeen: 0,
  };
}
function createRoom(type, owner, name) {
  const room = {
    id: uid(8), code: roomCode(), type, // instant | friend | private
    name: name || null,
    ownerId: owner ? owner.id : null,
    hostSeat: 0,
    locked: false,
    expiresAt: type === 'private' ? Date.now() + S().privateRoomHours * 3600e3 : null,
    status: 'lobby', // lobby | playing | finished
    seats: [0, 1, 2, 3].map(newSeat),
    game: null,
    rematchVotes: [],
    events: [],
    eventSeq: 0,
    nextBotAt: 0,
    turnDeadline: null,
    roundEndAt: null,
    createdAt: Date.now(),
    coinsAwardedFor: null,
  };
  db.rooms[room.id] = room;
  return room;
}
function seatPlayer(room, player) {
  const existing = room.seats.find(s => s.playerId === player.id);
  if (existing) { existing.connected = true; existing.lastSeen = Date.now(); return existing.seat; }
  const empty = room.seats.find(s => !s.playerId && !s.isBot);
  if (!empty) return -1;
  empty.playerId = player.id;
  empty.name = player.name;
  empty.isBot = false;
  empty.connected = true;
  empty.lastSeen = Date.now();
  return empty.seat;
}
function fillBots(room) {
  const used = new Set(room.seats.map(s => s.name));
  for (const s of room.seats) {
    if (!s.playerId && !s.isBot) {
      s.isBot = true;
      s.connected = true;
      s.name = BOT_NAMES.find(n => !used.has(n)) || 'روبوت';
      used.add(s.name);
    }
  }
}
function humanSeats(room) { return room.seats.filter(s => s.playerId); }
function pushEvent(room, type, seat) {
  room.events.push({
    id: ++room.eventSeq, type, seat: seat ?? null,
    phrase: (db.config.sounds.phrases || {})[type] || '',
    at: Date.now(),
  });
  if (room.events.length > 60) room.events.splice(0, room.events.length - 60);
}
function drainGameEvents(room) {
  if (!room.game || !room.game.events.length) return;
  for (const ev of room.game.events) pushEvent(room, ev.type, ev.seat);
  room.game.events = [];
}

function startMatch(room) {
  fillBots(room);
  room.status = 'playing';
  room.rematchVotes = [];
  room.coinsAwardedFor = null;
  room.game = B.createMatch({ target: S().targetScore, dealer: 3, rules: {
    projects: S().projectsEnabled === false ? { sira:false, khamsin:false, miya:false, arbamia:false, baloot:false }
      : { sira: S().projectSira !== false, khamsin: S().projectKhamsin !== false, miya: S().projectMiya !== false, arbamia: S().projectArbamia !== false, baloot: S().projectBaloot !== false },
    kapootSunPoints: S().kapootSunPoints, kapootHokmPoints: S().kapootHokmPoints } });
  room.game._rng = undefined;
  B.startRound(room.game);
  drainGameEvents(room);
  armTurnTimer(room);
  room.nextBotAt = Date.now() + 500;
}
function armTurnTimer(room) {
  const g = room.game;
  if (g && (g.phase === 'bidding' || g.phase === 'playing') && S().turnTimerEnabled) {
    room.turnDeadline = Date.now() + S().turnTimerSeconds * 1000;
  } else room.turnDeadline = null;
}

/* مكافآت الكوينز: شوط/كبوت/قهوة، ضد روبوتات فقط بمعامل أقل */
function awardCoins(room, kind, winningTeam, extraKapoot) {
  if (!S().coinsEnabled) return;
  const humans = humanSeats(room);
  const onlyBots = humans.length <= 1;
  const factor = onlyBots ? S().botRewardFactor : 1;
  let amount = kind === 'qahwa' ? S().qahwaReward : S().roundReward;
  if (extraKapoot) amount += S().kapootReward;
  amount = Math.round(amount * factor);
  if (amount <= 0) return;
  for (const s of humans) {
    if (s.seat % 2 !== winningTeam) continue;
    const p = db.players[s.playerId];
    if (!p) continue;
    addCoins(p, amount, kind === 'qahwa' ? 'مكافأة قهوة' : extraKapoot ? 'مكافأة شوط وكبوت' : 'مكافأة شوط');
    pushEvent(room, 'coins', s.seat);
  }
}
function recordHistory(room) {
  const g = room.game;
  const entry = {
    id: uid(6), at: Date.now(), roomType: room.type,
    scores: g.scores.slice(), winnerTeam: g.matchWinner,
    rounds: g.roundHistory.length,
    seats: room.seats.map(s => ({ seat: s.seat, name: s.name, isBot: s.isBot, playerId: s.playerId })),
  };
  db.history.unshift(entry);
  if (db.history.length > 1000) db.history.length = 1000;
  for (const s of humanSeats(room)) {
    const p = db.players[s.playerId];
    if (!p) continue;
    p.stats.games = (p.stats.games || 0) + 1;
    if (s.seat % 2 === g.matchWinner) p.stats.wins = (p.stats.wins || 0) + 1;
    else p.stats.losses = (p.stats.losses || 0) + 1;
  }
  db.stats.totalGames++;
}
function onRoundFinished(room) {
  const g = room.game;
  const last = g.lastRound;
  db.stats.totalRounds++;
  if (last.kapoot) db.stats.totalKapoot++;
  // إحصائيات ومكافأة الشوط
  if (room.roundWinner !== null && g.roundWinner !== null) { /* noop */ }
  if (g.roundWinner !== null) {
    awardCoins(room, 'round', g.roundWinner, last.kapoot);
    for (const s of humanSeats(room)) {
      const p = db.players[s.playerId];
      if (!p) continue;
      if (s.seat % 2 === g.roundWinner) p.stats.roundsWon = (p.stats.roundsWon || 0) + 1;
      if (last.kapoot && s.seat % 2 === (last.points[0] > last.points[1] ? 0 : 1)) {
        p.stats.kapoots = (p.stats.kapoots || 0) + 1;
      }
    }
  }
  if (g.phase === 'matchEnd') {
    room.status = 'finished';
    room.roundEndAt = null;
    if (room.coinsAwardedFor !== g.round) {
      room.coinsAwardedFor = g.round;
      awardCoins(room, 'qahwa', g.matchWinner, false);
      recordHistory(room);
    }
  } else {
    room.roundEndAt = Date.now() + 6000; // مهلة عرض نتيجة الشوط
  }
  saveDb();
}

/* تقدم اللعبة: روبوتات، مؤقّت دور، نهاية شوط، انتهاء غرفة خاصة — يُفحص مع الاستطلاع/الأفعال */
function tickRoom(room) {
  const now = Date.now();
  // انتهاء الغرفة الخاصة
  if (room.type === 'private' && room.expiresAt && now > room.expiresAt) {
    delete db.rooms[room.id];
    saveDb();
    return false;
  }
  // انقطاع: بشري لم يُرَ منذ 90 ثانية أثناء اللعب يحل محله روبوت مؤقتاً عند دوره
  const g = room.game;
  if (!g || room.status !== 'playing') return true;
  if (g.phase === 'roundEnd' && room.roundEndAt && now >= room.roundEndAt) {
    room.roundEndAt = null;
    B.nextRound(g);
    drainGameEvents(room);
    armTurnTimer(room);
    room.nextBotAt = now + 600;
    saveDb();
    return true;
  }
  if (g.phase !== 'bidding' && g.phase !== 'playing') return true;
  const turnSeat = room.seats[g.turn];
  const turnIsBot = turnSeat.isBot || !turnSeat.playerId;
  const humanAway = turnSeat.playerId && now - (turnSeat.lastSeen || 0) > 90000;
  const timedOut = room.turnDeadline && now > room.turnDeadline;
  if (turnIsBot || humanAway) {
    if (now < room.nextBotAt && !humanAway) return true;
    botAct(room);
  } else if (timedOut) {
    autoAct(room, g.turn); // لعب تلقائي عند انتهاء المؤقّت
  }
  return true;
}
function botAct(room) {
  const g = room.game;
  const seat = g.turn;
  if (g.phase === 'bidding') {
    const bid = B.botBid(g, seat, S().botLevel);
    B.applyBid(g, seat, bid.bid, bid.suit);
  } else if (g.phase === 'playing') {
    const cardId = B.botPlay(g, seat, S().botLevel);
    const before = g.phase;
    B.applyPlay(g, seat, cardId);
    if (before === 'playing' && (g.phase === 'roundEnd' || g.phase === 'matchEnd')) {
      drainGameEvents(room);
      onRoundFinished(room);
      return;
    }
  }
  drainGameEvents(room);
  armTurnTimer(room);
  room.nextBotAt = Date.now() + 650;
  saveDb();
}
function autoAct(room, seat) {
  const g = room.game;
  if (g.phase === 'bidding') {
    B.applyBid(g, seat, 'pass');
  } else if (g.phase === 'playing') {
    const legal = B.legalCards(g.hands[seat], g.trick, g.contract, seat);
    // أرخص ورقة قانونية
    const hand = g.hands[seat].filter(c => legal.includes(c.id));
    hand.sort((a, b) => B.cardValue(a, g.contract) - B.cardValue(b, g.contract));
    const before = g.phase;
    B.applyPlay(g, seat, hand[0].id);
    if (before === 'playing' && (g.phase === 'roundEnd' || g.phase === 'matchEnd')) {
      drainGameEvents(room);
      onRoundFinished(room);
      return;
    }
  }
  drainGameEvents(room);
  armTurnTimer(room);
  room.nextBotAt = Date.now() + 400;
  saveDb();
}
function tickAll() {
  for (const room of Object.values(db.rooms)) tickRoom(room);
}

/* ================= عروض الحالة ================= */
function publicConfig() {
  const s = S();
  return {
    texts: db.config.texts,
    theme: db.config.theme,
    settings: {
      startingCoins: s.startingCoins,
      privateRoomCost: s.privateRoomCost,
      privateRoomHours: s.privateRoomHours,
      qahwaReward: s.qahwaReward,
      roundReward: s.roundReward,
      kapootReward: s.kapootReward,
      botRewardFactor: s.botRewardFactor,
      turnTimerEnabled: s.turnTimerEnabled,
      turnTimerSeconds: s.turnTimerSeconds,
      targetScore: s.targetScore,
      botLevel: s.botLevel,
    },
    maintenance: !!s.maintenance,
    maintenanceMessage: s.maintenanceMessage || db.config.texts.maintenanceDefault,
    vipEnabled: !!s.vipEnabled,
    coinsEnabled: !!s.coinsEnabled,
    sounds: { enabled: !!(s.soundsEnabled && db.config.sounds.enabled), phrases: db.config.sounds.phrases },
    centerPresets: CENTER_PRESETS,
    tableColors: TABLE_COLORS,
    usernameColors: USERNAME_COLORS,
    fonts: FONTS,
    sections: db.config.sections,
  };
}
function privateRoomsList() {
  tickAll();
  return Object.values(db.rooms)
    .filter(r => r.type === 'private')
    .map(r => ({
      id: r.id, name: r.name,
      ownerName: (db.players[r.ownerId] || {}).name || '',
      locked: !!r.locked, expiresAt: r.expiresAt,
      playersCount: humanSeats(r).length,
      status: r.status,
    }));
}
function roomView(room, viewer) {
  const g = room.game;
  const mySeatObj = viewer ? room.seats.find(s => s.playerId === viewer.id) : null;
  const mySeat = mySeatObj ? mySeatObj.seat : null;
  const seats = room.seats.map(s => {
    const p = s.playerId ? db.players[s.playerId] : null;
    const custom = p && p.vip ? p.custom : null;
    return {
      seat: s.seat, name: s.name, isBot: s.isBot,
      vip: !!(p && p.vip),
      usernameColor: custom ? custom.usernameColor : null,
      usernameGradient: custom ? !!custom.usernameGradient : false,
      usernameGlow: custom ? !!custom.usernameGlow : false,
      connected: s.isBot ? true : (Date.now() - (s.lastSeen || 0) < 30000),
      cardsCount: g ? g.hands[s.seat].length : 0,
      team: s.seat % 2,
      custom: custom ? {
        tableColor: custom.tableColor, centerImage: custom.centerImage,
        centerOpacity: custom.centerOpacity, centerSize: custom.centerSize,
      } : null,
    };
  });
  let game = null;
  if (g) {
    const myHand = mySeat !== null ? g.hands[mySeat] : [];
    let legal = [];
    if (mySeat !== null && g.phase === 'playing' && g.turn === mySeat) {
      legal = B.legalCards(g.hands[mySeat], g.trick, g.contract, mySeat);
    }
    game = {
      phase: g.phase, dealer: g.dealer, turn: g.turn, bidRound: g.bidRound,
      faceUp: g.phase === 'bidding' ? g.faceUp : null,
      contract: g.contract,
      bids: g.bids.map(b => ({ seat: b.seat, bid: b.bid, suit: b.suit || null })),
      trick: g.trick.map(p => ({ seat: p.seat, card: p.card })),
      lastTrick: g.lastTrick,
      wonTricks: g.wonTricks, scores: g.scores, round: g.round,
      target: g.target,
      roundHistory: g.roundHistory.map(h => ({
        round: h.round, contract: h.contract, points: h.points,
        projects: h.projects, note: h.note, kapoot: h.kapoot,
        buyerFell: h.buyerFell, scoresAfter: h.scoresAfter,
      })),
      projectsAnnounced: g.projectsAnnounced,
      legalCards: legal,
      myHand, // يد المشاهد فقط
      deadline: room.turnDeadline,
      roundEndAt: room.roundEndAt,
      roundWinner: g.roundWinner,
      matchWinner: g.matchWinner,
      events: room.events.slice(-30),
    };
  }
  return {
    id: room.id, code: room.code, type: room.type, name: room.name,
    ownerId: room.ownerId, locked: !!room.locked, expiresAt: room.expiresAt,
    status: room.status, hostSeat: room.hostSeat, mySeat,
    seats, game, rematchVotes: room.rematchVotes,
  };
}
function stateFor(player, roomId) {
  tickAll();
  let room = null;
  if (roomId && db.rooms[roomId]) {
    const r = db.rooms[roomId];
    if (r.seats.some(s => s.playerId === player.id)) {
      room = r;
      const seat = r.seats.find(s => s.playerId === player.id);
      seat.lastSeen = Date.now();
      seat.connected = true;
    }
  }
  return {
    player: publicPlayer(player, true),
    room: room ? roomView(room, player) : null,
    privateRooms: privateRoomsList(),
    config: publicConfig(),
  };
}

/* ================= HTTP ================= */
const rateBuckets = new Map();
function rateLimited(ip, limit, windowMs) {
  const now = Date.now();
  const key = ip + ':' + limit;
  let bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateBuckets.set(key, bucket);
  }
  bucket.count++;
  if (rateBuckets.size > 5000) rateBuckets.clear();
  return bucket.count > limit;
}
const adminSessions = new Map(); // session -> expiresAt
function adminOk(session) {
  if (!session) return false;
  const exp = adminSessions.get(session);
  if (!exp || Date.now() > exp) { adminSessions.delete(session); return false; }
  return true;
}

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob:",
  "media-src 'self' data: blob:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
].join('; ');

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}
function readBody(req, maxBytes = 700 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => {
      size += c.length;
      if (size > maxBytes) { reject(new Error('too-large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(new Error('bad-json')); }
    });
    req.on('error', reject);
  });
}
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.woff2': 'font/woff2',
};
function serveStatic(req, res, urlPath) {
  let rel = urlPath === '/' ? 'index.html' : urlPath === '/admin' ? 'admin.html' : urlPath.slice(1);
  rel = decodeURIComponent(rel);
  const filePath = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!filePath.startsWith(PUBLIC_DIR)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      // SPA fallback للجذر فقط
      if (!path.extname(rel)) {
        return fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (e2, d2) => {
          if (e2) { res.writeHead(404); return res.end('Not found'); }
          res.writeHead(200, { 'Content-Type': MIME['.html'], 'Content-Security-Policy': CSP });
          res.end(d2);
        });
      }
      res.writeHead(404); return res.end('Not found');
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
      'Content-Security-Policy': CSP,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': path.extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(data);
  });
}

/* ================= إجراءات اللاعب ================= */
function requirePlayer(res, token) {
  const player = playerByToken(token);
  if (!player) { sendJson(res, 401, { error: 'جلسة غير صالحة — أعد إدخال اسمك' }); return null; }
  if (player.banned) { sendJson(res, 403, { error: db.config.texts.banned }); return null; }
  player.lastSeen = Date.now();
  return player;
}
function maintenanceBlock(res) {
  if (S().maintenance) {
    sendJson(res, 503, { error: S().maintenanceMessage || db.config.texts.maintenanceDefault, maintenance: true });
    return true;
  }
  return false;
}

async function handleApi(req, res, url) {
  const ip = req.socket.remoteAddress || 'unknown';
  const route = url.pathname;
  const isAdminRoute = route.startsWith('/api/admin');
  if (rateLimited(ip, isAdminRoute ? 120 : 600, 60000)) {
    return sendJson(res, 429, { error: 'طلبات كثيرة — انتظر قليلاً' });
  }
  tickAll();

  if (req.method === 'GET' && route === '/api/config') {
    return sendJson(res, 200, publicConfig());
  }

  if (req.method === 'GET' && route === '/api/state') {
    const player = requirePlayer(res, url.searchParams.get('token'));
    if (!player) return;
    return sendJson(res, 200, stateFor(player, url.searchParams.get('roomId')));
  }

  if (req.method === 'GET' && route === '/api/history') {
    const player = requirePlayer(res, url.searchParams.get('token'));
    if (!player) return;
    const mine = db.history
      .filter(h => h.seats.some(s => s.playerId === player.id))
      .slice(0, 30)
      .map(h => {
        const mySeat = h.seats.find(s => s.playerId === player.id).seat;
        return {
          id: h.id, at: h.at, roomType: h.roomType, scores: h.scores,
          rounds: h.rounds, won: mySeat % 2 === h.winnerTeam,
          players: h.seats.map(s => s.name),
        };
      });
    return sendJson(res, 200, { history: mine });
  }

  if (req.method === 'GET' && route === '/api/admin/state') {
    if (!ADMIN_PASSWORD) return sendJson(res, 503, { error: 'لوحة الإدارة معطّلة — عيّن ADMIN_PASSWORD' });
    if (!adminOk(url.searchParams.get('session'))) return sendJson(res, 401, { error: 'جلسة إدارة منتهية' });
    return sendJson(res, 200, adminState());
  }

  if (req.method !== 'POST') return sendJson(res, 404, { error: 'غير موجود' });
  const maxBody = route === '/api/admin/action' ? 8 * 1024 * 1024 : 700 * 1024;
  let body;
  try { body = await readBody(req, maxBody); }
  catch (e) { return sendJson(res, 400, { error: e.message === 'too-large' ? 'الحجم كبير جداً' : 'بيانات غير صالحة' }); }

  /* إنشاء / استرجاع لاعب */
  if (route === '/api/player') {
    let player = body.token ? playerByToken(body.token) : null;
    if (player) {
      if (player.banned) return sendJson(res, 403, { error: db.config.texts.banned });
      const name = cleanName(body.name);
      if (name && name !== player.name) {
        player.name = name;
        for (const room of Object.values(db.rooms)) {
          const seat = room.seats.find(s => s.playerId === player.id);
          if (seat) seat.name = name;
        }
      }
    } else {
      const name = cleanName(body.name);
      if (!name) return sendJson(res, 400, { error: 'اكتب اسماً من حرفين على الأقل' });
      player = {
        id: uid(8), token: uid(24), name,
        coins: S().coinsEnabled ? S().startingCoins : 0,
        vip: false, banned: false, custom: defaultCustom(),
        stats: { games: 0, wins: 0, losses: 0, roundsWon: 0, kapoots: 0, coinsEarned: 0 },
        createdAt: Date.now(), lastSeen: Date.now(),
      };
      db.players[player.id] = player;
      if (player.coins) {
        db.coinTransactions.unshift({
          id: uid(6), playerId: player.id, name, amount: player.coins,
          balance: player.coins, reason: 'رصيد بداية', at: Date.now(),
        });
      }
    }
    player.lastSeen = Date.now();
    saveDb();
    return sendJson(res, 200, { player: publicPlayer(player, true) });
  }

  /* إنشاء غرفة */
  if (route === '/api/rooms') {
    const player = requirePlayer(res, body.token);
    if (!player) return;
    if (maintenanceBlock(res)) return;
    const mode = body.mode;
    if (!['instant', 'friend', 'private'].includes(mode)) {
      return sendJson(res, 400, { error: 'نمط لعب غير صالح' });
    }
    if (mode === 'friend' && S().friendRoomsEnabled === false) return sendJson(res, 403, { error: 'غرف الأصدقاء موقوفة حالياً من الإدارة' });
    if (mode === 'instant' && S().instantEnabled === false) return sendJson(res, 403, { error: 'اللعب الفوري موقوف حالياً من الإدارة' });
    let roomName = null;
    if (mode === 'private') {
      roomName = cleanName(body.roomName) || ('غرفة ' + player.name);
      const mine = Object.values(db.rooms).filter(r => r.type === 'private' && r.ownerId === player.id);
      if (mine.length >= (S().maxPrivateRoomsPerPlayer || 3)) {
        return sendJson(res, 400, { error: 'وصلت للحد الأقصى من الغرف الخاصة' });
      }
      if (S().coinsEnabled && player.coins < S().privateRoomCost) {
        return sendJson(res, 400, {
          error: db.config.texts.notEnoughCoins + ` — تحتاج ${S().privateRoomCost} كوينز لحجز غرفة خاصة`,
          needed: S().privateRoomCost, balance: player.coins,
        });
      }
      if (S().coinsEnabled) addCoins(player, -S().privateRoomCost, 'حجز غرفة خاصة: ' + roomName);
    }
    const room = createRoom(mode, player, roomName);
    seatPlayer(room, player);
    room.hostSeat = 0;
    if (mode === 'instant') startMatch(room);
    saveDb();
    return sendJson(res, 200, { roomId: room.id, code: room.code, state: stateFor(player, room.id) });
  }

  /* انضمام برمز */
  if (route === '/api/rooms/join') {
    const player = requirePlayer(res, body.token);
    if (!player) return;
    if (maintenanceBlock(res)) return;
    const code = String(body.code || '').trim().toUpperCase();
    const room = Object.values(db.rooms).find(r => r.code === code && r.type !== 'instant');
    if (!room) return sendJson(res, 404, { error: db.config.texts.roomNotFound });
    if (room.type === 'private') {
      if (room.expiresAt && Date.now() > room.expiresAt) {
        delete db.rooms[room.id]; saveDb();
        return sendJson(res, 404, { error: db.config.texts.roomNotFound });
      }
      if (room.locked && room.ownerId !== player.id) {
        return sendJson(res, 403, { error: db.config.texts.roomLocked });
      }
    }
    const already = room.seats.some(s => s.playerId === player.id);
    if (!already && room.status === 'playing') {
      // يمكن أخذ مقعد روبوت أثناء اللعب
      const botSeat = room.seats.find(s => s.isBot);
      if (!botSeat) return sendJson(res, 400, { error: db.config.texts.roomFull });
      botSeat.isBot = false;
      botSeat.playerId = player.id;
      botSeat.name = player.name;
      botSeat.connected = true;
      botSeat.lastSeen = Date.now();
    } else if (seatPlayer(room, player) === -1) {
      return sendJson(res, 400, { error: db.config.texts.roomFull });
    }
    saveDb();
    return sendJson(res, 200, { roomId: room.id, state: stateFor(player, room.id) });
  }

  /* أفعال داخل الغرفة */
  if (route === '/api/action') {
    const player = requirePlayer(res, body.token);
    if (!player) return;
    const room = db.rooms[body.roomId];
    if (!room) return sendJson(res, 404, { error: db.config.texts.roomNotFound });
    const mySeatObj = room.seats.find(s => s.playerId === player.id);
    if (!mySeatObj) return sendJson(res, 403, { error: 'لست في هذه الغرفة' });
    mySeatObj.lastSeen = Date.now();
    const mySeat = mySeatObj.seat;
    const isHost = room.hostSeat === mySeat;
    const isOwner = room.ownerId === player.id;
    const action = body.action;
    const fail = (msg, status = 400) => sendJson(res, status, { error: msg });
    const done = () => { tickRoom(room); saveDb(); return sendJson(res, 200, { state: stateFor(player, room.id) }); };

    switch (action) {
      case 'start': {
        if (room.status === 'playing') return fail('المباراة جارية');
        if (!isHost && !isOwner) return fail('المضيف فقط يبدأ اللعب', 403);
        startMatch(room);
        return done();
      }
      case 'bid': {
        if (maintenanceBlock(res)) return;
        if (!room.game) return fail('لا توجد مباراة');
        const r = B.applyBid(room.game, mySeat, body.bid, body.suit);
        if (r.error) return fail(r.error);
        drainGameEvents(room);
        armTurnTimer(room);
        room.nextBotAt = Date.now() + 500;
        return done();
      }
      case 'play': {
        if (maintenanceBlock(res)) return;
        if (!room.game) return fail('لا توجد مباراة');
        const before = room.game.phase;
        const r = B.applyPlay(room.game, mySeat, body.cardId);
        if (r.error) return fail(r.error);
        drainGameEvents(room);
        if (before === 'playing' && (room.game.phase === 'roundEnd' || room.game.phase === 'matchEnd')) {
          onRoundFinished(room);
        } else {
          armTurnTimer(room);
          room.nextBotAt = Date.now() + 500;
        }
        return done();
      }
      case 'rematch': {
        if (room.status !== 'finished') return fail('المباراة لم تنته بعد');
        if (!room.rematchVotes.includes(mySeat)) room.rematchVotes.push(mySeat);
        const humans = humanSeats(room).map(s => s.seat);
        if (humans.every(s => room.rematchVotes.includes(s))) startMatch(room);
        return done();
      }
      case 'leave': {
        if (room.status === 'playing' && room.game && room.game.phase !== 'matchEnd') {
          // يحل روبوت محل المغادر
          mySeatObj.playerId = null;
          mySeatObj.isBot = true;
          mySeatObj.connected = true;
          mySeatObj.name = BOT_NAMES.find(n => !room.seats.some(s => s.name === n)) || 'روبوت';
          room.nextBotAt = Date.now() + 400;
        } else {
          mySeatObj.playerId = null;
          mySeatObj.name = null;
          mySeatObj.connected = false;
        }
        room.rematchVotes = room.rematchVotes.filter(s => s !== mySeat);
        const remaining = humanSeats(room);
        if (!remaining.length) {
          if (room.type === 'private') {
            // تبقى الغرفة الخاصة حتى انتهاء حجزها، تعود للوبي
            room.status = 'lobby';
            room.game = null;
            room.seats.forEach(s => { if (s.isBot) { s.isBot = false; s.name = null; } });
          } else {
            delete db.rooms[room.id];
          }
        } else if (room.hostSeat === mySeat) {
          room.hostSeat = remaining[0].seat;
        }
        saveDb();
        return sendJson(res, 200, { state: stateFor(player, null) });
      }
      case 'kick': {
        if (!isHost && !isOwner) return fail('المضيف أو المالك فقط يطرد', 403);
        const target = room.seats[body.seat];
        if (!target || target.seat === mySeat) return fail('مقعد غير صالح');
        if (target.playerId === room.ownerId) return fail('لا يمكن طرد مالك الغرفة');
        if (room.status === 'playing' && room.game && room.game.phase !== 'matchEnd') {
          target.playerId = null;
          target.isBot = true;
          target.connected = true;
          target.name = BOT_NAMES.find(n => !room.seats.some(s => s.name === n)) || 'روبوت';
          room.nextBotAt = Date.now() + 400;
        } else {
          target.playerId = null;
          target.isBot = false;
          target.name = null;
          target.connected = false;
        }
        return done();
      }
      case 'lock': {
        if (room.type !== 'private' || !isOwner) return fail('مالك الغرفة الخاصة فقط يقفلها', 403);
        room.locked = !!body.locked;
        return done();
      }
      case 'renew': {
        if (room.type !== 'private' || !isOwner) return fail('مالك الغرفة الخاصة فقط يجددها', 403);
        if (S().coinsEnabled && player.coins < S().privateRoomCost) {
          return sendJson(res, 400, {
            error: db.config.texts.notEnoughCoins + ` — تحتاج ${S().privateRoomCost} كوينز للتجديد`,
            needed: S().privateRoomCost, balance: player.coins,
          });
        }
        if (S().coinsEnabled) addCoins(player, -S().privateRoomCost, 'تجديد غرفة خاصة: ' + room.name);
        room.expiresAt = Math.max(Date.now(), room.expiresAt || 0) + S().privateRoomHours * 3600e3;
        return done();
      }
      case 'closeRoom': {
        if (!isOwner && !isHost) return fail('المالك أو المضيف فقط يغلق الغرفة', 403);
        delete db.rooms[room.id];
        saveDb();
        return sendJson(res, 200, { state: stateFor(player, null) });
      }
      default:
        return fail('فعل غير معروف');
    }
  }

  /* تخصيص VIP */
  if (route === '/api/customize') {
    const player = requirePlayer(res, body.token);
    if (!player) return;
    if (!S().vipEnabled) return sendJson(res, 403, { error: 'ميزة VIP معطّلة حالياً' });
    if (!player.vip) return sendJson(res, 403, { error: 'التخصيص للمميزين VIP فقط' });
    const c = body.custom || {};
    const next = { ...player.custom };
    if (c.tableColor !== undefined) {
      if (!TABLE_COLORS.some(t => t.id === c.tableColor) && !/^#[0-9a-fA-F]{6}$/.test(c.tableColor)) {
        return sendJson(res, 400, { error: 'لون طاولة غير صالح' });
      }
      next.tableColor = c.tableColor;
    }
    if (c.centerImage !== undefined) {
      const img = c.centerImage;
      if (typeof img !== 'string') return sendJson(res, 400, { error: 'صورة غير صالحة' });
      if (img.startsWith('data:')) {
        if (!/^data:image\/(png|jpeg|jpg|webp|gif);base64,/.test(img)) {
          return sendJson(res, 400, { error: 'صيغة الصورة غير مدعومة' });
        }
        if (img.length > 300 * 1024) return sendJson(res, 400, { error: 'الصورة أكبر من 300KB' });
      } else if (!CENTER_PRESETS.some(p => p.id === img)) {
        return sendJson(res, 400, { error: 'صورة وسط غير معروفة' });
      }
      next.centerImage = img;
    }
    if (c.centerOpacity !== undefined) {
      const v = Number(c.centerOpacity);
      if (!(v >= 0.05 && v <= 1)) return sendJson(res, 400, { error: 'شفافية غير صالحة' });
      next.centerOpacity = v;
    }
    if (c.centerSize !== undefined) {
      const v = Number(c.centerSize);
      if (!(v >= 15 && v <= 100)) return sendJson(res, 400, { error: 'حجم غير صالح' });
      next.centerSize = v;
    }
    if (c.usernameColor !== undefined) {
      if (!USERNAME_COLORS.some(t => t.id === c.usernameColor) && !/^#[0-9a-fA-F]{6}$/.test(c.usernameColor)) {
        return sendJson(res, 400, { error: 'لون اسم غير صالح' });
      }
      next.usernameColor = c.usernameColor;
    }
    if (c.usernameGradient !== undefined) next.usernameGradient = !!c.usernameGradient;
    if (c.usernameGlow !== undefined) next.usernameGlow = !!c.usernameGlow;
    player.custom = next;
    saveDb();
    return sendJson(res, 200, { player: publicPlayer(player, true) });
  }

  /* تفعيل VIP برمز */
  if (route === '/api/vip/redeem') {
    const player = requirePlayer(res, body.token);
    if (!player) return;
    if (!S().vipEnabled) return sendJson(res, 403, { error: 'ميزة VIP معطّلة حالياً' });
    if (rateLimited(ip + ':vip', 10, 60000)) return sendJson(res, 429, { error: 'محاولات كثيرة' });
    const code = String(body.code || '').trim().toUpperCase();
    const entry = db.vipCodes[code];
    if (!entry || entry.usedBy) return sendJson(res, 400, { error: 'رمز التفعيل غير صالح أو مستخدم' });
    entry.usedBy = player.id;
    entry.usedAt = Date.now();
    player.vip = true;
    saveDb();
    return sendJson(res, 200, { player: publicPlayer(player, true), message: 'مبروك! صرت VIP 👑' });
  }

  /* ================= الأدمن ================= */
  if (route === '/api/admin/login') {
    if (!ADMIN_PASSWORD) return sendJson(res, 503, { error: 'لوحة الإدارة معطّلة — عيّن ADMIN_PASSWORD في متغيرات البيئة' });
    if (rateLimited(ip + ':admin', 10, 60000)) return sendJson(res, 429, { error: 'محاولات كثيرة' });
    const given = String(body.password || '');
    const a = Buffer.from(given), b = Buffer.from(ADMIN_PASSWORD);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return sendJson(res, 401, { error: 'كلمة المرور غير صحيحة' });
    }
    const session = uid(24);
    adminSessions.set(session, Date.now() + 12 * 3600e3);
    return sendJson(res, 200, { session });
  }
  if (route === '/api/admin/action') {
    if (!ADMIN_PASSWORD) return sendJson(res, 503, { error: 'لوحة الإدارة معطّلة — عيّن ADMIN_PASSWORD' });
    if (!adminOk(body.session)) return sendJson(res, 401, { error: 'جلسة إدارة منتهية' });
    return adminAction(res, body.action, body.payload || {});
  }
  return sendJson(res, 404, { error: 'غير موجود' });
}

function adminState() {
  tickAll();
  return {
    texts: db.config.texts,
    theme: db.config.theme,
    settings: db.config.settings,
    sounds: db.config.sounds,
    sections: db.config.sections,
    centerPresets: CENTER_PRESETS,
    tableColors: TABLE_COLORS,
    usernameColors: USERNAME_COLORS,
    fonts: FONTS,
    players: Object.values(db.players).map(p => ({
      id: p.id, name: p.name, coins: p.coins, vip: !!p.vip, banned: !!p.banned,
      custom: p.custom, stats: p.stats, createdAt: p.createdAt, lastSeen: p.lastSeen,
    })),
    rooms: Object.values(db.rooms).map(r => ({
      id: r.id, code: r.code, type: r.type, name: r.name, status: r.status,
      locked: !!r.locked, expiresAt: r.expiresAt,
      ownerName: (db.players[r.ownerId] || {}).name || '',
      players: r.seats.map(s => ({ seat: s.seat, name: s.name, isBot: s.isBot })),
      scores: r.game ? r.game.scores : null,
      createdAt: r.createdAt,
    })),
    privateRooms: privateRoomsList(),
    coinTransactions: db.coinTransactions.slice(0, 200),
    vipCodes: Object.entries(db.vipCodes).map(([code, v]) => ({
      code, createdAt: v.createdAt, usedBy: v.usedBy ? (db.players[v.usedBy] || {}).name || v.usedBy : null,
      usedAt: v.usedAt || null,
    })),
    stats: {
      ...db.stats,
      playersCount: Object.keys(db.players).length,
      vipCount: Object.values(db.players).filter(p => p.vip).length,
      roomsCount: Object.keys(db.rooms).length,
      privateRoomsCount: Object.values(db.rooms).filter(r => r.type === 'private').length,
      historyCount: db.history.length,
    },
    backupMeta: {
      updatedAt: db.updatedAt, version: db.version,
      playersCount: Object.keys(db.players).length,
      roomsCount: Object.keys(db.rooms).length,
      historyCount: db.history.length,
      transactionsCount: db.coinTransactions.length,
    },
  };
}

function findPlayerRef(payload) {
  if (payload.playerId && db.players[payload.playerId]) return db.players[payload.playerId];
  if (payload.name) {
    const matches = Object.values(db.players).filter(p => p.name === payload.name);
    if (matches.length) return matches.sort((a, b) => b.lastSeen - a.lastSeen)[0];
  }
  return null;
}
function sanitizeShallow(obj, defaults) {
  const out = {};
  if (!obj || typeof obj !== 'object') return out;
  for (const key of Object.keys(defaults)) {
    if (obj[key] === undefined) continue;
    const v = obj[key];
    if (typeof defaults[key] === 'number') { const n = Number(v); if (Number.isFinite(n)) out[key] = n; }
    else if (typeof defaults[key] === 'boolean') out[key] = !!v;
    else if (typeof defaults[key] === 'string') out[key] = String(v).slice(0, 2000);
  }
  return out;
}

function adminAction(res, action, payload) {
  const fail = (msg, status = 400) => sendJson(res, status, { error: msg });
  const done = (extra = {}) => { saveDbNow(); return sendJson(res, 200, { ok: true, ...extra, state: adminState() }); };
  switch (action) {
    case 'saveTexts': {
      db.config.texts = Object.assign({}, db.config.texts, sanitizeShallow(payload.texts || payload, defaultTexts()));
      return done();
    }
    case 'saveTheme': {
      const theme = sanitizeShallow(payload.theme || payload, defaultTheme());
      if (theme.font && !FONTS.includes(theme.font)) delete theme.font;
      db.config.theme = Object.assign({}, db.config.theme, theme);
      return done();
    }
    case 'saveSettings': {
      const s = sanitizeShallow(payload.settings || payload, defaultSettings());
      if (s.botLevel && !['easy', 'normal', 'hard'].includes(s.botLevel)) delete s.botLevel;
      // حدود معقولة
      const clamp = (k, lo, hi) => { if (s[k] !== undefined) s[k] = Math.min(hi, Math.max(lo, s[k])); };
      clamp('startingCoins', 0, 1e6); clamp('privateRoomCost', 0, 1e6);
      clamp('privateRoomHours', 1, 24 * 365); clamp('targetScore', 26, 1000);
      clamp('turnTimerSeconds', 5, 300); clamp('botRewardFactor', 0, 1);
      clamp('qahwaReward', 0, 1e6); clamp('roundReward', 0, 1e6); clamp('kapootReward', 0, 1e6);
      db.config.settings = Object.assign({}, db.config.settings, s);
      if (payload.sounds && typeof payload.sounds === 'object') {
        if (payload.sounds.enabled !== undefined) db.config.sounds.enabled = !!payload.sounds.enabled;
        if (payload.sounds.phrases) {
          db.config.sounds.phrases = Object.assign({}, db.config.sounds.phrases,
            sanitizeShallow(payload.sounds.phrases, defaultSounds().phrases));
        }
      }
      if (payload.sections && typeof payload.sections === 'object') {
        db.config.sections = Object.assign({}, db.config.sections,
          sanitizeShallow(payload.sections, defaultSections()));
      }
      return done();
    }
    case 'grantVip': case 'revokeVip': case 'ban': case 'unban': case 'resetPlayer': {
      const p = findPlayerRef(payload);
      if (!p) return fail('اللاعب غير موجود');
      if (action === 'grantVip') p.vip = true;
      if (action === 'revokeVip') p.vip = false;
      if (action === 'ban') p.banned = true;
      if (action === 'unban') p.banned = false;
      if (action === 'resetPlayer') {
        p.coins = S().startingCoins;
        p.stats = { games: 0, wins: 0, losses: 0, roundsWon: 0, kapoots: 0, coinsEarned: 0 };
        p.custom = defaultCustom();
      }
      return done();
    }
    case 'createVipCode': {
      let code;
      do {
        code = 'FAZA-' + Array.from({ length: 8 },
          () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[crypto.randomInt(32)]).join('');
      } while (db.vipCodes[code]);
      db.vipCodes[code] = { createdAt: Date.now(), usedBy: null, usedAt: null };
      return done({ code });
    }
    case 'adjustCoins': {
      const p = findPlayerRef(payload);
      if (!p) return fail('اللاعب غير موجود');
      const amount = Math.trunc(Number(payload.amount));
      if (!Number.isFinite(amount) || amount === 0) return fail('مبلغ غير صالح');
      const wasEnabled = S().coinsEnabled;
      if (!wasEnabled) db.config.settings.coinsEnabled = true; // التعديل الإداري يعمل دائماً
      addCoins(p, amount, String(payload.reason || 'تعديل إداري').slice(0, 200));
      if (!wasEnabled) db.config.settings.coinsEnabled = false;
      return done();
    }
    case 'closeRoom': case 'cancelPrivate': {
      if (!db.rooms[payload.roomId]) return fail('الغرفة غير موجودة');
      delete db.rooms[payload.roomId];
      return done();
    }
    case 'backup': {
      return sendJson(res, 200, { ok: true, backup: JSON.parse(JSON.stringify(db)) });
    }
    case 'restore': {
      const b = payload.backup;
      if (!b || typeof b !== 'object' || !b.config || !b.players || !b.rooms) {
        return fail('نسخة احتياطية غير صالحة');
      }
      const restored = Object.assign(freshDb(), b);
      restored.config.texts = Object.assign(defaultTexts(), restored.config.texts);
      restored.config.theme = Object.assign(defaultTheme(), restored.config.theme);
      restored.config.settings = Object.assign(defaultSettings(), restored.config.settings);
      restored.config.sounds = Object.assign(defaultSounds(), restored.config.sounds);
      restored.config.sections = Object.assign(defaultSections(), restored.config.sections);
      db = restored;
      for (const room of Object.values(db.rooms)) room.nextBotAt = 0;
      return done();
    }
    case 'resetAll': {
      if (payload.confirm !== 'RESET') return fail('اكتب RESET للتأكيد');
      const config = db.config;
      db = freshDb();
      db.config = config; // النصوص والإعدادات تبقى
      return done();
    }
    case 'clearHistory': {
      db.history = [];
      db.coinTransactions = [];
      return done();
    }
    default:
      return fail('فعل إداري غير معروف');
  }
}

/* ================= التشغيل ================= */
const server = http.createServer((req, res) => {
  let url;
  try { url = new URL(req.url, 'http://localhost'); }
  catch (e) { res.writeHead(400); return res.end('Bad request'); }
  if (url.pathname === '/healthz') {
    return sendJson(res, 200, {
      ok: true, service: 'baloot-faza', time: Date.now(),
      players: Object.keys(db.players).length,
      rooms: Object.keys(db.rooms).length,
      maintenance: !!S().maintenance,
    });
  }
  if (url.pathname.startsWith('/api/')) {
    handleApi(req, res, url).catch(e => {
      console.error('API error:', e);
      if (!res.headersSent) sendJson(res, 500, { error: 'خطأ داخلي' });
    });
    return;
  }
  if (req.method !== 'GET') { res.writeHead(405); return res.end('Method not allowed'); }
  serveStatic(req, res, url.pathname);
});

// نبض دوري: روبوتات/مؤقّتات/انتهاء غرف حتى بلا استطلاع
setInterval(() => { try { tickAll(); } catch (e) { console.error('tick error:', e.message); } }, 1000).unref();

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`بلوت فزاع يعمل على المنفذ ${PORT} — البيانات: ${DATA_FILE}`);
    if (!ADMIN_PASSWORD) console.log('تنبيه: ADMIN_PASSWORD غير معيّنة — لوحة الإدارة معطّلة');
  });
  const shutdown = () => { saveDbNow(); process.exit(0); };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
module.exports = { server };
