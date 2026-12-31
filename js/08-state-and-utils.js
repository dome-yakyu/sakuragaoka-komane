let audioCtx = null;
let state = loadState();
let scoutSelectedPref = null;
let scoutConfirmTarget = null;
let tournamentConfirmTarget = null;
let bracketViewEventId = null;
let bracketViewRound = 1;
let bracketViewMode = 'list';
let coachTargetId = null;
let tapPending = false;
function runAfterTap(fn) {
  if (tapPending) return;
  tapPending = true;
  setTimeout(() => {
    tapPending = false;
    fn();
  }, 200);
}

function createDefaultState() {
  const players = INITIAL_PLAYERS.map(p => {
    const copy = JSON.parse(JSON.stringify(p));
    ensurePlayerSubAndHands(copy);
    copy.condition = rollInitialCondition();
    copy.affection = DEFAULT_PLAYER_AFFECTION;
    copy.abilities = {};
    return copy;
  });
  const defState = {
    weekIndex: 0,
    ap: 4,
    soundOn: true,
    bgmOn: true,
    schoolName: DEFAULT_SCHOOL_NAME,
    introDone: false,
    schoolNameConfirmed: false,
    advisorId: null,
    advisorConfirmed: false,
    subMode: null,
    coachResult: null,
    homePref: null,
    schoolRank: '弱小',
    schoolRankRetroChecked: true,
    pendingRankRetroNotice: null,
    scoutPref: '千葉',
    scoutYear: 1,
    prefectureTrends: generatePrefectureTrends(),
    scoutVisitedPrefs: [],
    prefectureScouts: {},
    scoutResult: null,
    scouted: [],
    weekActions: [],
    masterSeed: generateMasterSeed(),
    eventFlags: { summerPrefWon: false, autumnPrefWon: false },
    prefTournaments: createInitialPrefTournaments(1),
    nationalTournaments: {},
    fixedTournamentDoneWeek: null,
    lastSeasonalEventWeek: -1,
    pendingSeasonalEvent: null,
    lastAdvisorNoticeWeek: -1,
    pendingAdvisorWeekNotice: null,
    pendingAwakenings: [],
    pendingRetireReport: null,
    pendingWeekReport: null,
    yearlyHistory: {},
    awardsSelectedYear: 1,
    players,
    lineup: [6, 4, 5, 3, 2, 11, 7, 8, 9],
    lineupPositions: ['遊', '二', '三', '一', '捕', 'DH', '左', '中', '右'],
    starterId: 1,
    preMatch: null,
    pendingPracticeOpp: null,
    logs: [
      { text: '監督に就任！平日自動練習＋土日4回の行動で甲子園を目指そう。', type: 'event' }
    ],
    rosterSort: 'grade',
    rosterFilterGrade: 'all',
    rosterFilterPos: 'all',
    rosterViewMode: 'active',
    graduateFilterYear: 'all',
    graduates: [],
    lastDraftYear: 0,
    lastGraduationYear: 0,
    pendingDraftReport: null,
    pendingGraduationCeremony: null,
    pendingHomecoming: null,
    homecomingVisitedWindows: [],
    lastHomecomingRollWeek: -1,
    match: null
  };
  ensureYearHistoryEntry(defState, 1);
  syncPlayersSnapshotToYearHistory(defState, 1);
  recordAllPlayersGrowthSnapshot(defState, 0);
  return defState;
}

function syncPitchArray(p) {
  if (p.role !== 'pitcher') return;
  if (typeof p.breakingVal !== 'number' || isNaN(p.breakingVal)) {
    const cnt = Array.isArray(p.pitches) ? p.pitches.length : 1;
    p.breakingVal = Math.max(11, Math.min(99, cnt * 10));
  }
  p.breakingVal = Math.max(11, Math.min(99, p.breakingVal));
  if (!Array.isArray(p.pitches) || p.pitches.length === 0) p.pitches = ['st'];
  const targetCount = Math.max(1, Math.min(PITCH_CATALOG.length, Math.floor(p.breakingVal / 10)));
  const newlyLearned = [];
  while (p.pitches.length < targetCount) {
    const unlearned = PITCH_CATALOG.filter(x => !p.pitches.includes(x.id));
    if (unlearned.length === 0) break;
    const np = unlearned[Math.floor(Math.random() * unlearned.length)];
    p.pitches.push(np.id);
    newlyLearned.push(np.abbr);
  }
  return newlyLearned;
}

