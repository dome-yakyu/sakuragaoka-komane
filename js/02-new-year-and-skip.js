// === 4月新年度処理（卒業・進級・入部・年度リセット） ===
const AUTO_FRESHMAN_LAST_NAMES = [
  '佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤',
  '吉田', '山田', '佐々木', '山口', '松本', '井上', '木村', '林', '斎藤', '清水',
  '山崎', '森', '池田', '橋本', '阿部', '石川', '山下', '中島', '石井', '小川',
  '前田', '岡田', '長谷川', '藤田', '後藤', '近藤', '村上', '遠藤', '青木', '坂本'
];
const AUTO_FRESHMAN_FIRST_NAMES = [
  '陽菜', '結衣', '芽依', '紬', '凛', '葵', '心春', '美桜', '莉子', '花音',
  '彩葉', '詩', '杏', '琴音', '真央', '楓', '咲良', '柚希', '優奈', '美月',
  '千尋', '日向', '菜月', '遥', '沙織', '真奈', '実桜', '華', '七海', '涼花'
];
const AUTO_FRESHMAN_PERSONALITIES = ['熱血', 'クール', '真面目', 'お調子者'];
const AUTO_FRESHMAN_HAIRS = ['ponytail', 'bob', 'short', 'long', 'twin'];
const AUTO_FRESHMAN_HAIR_COLORS = ['#23293a', '#3b2b27', '#4a3228', '#22222c', '#5c3b2e'];
const AUTO_FRESHMAN_SKINS = ['#fde2cf', '#fce0cc', '#ffe7d6', '#fadcc6'];

function getNextPlayerId(players) {
  let maxId = 0;
  (players || []).forEach(p => {
    if (p && typeof p.id === 'number' && p.id > maxId) maxId = p.id;
  });
  if (typeof state !== 'undefined' && state && Array.isArray(state.graduates)) {
    state.graduates.forEach(g => {
      if (g && typeof g.id === 'number' && g.id > maxId) maxId = g.id;
    });
  }
  return maxId + 1;
}

function cloneFaceObj(face) {
  return face ? JSON.parse(JSON.stringify(face)) : null;
}

function collectCommittedScoutsForNewYear() {
  const result = [];
  const seen = new Set();
  const prefMap = state.prefectureScouts && typeof state.prefectureScouts === 'object'
    ? state.prefectureScouts
    : {};
  Object.values(prefMap).forEach(list => {
    if (!Array.isArray(list)) return;
    list.forEach(c => {
      if (!c || !(c.committed || (typeof c.affinity === 'number' && c.affinity >= 100))) return;
      const key = `${c.name}|${c.school || ''}`;
      if (seen.has(key)) return;
      seen.add(key);
      result.push(c);
    });
  });
  // 既存セーブ等で state.scouted にのみ記録がある場合のフォールバック
  if (Array.isArray(state.scouted)) {
    state.scouted.forEach(s => {
      if (!s || !s.name) return;
      const key = `${s.name}|${s.school || ''}`;
      if (seen.has(key)) return;
      seen.add(key);
      const isPit = s.role === 'pitcher' || s.pos === '投';
      const base = 58 + Math.floor(Math.random() * 14);
      const fb = {
        name: s.name,
        school: s.school || '',
        pos: s.pos || (isPit ? '投' : '遊'),
        role: isPit ? 'pitcher' : 'fielder',
        personality: s.personality || '真面目',
        hair: AUTO_FRESHMAN_HAIRS[Math.floor(Math.random() * AUTO_FRESHMAN_HAIRS.length)],
        hairColor: AUTO_FRESHMAN_HAIR_COLORS[Math.floor(Math.random() * AUTO_FRESHMAN_HAIR_COLORS.length)],
        skin: AUTO_FRESHMAN_SKINS[Math.floor(Math.random() * AUTO_FRESHMAN_SKINS.length)]
      };
      if (isPit) {
        fb.velocity = base;
        fb.control = base;
        fb.stamina = base;
        fb.breakingVal = 24;
        fb.pitches = ['st'];
        syncPitchArray(fb);
      } else {
        fb.power = base;
        fb.meet = base;
        fb.speed = base;
        fb.defense = base;
      }
      ensurePlayerSubAndHands(fb);
      result.push(fb);
    });
  }
  return result;
}

