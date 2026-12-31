// =========================================================================
// === Ver1.6.3: Runner Objects, Speed-Based Advancement, Sac Fly & DP ===
// =========================================================================
function makeRunnerObj(p) {
  if (!p || typeof p !== 'object') return { name: '走者', speed: 50 };
  const spd = (typeof p.speed === 'number' && !isNaN(p.speed)) ? p.speed : 50;
  return { name: p.name || '走者', speed: spd };
}

function normalizeMatchBases(bases) {
  const src = Array.isArray(bases) ? bases : [];
  return [0, 1, 2].map(i => {
    const b = src[i];
    if (b === true) return { name: '走者', speed: 50 };
    if (b && typeof b === 'object') {
      const spd = (typeof b.speed === 'number' && !isNaN(b.speed)) ? b.speed : 50;
      return { name: b.name || '走者', speed: spd };
    }
    return null;
  });
}

function buildTiebreakBases(m, isMyAttack, st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  if (isMyAttack) {
    const lineup = (s && Array.isArray(s.lineup)) ? s.lineup : [];
    const players = (s && Array.isArray(s.players)) ? s.players : [];
    const leadIdx = ((m && typeof m.batterIdx === 'number' && !isNaN(m.batterIdx)) ? m.batterIdx : 0) % 9;
    const prev1Idx = (leadIdx + 8) % 9; // 二塁走者＝直前の打者
    const prev2Idx = (leadIdx + 7) % 9; // 一塁走者＝その前の打者
    const p2B = players.find(x => x.id === lineup[prev1Idx]) || players.find(x => x.role === 'fielder');
    const p1B = players.find(x => x.id === lineup[prev2Idx]) || players.find(x => x.role === 'fielder');
    return [makeRunnerObj(p1B), makeRunnerObj(p2B), null];
  }
  const roster = getOppRoster(m, s);
  const oppLineup = (roster && Array.isArray(roster.lineup)) ? roster.lineup : [];
  const oppLeadIdx = ((m && typeof m.oppBatterIdx === 'number' && !isNaN(m.oppBatterIdx)) ? m.oppBatterIdx : 0) % 9;
  const prev1Idx = (oppLeadIdx + 8) % 9; // 二塁走者＝直前の打者
  const prev2Idx = (oppLeadIdx + 7) % 9; // 一塁走者＝その前の打者
  const p2B = oppLineup[prev1Idx] || oppLineup[0];
  const p1B = oppLineup[prev2Idx] || oppLineup[0];
  return [makeRunnerObj(p1B), makeRunnerObj(p2B), null];
}

function rollSpeedChance(runner, mult, rngFn) {
  const rand = typeof rngFn === 'function' ? rngFn : Math.random;
  const rawSpd = (runner && typeof runner.speed === 'number' && !isNaN(runner.speed)) ? runner.speed : 50;
  const clampedSpd = Math.max(0, Math.min(100, rawSpd));
  const chancePct = clampedSpd * (typeof mult === 'number' ? mult : 1);
  return (rand() * 100) < chancePct;
}

function addMatchRuns(m, scored, isMyAttack) {
  if (!m || !scored || scored <= 0) return;
  if (isMyAttack) {
    while (m.myScores.length < m.inning) m.myScores.push(null);
    m.myScores[m.inning - 1] = (m.myScores[m.inning - 1] || 0) + scored;
    m.myTotal += scored;
  } else {
    while (m.oppScores.length < m.inning) m.oppScores.push(null);
    m.oppScores[m.inning - 1] = (m.oppScores[m.inning - 1] || 0) + scored;
    m.oppTotal += scored;
  }
}

// 凡打の派生（犠牲フライ・併殺打）を共通ロジックで1回だけ確定（伝令カードと盤面適用を100%一致させる）
function resolveOutPlayVariant(m, pa, rngFn) {
  if (!pa || pa._variantResolved) return pa;
  const rand = typeof rngFn === 'function' ? rngFn : Math.random;
  const bases = normalizeMatchBases(m && m.bases);
  const outs = (m && typeof m.outs === 'number') ? m.outs : 0;

  pa.playKind = pa.type;
  pa.displayLabel = pa.label;
  pa.outsAdded = pa.isOut ? 1 : 0;
  pa.sacFlyScored = false;
  pa.dpPattern = null;

  if (pa.type === 'OUT' && pa.label === '外野フライ') {
    if (outs < 2 && bases[2]) {
      if (rollSpeedChance(bases[2], 1, rand)) {
        pa.playKind = 'SAC_FLY';
        pa.displayLabel = '犠牲フライ';
        pa.outsAdded = 1;
        pa.sacFlyScored = true;
      }
    }
  } else if (pa.type === 'OUT' && pa.label === '内野ゴロ') {
    if (outs < 2 && bases[0]) {
      if (rand() < 0.80) {
        const fielderPos = 1 + Math.floor(rand() * 6); // 1〜6を一様に振る
        const dpPatternMap = { 1: '1-6-3', 2: '2-6-3', 3: '3-6-3', 4: '4-6-3', 5: '5-4-3', 6: '6-4-3' };
        const dpPattern = dpPatternMap[fielderPos] || '6-4-3';
        pa.playKind = 'DOUBLE_PLAY';
        pa.dpPattern = dpPattern;
        pa.displayLabel = `併殺打（${dpPattern}）`;
        pa.outsAdded = 2;
      }
    }
  }
  pa._variantResolved = true;
  return pa;
}