function migrateState(parsed) {
  if (typeof parsed.ap !== 'number' || parsed.ap > 4) parsed.ap = 4;
  if (!parsed.homePref || !PREFECTURES.includes(parsed.homePref)) parsed.homePref = null;
  if (typeof parsed.schoolName !== 'string' || !parsed.schoolName.trim()) {
    parsed.schoolName = DEFAULT_SCHOOL_NAME;
    parsed._migratedOnce = true;
  } else {
    parsed.schoolName = normalizeSchoolName(parsed.schoolName);
  }
  const alreadyStarted = Boolean(parsed.homePref || (typeof parsed.weekIndex === 'number' && parsed.weekIndex > 0));
  if (typeof parsed.introDone !== 'boolean') {
    parsed.introDone = alreadyStarted;
    parsed._migratedOnce = true;
  }
  if (typeof parsed.schoolNameConfirmed !== 'boolean') {
    parsed.schoolNameConfirmed = alreadyStarted;
    parsed._migratedOnce = true;
  }
  if (!parsed.advisorId || !VALID_ADVISOR_IDS.includes(parsed.advisorId)) {
    parsed.advisorId = null;
    parsed.advisorConfirmed = false;
    parsed._migratedOnce = true;
  } else if (typeof parsed.advisorConfirmed !== 'boolean') {
    parsed.advisorConfirmed = true;
    parsed._migratedOnce = true;
  }
  if (typeof parsed.bgmOn !== 'boolean') {
    parsed.bgmOn = true;
    parsed._migratedOnce = true;
  }
  if (!VALID_SCHOOL_RANKS.includes(parsed.schoolRank)) {
    parsed.schoolRank = '弱小';
    parsed._migratedOnce = true;
  }
  if (!parsed.scoutPref) parsed.scoutPref = '千葉';
  if (!parsed.prefectureScouts || typeof parsed.prefectureScouts !== 'object') parsed.prefectureScouts = {};
  const curScoutYear = Math.floor((parsed.weekIndex || 0) / 48) + 1;
  if (!parsed.pendingNewYearReport && parsed.scoutYear !== curScoutYear) {
    parsed.scoutYear = curScoutYear;
    parsed.prefectureTrends = generatePrefectureTrends();
    parsed.scoutVisitedPrefs = [];
    parsed.prefectureScouts = {};
    parsed._migratedOnce = true;
  }
  if (!parsed.prefectureTrends || typeof parsed.prefectureTrends !== 'object') {
    parsed.prefectureTrends = generatePrefectureTrends();
    parsed._migratedOnce = true;
  } else {
    PREFECTURES.forEach(pf => {
      if (!SCOUT_TRENDS[parsed.prefectureTrends[pf]]) {
        parsed.prefectureTrends[pf] = rollScoutTrend();
        parsed._migratedOnce = true;
      }
    });
  }
  if (!Array.isArray(parsed.scoutVisitedPrefs)) {
    parsed.scoutVisitedPrefs = [];
    parsed._migratedOnce = true;
  }
  parsed.players.forEach(p => {
    if (p.role === 'pitcher') {
      if (typeof p.velocity !== 'number') p.velocity = 60;
      if (typeof p.control !== 'number') p.control = 60;
      if (typeof p.stamina !== 'number') p.stamina = 60;
      syncPitchArray(p);
    } else {
      if (typeof p.power !== 'number') p.power = 55;
      if (typeof p.meet !== 'number') p.meet = 55;
      if (typeof p.speed !== 'number') p.speed = 55;
      if (typeof p.defense !== 'number') p.defense = 55;
    }
    if (ensurePlayerSubAndHands(p)) parsed._migratedOnce = true;
    if (ensurePlayerAffection(p, DEFAULT_PLAYER_AFFECTION)) parsed._migratedOnce = true;
    if (ensurePlayerAbilities(p)) parsed._migratedOnce = true;
    if (ensurePlayerMemoAndGrowth(p)) parsed._migratedOnce = true;
    if (typeof p.condition !== 'number' || p.condition < 0 || p.condition > 4) {
      p.condition = DEFAULT_CONDITION;
      parsed._migratedOnce = true;
    }
  });
  Object.values(parsed.prefectureScouts).forEach(arr => {
    if (Array.isArray(arr)) arr.forEach(c => {
      if (ensurePlayerSubAndHands(c)) parsed._migratedOnce = true;
    });
  });
  if (!Array.isArray(parsed.lineup) || parsed.lineup.length !== 9) {
    const fIds = parsed.players.filter(p => p.role === 'fielder').slice(0, 9).map(p => p.id);
    if (fIds.length === 9) parsed.lineup = fIds;
  }
  if (!isValidLineupPositions(parsed.lineupPositions, parsed.lineup, parsed.players)) {
    parsed.lineupPositions = buildDefaultLineupPositions(parsed.lineup, parsed.players);
    parsed._migratedOnce = true;
  }
  if (!VALID_ROSTER_SORTS.includes(parsed.rosterSort)) {
    parsed.rosterSort = 'grade';
    parsed._migratedOnce = true;
  }
  const fg = parsed.rosterFilterGrade === undefined || parsed.rosterFilterGrade === null ? 'all' : String(parsed.rosterFilterGrade);
  if (!VALID_ROSTER_GRADES.includes(fg)) {
    parsed.rosterFilterGrade = 'all';
    parsed._migratedOnce = true;
  } else {
    parsed.rosterFilterGrade = fg;
  }
  if (!VALID_ROSTER_POS.includes(parsed.rosterFilterPos)) {
    parsed.rosterFilterPos = 'all';
    parsed._migratedOnce = true;
  }
  if (parsed.rosterViewMode !== 'active' && parsed.rosterViewMode !== 'graduates') {
    parsed.rosterViewMode = 'active';
    parsed._migratedOnce = true;
  }
  if (parsed.graduateFilterYear === undefined || parsed.graduateFilterYear === null) {
    parsed.graduateFilterYear = 'all';
    parsed._migratedOnce = true;
  } else {
    parsed.graduateFilterYear = String(parsed.graduateFilterYear);
  }
  if (!Array.isArray(parsed.graduates)) {
    parsed.graduates = [];
    parsed._migratedOnce = true;
  } else {
    parsed.graduates.forEach(g => {
      if (!g || typeof g !== 'object') return;
      g.isGraduate = true;
      if (ensurePlayerSubAndHands(g)) parsed._migratedOnce = true;
      if (ensurePlayerAffection(g, DEFAULT_PLAYER_AFFECTION)) parsed._migratedOnce = true;
      if (ensurePlayerAbilities(g)) parsed._migratedOnce = true;
      if (ensurePlayerMemoAndGrowth(g)) parsed._migratedOnce = true;
      if (g.role === 'pitcher') syncPitchArray(g);
    });
  }
  if (typeof parsed.lastDraftYear !== 'number') {
    parsed.lastDraftYear = 0;
    parsed._migratedOnce = true;
  }
  if (typeof parsed.lastGraduationYear !== 'number') {
    parsed.lastGraduationYear = 0;
    parsed._migratedOnce = true;
  }
  if (parsed.pendingDraftReport === undefined) parsed.pendingDraftReport = null;
  if (parsed.pendingGraduationCeremony === undefined) parsed.pendingGraduationCeremony = null;
  if (parsed.pendingHomecoming === undefined) parsed.pendingHomecoming = null;
  if (!Array.isArray(parsed.homecomingVisitedWindows)) {
    parsed.homecomingVisitedWindows = [];
    parsed._migratedOnce = true;
  }
  if (typeof parsed.lastHomecomingRollWeek !== 'number') {
    parsed.lastHomecomingRollWeek = -1;
    parsed._migratedOnce = true;
  }
  if (!parsed.eventFlags || typeof parsed.eventFlags !== 'object') {
    parsed.eventFlags = { summerPrefWon: false, autumnPrefWon: false };
    parsed._migratedOnce = true;
  } else {
    if (typeof parsed.eventFlags.summerPrefWon !== 'boolean') { parsed.eventFlags.summerPrefWon = false; parsed._migratedOnce = true; }
    if (typeof parsed.eventFlags.autumnPrefWon !== 'boolean') { parsed.eventFlags.autumnPrefWon = false; parsed._migratedOnce = true; }
  }
  if (parsed.pendingRetireReport === undefined) {
    parsed.pendingRetireReport = null;
  }
  if (typeof parsed.lastSeasonalEventWeek !== 'number') {
    parsed.lastSeasonalEventWeek = -1;
    parsed._migratedOnce = true;
  }
  if (!Array.isArray(parsed.scouted)) {
    parsed.scouted = [];
  }
  if (!Array.isArray(parsed.logs)) {
    parsed.logs = [];
  }
  if (!Array.isArray(parsed.weekActions)) {
    parsed.weekActions = [];
  }
  if (parsed.pendingSeasonalEvent === undefined) {
    parsed.pendingSeasonalEvent = null;
  }
  if (typeof parsed.lastAdvisorNoticeWeek !== 'number') {
    parsed.lastAdvisorNoticeWeek = -1;
    parsed._migratedOnce = true;
  }
  if (parsed.pendingAdvisorWeekNotice === undefined) {
    parsed.pendingAdvisorWeekNotice = null;
  }
  if (!Array.isArray(parsed.pendingAwakenings)) {
    parsed.pendingAwakenings = [];
  }
  if (typeof parsed.masterSeed !== 'number' || !isFinite(parsed.masterSeed) || parsed.masterSeed <= 0) {
    parsed.masterSeed = generateMasterSeed();
    parsed._migratedOnce = true;
  }
  if (!parsed.prefTournaments || typeof parsed.prefTournaments !== 'object') {
    parsed.prefTournaments = {};
    parsed._migratedOnce = true;
  } else {
    PREF_TOURNAMENT_IDS.forEach(tid => {
      const e = parsed.prefTournaments[tid];
      if (e && (!Array.isArray(e.rounds) || !Array.isArray(e.teams) || e.teams.length < 32)) {
        delete parsed.prefTournaments[tid];
        parsed._migratedOnce = true;
      }
    });
  }
  if (!parsed.nationalTournaments || typeof parsed.nationalTournaments !== 'object') {
    parsed.nationalTournaments = {};
    parsed._migratedOnce = true;
  } else {
    NATIONAL_TOURNAMENT_IDS.forEach(tid => {
      const e = parsed.nationalTournaments[tid];
      if (e && (!Array.isArray(e.rounds) || !Array.isArray(e.teams) || e.teams.length < 49)) {
        delete parsed.nationalTournaments[tid];
        parsed._migratedOnce = true;
      }
    });
  }
  if (typeof parsed.fixedTournamentDoneWeek !== 'number') {
    parsed.fixedTournamentDoneWeek = null;
  }
  if (!parsed.yearlyHistory || typeof parsed.yearlyHistory !== 'object' || Array.isArray(parsed.yearlyHistory)) {
    parsed.yearlyHistory = {};
    parsed._migratedOnce = true;
  }
  ensureYearHistoryEntry(parsed, curScoutYear);
  syncPlayersSnapshotToYearHistory(parsed, curScoutYear);
  if (typeof parsed.awardsSelectedYear !== 'number' || parsed.awardsSelectedYear < 1) {
    parsed.awardsSelectedYear = curScoutYear;
  }
  if (typeof parsed.schoolRankRetroChecked !== 'boolean') {
    if (typeof applyRetroactiveSchoolRankUpgrade === 'function') {
      applyRetroactiveSchoolRankUpgrade(parsed);
    }
    parsed.schoolRankRetroChecked = true;
    parsed._migratedOnce = true;
  }
  if (typeof parsed.pendingRankRetroNotice === 'undefined') {
    parsed.pendingRankRetroNotice = null;
  }
  if (parsed.match && typeof parsed.match === 'object') {
    if (typeof parsed.match.oppBatterIdx !== 'number' || isNaN(parsed.match.oppBatterIdx)) {
      parsed.match.oppBatterIdx = 0;
    }
    if (Array.isArray(parsed.match.bases) && parsed.match.bases.some(b => typeof b === 'boolean')) {
      parsed.match.bases = normalizeMatchBases(parsed.match.bases);
      parsed._migratedOnce = true;
    } else {
      parsed.match.bases = normalizeMatchBases(parsed.match.bases);
    }
    if ('oppPitcherFace' in parsed.match) { delete parsed.match.oppPitcherFace; parsed._migratedOnce = true; }
    if ('oppBatterFace' in parsed.match) { delete parsed.match.oppBatterFace; parsed._migratedOnce = true; }
  }
  syncMySchoolNameInBrackets(parsed);
  return parsed;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.players) && parsed.players.every(p => p.role)) {
        const res = migrateState(parsed);
        if (res._migratedOnce) {
          delete res._migratedOnce;
          try { localStorage.setItem(STORAGE_KEY, JSON.stringify(res)); } catch (e) {}
        } else {
          delete res._migratedOnce;
        }
        return res;
      }
    }
  } catch (e) {}
  return createDefaultState();
}

