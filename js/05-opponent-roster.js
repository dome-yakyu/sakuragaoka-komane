// =========================================================================
// === Ver1.6.2: Deterministic Seed-Based Opponent Player Generation ===
// =========================================================================
const OPPONENT_BASE_YEAR = 2026;
const OPP_LAST_NAMES = [
  '佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤',
  '吉田', '山田', '佐々木', '山口', '松本', '井上', '木村', '林', '斎藤', '清水',
  '山崎', '森', '池田', '橋本', '阿部', '石川', '山下', '中島', '石井', '小川',
  '前田', '岡田', '長谷川', '藤田', '後藤', '近藤', '村上', '遠藤', '青木', '坂本',
  '斉藤', '福田', '太田', '西村', '藤井', '金子', '岡本', '中野', '原田', '小野',
  '田村', '竹内', '和田', '中山', '石田', '上田', '森田', '原', '柴田', '酒井'
];
const OPP_FIRST_NAMES = [
  '陽菜', '結衣', '芽依', '紬', '凛', '葵', '心春', '美桜', '莉子', '花音',
  '彩葉', '詩', '杏', '琴音', '真央', '楓', '咲良', '柚希', '優奈', '美月',
  '千尋', '日向', '菜月', '遥', '沙織', '真奈', '実桜', '華', '七海', '涼花',
  '結菜', '愛莉', '美羽', '心美', '百花', '紗希', '彩花', 'ひなた', 'さくら', 'みお',
  'あかり', 'ほのか', 'かすみ', 'みずき', 'はるか', 'なつみ', 'あおい', 'ゆい', 'りん', 'ここな',
  '梨花', '夏帆', '優花', '知佳', '千夏', '由依', '莉奈', '桃香', '朱里', '澄玲'
];
const OPP_PERSONALITIES = ['熱血', 'クール', '真面目', 'お調子者'];
const OPP_HAIRS = ['ponytail', 'bob', 'short', 'long', 'twin'];
const OPP_HAIR_COLORS = ['#23293a', '#3b2b27', '#4a3228', '#22222c', '#5c3b2e'];
const OPP_SKINS = ['#fde2cf', '#fce0cc', '#ffe7d6', '#fadcc6'];
// slot 0 = 投手, slot 1..8 = 守備野手8人, slot 9 = DH打者
const OPP_DEFENDER_POSITIONS = ['捕', '一', '二', '三', '遊', '左', '中', '右'];
const OPP_DH_BASE_POSITIONS = ['一', '左', '右', '三'];

// セーブ非対象のメモリ限定キャッシュ（セーブに相手選手データは一切保存しない）
const oppRosterMemCache = new Map();

function resolveOppSchoolIdentity(m, st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  const masterSeed = (s && typeof s.masterSeed === 'number' && s.masterSeed > 0) ? s.masterSeed : 1234567;
  const weekIdx = (s && typeof s.weekIndex === 'number') ? s.weekIndex : 0;
  const yearNum = (m && typeof m.oppYear === 'number' && m.oppYear >= 1)
    ? Math.floor(m.oppYear)
    : (Math.floor(weekIdx / 48) + 1);
  const currentYear = OPPONENT_BASE_YEAR + (yearNum - 1);
  const oppSchool = getOppSchoolName(m || {});
  const oppPower = Math.max(20, Math.min(99, Math.round(Number(m && m.oppPower) || 55)));

  let pref = (m && typeof m.oppPref === 'string' && m.oppPref.trim()) ? m.oppPref.trim() : null;
  let schoolIdx = (m && typeof m.oppSchoolIdx === 'number' && !isNaN(m.oppSchoolIdx)) ? m.oppSchoolIdx : null;

  // 既存セーブの大会試合中など oppPref/oppSchoolIdx が未設定ならトーナメント表から逆引き復元
  if ((pref === null || schoolIdx === null) && m && m.eventId && isBracketTournamentId(m.eventId) && s) {
    const tEntry = getBracketTournamentState(m.eventId, s, yearNum);
    if (tEntry && Array.isArray(tEntry.teams)) {
      const found = tEntry.teams.find(t => t && !t.isMyTeam && t.name === oppSchool);
      if (found) {
        if (found.pref) pref = found.pref;
        if (typeof found.schoolIdx === 'number') schoolIdx = found.schoolIdx;
      }
    }
  }

  // 練習試合・招待試合など学校番号が特定できない場合は、相手校名と強さから決定的にシードを構成
  if (pref === null || schoolIdx === null) {
    pref = `EX_${oppSchool}`;
    schoolIdx = hashSeedStr(`${oppSchool}|${oppPower}`) % 100000;
  }

  return { masterSeed, pref, schoolIdx, yearNum, currentYear, oppSchool, oppPower };
}