function buildCommittedFreshman(c, id) {
  const isPit = c.role === 'pitcher' || c.pos === '投';
  const faceData = (typeof FaceSystem !== 'undefined' && FaceSystem.ensureFace)
    ? cloneFaceObj(FaceSystem.ensureFace(c))
    : cloneFaceObj(c.face);
  const p = {
    id,
    name: c.name,
    school: c.school || '',
    grade: 1,
    pos: c.pos || (isPit ? '投' : '遊'),
    role: isPit ? 'pitcher' : 'fielder',
    personality: c.personality || '真面目',
    condition: rollInitialCondition(),
    affection: COMMITTED_FRESHMAN_AFFECTION,
    abilities: {},
    hair: c.hair || 'bob',
    hairColor: c.hairColor || '#23293a',
    skin: c.skin || '#fde2cf',
    subPos: c.subPos && typeof c.subPos === 'object' ? { ...c.subPos } : {},
    throwHand: c.throwHand || null,
    batHand: c.batHand || null
  };
  if (faceData) p.face = faceData;
  if (isPit) {
    p.velocity = typeof c.velocity === 'number' ? c.velocity : 60;
    p.control = typeof c.control === 'number' ? c.control : 60;
    p.stamina = typeof c.stamina === 'number' ? c.stamina : 60;
    p.breakingVal = typeof c.breakingVal === 'number' ? c.breakingVal : 20;
    p.pitches = Array.isArray(c.pitches) ? [...c.pitches] : ['st'];
    syncPitchArray(p);
  } else {
    p.power = typeof c.power === 'number' ? c.power : 55;
    p.meet = typeof c.meet === 'number' ? c.meet : 55;
    p.speed = typeof c.speed === 'number' ? c.speed : 55;
    p.defense = typeof c.defense === 'number' ? c.defense : 55;
  }
  ensurePlayerSubAndHands(p);
  return p;
}

function pickAutoFreshmanPositions(remainingPlayers, committedIncoming, autoCount, trendId) {
  if (autoCount <= 0) return [];
  const allPos = ['投', ...FIELDER_POSITIONS];
  const counts = {};
  allPos.forEach(pos => { counts[pos] = 0; });
  remainingPlayers.forEach(p => {
    if (counts[p.pos] !== undefined) counts[p.pos] += 1;
  });
  committedIncoming.forEach(p => {
    if (counts[p.pos] !== undefined) counts[p.pos] += 1;
  });

  const picked = [];
  const hasCommittedPitcher = committedIncoming.some(p => p.role === 'pitcher' || p.pos === '投');
  if (!hasCommittedPitcher) {
    picked.push('投');
    counts['投'] += 1;
  }

  while (picked.length < autoCount) {
    // 1) チームに0人の野手ポジションを最優先
    const zeroFielders = FIELDER_POSITIONS.filter(pos => counts[pos] === 0);
    if (zeroFielders.length > 0) {
      const chosen = zeroFielders[Math.floor(Math.random() * zeroFielders.length)];
      picked.push(chosen);
      counts[chosen] += 1;
      continue;
    }
    // 2) 投手が2人未満なら投手を優先
    if (counts['投'] < 2) {
      picked.push('投');
      counts['投'] += 1;
      continue;
    }
    // 3) それ以外は人数が最も少ないポジションから選択（投手流行なら同率時に投手をやや優先）
    const minCount = Math.min(...allPos.map(pos => counts[pos]));
    const candidates = allPos.filter(pos => counts[pos] === minCount);
    let chosen;
    if (trendId === 'pitcher' && candidates.includes('投') && Math.random() < 0.5) {
      chosen = '投';
    } else {
      chosen = candidates[Math.floor(Math.random() * candidates.length)];
    }
    picked.push(chosen);
    counts[chosen] += 1;
  }
  return picked;
}