function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

function playTone(freq, dur) {
  if (!state.soundOn || (typeof document !== 'undefined' && document.hidden)) return;
  try {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted') {
      audioCtx.resume().catch(() => {});
    }
    if (audioCtx.state !== 'running') return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + Math.max(0.02, dur));
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + Math.max(0.025, dur + 0.005));
  } catch (e) {}
}

function getCalendarLabel(idx) {
  const months = ['4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月'];
  return `${months[Math.floor(idx / 4) % 12]}${(idx % 4) + 1}週`;
}

function getRank(val) {
  const iv = Math.floor(val);
  if (iv >= 90) return 'S';
  if (iv >= 80) return 'A';
  if (iv >= 70) return 'B';
  if (iv >= 60) return 'C';
  if (iv >= 50) return 'D';
  if (iv >= 40) return 'E';
  if (iv >= 30) return 'F';
  return 'G';
}

function getBreakingCount(p) {
  if (typeof p.breakingVal === 'number') return Math.floor(p.breakingVal / 10);
  return Array.isArray(p.pitches) ? p.pitches.length : 1;
}

function getPitchRank(pOrPitches) {
  const cnt = Array.isArray(pOrPitches) ? pOrPitches.length : getBreakingCount(pOrPitches);
  if (cnt >= 9) return 'S';
  if (cnt === 8) return 'A';
  if (cnt === 7) return 'B';
  if (cnt === 6) return 'C';
  if (cnt === 5) return 'D';
  if (cnt === 4) return 'E';
  if (cnt === 3) return 'F';
  return 'G';
}

function getPlayerOverall(p) {
  if (p.role === 'pitcher') {
    const bv = typeof p.breakingVal === 'number' ? p.breakingVal : (getBreakingCount(p) * 10);
    return Math.round((p.velocity + p.control + p.stamina + bv) / 4);
  }
  return Math.round((p.power + p.meet + p.speed + p.defense) / 4);
}

function getTeamPower() {
  let sum = 0;
  state.players.forEach(p => { sum += getPlayerOverall(p); });
  return Math.round(sum / state.players.length);
}

function rankBadgeHTML(r) {
  return `<span class="rank-inline rank-${r}">${r}</span>`;
}

function addStatFloat(p, key, delta) {
  const before = Number(p[key]) || (key === 'breakingVal' ? 11 : 40);
  const after = Math.min(99, Math.round((before + delta) * 100) / 100);
  p[key] = after;
  let learned = [];
  if (key === 'breakingVal') {
    learned = syncPitchArray(p) || [];
  }
  return { before, after, learned };
}