// 通常進行・伝令結果適用・試合スキップの全経路で共通使用する統一進塁＆アウト処理
function applyPlateAppearancePlay(m, pa, batter, isMyAttack, rngFn) {
  const rand = typeof rngFn === 'function' ? rngFn : Math.random;
  m.bases = normalizeMatchBases(m.bases);
  resolveOutPlayVariant(m, pa, rand);

  const [b1, b2, b3] = m.bases;
  const batRunner = makeRunnerObj(batter);
  let newB1 = b1;
  let newB2 = b2;
  let newB3 = b3;
  let scored = 0;
  let outsAdded = 0;

  if (pa.type === 'BB') {
    // 四球：押し出しの時だけ進塁（一塁が空なら他走者は動かない、満塁の時だけ1点）
    if (!b1) {
      newB1 = batRunner;
    } else if (!b2) {
      newB1 = batRunner;
      newB2 = b1;
    } else if (!b3) {
      newB1 = batRunner;
      newB2 = b1;
      newB3 = b2;
    } else {
      newB1 = batRunner;
      newB2 = b1;
      newB3 = b2;
      scored = 1;
    }
  } else if (pa.type === '1B') {
    // 単打：三塁生還、二塁は走力%で生還（外れたら三塁）、一塁は三塁が空く場合のみ走力%の半分で三塁（それ以外は二塁）、打者は一塁
    newB1 = batRunner;
    newB2 = null;
    newB3 = null;
    if (b3) scored += 1;
    if (b2) {
      if (rollSpeedChance(b2, 1, rand)) {
        scored += 1;
      } else {
        newB3 = b2;
      }
    }
    if (b1) {
      if (!newB3 && rollSpeedChance(b1, 0.5, rand)) {
        newB3 = b1;
      } else {
        newB2 = b1;
      }
    }
  } else if (pa.type === '2B') {
    // 二塁打：三・二塁生還、一塁は走力%で生還（外れたら三塁）、打者は二塁
    newB1 = null;
    newB2 = batRunner;
    newB3 = null;
    if (b3) scored += 1;
    if (b2) scored += 1;
    if (b1) {
      if (rollSpeedChance(b1, 1, rand)) {
        scored += 1;
      } else {
        newB3 = b1;
      }
    }
  } else if (pa.type === '3B') {
    // 三塁打：全走者生還、打者は三塁
    scored = (b1 ? 1 : 0) + (b2 ? 1 : 0) + (b3 ? 1 : 0);
    newB1 = null;
    newB2 = null;
    newB3 = batRunner;
  } else if (pa.type === 'HR') {
    // 本塁打：打者＋全走者生還
    scored = 1 + (b1 ? 1 : 0) + (b2 ? 1 : 0) + (b3 ? 1 : 0);
    newB1 = null;
    newB2 = null;
    newB3 = null;
  } else if (pa.playKind === 'SAC_FLY' && pa.sacFlyScored && b3) {
    // 犠牲フライ：1アウト、三塁走者生還で1点、一・二塁走者は留まる
    outsAdded = 1;
    scored = 1;
    newB1 = b1;
    newB2 = b2;
    newB3 = null;
  } else if (pa.playKind === 'DOUBLE_PLAY') {
    // 併殺打：打者と一塁走者がアウト（+2アウト）、二・三塁走者は留まり得点なし
    outsAdded = 2;
    scored = 0;
    newB1 = null;
    newB2 = b2;
    newB3 = b3;
  } else if (pa.isOut) {
    // 三振・通常の凡打：1アウト、走者は動かない
    outsAdded = 1;
    scored = 0;
  }

  m.bases = [newB1, newB2, newB3];
  if (outsAdded > 0) m.outs += outsAdded;
  if (pa && pa.isHit) {
    if (isMyAttack) m.myHits = (m.myHits || 0) + 1;
    else m.oppHits = (m.oppHits || 0) + 1;
  }
  if (scored > 0) addMatchRuns(m, scored, isMyAttack);

  const isSayonara = Boolean(!isMyAttack && scored > 0 && m.inning >= 7 && m.oppTotal > m.myTotal);
  return {
    scored,
    outsAdded,
    playKind: pa.playKind || pa.type,
    displayLabel: pa.displayLabel || pa.label,
    dpPattern: pa.dpPattern || null,
    isSayonara
  };
}