function generateAutoFreshman(id, pos, trendId, usedNames) {
  const isPit = pos === '投';
  let name = '';
  for (let attempt = 0; attempt < 40; attempt++) {
    const ln = AUTO_FRESHMAN_LAST_NAMES[Math.floor(Math.random() * AUTO_FRESHMAN_LAST_NAMES.length)];
    const fn = AUTO_FRESHMAN_FIRST_NAMES[Math.floor(Math.random() * AUTO_FRESHMAN_FIRST_NAMES.length)];
    const cand = `${ln} ${fn}`;
    if (!usedNames.has(cand)) {
      name = cand;
      break;
    }
  }
  if (!name) {
    const ln = AUTO_FRESHMAN_LAST_NAMES[id % AUTO_FRESHMAN_LAST_NAMES.length];
    const fn = AUTO_FRESHMAN_FIRST_NAMES[(id * 3) % AUTO_FRESHMAN_FIRST_NAMES.length];
    name = `${ln} ${fn}`;
  }
  usedNames.add(name);

  const clamp = (v, lo) => Math.max(lo, Math.min(99, v));
  const base = 45 + Math.floor(Math.random() * 21); // 基礎値 45〜65
  const p = {
    id,
    name,
    grade: 1,
    pos,
    role: isPit ? 'pitcher' : 'fielder',
    personality: AUTO_FRESHMAN_PERSONALITIES[Math.floor(Math.random() * AUTO_FRESHMAN_PERSONALITIES.length)],
    condition: rollInitialCondition(),
    affection: DEFAULT_PLAYER_AFFECTION,
    abilities: {},
    hair: AUTO_FRESHMAN_HAIRS[Math.floor(Math.random() * AUTO_FRESHMAN_HAIRS.length)],
    hairColor: AUTO_FRESHMAN_HAIR_COLORS[Math.floor(Math.random() * AUTO_FRESHMAN_HAIR_COLORS.length)],
    skin: AUTO_FRESHMAN_SKINS[Math.floor(Math.random() * AUTO_FRESHMAN_SKINS.length)]
  };
  if (typeof FaceSystem !== 'undefined' && FaceSystem.ensureFace) {
    p.face = cloneFaceObj(FaceSystem.ensureFace(p));
  }
  if (isPit) {
    const bVal = (1 + Math.floor(Math.random() * 2)) * 10 + 5 + Math.floor(Math.random() * 10);
    p.velocity = base + Math.floor(Math.random() * 8) - 2;
    p.control = base + Math.floor(Math.random() * 8) - 2;
    p.stamina = base + Math.floor(Math.random() * 8) - 2;
    p.breakingVal = bVal;
    if (trendId === 'pitcher') {
      p.velocity += 4;
      p.control += 4;
      p.stamina += 4;
      p.breakingVal += 4;
    } else if (trendId === 'balance') {
      p.velocity += 2;
      p.control += 2;
      p.stamina += 2;
      p.breakingVal += 2;
    } else if (trendId === 'unique') {
      const pKeys = ['velocity', 'control', 'stamina', 'breakingVal'];
      const pickKey = pKeys[Math.floor(Math.random() * pKeys.length)];
      pKeys.forEach(k => { p[k] += (k === pickKey ? 10 : -2); });
    }
    p.velocity = clamp(p.velocity, 1);
    p.control = clamp(p.control, 1);
    p.stamina = clamp(p.stamina, 1);
    p.breakingVal = clamp(p.breakingVal, 11);
    p.pitches = ['st'];
    syncPitchArray(p);
  } else {
    p.power = base + Math.floor(Math.random() * 10) - 4;
    p.meet = base + Math.floor(Math.random() * 10) - 3;
    p.speed = base + Math.floor(Math.random() * 10) - 3;
    p.defense = base + Math.floor(Math.random() * 10) - 3;
    if (trendId === 'batting') {
      p.meet += 5;
      p.power += 5;
      p.defense -= 3;
    } else if (trendId === 'defense') {
      p.speed += 5;
      p.defense += 5;
      p.meet -= 3;
      p.power -= 3;
    } else if (trendId === 'balance') {
      p.power += 2;
      p.meet += 2;
      p.speed += 2;
      p.defense += 2;
    } else if (trendId === 'unique') {
      const fKeys = ['power', 'meet', 'speed', 'defense'];
      const pickKey = fKeys[Math.floor(Math.random() * fKeys.length)];
      fKeys.forEach(k => { p[k] += (k === pickKey ? 10 : -2); });
    }
    p.power = clamp(p.power, 1);
    p.meet = clamp(p.meet, 1);
    p.speed = clamp(p.speed, 1);
    p.defense = clamp(p.defense, 1);
  }
  ensurePlayerSubAndHands(p);
  return p;
}

// =========================================================================
// === Ver1.8.2 学校の格 昇格・降格判定 & 既存セーブ遡及適用 ===
// =========================================================================
const RANK_EVAL_PREF_IDS = ['spring_pref', 'summer_pref', 'autumn_pref'];
const RANK_EVAL_NAT_IDS = ['koshien', 'senbatsu'];

function hasYearlyArchiveRecord(yEntry) {
  if (!yEntry || typeof yEntry !== 'object') return false;
  const ts = yEntry.teamStats || {};
  if ((ts.games || 0) > 0 || (ts.officialWins || 0) > 0 || (ts.officialLosses || 0) > 0) {
    return true;
  }
  const t = yEntry.tournaments || {};
  return Object.keys(t).some(k => t[k] && typeof t[k] === 'object' && Boolean(t[k].status));
}