function generateSeededOppSubPos(mainPos, rng) {
  const sub = {};
  if (mainPos === '投' || mainPos === 'DH') return sub;
  const pool = FIELDER_POSITIONS.filter(p => p !== mainPos);
  const r = rng();
  const cnt = r < 0.45 ? 1 : (r < 0.78 ? 2 : 0);
  for (let i = 0; i < cnt && pool.length > 0; i++) {
    const idx = Math.floor(rng() * pool.length);
    const sp = pool.splice(idx, 1)[0];
    sub[sp] = 1 + Math.floor(rng() * 3);
  }
  return sub;
}

function assignSeededOppThrowBat(pos, rng) {
  let throwHand = '右';
  if (pos === '投') {
    throwHand = rng() < 0.25 ? '左' : '右';
  } else if (pos === '一' || pos === '左' || pos === '中' || pos === '右') {
    throwHand = rng() < 0.20 ? '左' : '右';
  }
  let batHand = '右';
  if (throwHand === '左') {
    batHand = rng() < 0.85 ? '左' : '右';
  } else {
    const r = rng();
    batHand = r < 0.28 ? '左' : (r < 0.34 ? '両' : '右');
  }
  return { throwHand, batHand };
}

function pickSeededOppPitches(breakingVal, rng) {
  const targetCount = Math.max(1, Math.min(PITCH_CATALOG.length, Math.floor(breakingVal / 10)));
  const pitches = ['st'];
  const pool = PITCH_CATALOG.filter(x => x.id !== 'st').map(x => x.id);
  while (pitches.length < targetCount && pool.length > 0) {
    const idx = Math.floor(rng() * pool.length);
    pitches.push(pool.splice(idx, 1)[0]);
  }
  return pitches;
}

function generateSeededOpponentPlayer(params) {
  const { masterSeed, pref, schoolIdx, entryYear, slot, currentYear, oppPower } = params;
  // 学年 = 現在の年度 - 入学年度 + 1（1〜3年）
  const grade = currentYear - entryYear + 1;
  // 選手の正体は「都道府県＋学校番号＋入学年度＋枠番号＋マスターシード」で一意に決定
  const playerSeedStr = `${pref}|${schoolIdx}|${entryYear}|${slot}|${masterSeed}`;
  const seedHash = hashSeedStr(playerSeedStr);
  const rng = mulberry32(seedHash);

  const isPitcher = slot === 0;
  const isDh = slot === 9;
  const pos = isPitcher
    ? '投'
    : (isDh
        ? OPP_DH_BASE_POSITIONS[Math.floor(rng() * OPP_DH_BASE_POSITIONS.length)]
        : OPP_DEFENDER_POSITIONS[slot - 1]);
  const lineupPos = isPitcher ? '投' : (isDh ? 'DH' : pos);

  const lastName = OPP_LAST_NAMES[Math.floor(rng() * OPP_LAST_NAMES.length)];
  const firstName = OPP_FIRST_NAMES[Math.floor(rng() * OPP_FIRST_NAMES.length)];
  const name = `${lastName} ${firstName}`;
  const personality = OPP_PERSONALITIES[Math.floor(rng() * OPP_PERSONALITIES.length)];
  const hair = OPP_HAIRS[Math.floor(rng() * OPP_HAIRS.length)];
  const hairColor = OPP_HAIR_COLORS[Math.floor(rng() * OPP_HAIR_COLORS.length)];
  const skin = OPP_SKINS[Math.floor(rng() * OPP_SKINS.length)];
  const hands = assignSeededOppThrowBat(pos, rng);
  const subPos = isPitcher ? undefined : generateSeededOppSubPos(pos, rng);

  // 選手固有の素質ばらつき（-6..+6）＋ 学年補正（1年:-3.5 / 2年:0 / 3年:+3.5）
  const talentBias = (rng() - 0.5) * 12;
  const gradeBonus = (grade - 2) * 3.5;
  const base = oppPower + talentBias + gradeBonus;

  const id = -((seedHash % 800000000) + 1000);
  const p = {
    id,
    seedKey: playerSeedStr,
    entryYear,
    slot,
    name,
    grade,
    pos,
    lineupPos,
    role: isPitcher ? 'pitcher' : 'fielder',
    personality,
    throwHand: hands.throwHand,
    batHand: hands.batHand,
    hair,
    hairColor,
    skin
  };

  if (isPitcher) {
    const velOff = (rng() - 0.5) * 14 + 2;
    const ctrlOff = (rng() - 0.5) * 14;
    const staOff = (rng() - 0.5) * 14 + 1;
    const brkOff = (rng() - 0.5) * 14;
    p.velocity = base + velOff;
    p.control = base + ctrlOff;
    p.stamina = base + staOff;
    p.breakingVal = base - 10 + brkOff;
    p.pitches = ['st'];
    p._rawOverall = (p.velocity + p.control + p.stamina) / 3;
  } else {
    // ポジションらしい個性バイアス＋選手固有ばらつき
    const posBias = {
      '捕': { meet: 0,  power: 1,  speed: -4, defense: 4 },
      '一': { meet: 1,  power: 6,  speed: -4, defense: -2 },
      '二': { meet: 2,  power: -4, speed: 3,  defense: 3 },
      '三': { meet: 1,  power: 4,  speed: -2, defense: 1 },
      '遊': { meet: 1,  power: -3, speed: 4,  defense: 4 },
      '左': { meet: 2,  power: 4,  speed: 0,  defense: -2 },
      '中': { meet: 2,  power: -2, speed: 5,  defense: 3 },
      '右': { meet: 1,  power: 3,  speed: 1,  defense: 0 }
    }[pos] || { meet: 0, power: 0, speed: 0, defense: 0 };
    const dhPowerBoost = isDh ? 4 : 0;
    const dhDefPenalty = isDh ? -5 : 0;
    p.meet = base + posBias.meet + (rng() - 0.5) * 14;
    p.power = base + posBias.power + dhPowerBoost + (rng() - 0.5) * 16;
    p.speed = base + posBias.speed + (rng() - 0.5) * 14;
    p.defense = base + posBias.defense + dhDefPenalty + (rng() - 0.5) * 14;
    p.subPos = subPos;
    p.subProg = {};
    p._rawOverall = (p.meet + p.power + p.speed + p.defense) / 4;
  }
  return p;
}

