// === マスターシード＆決定論的敵校生成エンジン ===
function generateMasterSeed() {
  return Math.floor(Math.random() * 0x7ffffffe) + 1;
}

function hashSeedStr(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PREF_LOCAL_PLACES = {
  '北海道': ['札幌', '函館', '旭川', '帯広', '釧路', '小樽', '室蘭', '苫小牧', '北見', '江別', '千歳', '岩見沢'],
  '青森': ['青森', '弘前', '八戸', '五所川原', '十和田', '三沢', 'むつ', '黒石', '平川', 'つがる', '野辺地', '浪岡'],
  '岩手': ['盛岡', '花巻', '一関', '奥州', '北上', '宮古', '大船渡', '釜石', '久慈', '二戸', '遠野', '紫波'],
  '宮城': ['仙台', '石巻', '大崎', '登米', '栗原', '気仙沼', '名取', '塩竈', '白石', '多賀城', '岩沼', '利府'],
  '秋田': ['秋田', '横手', '大仙', '由利本荘', '大館', '能代', '湯沢', '鹿角', '男鹿', '潟上', '仙北', '角館'],
  '山形': ['山形', '鶴岡', '酒田', '米沢', '天童', '東根', '寒河江', '新庄', '上山', '村山', '長井', '南陽'],
  '福島': ['福島', '郡山', 'いわき', '会津若松', '須賀川', '白河', '相馬', '二本松', '喜多方', '伊達', '本宮', '田村'],
  '茨城': ['水戸', 'つくば', '日立', '土浦', '古河', '取手', '筑西', '神栖', '牛久', '龍ヶ崎', '鹿嶋', '笠間'],
  '栃木': ['宇都宮', '小山', '栃木', '足利', '佐野', '那須塩原', '鹿沼', '日光', '真岡', '大田原', '下野', '壬生'],
  '群馬': ['前橋', '高崎', '太田', '伊勢崎', '桐生', '渋川', '館林', '藤岡', '安中', '沼田', '富岡', 'みどり'],
  '埼玉': ['浦和', '大宮', '川口', '川越', '所沢', '越谷', '春日部', '熊谷', '草加', '上尾', '狭山', '久喜'],
  '千葉': ['千葉', '船橋', '柏', '市川', '松戸', '木更津', '成田', '佐倉', '習志野', '浦安', '流山', '銚子'],
  '東京': ['新宿', '渋谷', '世田谷', '練馬', '八王子', '町田', '立川', '府中', '調布', '吉祥寺', '上野', '品川'],
  '神奈川': ['横浜', '川崎', '相模原', '藤沢', '横須賀', '平塚', '茅ヶ崎', '厚木', '小田原', '鎌倉', '大和', '海老名'],
  '新潟': ['新潟', '長岡', '上越', '三条', '新発田', '柏崎', '燕', '村上', '佐渡', '南魚沼', '十日町', '糸魚川'],
  '富山': ['富山', '高岡', '射水', '南砺', '氷見', '砺波', '魚津', '黒部', '滑川', '小矢部', '上市', '立山'],
  '石川': ['金沢', '白山', '小松', '加賀', '七尾', '野々市', '能美', 'かほく', '輪島', '珠洲', '羽咋', '津幡'],
  '福井': ['福井', '坂井', '越前', '敦賀', '鯖江', '大野', '小浜', 'あわら', '勝山', '永平寺', '美浜', '若狭'],
  '山梨': ['甲府', '甲斐', '南アルプス', '笛吹', '富士吉田', '北杜', '山梨', '韮崎', '都留', '大月', '上野原', '昭和'],
  '長野': ['長野', '松本', '上田', '飯田', '佐久', '安曇野', '伊那', '塩尻', '千曲', '諏訪', '岡谷', '軽井沢'],
  '岐阜': ['岐阜', '大垣', '各務原', '多治見', '可児', '高山', '関', '中津川', '羽島', '土岐', '瑞浪', '恵那'],
  '静岡': ['静岡', '浜松', '富士', '沼津', '磐田', '焼津', '藤枝', '掛川', '三島', '富士宮', '島田', '熱海'],
  '愛知': ['名古屋', '豊田', '岡崎', '一宮', '豊橋', '春日井', '安城', '豊川', '西尾', '刈谷', '小牧', '半田'],
  '三重': ['津', '四日市', '鈴鹿', '松阪', '桑名', '伊勢', '伊賀', '名張', '志摩', '亀山', 'いなべ', '尾鷲'],
  '滋賀': ['大津', '草津', '長浜', '東近江', '彦根', '甲賀', '近江八幡', '守山', '栗東', '湖南', '高島', '米原'],
  '京都': ['京都', '宇治', '亀岡', '舞鶴', '城陽', '長岡京', '福知山', '八幡', '京田辺', '木津川', '向日', '宮津'],
  '大阪': ['大阪', '堺', '東大阪', '枚方', '豊中', '吹田', '高槻', '茨木', '八尾', '寝屋川', '岸和田', '和泉'],
  '兵庫': ['神戸', '姫路', '西宮', '尼崎', '明石', '加古川', '宝塚', '伊丹', '川西', '三田', '芦屋', '豊岡'],
  '奈良': ['奈良', '橿原', '生駒', '大和郡山', '香芝', '天理', '大和高田', '桜井', '五條', '葛城', '宇陀', '斑鳩'],
  '和歌山': ['和歌山', '田辺', '橋本', '紀の川', '岩出', '海南', '新宮', '有田', '御坊', '白浜', '串本', '那智'],
  '鳥取': ['鳥取', '米子', '倉吉', '境港', '岩美', '八頭', '湯梨浜', '琴浦', '北栄', '大山', '日吉津', '智頭'],
  '島根': ['松江', '出雲', '浜田', '益田', '大田', '安来', '雲南', '江津', '隠岐', '斐川', '奥出雲', '津和野'],
  '岡山': ['岡山', '倉敷', '津山', '総社', '玉野', '笠岡', '真庭', '井原', '赤磐', '瀬戸内', '備前', '高梁'],
  '広島': ['広島', '福山', '呉', '東広島', '尾道', '廿日市', '三原', '三次', '府中', '庄原', '大竹', '竹原'],
  '山口': ['下関', '山口', '宇部', '周南', '岩国', '防府', '山陽小野田', '光', '萩', '下松', '長門', '柳井'],
  '徳島': ['徳島', '阿南', '鳴門', '吉野川', '小松島', '阿波', '美馬', '三好', '藍住', '北島', '石井', '松茂'],
  '香川': ['高松', '丸亀', '三豊', '観音寺', '坂出', 'さぬき', '善通寺', '東かがわ', '綾川', '宇多津', '多度津', '琴平'],
  '愛媛': ['松山', '今治', '新居浜', '西条', '四国中央', '宇和島', '大洲', '西予', '伊予', '東温', '八幡浜', '砥部'],
  '高知': ['高知', '南国', '四万十', '香南', '香美', '土佐', '須崎', '宿毛', '安芸', '室戸', 'いの', '土佐清水'],
  '福岡': ['福岡', '北九州', '久留米', '飯塚', '大牟田', '春日', '筑紫野', '大野城', '宗像', '糸島', '太宰府', '行橋'],
  '佐賀': ['佐賀', '唐津', '鳥栖', '伊万里', '武雄', '小城', '神埼', '鹿島', '嬉野', '多久', '有田', '基山'],
  '長崎': ['長崎', '佐世保', '諫早', '大村', '南島原', '島原', '雲仙', '平戸', '五島', '長与', '時津', '対馬'],
  '熊本': ['熊本', '八代', '天草', '玉名', '宇城', '山鹿', '荒尾', '人吉', '合志', '菊池', '阿蘇', '水俣'],
  '大分': ['大分', '別府', '中津', '佐伯', '日田', '宇佐', '臼杵', '豊後大野', '由布', '杵築', '国東', '竹田'],
  '宮崎': ['宮崎', '都城', '延岡', '日向', '日南', '小林', '西都', 'えびの', '串間', '高鍋', '新富', '国富'],
  '鹿児島': ['鹿児島', '霧島', '鹿屋', '薩摩川内', '姶良', '出水', '日置', '奄美', '指宿', '曽於', '南九州', '枕崎'],
  '沖縄': ['那覇', '沖縄', 'うるま', '浦添', '宜野湾', '名護', '糸満', '豊見城', '宮古島', '石垣', '南城', '読谷']
};

const SCHOOL_NAME_SUFFIXES = [
  '学園', '学院', '第一', '第二', '工業', '実業', '商業',
  '東', '西', '南', '北', '中央', '女子', '高校', '総合', '国際'
];

// 1県あたり32校の格分布：弱小6・そこそこ8・中堅9・強豪6・名門3
const PREF_SCHOOL_RANK_TEMPLATE = [
  '弱小', '弱小', '弱小', '弱小', '弱小', '弱小',
  'そこそこ', 'そこそこ', 'そこそこ', 'そこそこ', 'そこそこ', 'そこそこ', 'そこそこ', 'そこそこ',
  '中堅', '中堅', '中堅', '中堅', '中堅', '中堅', '中堅', '中堅', '中堅',
  '強豪', '強豪', '強豪', '強豪', '強豪', '強豪',
  '名門', '名門', '名門'
];

const ENEMY_RANK_POWER_RANGE = {
  '弱小': [44, 52],
  'そこそこ': [50, 60],
  '中堅': [59, 71],
  '強豪': [62, 75],
  '名門': [76, 89]
};

function getSchoolYearlyPower(basePower, pref, schoolIdx, yearNum, masterSeed) {
  const rng = mulberry32(hashSeedStr(`${masterSeed}|${pref}|${schoolIdx}|y${yearNum}`));
  const delta = Math.floor(rng() * 7) - 3; // -3 .. +3
  return Math.max(40, Math.min(95, basePower + delta));
}

function generatePrefEnemySchools(pref, masterSeed, yearNum) {
  const ms = masterSeed || 1234567;
  const y = yearNum || 1;
  const places = PREF_LOCAL_PLACES[pref] || [pref, `${pref}東`, `${pref}西`, `${pref}南`, `${pref}北`, `${pref}中央`];

  // 格リストを県シードで決定的にシャッフル
  const ranks = [...PREF_SCHOOL_RANK_TEMPLATE];
  const rankRng = mulberry32(hashSeedStr(`${ms}|${pref}|ranks`));
  for (let i = ranks.length - 1; i > 0; i--) {
    const j = Math.floor(rankRng() * (i + 1));
    const tmp = ranks[i]; ranks[i] = ranks[j]; ranks[j] = tmp;
  }

  // 32校の校名候補を重複なしで決定的に生成
  const myCurName = (typeof state !== 'undefined' && state && state.schoolName) ? getMySchoolName(state) : DEFAULT_SCHOOL_NAME;
  const myShortCheck = myCurName.replace(/高等学校$|高校$/, '');
  const nameCandidates = [];
  for (let pi = 0; pi < places.length; pi++) {
    for (let si = 0; si < SCHOOL_NAME_SUFFIXES.length; si++) {
      const nm = `${places[pi]}${SCHOOL_NAME_SUFFIXES[si]}`;
      if (nm !== '桜ヶ丘女子' && nm !== myCurName && nm !== myShortCheck) nameCandidates.push(nm);
    }
  }
  const nameRng = mulberry32(hashSeedStr(`${ms}|${pref}|names`));
  for (let i = nameCandidates.length - 1; i > 0; i--) {
    const j = Math.floor(nameRng() * (i + 1));
    const tmp = nameCandidates[i]; nameCandidates[i] = nameCandidates[j]; nameCandidates[j] = tmp;
  }
  const usedNames = new Set();
  const pickedNames = [];
  for (let i = 0; i < nameCandidates.length && pickedNames.length < 32; i++) {
    if (!usedNames.has(nameCandidates[i])) {
      usedNames.add(nameCandidates[i]);
      pickedNames.push(nameCandidates[i]);
    }
  }
  while (pickedNames.length < 32) {
    pickedNames.push(`${pref}第${pickedNames.length + 1}学園`);
  }

  const schools = [];
  for (let idx = 0; idx < 32; idx++) {
    const sRng = mulberry32(hashSeedStr(`${ms}|${pref}|${idx}`));
    const rank = ranks[idx];
    const [pMin, pMax] = ENEMY_RANK_POWER_RANGE[rank] || [50, 60];
    const basePower = pMin + Math.floor(sRng() * (pMax - pMin + 1));
    const power = getSchoolYearlyPower(basePower, pref, idx, y, ms);
    schools.push({
      id: `${pref}_${idx}`,
      schoolIdx: idx,
      pref,
      name: pickedNames[idx],
      rank,
      basePower,
      power,
      isMyTeam: false
    });
  }
  return schools;
}

// === トーナメント共通シミュレーション ===
function simulateCpuBracketMatch(teamA, teamB, rng) {
  const pwrA = (teamA && typeof teamA.power === 'number') ? teamA.power : 55;
  const pwrB = (teamB && typeof teamB.power === 'number') ? teamB.power : 55;
  const rawProbA = 1 / (1 + Math.pow(10, (pwrB - pwrA) / 14));
  const probA = Math.max(0.08, Math.min(0.92, rawProbA));
  const aWins = rng() < probA;
  const diff = Math.abs(pwrA - pwrB);
  const winRuns = Math.max(1, Math.min(11, Math.floor(2 + rng() * 6 + (diff >= 12 ? 1 : 0))));
  const loseRuns = Math.max(0, Math.min(winRuns - 1, Math.floor(rng() * winRuns)));
  return {
    aWins,
    scoreA: aWins ? winRuns : loseRuns,
    scoreB: aWins ? loseRuns : winRuns
  };
}

const YEARLY_FIXED_EVENT_MATCHES = {
  3: { eventId: 'invite', eventName: '招待試合', oppSchool: '青葉台女子', oppName: '【招待試合】青葉台女子', oppPower: 52, scheduleText: '週末に【招待試合】青葉台女子戦が組まれています！ホームの試合ボタンから挑みましょう。' }
};

const PREF_TOURNAMENT_ROUND_LABELS = ['1回戦', '2回戦', '3回戦', '準決勝', '決勝'];
const NATIONAL_TOURNAMENT_ROUND_LABELS = ['1回戦', '2回戦', '3回戦', '準々決勝', '準決勝', '決勝'];

const PREF_TOURNAMENT_DEFS = {
  spring_pref: {
    eventId: 'spring_pref',
    eventName: '春季県大会',
    weekRounds: { 5: [1, 2], 6: [3, 4], 7: [5] },
    weeks: [5, 6, 7],
    totalRounds: 5,
    isNational: false
  },
  summer_pref: {
    eventId: 'summer_pref',
    eventName: '夏季県大会',
    weekRounds: { 13: [1, 2], 14: [3, 4], 15: [5] },
    weeks: [13, 14, 15],
    totalRounds: 5,
    isNational: false
  },
  autumn_pref: {
    eventId: 'autumn_pref',
    eventName: '秋季県大会',
    weekRounds: { 23: [1, 2], 24: [3, 4], 25: [5] },
    weeks: [23, 24, 25],
    totalRounds: 5,
    isNational: false
  }
};

const NATIONAL_TOURNAMENT_DEFS = {
  koshien: {
    eventId: 'koshien',
    eventName: '夏の全国大会',
    requires: 'summerPrefWon',
    weeks: [16, 17, 18],
    weekRoundsStart1: { 16: [1, 2], 17: [3, 4], 18: [5, 6] },
    weekRoundsStart2: { 16: [2], 17: [3, 4], 18: [5, 6] },
    totalRounds: 6,
    isNational: true
  },
  senbatsu: {
    eventId: 'senbatsu',
    eventName: '春の全国大会',
    requires: 'autumnPrefWon',
    weeks: [45, 46, 47],
    weekRoundsStart1: { 45: [1, 2], 46: [3, 4], 47: [5, 6] },
    weekRoundsStart2: { 45: [2], 46: [3, 4], 47: [5, 6] },
    totalRounds: 6,
    isNational: true
  }
};

const PREF_TOURNAMENT_IDS = ['spring_pref', 'summer_pref', 'autumn_pref'];
const NATIONAL_TOURNAMENT_IDS = ['koshien', 'senbatsu'];

const YEARLY_EVENT_WEEKS_ORDER = [3, 5, 6, 7, 13, 14, 15, 16, 17, 18, 19, 23, 24, 25, 35, 38, 41, 45, 46, 47];

const TOURNAMENT_EVENT_IDS = new Set([
  'spring_pref', 'summer_pref', 'koshien', 'autumn_pref', 'senbatsu'
]);

function isPrefTournamentId(eventId) {
  return Boolean(eventId && PREF_TOURNAMENT_DEFS[eventId]);
}

function isNationalTournamentId(eventId) {
  return Boolean(eventId && NATIONAL_TOURNAMENT_DEFS[eventId]);
}

function isBracketTournamentId(eventId) {
  return isPrefTournamentId(eventId) || isNationalTournamentId(eventId);
}

function getTournamentRoundLabel(eventId, roundNum) {
  if (isNationalTournamentId(eventId)) {
    return NATIONAL_TOURNAMENT_ROUND_LABELS[roundNum - 1] || `${roundNum}回戦`;
  }
  return PREF_TOURNAMENT_ROUND_LABELS[roundNum - 1] || `${roundNum}回戦`;
}

function simulateQuickPrefChampion(pref, yearNum, masterSeed, saltTag) {
  const schools = generatePrefEnemySchools(pref, masterSeed, yearNum);
  const rng = mulberry32(hashSeedStr(`${masterSeed}|${pref}|y${yearNum}|${saltTag}`));
  const bracket = [...schools];
  for (let i = bracket.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = bracket[i]; bracket[i] = bracket[j]; bracket[j] = tmp;
  }
  let cur = bracket;
  while (cur.length > 1) {
    const next = [];
    for (let i = 0; i < cur.length; i += 2) {
      const a = cur[i];
      const b = cur[i + 1];
      const res = simulateCpuBracketMatch(a, b, rng);
      next.push(res.aWins ? a : b);
    }
    cur = next;
  }
  return cur[0];
}

function buildPref32Tournament(eventId, yearNum, st) {
  const s = st || state;
  const def = PREF_TOURNAMENT_DEFS[eventId];
  const pref = (s && s.homePref) ? s.homePref : '千葉';
  const ms = (s && s.masterSeed) ? s.masterSeed : 1234567;
  const enemies = generatePrefEnemySchools(pref, ms, yearNum).slice(0, 31);
  const myPwr = (typeof getTeamPower === 'function' && s && Array.isArray(s.players) && s.players.length > 0) ? getTeamPower() : 55;
  const myTeam = {
    id: 'MY_TEAM',
    name: getMySchoolName(s),
    pref,
    rank: (s && s.schoolRank) ? s.schoolRank : '弱小',
    power: myPwr,
    isMyTeam: true
  };
  const teams = [myTeam, ...enemies];
  const drawRng = mulberry32(hashSeedStr(`${ms}|draw|${eventId}|${pref}|y${yearNum}`));
  for (let i = teams.length - 1; i > 0; i--) {
    const j = Math.floor(drawRng() * (i + 1));
    const tmp = teams[i]; teams[i] = teams[j]; teams[j] = tmp;
  }
  const myTeamIdx = teams.findIndex(t => t.isMyTeam);
  const rounds = [];
  // Round 1: 16 matches
  const r1 = [];
  for (let i = 0; i < 32; i += 2) {
    r1.push({ a: i, b: i + 1, winner: null, scoreA: null, scoreB: null });
  }
  rounds.push(r1);
  // Rounds 2..5
  let cnt = 8;
  while (cnt >= 1) {
    const arr = [];
    for (let i = 0; i < cnt; i++) {
      arr.push({ a: null, b: null, winner: null, scoreA: null, scoreB: null });
    }
    rounds.push(arr);
    cnt = Math.floor(cnt / 2);
  }
  return {
    year: yearNum || 1,
    eventId,
    eventName: def ? def.eventName : '県大会',
    type: 'pref32',
    pref,
    status: 'pending',
    nextRound: 1,
    myStartRound: 1,
    myTeamIdx,
    completedWeekIndex: null,
    teams,
    rounds
  };
}

function buildNational49Tournament(eventId, yearNum, st) {
  const s = st || state;
  const def = NATIONAL_TOURNAMENT_DEFS[eventId];
  const homePref = (s && s.homePref) ? s.homePref : '千葉';
  const ms = (s && s.masterSeed) ? s.masterSeed : 1234567;
  const simSeasonTag = eventId === 'koshien' ? 'summer_nat_rep' : 'autumn_nat_rep';
  const myPwr = (typeof getTeamPower === 'function' && s && Array.isArray(s.players) && s.players.length > 0) ? getTeamPower() : 55;
  const myTeam = {
    id: 'MY_TEAM',
    name: getMySchoolName(s),
    pref: homePref,
    repLabel: homePref === '北海道' ? '南北海道' : (homePref === '東京' ? '西東京' : homePref),
    rank: (s && s.schoolRank) ? s.schoolRank : '弱小',
    power: myPwr,
    isMyTeam: true
  };

  const teams = [];
  PREFECTURES.forEach(pf => {
    if (pf === '北海道' || pf === '東京') {
      const labels = pf === '北海道' ? ['北北海道', '南北海道'] : ['東東京', '西東京'];
      if (pf === homePref) {
        const otherChamp = simulateQuickPrefChampion(pf, yearNum, ms, `${simSeasonTag}_slot0`);
        teams.push({ ...otherChamp, repLabel: labels[0] });
        teams.push({ ...myTeam, repLabel: labels[1] });
      } else {
        const c0 = simulateQuickPrefChampion(pf, yearNum, ms, `${simSeasonTag}_slot0`);
        let c1 = simulateQuickPrefChampion(pf, yearNum, ms, `${simSeasonTag}_slot1`);
        if (c1.name === c0.name) {
          const allPf = generatePrefEnemySchools(pf, ms, yearNum).filter(x => x.name !== c0.name);
          c1 = allPf[0] || c1;
        }
        teams.push({ ...c0, repLabel: labels[0] });
        teams.push({ ...c1, repLabel: labels[1] });
      }
    } else {
      if (pf === homePref) {
        teams.push({ ...myTeam, repLabel: pf });
      } else {
        const c = simulateQuickPrefChampion(pf, yearNum, ms, `${simSeasonTag}_rep`);
        teams.push({ ...c, repLabel: pf });
      }
    }
  });

  // 49校を抽選シャッフル
  const drawRng = mulberry32(hashSeedStr(`${ms}|draw|${eventId}|${homePref}|y${yearNum}`));
  for (let i = teams.length - 1; i > 0; i--) {
    const j = Math.floor(drawRng() * (i + 1));
    const tmp = teams[i]; teams[i] = teams[j]; teams[j] = tmp;
  }
  const myTeamIdx = teams.findIndex(t => t.isMyTeam);

  // 49校形式：
  // 1回戦（17試合・34校：teams[0..33]）
  // 2回戦（16試合・32枠）：
  //   試合0: a=R1[0]勝者, b=R1[16]勝者
  //   試合1..15: a=R1[i]勝者, b=シード校 teams[34 + (i - 1)]（計15校）
  const r1 = [];
  for (let i = 0; i < 17; i++) {
    r1.push({ a: i * 2, b: i * 2 + 1, winner: null, scoreA: null, scoreB: null });
  }
  const r2 = [];
  r2.push({ a: null, b: null, winner: null, scoreA: null, scoreB: null, fromR1A: 0, fromR1B: 16 });
  for (let i = 1; i < 16; i++) {
    r2.push({ a: null, b: 34 + (i - 1), winner: null, scoreA: null, scoreB: null, fromR1A: i, fromR1B: null });
  }
  const r3 = Array.from({ length: 8 }, () => ({ a: null, b: null, winner: null, scoreA: null, scoreB: null }));
  const r4 = Array.from({ length: 4 }, () => ({ a: null, b: null, winner: null, scoreA: null, scoreB: null }));
  const r5 = Array.from({ length: 2 }, () => ({ a: null, b: null, winner: null, scoreA: null, scoreB: null }));
  const r6 = [{ a: null, b: null, winner: null, scoreA: null, scoreB: null }];

  const myStartRound = myTeamIdx < 34 ? 1 : 2;
  const entry = {
    year: yearNum || 1,
    eventId,
    eventName: def ? def.eventName : '全国大会',
    type: 'national49',
    status: 'pending',
    nextRound: myStartRound,
    myStartRound,
    myTeamIdx,
    completedWeekIndex: null,
    teams,
    rounds: [r1, r2, r3, r4, r5, r6]
  };

  // 2回戦組（1回戦シード）の場合は、1回戦17試合を先に自動シミュレーションして2回戦の対戦相手を確定させる
  if (myStartRound === 2) {
    resolveRoundCpuMatches(entry, 1, s);
  }
  return entry;
}

function propagateBracketRound(entry, roundNum) {
  const rIdx = roundNum - 1;
  const curRound = entry.rounds[rIdx];
  const nextRound = entry.rounds[rIdx + 1];
  if (!curRound || !nextRound) return;

  if (entry.type === 'national49' && roundNum === 1) {
    for (let i = 0; i < nextRound.length; i++) {
      const nm = nextRound[i];
      if (typeof nm.fromR1A === 'number' && curRound[nm.fromR1A] && curRound[nm.fromR1A].winner !== null) {
        nm.a = curRound[nm.fromR1A].winner;
      }
      if (typeof nm.fromR1B === 'number' && curRound[nm.fromR1B] && curRound[nm.fromR1B].winner !== null) {
        nm.b = curRound[nm.fromR1B].winner;
      }
    }
    return;
  }

  for (let i = 0; i < nextRound.length; i++) {
    const mA = curRound[i * 2];
    const mB = curRound[i * 2 + 1];
    if (mA && mA.winner !== null) nextRound[i].a = mA.winner;
    if (mB && mB.winner !== null) nextRound[i].b = mB.winner;
  }
}

function resolveRoundCpuMatches(entry, roundNum, st) {
  if (!entry || !Array.isArray(entry.rounds)) return;
  const rIdx = roundNum - 1;
  const curRound = entry.rounds[rIdx];
  if (!curRound) return;
  const ms = (st && st.masterSeed) ? st.masterSeed : (state && state.masterSeed ? state.masterSeed : 1234567);
  const rng = mulberry32(hashSeedStr(`${ms}|sim|${entry.eventId}|y${entry.year}|r${roundNum}`));

  for (let i = 0; i < curRound.length; i++) {
    const m = curRound[i];
    if (m.winner !== null) continue;
    if (m.a === null || m.b === null) continue;
    // 自チームが関わる試合はここでは自動決定しない（敗退後の残り消化を除く）
    if ((m.a === entry.myTeamIdx || m.b === entry.myTeamIdx) && entry.status !== 'eliminated') continue;
    const tA = entry.teams[m.a];
    const tB = entry.teams[m.b];
    const res = simulateCpuBracketMatch(tA, tB, rng);
    m.scoreA = res.scoreA;
    m.scoreB = res.scoreB;
    m.winner = res.aWins ? m.a : m.b;
  }
  propagateBracketRound(entry, roundNum);
}

function resolveAllRemainingCpuRounds(entry, fromRound, st) {
  if (!entry || !Array.isArray(entry.rounds)) return;
  for (let r = fromRound; r <= entry.rounds.length; r++) {
    resolveRoundCpuMatches(entry, r, st);
  }
}

function recordMyBracketMatchResult(entry, roundNum, myTotal, oppTotal, st) {
  if (!entry || !Array.isArray(entry.rounds)) return;
  const rIdx = roundNum - 1;
  const curRound = entry.rounds[rIdx];
  if (!curRound) return;
  const myMatch = curRound.find(m => m.a === entry.myTeamIdx || m.b === entry.myTeamIdx);
  if (myMatch) {
    const myIsA = myMatch.a === entry.myTeamIdx;
    const oppIdx = myIsA ? myMatch.b : myMatch.a;
    const win = myTotal > oppTotal;
    myMatch.scoreA = myIsA ? myTotal : oppTotal;
    myMatch.scoreB = myIsA ? oppTotal : myTotal;
    myMatch.winner = win ? entry.myTeamIdx : oppIdx;
  }
  // 同回戦の他校試合をすべて確定して次回戦へ勝ち上げ
  resolveRoundCpuMatches(entry, roundNum, st);
}

function getMyOpponentInBracket(entry, roundNum) {
  if (!entry || !Array.isArray(entry.rounds)) return null;
  const curRound = entry.rounds[roundNum - 1];
  if (!curRound) return null;
  const myMatch = curRound.find(m => m.a === entry.myTeamIdx || m.b === entry.myTeamIdx);
  if (!myMatch) return null;
  const oppIdx = myMatch.a === entry.myTeamIdx ? myMatch.b : myMatch.a;
  if (oppIdx === null || oppIdx === undefined) return null;
  return entry.teams[oppIdx] || null;
}

function createInitialPrefTournaments(yearNum) {
  // 遅延生成（大会開始時に所在地県とマスターシードから抽選）
  return {};
}

function getPrefTournamentState(eventId, st, yearNum) {
  const s = st || state;
  const y = yearNum || (Math.floor((s.weekIndex || 0) / 48) + 1);
  if (!s.prefTournaments || typeof s.prefTournaments !== 'object') {
    s.prefTournaments = {};
  }
  let entry = s.prefTournaments[eventId];
  if (!entry || typeof entry !== 'object' || entry.year !== y || !Array.isArray(entry.rounds) || !Array.isArray(entry.teams) || entry.teams.length < 32) {
    entry = buildPref32Tournament(eventId, y, s);
    s.prefTournaments[eventId] = entry;
  }
  return entry;
}

function getNationalTournamentState(eventId, st, yearNum) {
  const s = st || state;
  const y = yearNum || (Math.floor((s.weekIndex || 0) / 48) + 1);
  if (!s.nationalTournaments || typeof s.nationalTournaments !== 'object') {
    s.nationalTournaments = {};
  }
  let entry = s.nationalTournaments[eventId];
  if (!entry || typeof entry !== 'object' || entry.year !== y || !Array.isArray(entry.rounds) || !Array.isArray(entry.teams) || entry.teams.length < 49) {
    entry = buildNational49Tournament(eventId, y, s);
    s.nationalTournaments[eventId] = entry;
  }
  return entry;
}

function getBracketTournamentState(eventId, st, yearNum) {
  if (isPrefTournamentId(eventId)) return getPrefTournamentState(eventId, st, yearNum);
  if (isNationalTournamentId(eventId)) return getNationalTournamentState(eventId, st, yearNum);
  return null;
}

function getPrefTournamentDefForWeekInYear(weekInYear) {
  for (let i = 0; i < PREF_TOURNAMENT_IDS.length; i++) {
    const def = PREF_TOURNAMENT_DEFS[PREF_TOURNAMENT_IDS[i]];
    if (def.weekRounds[weekInYear]) return def;
  }
  return null;
}

function getNationalTournamentDefForWeekInYear(weekInYear) {
  for (let i = 0; i < NATIONAL_TOURNAMENT_IDS.length; i++) {
    const def = NATIONAL_TOURNAMENT_DEFS[NATIONAL_TOURNAMENT_IDS[i]];
    if (def.weeks.includes(weekInYear)) return def;
  }
  return null;
}

function getNationalWeekRounds(def, tState, weekInYear) {
  const map = (tState && tState.myStartRound === 2) ? def.weekRoundsStart2 : def.weekRoundsStart1;
  return map[weekInYear] || null;
}

// 現在の週における大会（県大会・夏の全国大会・春の全国大会）の状況を返す（大会週でなければ null）
function getPrefTournamentWeekInfo(weekIndex, st) {
  const s = st || state;
  const wIdx = typeof weekIndex === 'number' ? weekIndex : (s.weekIndex || 0);
  const weekInYear = wIdx % 48;
  const yearNum = Math.floor(wIdx / 48) + 1;

  let def = getPrefTournamentDefForWeekInYear(weekInYear);
  let isNat = false;
  if (!def) {
    const nDef = getNationalTournamentDefForWeekInYear(weekInYear);
    if (nDef) {
      const flags = getEventFlags(s);
      if (nDef.requires === 'summerPrefWon' && !flags.summerPrefWon) return null;
      if (nDef.requires === 'autumnPrefWon' && !flags.autumnPrefWon) return null;
      def = nDef;
      isNat = true;
    }
  }
  if (!def) return null;

  const tState = isNat
    ? getNationalTournamentState(def.eventId, s, yearNum)
    : getPrefTournamentState(def.eventId, s, yearNum);
  const weekRounds = isNat ? getNationalWeekRounds(def, tState, weekInYear) : def.weekRounds[weekInYear];
  if (!weekRounds || weekRounds.length === 0) return null;
  const maxRoundThisWeek = weekRounds[weekRounds.length - 1];

  // 以前の週ですでに敗退・優勝済みなら通常週に戻る
  if (tState.status === 'eliminated' || tState.status === 'won') {
    if (tState.completedWeekIndex === wIdx) {
      return {
        eventId: def.eventId,
        eventName: def.eventName,
        isNational: isNat,
        weekDone: true,
        status: tState.status,
        nextRound: tState.nextRound,
        match: null
      };
    }
    return null;
  }

  // 今週の予定回戦がすべて終了（勝ち上がり済み）
  if (tState.nextRound > maxRoundThisWeek) {
    return {
      eventId: def.eventId,
      eventName: def.eventName,
      isNational: isNat,
      weekDone: true,
      status: tState.status,
      nextRound: tState.nextRound,
      match: null
    };
  }

  // 今週プレイすべき回戦がある場合
  const round = tState.nextRound;
  if (weekRounds.includes(round)) {
    // 念のため前回戦のCPU結果が未反映なら確定させる
    if (round > 1) resolveRoundCpuMatches(tState, round - 1, s);
    const roundLabel = getTournamentRoundLabel(def.eventId, round);
    const oppObj = getMyOpponentInBracket(tState, round);
    const oppSchool = oppObj ? oppObj.name : '代表校';
    const oppPower = oppObj ? oppObj.power : 60;
    const oppPref = oppObj ? (oppObj.pref || '') : '';
    const oppRepLabel = oppObj ? (oppObj.repLabel || oppObj.pref || '') : '';
    const oppSchoolIdx = (oppObj && typeof oppObj.schoolIdx === 'number') ? oppObj.schoolIdx : null;
    const oppDisplay = (isNat && oppRepLabel) ? `${oppSchool}（${oppRepLabel}）` : oppSchool;
    return {
      eventId: def.eventId,
      eventName: def.eventName,
      isNational: isNat,
      weekDone: false,
      status: tState.status,
      nextRound: round,
      match: {
        eventId: def.eventId,
        eventName: def.eventName,
        isNational: isNat,
        tournamentRound: round,
        roundLabel,
        oppSchool,
        oppPref,
        oppSchoolIdx,
        oppDisplay,
        oppName: `【${def.eventName} ${roundLabel}】${oppSchool}`,
        oppPower
      }
    };
  }
  return null;
}

function isPrefTournamentWeekLocked(st) {
  const s = st || state;
  return Boolean(getPrefTournamentWeekInfo(s.weekIndex, s));
}

function isFixedTournamentWeekDone(st) {
  const s = st || state;
  return typeof s.fixedTournamentDoneWeek === 'number' && s.fixedTournamentDoneWeek === s.weekIndex;
}

function isTournamentMatch(m) {
  return Boolean(m && m.eventId && TOURNAMENT_EVENT_IDS.has(m.eventId));
}

function getEventFlags(st) {
  const s = st || state;
  if (!s.eventFlags || typeof s.eventFlags !== 'object') {
    s.eventFlags = { summerPrefWon: false, autumnPrefWon: false };
  }
  return s.eventFlags;
}

function getScheduledEventForWeek(weekInYear, st) {
  const ev = YEARLY_FIXED_EVENT_MATCHES[weekInYear];
  if (!ev) return null;
  const flags = getEventFlags(st);
  if (ev.requires === 'summerPrefWon' && !flags.summerPrefWon) return null;
  if (ev.requires === 'autumnPrefWon' && !flags.autumnPrefWon) return null;
  return ev;
}

function getNextUpcomingEventLabel(st) {
  const s = st || state;
  const curW = (s.weekIndex || 0) % 48;
  const yearNum = Math.floor((s.weekIndex || 0) / 48) + 1;
  const months = ['4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月'];
  const flags = getEventFlags(s);
  for (let i = 0; i < YEARLY_EVENT_WEEKS_ORDER.length; i++) {
    const w = YEARLY_EVENT_WEEKS_ORDER[i];
    if (w < curW) continue;
    const pDef = getPrefTournamentDefForWeekInYear(w);
    if (pDef) {
      const existing = s.prefTournaments && s.prefTournaments[pDef.eventId];
      if (existing && existing.year === yearNum) {
        if (existing.status === 'eliminated' || existing.status === 'won') continue;
        const rounds = pDef.weekRounds[w];
        if (existing.nextRound > rounds[rounds.length - 1]) continue;
        const mLabel = `${months[Math.floor(w / 4) % 12]}${(w % 4) + 1}週`;
        const rLabel = getTournamentRoundLabel(pDef.eventId, Math.max(existing.nextRound, rounds[0]));
        return `${mLabel}: ${pDef.eventName} ${rLabel}`;
      } else {
        const rounds = pDef.weekRounds[w];
        const mLabel = `${months[Math.floor(w / 4) % 12]}${(w % 4) + 1}週`;
        const rLabel = getTournamentRoundLabel(pDef.eventId, rounds[0]);
        return `${mLabel}: ${pDef.eventName} ${rLabel}`;
      }
    }
    const nDef = getNationalTournamentDefForWeekInYear(w);
    if (nDef) {
      if (nDef.requires === 'summerPrefWon' && !flags.summerPrefWon) continue;
      if (nDef.requires === 'autumnPrefWon' && !flags.autumnPrefWon) continue;
      const existing = s.nationalTournaments && s.nationalTournaments[nDef.eventId];
      if (existing && existing.year === yearNum) {
        if (existing.status === 'eliminated' || existing.status === 'won') continue;
        const rounds = getNationalWeekRounds(nDef, existing, w);
        if (!rounds || existing.nextRound > rounds[rounds.length - 1]) continue;
        const mLabel = `${months[Math.floor(w / 4) % 12]}${(w % 4) + 1}週`;
        const rLabel = getTournamentRoundLabel(nDef.eventId, Math.max(existing.nextRound, rounds[0]));
        return `${mLabel}: ${nDef.eventName} ${rLabel}`;
      } else {
        const mLabel = `${months[Math.floor(w / 4) % 12]}${(w % 4) + 1}週`;
        return `${mLabel}: ${nDef.eventName}`;
      }
    }
    const sEv = getSeasonalEventDefForWeek(w);
    if (sEv) {
      if (w === curW && s.lastSeasonalEventWeek === s.weekIndex) continue;
      const mLabel = `${months[Math.floor(w / 4) % 12]}${(w % 4) + 1}週`;
      return `${mLabel}: ${sEv.name}`;
    }
    const ev = getScheduledEventForWeek(w, s);
    if (!ev) continue;
    const mLabel = `${months[Math.floor(w / 4) % 12]}${(w % 4) + 1}週`;
    return `${mLabel}: ${ev.eventName}`;
  }
  return '4月1週: 新年度';
}

function buildThirdYearRetirementPlan(reasonTitle) {
  const retiring = state.players
    .filter(p => p.grade === 3)
    .map(p => ({
      id: p.id,
      name: p.name,
      pos: p.pos,
      role: p.role,
      face: (typeof FaceSystem !== 'undefined' && FaceSystem.ensureFace)
        ? cloneFaceObj(FaceSystem.ensureFace(p))
        : cloneFaceObj(p.face),
      hair: p.hair,
      hairColor: p.hairColor,
      skin: p.skin,
      rank: getRank(getPlayerOverall(p))
    }));
  if (retiring.length === 0) return null;
  return {
    reasonTitle: reasonTitle || '夏の大会終了',
    retiring
  };
}

function applyThirdYearRetirement(plan, opts) {
  const silent = Boolean(opts && opts.silent);
  syncPlayersSnapshotToYearHistory(state);
  const retiringPlayers = state.players.filter(p => p.grade === 3);
  const retiredIdSet = new Set(retiringPlayers.map(p => p.id));
  const retiredCount = retiredIdSet.size;
  if (retiredCount > 0) {
    if (typeof archiveRetiringPlayersAsGraduates === 'function') {
      archiveRetiringPlayersAsGraduates(retiringPlayers, state, (plan && plan.reasonTitle) || '3年生退部');
    }
    state.players = state.players.filter(p => p.grade < 3);
    rebuildLineupAfterGraduation(retiredIdSet);
    addLog(`💐 3年生${retiredCount}名が退部しました。新チームがスタート！`, 'event');
  }
  state.pendingRetireReport = null;
  if (!silent) {
    playTone(740, 0.14);
    saveState();
    switchTab('home');
    renderAll();
  }
  return retiredCount;
}

function simulateSkippedFixedEventMatch(eventDef, statTotalsById, learnedById) {
  ensureValidLineup();
  const prevMatch = state.match;
  state.match = {
    oppName: eventDef.oppName,
    oppPower: eventDef.oppPower,
    eventId: eventDef.eventId || null,
    tournamentRound: eventDef.tournamentRound || null,
    oppSchool: eventDef.oppSchool || null,
    oppPref: eventDef.oppPref || null,
    oppSchoolIdx: (typeof eventDef.oppSchoolIdx === 'number') ? eventDef.oppSchoolIdx : null,
    oppYear: Math.floor((state.weekIndex || 0) / 48) + 1,
    inning: 1,
    isTop: true,
    outs: 0,
    balls: 0,
    strikes: 0,
    bases: [null, null, null],
    batterIdx: 0,
    oppBatterIdx: 0,
    speed: 'normal',
    denreiUsedThisHalf: false,
    lastPlayText: 'プレイボール！（DH制）',
    myScores: [0, null, null, null, null, null, null],
    oppScores: [null, null, null, null, null, null, null],
    myTotal: 0,
    oppTotal: 0,
    denrei: null,
    lastResult: null,
    matchGrowths: [],
    matchGrowthRaw: [],
    silentAutoSim: true,
    finished: false,
    logs: []
  };
  let guard = 0;
  while (state.match && !state.match.finished && guard < 5000) {
    guard += 1;
    stepMatchPlay({ skipMode: true });
  }
  if (state.match && !state.match.finished) {
    const mm = state.match;
    if (isTournamentMatch(mm) && mm.myTotal === mm.oppTotal) {
      if (Math.random() < 0.5) {
        while (mm.myScores.length < mm.inning) mm.myScores.push(0);
        mm.myScores[mm.inning - 1] = (mm.myScores[mm.inning - 1] || 0) + 1;
        mm.myTotal += 1;
      } else {
        while (mm.oppScores.length < mm.inning) mm.oppScores.push(0);
        mm.oppScores[mm.inning - 1] = (mm.oppScores[mm.inning - 1] || 0) + 1;
        mm.oppTotal += 1;
      }
    }
    finishMatch();
  }
  const m = state.match;
  state.match = prevMatch;
  if (!m) return null;

  if (statTotalsById && Array.isArray(m.matchGrowthRaw)) {
    m.matchGrowthRaw.forEach(item => {
      if (!statTotalsById[item.playerId]) statTotalsById[item.playerId] = {};
      statTotalsById[item.playerId][item.label] = Math.round(((statTotalsById[item.playerId][item.label] || 0) + item.delta) * 10) / 10;
      if (learnedById && Array.isArray(item.learned) && item.learned.length > 0) {
        if (!learnedById[item.playerId]) learnedById[item.playerId] = [];
        learnedById[item.playerId].push(...item.learned);
      }
    });
  }

  const win = m.myTotal > m.oppTotal;
  const draw = m.myTotal === m.oppTotal;
  const outcomeTxt = win ? '勝利！' : (draw ? '引き分け' : '惜敗…');
  const logType = win ? 'good' : (draw ? 'normal' : 'event');
  const rTxt = eventDef.roundLabel ? ` ${eventDef.roundLabel}` : '';
  const abExtra = (Array.isArray(m.specialAbilityGains) && m.specialAbilityGains.length > 0)
    ? ` 🌟特能:${m.specialAbilityGains.map(a => `${a.playerName}(${a.newName})`).join('・')}`
    : '';
  const awkExtra = (Array.isArray(m.specialAwakenings) && m.specialAwakenings.length > 0)
    ? ` ✨覚醒:${m.specialAwakenings.map(a => a.name).join('・')}`
    : '';
  const msg = `⚾ ${eventDef.eventName}${rTxt} ${getMySchoolName(state)} ${m.myTotal}-${m.oppTotal} ${eventDef.oppSchool}（${outcomeTxt}）${abExtra}${awkExtra}`;
  addLog(msg, (awkExtra || win) ? 'good' : (draw ? 'normal' : 'event'));
  return { msg, win, triggersRetirement: Boolean(m.triggersRetirement), retirementReason: m.retirementReason || null };
}

function simulateSkippedPrefTournamentWeek(weekIndex, statTotalsById, learnedById, actionsArr, onRetire) {
  let guard = 0;
  while (guard < 6) {
    guard += 1;
    const info = getPrefTournamentWeekInfo(weekIndex, state);
    if (!info || info.weekDone || !info.match) break;
    const matchDef = info.match;
    const simRes = simulateSkippedFixedEventMatch(matchDef, statTotalsById, learnedById);
    if (simRes && simRes.msg && Array.isArray(actionsArr)) {
      actionsArr.push(simRes.msg);
    }
    if (simRes && simRes.triggersRetirement && typeof onRetire === 'function') {
      onRetire(simRes.retirementReason || `${matchDef.eventName}終了`, matchDef.eventName);
    }
    if (!simRes || !simRes.win) break;
  }
}

function executeSkipToTargetWeek(targetWeekIndex, destLabel, opts) {
  const crossesNewYear = Boolean(opts && opts.crossesNewYear);
  const nextYearNum = (opts && opts.nextYearNum) || (Math.floor(targetWeekIndex / 48) + 1);
  const isMarchEnd = Boolean(opts && opts.isMarchEnd);
  if (typeof targetWeekIndex !== 'number' || state.weekIndex >= targetWeekIndex) return;

  const prevWeekLabel = getCalendarLabel(state.weekIndex);
  const prevActions = Array.isArray(state.weekActions) ? [...state.weekActions] : [];
  const weeksSkipped = targetWeekIndex - state.weekIndex;
  const bonus = (getFacilityLevel(state.schoolRank) - 1) * 0.05;

  let skippedRetirePlan = null;
  const initialCondById = {};
  const statTotalsById = {};
  const learnedById = {};
  state.players.forEach(p => {
    initialCondById[p.id] = getPlayerCondition(p);
    statTotalsById[p.id] = {};
    learnedById[p.id] = [];
  });

  const handleSkippedFixedEvent = (ev) => {
    if (!ev) return;
    const simRes = simulateSkippedFixedEventMatch(ev, statTotalsById, learnedById);
    if (simRes && simRes.msg) prevActions.push(simRes.msg);
    if (simRes && simRes.triggersRetirement) {
      if (!skippedRetirePlan) {
        const rPlan = buildThirdYearRetirementPlan(simRes.retirementReason || `${ev.eventName}終了`);
        if (rPlan) {
          rPlan.alreadyApplied = true;
          skippedRetirePlan = rPlan;
        }
      }
      const retiredCnt = applyThirdYearRetirement(null, { silent: true });
      if (retiredCnt > 0) {
        prevActions.push(`💐 ${ev.eventName}の結果を受け、3年生${retiredCnt}名が退部（新チーム始動）`);
      }
    }
  };

  const handleSkippedRetire = (reason, evName) => {
    if (!skippedRetirePlan) {
      const rPlan = buildThirdYearRetirementPlan(reason || `${evName}終了`);
      if (rPlan) {
        rPlan.alreadyApplied = true;
        skippedRetirePlan = rPlan;
      }
    }
    const retiredCnt = applyThirdYearRetirement(null, { silent: true });
    if (retiredCnt > 0) {
      prevActions.push(`💐 ${evName}の結果を受け、3年生${retiredCnt}名が退部（新チーム始動）`);
    }
  };

  const handleSkippedGraduateMilestones = (wIdx) => {
    const wInYear = wIdx % 48;
    const yNum = Math.floor(wIdx / 48) + 1;
    if (wInYear === 42 && typeof resolveDraftForYear === 'function') {
      const dr = resolveDraftForYear(yNum, { silent: true, state });
      if (dr && dr.applicants && dr.applicants.length > 0) {
        const hitCnt = dr.applicants.filter(a => a.drafted).length;
        prevActions.push(`📣 【${yNum}年目ドラフト会議】プロ志望${dr.applicants.length}名中 ${hitCnt}名が指名獲得`);
      }
    }
    if (wInYear === 44 && typeof finalizeGraduationForYear === 'function') {
      const gr = finalizeGraduationForYear(yNum, { silent: true, state });
      if (gr && gr.graduateIds && gr.graduateIds.length > 0) {
        prevActions.push(`🌸 【${yNum}年目卒業式】卒業生${gr.graduateIds.length}名の進路が確定`);
      }
    }
  };

  // スキップ開始週そのものに未実施の大会・固定イベント・季節イベントがある場合は素通り扱いで自動確定
  simulateSkippedPrefTournamentWeek(state.weekIndex, statTotalsById, learnedById, prevActions, handleSkippedRetire);
  const startWeekEvent = getScheduledEventForWeek(state.weekIndex % 48, state);
  if (startWeekEvent && !hasPlayedFixedEventThisWeek(startWeekEvent, prevActions)) {
    handleSkippedFixedEvent(startWeekEvent);
  }
  const startSeasonalRes = runSeasonalEventForWeek(state.weekIndex, { silent: true, statTotalsById, learnedById });
  if (startSeasonalRes && startSeasonalRes.summaryLine) {
    prevActions.push(startSeasonalRes.summaryLine);
  }
  handleSkippedGraduateMilestones(state.weekIndex);
  if (typeof maybeTriggerHomecomingEvent === 'function') {
    maybeTriggerHomecomingEvent(state.weekIndex, state);
  }

  for (let step = 0; step < weeksSkipped; step++) {
    state.weekIndex += 1;
    const isNewYearLandingStep = crossesNewYear && state.weekIndex === targetWeekIndex;
    if (!isNewYearLandingStep) {
      state.players.forEach(p => {
        if (!statTotalsById[p.id]) statTotalsById[p.id] = {};
        if (!learnedById[p.id]) learnedById[p.id] = [];
        const condMult = getConditionMult(p);
        const rollSmall = () => Math.round((0.1 + Math.random() * 0.25 + bonus) * condMult * 10) / 10;
        const acc = (label, d) => {
          statTotalsById[p.id][label] = Math.round(((statTotalsById[p.id][label] || 0) + d) * 10) / 10;
        };
        if (p.role === 'pitcher') {
          if (Math.random() < 0.7 && p.velocity < 99) {
            const d = rollSmall(); addStatFloat(p, 'velocity', d); acc('球速', d);
          }
          if (Math.random() < 0.65 && p.control < 99) {
            const d = rollSmall(); addStatFloat(p, 'control', d); acc('制球', d);
          }
          if (Math.random() < 0.55 && p.stamina < 99) {
            const d = rollSmall(); addStatFloat(p, 'stamina', d); acc('スタミナ', d);
          }
          if (Math.random() < 0.55 && p.breakingVal < 99) {
            const d = rollSmall();
            const res = addStatFloat(p, 'breakingVal', d);
            acc('変化球', d);
            if (res.learned.length) learnedById[p.id].push(...res.learned);
          }
        } else {
          if (Math.random() < 0.7 && p.meet < 99) {
            const d = rollSmall(); addStatFloat(p, 'meet', d); acc('ミート', d);
          }
          if (Math.random() < 0.6 && p.power < 99) {
            const d = rollSmall(); addStatFloat(p, 'power', d); acc('パワー', d);
          }
          if (Math.random() < 0.5 && p.speed < 99) {
            const d = rollSmall(); addStatFloat(p, 'speed', d); acc('走力', d);
          }
          if (Math.random() < 0.6 && p.defense < 99) {
            const d = rollSmall(); addStatFloat(p, 'defense', d); acc('守備', d);
          }
        }
      });
      state.players.forEach(p => {
        p.condition = rollNextCondition(getPlayerCondition(p));
      });
      if (state.weekIndex < targetWeekIndex) {
        simulateSkippedPrefTournamentWeek(state.weekIndex, statTotalsById, learnedById, prevActions, handleSkippedRetire);
        const passedEvent = getScheduledEventForWeek(state.weekIndex % 48, state);
        if (passedEvent) {
          handleSkippedFixedEvent(passedEvent);
        }
        const passedSeasonal = runSeasonalEventForWeek(state.weekIndex, { silent: true, statTotalsById, learnedById });
        if (passedSeasonal && passedSeasonal.summaryLine) {
          prevActions.push(passedSeasonal.summaryLine);
        }
        handleSkippedGraduateMilestones(state.weekIndex);
        if (typeof maybeTriggerHomecomingEvent === 'function') {
          maybeTriggerHomecomingEvent(state.weekIndex, state);
        }
      }
      if ((state.weekIndex % 4) === 0 || state.weekIndex === targetWeekIndex) {
        recordAllPlayersGrowthSnapshot(state, state.weekIndex);
      }
    }
  }

  const growths = [];
  state.players.forEach(p => {
    const totals = statTotalsById[p.id] || {};
    const changes = Object.keys(totals).map(lbl => {
      const val = totals[lbl];
      if (lbl === '変化球' && learnedById[p.id] && learnedById[p.id].length > 0) {
        return `${lbl}+${val.toFixed(1)}(新:${learnedById[p.id].join(',')})`;
      }
      return `${lbl}+${val.toFixed(1)}`;
    });
    if (changes.length > 0) growths.push({ name: p.name, changes });
  });

  const condChanges = [];
  state.players.forEach(p => {
    const oldC = initialCondById[p.id];
    const newC = typeof oldC === 'number' ? getPlayerCondition(p) : oldC;
    if (typeof oldC === 'number' && newC !== oldC) {
      const info = CONDITION_LEVELS[newC];
      condChanges.push({ name: p.name, condId: newC, label: info.label, arrow: info.arrow, color: info.color });
    }
  });

  state.weekActions = [];
  state.ap = 4;
  state.fixedTournamentDoneWeek = null;
  state.pendingPracticeOpp = null;
  state.subMode = null;

  const nextWeekLabel = getCalendarLabel(state.weekIndex);
  if (crossesNewYear) {
    if (typeof finalizeGraduationForYear === 'function' && nextYearNum > 1) {
      finalizeGraduationForYear(nextYearNum - 1, { silent: true, state });
    }
    addLog(`${nextWeekLabel}まで進行（今月をスキップ・${weeksSkipped}週間経過）。新年度へ進みます！`, 'event');
    state.pendingWeekReport = null;
    state.pendingNewYearReport = buildNewYearReportPlan(nextYearNum);
    playTone(740, 0.12);
    saveState();
    switchTab('home');
    renderAll();
    return;
  }

  prevActions.push(`${weeksSkipped}週間スキップ（${nextWeekLabel}まで進行）`);
  addLog(`${nextWeekLabel}まで進行（${weeksSkipped}週間スキップ）。平日練習で${growths.length}名が成長！`, 'normal');
  const landingTournInfo = getPrefTournamentWeekInfo(state.weekIndex, state);
  const landingEv = landingTournInfo ? null : getScheduledEventForWeek(state.weekIndex % 48, state);
  const landingSeasonal = (!landingTournInfo && !landingEv) ? getSeasonalEventDefForWeek(state.weekIndex % 48) : null;
  const landingWInYear = state.weekIndex % 48;
  const landingYearNum = Math.floor(state.weekIndex / 48) + 1;
  const hasGradForLanding = Array.isArray(state.graduates) && state.graduates.some(g => g && g.gradYear === landingYearNum);
  const landingTrigger = null;
  const landingSchedText = (landingTournInfo && landingTournInfo.match)
    ? `${destLabel}に到達！【${landingTournInfo.eventName} ${landingTournInfo.match.roundLabel}】が控えています！ホームの大会ボタンから試合を始めましょう。`
    : landingEv
      ? `${destLabel}に到達！${landingEv.scheduleText}`
      : landingSeasonal
        ? `${destLabel}に到達！${landingSeasonal.scheduleNotice}`
        : (landingWInYear === 42 && hasGradForLanding)
          ? `${destLabel}に到達！📣【プロ野球ドラフト会議】の発表があります！（OKで確認）`
          : (landingWInYear === 44 && hasGradForLanding)
            ? `${destLabel}に到達！🌸【卒業式】が執り行われます！（OKで卒業生を見送りましょう）`
            : (isMarchEnd
              ? '3月第4週に到達しました。この週を終えると新年度（進級・入部）へ進みます。'
              : `${destLabel}に到達しました。平日は自動練習が進行し、土日に4回行動できます。`);
  state.pendingWeekReport = {
    prevWeekLabel,
    nextWeekLabel,
    prevActions,
    scheduleText: landingSchedText,
    growths,
    condChanges,
    triggerMatch: landingTrigger
  };
  if (skippedRetirePlan) {
    state.pendingRetireReport = skippedRetirePlan;
  }
  playTone(660, 0.1);
  saveState();
  switchTab('home');
  renderAll();
}

function executeSkipToDestination(mode) {
  const dest = PROGRESS_SKIP_DESTINATIONS[mode];
  if (!dest) return;
  const curYearIdx = Math.floor(state.weekIndex / 48);
  const targetWeekIndex = curYearIdx * 48 + dest.targetWeekInYear;
  executeSkipToTargetWeek(targetWeekIndex, dest.label, {
    crossesNewYear: false,
    isMarchEnd: dest.targetWeekInYear === 47
  });
}

function executeSkipToNextMonth() {
  const mInfo = getNextMonthSkipInfo(state.weekIndex);
  executeSkipToTargetWeek(mInfo.targetWeekIndex, mInfo.label, {
    crossesNewYear: mInfo.crossesNewYear,
    nextYearNum: mInfo.nextYearNum,
    isMarchEnd: false
  });
}

function executeSkipToMarch() {
  executeSkipToDestination('march');
}