function hasYearOfficialWin(yEntry) {
  if (!yEntry || typeof yEntry !== 'object') return false;
  const ts = yEntry.teamStats || {};
  if ((ts.officialWins || 0) > 0) return true;
  const t = yEntry.tournaments || {};
  return RANK_EVAL_PREF_IDS.concat(RANK_EVAL_NAT_IDS).some(id => {
    const rec = t[id];
    if (!rec || !rec.status || rec.status === 'dnq') return false;
    if (rec.status === 'won') return true;
    if (rec.status === 'active' && (rec.round || 0) >= 1) return true;
    if (rec.status === 'eliminated' && (rec.round || 0) >= 2 && RANK_EVAL_PREF_IDS.includes(id)) return true;
    if ((rec.stageRank || 0) >= 2 && RANK_EVAL_PREF_IDS.includes(id)) return true;
    return false;
  });
}

function hasYearPrefBest4OrBetter(yEntry) {
  if (!yEntry || typeof yEntry !== 'object' || !yEntry.tournaments) return false;
  return RANK_EVAL_PREF_IDS.some(id => {
    const rec = yEntry.tournaments[id];
    if (!rec || !rec.status || rec.status === 'dnq') return false;
    if (rec.status === 'won') return true;
    if (rec.status === 'eliminated' && (rec.round || 0) >= 4) return true;
    if (rec.status === 'active' && (rec.round || 0) >= 3) return true;
    if ((rec.stageRank || 0) >= 4) return true;
    return /優勝|準優勝|ベスト4|準決勝|決勝進出/.test(String(rec.label || ''));
  });
}

function hasYearNationalAppearance(yEntry) {
  if (!yEntry || typeof yEntry !== 'object' || !yEntry.tournaments) return false;
  const t = yEntry.tournaments;
  if (RANK_EVAL_NAT_IDS.some(id => t[id] && t[id].status && t[id].status !== 'dnq')) {
    return true;
  }
  if (t.summer_pref && t.summer_pref.status === 'won') return true;
  if (t.autumn_pref && t.autumn_pref.status === 'won') return true;
  return false;
}

function hasYearNationalBest4OrBetter(yEntry) {
  if (!yEntry || typeof yEntry !== 'object' || !yEntry.tournaments) return false;
  return RANK_EVAL_NAT_IDS.some(id => {
    const rec = yEntry.tournaments[id];
    if (!rec || !rec.status || rec.status === 'dnq') return false;
    if (rec.status === 'won') return true;
    if (rec.status === 'eliminated' && (rec.round || 0) >= 5) return true;
    if (rec.status === 'active' && (rec.round || 0) >= 4) return true;
    if ((rec.stageRank || 0) >= 5) return true;
    return /全国制覇|優勝|準優勝|ベスト4|準決勝|決勝進出/.test(String(rec.label || ''));
  });
}

function allYearPrefFirstRoundLoss(yEntry) {
  if (!yEntry || typeof yEntry !== 'object' || !yEntry.tournaments) return false;
  const prefRecs = RANK_EVAL_PREF_IDS
    .map(id => yEntry.tournaments[id])
    .filter(rec => rec && rec.status && rec.status !== 'dnq');
  if (prefRecs.length === 0) return false;
  return prefRecs.every(rec =>
    rec.status === 'eliminated' && (
      (rec.round || 0) === 1 ||
      (rec.stageRank || 0) === 1 ||
      /1回戦敗退/.test(String(rec.label || ''))
    )
  );
}

function evaluateSchoolRankForYear(currentRank, yEntry, opts) {
  const curIdxRaw = SCHOOL_RANKS.findIndex(r => r.key === currentRank);
  const curIdx = curIdxRaw >= 0 ? curIdxRaw : 0;
  const prevRank = SCHOOL_RANKS[curIdx].key;
  const promoteOnly = Boolean(opts && opts.promoteOnly);

  if (!hasYearlyArchiveRecord(yEntry)) {
    return { prevRank, nextRank: prevRank, direction: 'stay', reason: '' };
  }

  // 昇格判定（1年度につき最大1段階まで）
  if (curIdx === 0 && hasYearOfficialWin(yEntry)) {
    return { prevRank, nextRank: SCHOOL_RANKS[1].key, direction: 'up', reason: '公式戦1勝以上を達成' };
  }
  if (curIdx === 1 && hasYearPrefBest4OrBetter(yEntry)) {
    return { prevRank, nextRank: SCHOOL_RANKS[2].key, direction: 'up', reason: '県大会ベスト4以上を達成' };
  }
  if (curIdx === 2 && hasYearNationalAppearance(yEntry)) {
    return { prevRank, nextRank: SCHOOL_RANKS[3].key, direction: 'up', reason: '全国大会出場を達成' };
  }
  if (curIdx === 3 && hasYearNationalBest4OrBetter(yEntry)) {
    return { prevRank, nextRank: SCHOOL_RANKS[4].key, direction: 'up', reason: '全国大会ベスト4以上を達成' };
  }

  // 降格判定（弱小より下には下がらない・遡及適用時は降格なし）
  if (!promoteOnly && curIdx > 0) {
    const noOfficialWin = !hasYearOfficialWin(yEntry);
    const allPrefFirstOut = allYearPrefFirstRoundLoss(yEntry);
    if (noOfficialWin || allPrefFirstOut) {
      const reason = (noOfficialWin && allPrefFirstOut)
        ? '公式戦未勝利（県大会すべて初戦敗退）'
        : (noOfficialWin ? '公式戦未勝利' : '県大会すべて初戦敗退');
      return { prevRank, nextRank: SCHOOL_RANKS[curIdx - 1].key, direction: 'down', reason };
    }
  }

  return { prevRank, nextRank: prevRank, direction: 'stay', reason: '' };
}