function buildSeededOppBattingOrder(fielders) {
  const remaining = [...fielders];
  const pickBest = (scoreFn) => {
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const p = remaining[i];
      const sc = scoreFn(p);
      if (sc > bestScore || (sc === bestScore && p.slot < remaining[bestIdx].slot)) {
        bestScore = sc;
        bestIdx = i;
      }
    }
    return remaining.splice(bestIdx, 1)[0];
  };
  // 現実的な打順配置（4番→3番→1番→5番→2番→6〜9番）を完全決定的に組み立て
  const bat4 = pickBest(p => p.power * 1.25 + p.meet * 0.75);
  const bat3 = pickBest(p => p.meet * 1.05 + p.power * 0.95);
  const bat1 = pickBest(p => p.speed * 1.15 + p.meet * 0.95);
  const bat5 = pickBest(p => p.power * 1.1 + p.meet * 0.85);
  const bat2 = pickBest(p => p.meet * 1.1 + p.speed * 0.85);
  remaining.sort((a, b) => ((b.meet + b.power + b.speed) - (a.meet + a.power + a.speed)) || (a.slot - b.slot));
  const order = [bat1, bat2, bat3, bat4, bat5, ...remaining];
  order.forEach((p, idx) => { p.battingOrder = idx + 1; });
  return order;
}