function applyRetroactiveSchoolRankUpgrade(st) {
  if (!st || typeof st !== 'object') return null;
  const currentYear = Math.floor((st.weekIndex || 0) / 48) + 1;
  const maxPastYear = (st.pendingNewYearReport && typeof st.pendingNewYearReport.newYear === 'number')
    ? (st.pendingNewYearReport.newYear - 2)
    : (currentYear - 1);
  if (maxPastYear < 1 || !st.yearlyHistory || typeof st.yearlyHistory !== 'object') {
    return null;
  }

  const pastYears = Object.keys(st.yearlyHistory)
    .map(Number)
    .filter(y => Number.isFinite(y) && y >= 1 && y <= maxPastYear)
    .sort((a, b) => a - b);

  if (pastYears.length === 0) return null;

  const startRank = VALID_SCHOOL_RANKS.includes(st.schoolRank) ? st.schoolRank : '弱小';
  let curRank = startRank;
  const steps = [];

  pastYears.forEach(y => {
    const yEntry = st.yearlyHistory[y];
    if (!hasYearlyArchiveRecord(yEntry)) return;
    const res = evaluateSchoolRankForYear(curRank, yEntry, { promoteOnly: true });
    if (res.direction === 'up' && res.nextRank !== curRank) {
      steps.push({ year: y, from: curRank, to: res.nextRank, reason: res.reason });
      curRank = res.nextRank;
    }
  });

  if (steps.length > 0 && curRank !== startRank) {
    st.schoolRank = curRank;
    const notice = {
      prevRank: startRank,
      nextRank: curRank,
      steps
    };
    st.pendingRankRetroNotice = notice;
    return notice;
  }
  return null;
}

function buildNewYearReportPlan(newYear) {
  const remaining = state.players.filter(p => p.grade < 3);
  const usedNames = new Set(remaining.map(p => p.name));
  let nextId = getNextPlayerId(state.players);

  const endedYear = Math.max(1, (newYear || 2) - 1);
  const endedYearEntry = (state.yearlyHistory && state.yearlyHistory[endedYear]) || null;
  const rankEval = evaluateSchoolRankForYear(state.schoolRank, endedYearEntry, { promoteOnly: false });
  const nextSchoolRank = rankEval.nextRank;

  const committedRaw = collectCommittedScoutsForNewYear();
  const committedIncoming = committedRaw.map(c => {
    const p = buildCommittedFreshman(c, nextId++);
    usedNames.add(p.name);
    return p;
  });

  const rankInfo = getSchoolRankInfo(nextSchoolRank);
  const totalFreshmen = rankInfo ? rankInfo.freshmenCount : 6;
  const autoCount = Math.max(0, totalFreshmen - committedIncoming.length);
  const homePref = state.homePref || state.scoutPref || '千葉';
  const trendId = getPrefTrendId(homePref);
  const autoPositions = pickAutoFreshmanPositions(remaining, committedIncoming, autoCount, trendId);
  const autoIncoming = autoPositions.map(pos => generateAutoFreshman(nextId++, pos, trendId, usedNames));

  return {
    newYear,
    endedYear,
    prevSchoolRank: rankEval.prevRank,
    schoolRank: nextSchoolRank,
    rankChange: {
      prevRank: rankEval.prevRank,
      nextRank: rankEval.nextRank,
      direction: rankEval.direction,
      reason: rankEval.reason,
      endedYear
    },
    totalFreshmen,
    homePref,
    trendId,
    promotedCount: remaining.length,
    committedIncoming,
    autoIncoming
  };
}

function rebuildLineupAfterGraduation(graduatedIdSet) {
  const fielders = state.players.filter(p => p.role === 'fielder');
  const pitchers = state.players.filter(p => p.role === 'pitcher');

  const starterGraduated = !pitchers.some(p => p.id === state.starterId) || graduatedIdSet.has(state.starterId);
  if (starterGraduated && pitchers.length > 0) {
    const bestPit = pitchers.slice().sort((a, b) => getPlayerOverall(b) - getPlayerOverall(a))[0];
    state.starterId = bestPit.id;
  }

  const lineupAffected =
    !Array.isArray(state.lineup) ||
    state.lineup.length !== 9 ||
    state.lineup.some(id => graduatedIdSet.has(id) || !fielders.some(f => f.id === id)) ||
    !isValidLineupPositions(state.lineupPositions, state.lineup, state.players);

  if (!lineupAffected || fielders.length < 9) return;

  const sortedByOvr = fielders.slice().sort((a, b) => {
    const diff = getPlayerOverall(b) - getPlayerOverall(a);
    if (diff !== 0) return diff;
    return (b.defense || 0) - (a.defense || 0);
  });

  const assigned = {};
  const usedIds = new Set();

  // Pass 1: メインポジション優先
  FIELDER_POSITIONS.forEach(pos => {
    const cand = sortedByOvr.find(p => !usedIds.has(p.id) && p.pos === pos);
    if (cand) {
      assigned[pos] = cand;
      usedIds.add(cand.id);
    }
  });

  // Pass 2: 足りない位置はサブポジションで埋める
  FIELDER_POSITIONS.forEach(pos => {
    if (assigned[pos]) return;
    const subCands = sortedByOvr
      .filter(p => !usedIds.has(p.id) && p.subPos && p.subPos[pos] > 0)
      .sort((a, b) => {
        const lvDiff = (b.subPos[pos] || 0) - (a.subPos[pos] || 0);
        if (lvDiff !== 0) return lvDiff;
        return getPlayerOverall(b) - getPlayerOverall(a);
      });
    if (subCands.length > 0) {
      assigned[pos] = subCands[0];
      usedIds.add(subCands[0].id);
    }
  });

  // Pass 3: それでも空いた守備位置があれば余り野手で補完（サブ適性1を付与して整合性を保つ）
  FIELDER_POSITIONS.forEach(pos => {
    if (assigned[pos]) return;
    const fallback = sortedByOvr.find(p => !usedIds.has(p.id));
    if (fallback) {
      if (!fallback.subPos || typeof fallback.subPos !== 'object') fallback.subPos = {};
      if (!canPlayPosition(fallback, pos)) fallback.subPos[pos] = 1;
      assigned[pos] = fallback;
      usedIds.add(fallback.id);
    }
  });

  // Pass 4: DHは余った野手から打力優先で選出
  const dhCands = fielders
    .filter(p => !usedIds.has(p.id))
    .sort((a, b) => ((b.power || 0) + (b.meet || 0)) - ((a.power || 0) + (a.meet || 0)));
  if (dhCands.length > 0) {
    assigned['DH'] = dhCands[0];
    usedIds.add(dhCands[0].id);
  }

  const selected = Object.keys(assigned).map(pos => ({ pos, player: assigned[pos] }));
  if (selected.length !== 9) return;

  // 打順を再割り当て（1番:俊足巧打, 4番:最強パワー, 3番:総合打力, 5番:長打, 2番:ミート+走力, 6〜9番:総合順）
  const pool = selected.slice();
  const takeBest = (scoreFn) => {
    let bestIdx = 0;
    let bestScore = -Infinity;
    pool.forEach((item, idx) => {
      const sc = scoreFn(item.player);
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = idx;
      }
    });
    return pool.splice(bestIdx, 1)[0];
  };

  const slots = new Array(9);
  slots[3] = takeBest(p => (p.power || 0) * 1.4 + (p.meet || 0) * 0.6); // 4番
  slots[2] = takeBest(p => (p.meet || 0) * 1.1 + (p.power || 0) * 1.0); // 3番
  slots[0] = takeBest(p => (p.speed || 0) * 1.2 + (p.meet || 0) * 1.0); // 1番
  slots[4] = takeBest(p => (p.power || 0) * 1.1 + (p.meet || 0) * 0.8); // 5番
  slots[1] = takeBest(p => (p.meet || 0) * 1.1 + (p.speed || 0) * 0.8); // 2番
  pool.sort((a, b) => getPlayerOverall(b.player) - getPlayerOverall(a.player));
  [5, 6, 7, 8].forEach((slotIdx, i) => { slots[slotIdx] = pool[i]; });

  state.lineup = slots.map(x => x.player.id);
  state.lineupPositions = slots.map(x => x.pos);
}