function generateOpponentRoster(identity) {
  const { masterSeed, pref, schoolIdx, currentYear, oppPower } = identity;

  // 学校固定の世代サイクル（10枠に3世代をバランス良く決定的に割り当て：1年→2年→3年→卒業→新1年）
  const cycleTemplate = [0, 1, 2, 0, 1, 2, 0, 1, 2, 0];
  const cycleRng = mulberry32(hashSeedStr(`${masterSeed}|opp_cycle|${pref}|${schoolIdx}`));
  for (let i = cycleTemplate.length - 1; i > 0; i--) {
    const j = Math.floor(cycleRng() * (i + 1));
    const tmp = cycleTemplate[i]; cycleTemplate[i] = cycleTemplate[j]; cycleTemplate[j] = tmp;
  }

  const allPlayers = [];
  const usedNames = new Set();
  for (let slot = 0; slot < 10; slot++) {
    const offset = cycleTemplate[slot];
    // diff ∈ {0, 1, 2}: 同枠は3年周期で進級し、4年目(diff=0)に必ず新しい入学年度の1年生に入れ替わる
    const diff = ((currentYear - offset) % 3 + 3) % 3;
    const entryYear = currentYear - diff;
    const p = generateSeededOpponentPlayer({
      masterSeed,
      pref,
      schoolIdx,
      entryYear,
      slot,
      currentYear,
      oppPower
    });
    // 同校10人内でフルネームが万一衝突した場合のみ決定的に下の名前をずらす
    let dupGuard = 0;
    while (usedNames.has(p.name) && dupGuard < 20) {
      dupGuard += 1;
      const altRng = mulberry32(hashSeedStr(`${p.seedKey}|dedup|${dupGuard}`));
      const parts = p.name.split(' ');
      const altFirst = OPP_FIRST_NAMES[Math.floor(altRng() * OPP_FIRST_NAMES.length)];
      p.name = `${parts[0]} ${altFirst}`;
    }
    usedNames.add(p.name);
    allPlayers.push(p);
  }

  // チーム平均が oppPower から大きくずれないように全体シフト補正（個別のばらつき・学年差は維持）
  const rawAvg = allPlayers.reduce((sum, p) => sum + p._rawOverall, 0) / allPlayers.length;
  const shift = oppPower - rawAvg;
  const clampStat = (v, min, max) => Math.round(Math.max(min, Math.min(max, v)) * 10) / 10;

  allPlayers.forEach(p => {
    if (p.role === 'pitcher') {
      p.velocity = clampStat(p.velocity + shift, 20, 99);
      p.control = clampStat(p.control + shift, 20, 99);
      p.stamina = clampStat(p.stamina + shift, 20, 99);
      p.breakingVal = clampStat(p.breakingVal + shift, 11, 95);
      const pitchRng = mulberry32(hashSeedStr(`${p.seedKey}|pitches`));
      p.pitches = pickSeededOppPitches(p.breakingVal, pitchRng);
    } else {
      p.meet = clampStat(p.meet + shift, 18, 99);
      p.power = clampStat(p.power + shift, 18, 99);
      p.speed = clampStat(p.speed + shift, 18, 99);
      p.defense = clampStat(p.defense + shift, 18, 99);
    }
    delete p._rawOverall;
    if (typeof FaceSystem !== 'undefined' && FaceSystem.ensureFace) {
      FaceSystem.ensureFace(p);
    }
  });

  const pitcher = allPlayers[0];
  const fielders = allPlayers.slice(1);
  const defenders = fielders.filter(p => p.lineupPos !== 'DH'); // 野手8人（捕・一・二・三・遊・左・中・右）
  const lineup = buildSeededOppBattingOrder(fielders);
  const defenseAvg = defenders.length > 0
    ? (defenders.reduce((sum, p) => sum + (p.defense || 50), 0) / defenders.length)
    : Math.max(1, Math.min(99, oppPower - 2));

  return { identity, pitcher, lineup, defenders, defenseAvg };
}

function getOppRoster(m, st) {
  const identity = resolveOppSchoolIdentity(m, st);
  const cacheKey = `${identity.masterSeed}|${identity.pref}|${identity.schoolIdx}|${identity.currentYear}|${identity.oppPower}`;
  if (oppRosterMemCache.has(cacheKey)) {
    const cached = oppRosterMemCache.get(cacheKey);
    // FaceSystem初期化後に初回参照された場合に顔を確実に決定生成
    if (typeof FaceSystem !== 'undefined' && FaceSystem.ensureFace) {
      if (!cached.pitcher.face) FaceSystem.ensureFace(cached.pitcher);
      cached.lineup.forEach(p => { if (!p.face) FaceSystem.ensureFace(p); });
    }
    return cached;
  }
  const roster = generateOpponentRoster(identity);
  if (oppRosterMemCache.size > 200) {
    const firstKey = oppRosterMemCache.keys().next().value;
    oppRosterMemCache.delete(firstKey);
  }
  oppRosterMemCache.set(cacheKey, roster);
  return roster;
}

function getOppTeamDefenseAvg(m, st) {
  const roster = getOppRoster(m, st);
  return (roster && typeof roster.defenseAvg === 'number')
    ? roster.defenseAvg
    : Math.max(1, Math.min(99, ((m && m.oppPower) || 55) - 2));
}