function applyNewYearTransition(plan) {
  if (!plan) return;
  if (plan.newYear > 1) {
    syncPlayersSnapshotToYearHistory(state, plan.newYear - 1);
  }
  const leftoverThirds = state.players.filter(p => p.grade >= 3);
  if (leftoverThirds.length > 0 && typeof archiveRetiringPlayersAsGraduates === 'function') {
    archiveRetiringPlayersAsGraduates(leftoverThirds, state, '3年生卒業');
  }
  if (plan.newYear > 1 && typeof finalizeGraduationForYear === 'function') {
    finalizeGraduationForYear(plan.newYear - 1, { silent: true, state });
  }
  const removedIdSet = new Set(leftoverThirds.map(p => p.id));

  // 1. 1〜2年生の進級（3年生は夏の大会後に退部済み）
  const promoted = state.players
    .filter(p => p.grade < 3)
    .map(p => {
      p.grade = p.grade + 1;
      ensurePlayerAffection(p);
      ensurePlayerAbilities(p);
      ensurePlayerMemoAndGrowth(p);
      return p;
    });

  // 2. 内定選手・自動入部選手を1年生として加入（ID衝突防止）
  let nextId = getNextPlayerId(promoted);
  const newcomers = [...(plan.committedIncoming || []), ...(plan.autoIncoming || [])].map(np => {
    const clone = JSON.parse(JSON.stringify(np));
    clone.id = nextId++;
    clone.grade = 1;
    clone.condition = (typeof clone.condition === 'number' && clone.condition >= 0 && clone.condition <= 4)
      ? Math.floor(clone.condition)
      : rollInitialCondition();
    ensurePlayerAffection(clone);
    ensurePlayerAbilities(clone);
    ensurePlayerMemoAndGrowth(clone);
    ensurePlayerSubAndHands(clone);
    if (clone.role === 'pitcher') syncPitchArray(clone);
    return clone;
  });

  state.players = [...promoted, ...newcomers];

  // 3. 念のためオーダー整合性を確認
  rebuildLineupAfterGraduation(removedIdSet);

  // 4. 学校の格の反映とスカウト候補・流行・訪問済みマーク・内定人数・年間大会出場フラグの新年度リセット
  if (plan.schoolRank && VALID_SCHOOL_RANKS.includes(plan.schoolRank)) {
    state.schoolRank = plan.schoolRank;
  }
  state.scoutYear = plan.newYear;
  state.prefectureTrends = generatePrefectureTrends();
  state.scoutVisitedPrefs = [];
  state.prefectureScouts = {};
  state.scouted = [];
  state.scoutResult = null;
  state.eventFlags = { summerPrefWon: false, autumnPrefWon: false };
  state.prefTournaments = createInitialPrefTournaments(plan.newYear);
  state.nationalTournaments = {};
  state.pendingNewYearReport = null;
  state.pendingWeekReport = null;
  state.pendingSeasonalEvent = null;
  state.pendingDraftReport = null;
  state.pendingGraduationCeremony = null;
  state.pendingPracticeOpp = null;
  state.subMode = null;
  ensureYearHistoryEntry(state, plan.newYear);
  syncPlayersSnapshotToYearHistory(state, plan.newYear);
  recordAllPlayersGrowthSnapshot(state, state.weekIndex);
  state.awardsSelectedYear = plan.newYear;

  if (plan.rankChange && plan.rankChange.direction === 'up') {
    const prevLbl = getSchoolRankInfo(plan.rankChange.prevRank).label;
    const nextLbl = getSchoolRankInfo(plan.rankChange.nextRank).label;
    addLog(`🏆 学校の格が上がりました！ ${prevLbl} → ${nextLbl}（${plan.rankChange.reason}）`, 'good');
  } else if (plan.rankChange && plan.rankChange.direction === 'down') {
    const prevLbl = getSchoolRankInfo(plan.rankChange.prevRank).label;
    const nextLbl = getSchoolRankInfo(plan.rankChange.nextRank).label;
    addLog(`📉 学校の格が下がりました… ${prevLbl} → ${nextLbl}（${plan.rankChange.reason}）`, 'event');
  }

  addLog(`🌸 ${plan.newYear}年目スタート！部員${promoted.length}名が進級し、新入生${newcomers.length}名（内定${(plan.committedIncoming || []).length}名・一般${(plan.autoIncoming || []).length}名）が入部！`, 'event');
  if (typeof maybeTriggerHomecomingEvent === 'function') {
    maybeTriggerHomecomingEvent(state.weekIndex, state);
  }
  playTone(784, 0.14);
  saveState();
  switchTab('home');
  renderAll();
}

let progressSkipMode = null;

const PROGRESS_SKIP_DESTINATIONS = {
  july:  { targetWeekInYear: 12, label: '7月第1週', btnLabel: '7月1週へスキップ', btnId: 'btn-skip-july' },
  sept:  { targetWeekInYear: 20, label: '9月第1週', btnLabel: '9月1週へスキップ', btnId: 'btn-skip-sept' },
  march: { targetWeekInYear: 47, label: '3月第4週', btnLabel: '3月4週へスキップ', btnId: 'btn-skip-march' }
};

function getNextMonthSkipInfo(weekIdx) {
  const w = typeof weekIdx === 'number' && !isNaN(weekIdx) ? Math.max(0, Math.floor(weekIdx)) : 0;
  const curYearIdx = Math.floor(w / 48);
  const weekInYear = w % 48;
  const curMonthIdx = Math.floor(weekInYear / 4); // 0:4月 .. 11:3月
  if (curMonthIdx >= 11) {
    const nextYearNum = curYearIdx + 2;
    return {
      targetWeekIndex: (curYearIdx + 1) * 48,
      crossesNewYear: true,
      nextYearNum,
      label: `${nextYearNum}年目 4月第1週`,
      confirmLabel: `${nextYearNum}年目の4月第1週（新年度）`
    };
  }
  const targetWeekInYear = (curMonthIdx + 1) * 4;
  const nextMonthNum = ((curMonthIdx + 1 + 3) % 12) + 1;
  const yearNum = curYearIdx + 1;
  return {
    targetWeekIndex: curYearIdx * 48 + targetWeekInYear,
    crossesNewYear: false,
    nextYearNum: yearNum,
    label: `${nextMonthNum}月第1週`,
    confirmLabel: `${yearNum}年目の${nextMonthNum}月第1週`
  };
}

function isAtOrPastSkipTarget(weekIdx, targetWeekInYear) {
  return (weekIdx % 48) >= targetWeekInYear;
}

function isAtMarchWeek4(weekIdx) {
  return (weekIdx % 48) === 47;
}

function hasPlayedFixedEventThisWeek(eventDef, actions) {
  if (!eventDef || !Array.isArray(actions)) return false;
  return actions.some(a => typeof a === 'string' && a.includes(`【試合】${eventDef.oppName}`));
}

function openProgressSkipConfirm(mode) {
  if (isMatchModeActive() || state.pendingNewYearReport || state.pendingRetireReport || state.pendingSeasonalEvent || state.pendingAdvisorWeekNotice || state.pendingDraftReport || state.pendingGraduationCeremony || state.pendingHomecoming || (Array.isArray(state.pendingAwakenings) && state.pendingAwakenings.length > 0)) return;
  const dest = PROGRESS_SKIP_DESTINATIONS[mode];
  if (mode !== 'week' && mode !== 'month') {
    if (!dest || isAtOrPastSkipTarget(state.weekIndex, dest.targetWeekInYear)) return;
  }
  progressSkipMode = mode;
  const msgEl = document.getElementById('progress-skip-msg');
  if (msgEl) {
    if (mode === 'week') {
      msgEl.innerHTML = '今週をスキップしますか？<br><span style="font-size:12px; font-weight:700; color:var(--text-muted);">残りの行動は使えなくなります</span>';
    } else if (mode === 'month') {
      const mInfo = getNextMonthSkipInfo(state.weekIndex);
      msgEl.innerHTML = `${mInfo.confirmLabel}まで進行しますか？<br><span style="font-size:12px; font-weight:700; color:var(--text-muted);">途中の行動は使えなくなります</span>`;
    } else {
      const yearNum = Math.floor(state.weekIndex / 48) + 1;
      msgEl.innerHTML = `${yearNum}年目の${dest.label}まで進行しますか？<br><span style="font-size:12px; font-weight:700; color:var(--text-muted);">途中の行動は使えなくなります</span>`;
    }
  }
  const modal = document.getElementById('progress-skip-modal');
  if (modal) modal.classList.remove('hidden');
  playSelectSE();
}

function closeProgressSkipConfirm() {
  progressSkipMode = null;
  const modal = document.getElementById('progress-skip-modal');
  if (modal) modal.classList.add('hidden');
}

