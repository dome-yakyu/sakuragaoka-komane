// Match & Sign (Sponavi Live + DH)
let matchTimer = null;

function stopMatchTimer() {
  if (matchTimer) {
    clearInterval(matchTimer);
    matchTimer = null;
  }
}

function startMatchTimer() {
  stopMatchTimer();
  const m = state.match;
  if (skipConfirmOpen || !m || m.finished || m.denrei || m.lastResult || m.speed === 'pause') return;
  const ms = m.speed === 'fast' ? 280 : 750;
  matchTimer = setInterval(stepMatchPlay, ms);
}

let swapIndex = null;
let selectedPosIndex = null;
let selectedBenchId = null;
let selectedStarterPitcher = false;
let lineupMsg = '';

function clearLineupSelection() {
  swapIndex = null;
  selectedPosIndex = null;
  selectedBenchId = null;
  selectedStarterPitcher = false;
}

function ensureValidLineup() {
  const fielders = state.players.filter(p => p.role === 'fielder');
  const pitchers = state.players.filter(p => p.role === 'pitcher');
  if (!Array.isArray(state.lineup) || state.lineup.length < 9 || state.lineup.some(id => !fielders.some(f => f.id === id))) {
    state.lineup = fielders.slice(0, 9).map(p => p.id);
  }
  if (!isValidLineupPositions(state.lineupPositions, state.lineup, state.players)) {
    state.lineupPositions = buildDefaultLineupPositions(state.lineup, state.players);
  }
  if (!pitchers.some(p => p.id === state.starterId)) {
    state.starterId = pitchers[0] ? pitchers[0].id : state.players[0].id;
  }
}

function startMatch(oppName, oppPower, opts) {
  stopMatchTimer();
  ensureValidLineup();
  const isPractice = Boolean(opts && opts.isPractice);
  const eventId = (opts && opts.eventId) || null;
  const tournamentRound = (opts && opts.tournamentRound) || null;
  const oppSchool = getOppSchoolName({ oppName, oppSchool: (opts && opts.oppSchool) || null });
  const oppPref = (opts && typeof opts.oppPref === 'string' && opts.oppPref.trim()) ? opts.oppPref.trim() : null;
  const oppSchoolIdx = (opts && typeof opts.oppSchoolIdx === 'number' && !isNaN(opts.oppSchoolIdx)) ? opts.oppSchoolIdx : null;
  const oppYear = Math.floor((state.weekIndex || 0) / 48) + 1;
  state.preMatch = { oppName, oppPower, isPractice, eventId, tournamentRound, oppSchool, oppPref, oppSchoolIdx, oppYear };
  clearLineupSelection();
  lineupMsg = '';
  saveState();
  renderTop();
  switchTab('match');
  renderMatch();
}

function launchMatchFromLineup() {
  if (!state.preMatch) return;
  const { oppName, oppPower, isPractice, eventId, tournamentRound, oppSchool, oppPref, oppSchoolIdx, oppYear } = state.preMatch;
  if (isPractice) {
    if (state.ap < 2) {
      state.preMatch = null;
      saveState();
      switchTab('home');
      renderAll();
      return;
    }
    state.ap = Math.max(0, state.ap - 2);
    state.pendingPracticeOpp = null;
  }
  state.preMatch = null;
  stopMatchTimer();
  state.match = {
    oppName,
    oppPower,
    eventId: eventId || null,
    tournamentRound: tournamentRound || null,
    oppSchool: getOppSchoolName({ oppName, oppSchool }),
    oppPref: oppPref || null,
    oppSchoolIdx: (typeof oppSchoolIdx === 'number' && !isNaN(oppSchoolIdx)) ? oppSchoolIdx : null,
    oppYear: (typeof oppYear === 'number' && oppYear >= 1) ? oppYear : (Math.floor((state.weekIndex || 0) / 48) + 1),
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
    myHits: 0,
    oppHits: 0,
    myErrors: 0,
    oppErrors: 0,
    denrei: null,
    lastResult: null,
    matchGrowths: [],
    finished: false,
    logs: [`試合開始！${oppName}（総合力 ${oppPower}）との7回制・DH制の勝負！`]
  };
  saveState();
  renderTop();
  switchTab('match');
  renderMatch();
  startMatchTimer();
}

function advanceRunners(m, steps, isMyAttack, batter) {
  const typeMap = { 1: '1B', 2: '2B', 3: '3B', 4: 'HR' };
  const pa = { type: typeMap[steps] || '1B', label: '単打', steps, isOut: false, isHit: true };
  return applyPlateAppearancePlay(m, pa, batter || null, isMyAttack).scored;
}

function switchHalfInning(m) {
  m.outs = 0;
  m.balls = 0;
  m.strikes = 0;
  m.bases = [null, null, null];
  m.denreiUsedThisHalf = false;
  const isTourn = isTournamentMatch(m);
  if (m.isTop) {
    if (m.inning >= 7 && m.oppTotal > m.myTotal) {
      finishMatch();
      return;
    }
    m.isTop = false;
    while (m.oppScores.length < m.inning) m.oppScores.push(null);
    if (m.oppScores[m.inning - 1] === null) m.oppScores[m.inning - 1] = 0;
    const oppLabel = getOppSchoolName(m);
    if (isTourn && m.inning >= 10) {
      m.bases = buildTiebreakBases(m, false);
      m.logs.unshift(`--- ${m.inning}回裏（延長・タイブレーク無死一・二塁）${oppLabel}の攻撃 ---`);
    } else if (isTourn && m.inning >= 8) {
      m.logs.unshift(`--- ${m.inning}回裏（延長戦）${oppLabel}の攻撃 ---`);
    } else {
      m.logs.unshift(`--- ${m.inning}回裏 ${oppLabel}の攻撃 ---`);
    }
  } else {
    if (m.inning >= 7) {
      if (!isTourn || m.myTotal !== m.oppTotal) {
        finishMatch();
        return;
      }
    }
    m.inning += 1;
    m.isTop = true;
    while (m.myScores.length < m.inning) m.myScores.push(null);
    while (m.oppScores.length < m.inning) m.oppScores.push(null);
    if (m.myScores[m.inning - 1] === null) m.myScores[m.inning - 1] = 0;
    const mySchool = getMySchoolName(state);
    if (isTourn && m.inning >= 10) {
      m.bases = buildTiebreakBases(m, true);
      m.logs.unshift(`--- ${m.inning}回表（延長・タイブレーク無死一・二塁）${mySchool}の攻撃 ---`);
    } else if (isTourn && m.inning >= 8) {
      m.logs.unshift(`--- ${m.inning}回表（延長戦）${mySchool}の攻撃 ---`);
    } else {
      m.logs.unshift(`--- ${m.inning}回表 ${mySchool}の攻撃 ---`);
    }
  }
}

function getOppPitcher(m) {
  const roster = getOppRoster(m);
  return roster.pitcher;
}

function getOppBatter(m) {
  const roster = getOppRoster(m);
  const idx = ((m && typeof m.oppBatterIdx === 'number' && !isNaN(m.oppBatterIdx)) ? m.oppBatterIdx : 0) % 9;
  return roster.lineup[idx] || roster.lineup[0];
}

function resolvePlateAppearance(batter, pitcher, modifiers) {
  const mod = modifiers || {};
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  const bEff = getMatchEffectiveStats(batter);
  const pEff = getMatchEffectiveStats(pitcher);
  const bMeet = bEff.meet + (mod.batterMeetBonus || 0);
  const bPower = bEff.power;
  const pVel = pEff.velocity + (mod.pitcherVelBonus || 0);
  const pCtrl = pEff.control;
  const pBreak = pEff.breakingVal;

  // 1. 四球率
  const baseWalk = clamp(10 - (pCtrl - 60) * 0.25, 3, 20);
  const walkRate = clamp(baseWalk + (mod.walkBonus || 0), 1, 95) / 100;
  if (Math.random() < walkRate) {
    return { type: 'BB', label: '四球', steps: 1, isOut: false, isHit: false };
  }

  // 2. 三振率
  const kPower = pVel + pBreak / 2 + (mod.kPowerBonus || 0);
  const baseK = clamp(16 + (kPower - bMeet) * 0.3, 5, 45);
  const kRate = clamp(baseK + (mod.kBonus || 0), 1, 95) / 100;
  if (Math.random() < kRate) {
    return { type: 'K', label: '三振', steps: 0, isOut: true, isHit: false };
  }

  // 3. ヒット率（インプレー打率）
  const baseHit = clamp(30 + (bMeet - 60) * 0.6 - (pCtrl - 60) * 0.3, 12, 50);
  const defAvg = typeof mod.defenseAvg === 'number' ? mod.defenseAvg : 60;
  const defAdj = clamp(-(defAvg - 60) * 0.25, -5, 5);
  const hitRate = clamp(baseHit + defAdj + (mod.hitBonus || 0), 1, 95) / 100;
  if (Math.random() < hitRate) {
    // 4. 長打率
    const baseXbh = clamp(22 + (bPower - 60) * 0.8 + (pVel - 60) * 0.4, 5, 60);
    const xbhRate = clamp(baseXbh + (mod.xbhBonus || 0), 0, 95) / 100;
    if (Math.random() < xbhRate) {
      const baseHrShare = clamp(20 + (bPower - 60) * 0.8, 5, 50);
      const hrShare = clamp(baseHrShare + (mod.hrShareBonus || 0), 0, 95) / 100;
      const doubleShare = (1 - hrShare) * (7 / 8);
      const r = Math.random();
      if (r < hrShare) return { type: 'HR', label: '本塁打', steps: 4, isOut: false, isHit: true };
      if (r < hrShare + doubleShare) return { type: '2B', label: '二塁打', steps: 2, isOut: false, isHit: true };
      return { type: '3B', label: '三塁打', steps: 3, isOut: false, isHit: true };
    }
    return { type: '1B', label: '単打', steps: 1, isOut: false, isHit: true };
  }

  // 5. 凡打
  const outLabel = Math.random() < 0.5 ? '内野ゴロ' : '外野フライ';
  return { type: 'OUT', label: outLabel, steps: 0, isOut: true, isHit: false };
}

function stepMatchPlay(options) {
  const skipMode = Boolean(options && options.skipMode);
  const m = state.match;
  if (!m || m.finished || m.denrei || m.lastResult) {
    stopMatchTimer();
    return;
  }
  m.bases = normalizeMatchBases(m.bases);

  const inScoringPos = Boolean(m.bases[1] || m.bases[2]);
  if (!skipMode && !m.denreiUsedThisHalf && inScoringPos && Math.random() < 0.65) {
    m.denreiUsedThisHalf = true;
    stopMatchTimer();
    if (m.isTop) {
      const bId = state.lineup[m.batterIdx % 9];
      const batter = state.players.find(x => x.id === bId) || state.players.find(x => x.role === 'fielder');
      const oppSigns = [
        { id: 'straight', label: '真っ向勝負だ！', hint: '相手投手は気合を入れてストレートを握っている様子…' },
        { id: 'corner', label: 'コーナーを攻めろ', hint: '相手捕手が外角低めにミットを構えている…' },
        { id: 'changeup', label: '緩急で惑わせろ！', hint: '相手バッテリーが変化球のサインを長く見ている…' }
      ];
      const oppPlan = oppSigns[Math.floor(Math.random() * oppSigns.length)];
      const baseStr = (m.bases[0] || m.bases[1] || m.bases[2])
        ? `${m.bases[0] ? '一' : ''}${m.bases[1] ? '二' : ''}${m.bases[2] ? '三' : ''}塁`
        : '走者なし';
      m.denrei = {
        side: 'attack',
        introPending: true,
        player: batter,
        oppPlan,
        situationText: `${m.inning}回表 ${m.outs}死${baseStr}のチャンス！`,
        title: `${m.inning}回表 チャンス！打席：${batter.name}`,
        desc: `${oppPlan.hint}（読み合いサインを出せ！）`
      };
      playTone(840, 0.12);
    } else {
      const pitcher = state.players.find(x => x.id === state.starterId) || state.players.find(x => x.role === 'pitcher');
      const oppSigns = [
        { id: 'fullswing', label: 'フルスイングだ！', hint: '相手打者がバットを大きく構えて一発を狙っている…' },
        { id: 'watch', label: '見極めろ！', hint: '相手打者がじっくり球を見ようと少し後ろに立っている…' },
        { id: 'compact', label: 'コンパクトに行け！', hint: '相手打者がバットを短く握り、ミートに徹する構えだ…' }
      ];
      const oppPlan = oppSigns[Math.floor(Math.random() * oppSigns.length)];
      const baseStr = (m.bases[0] || m.bases[1] || m.bases[2])
        ? `${m.bases[0] ? '一' : ''}${m.bases[1] ? '二' : ''}${m.bases[2] ? '三' : ''}塁`
        : '走者なし';
      m.denrei = {
        side: 'defense',
        introPending: true,
        player: pitcher,
        oppPlan,
        situationText: `${m.inning}回裏 ${m.outs}死${baseStr}のピンチ！`,
        title: `${m.inning}回裏 ピンチ！マウンド：${pitcher.name}`,
        desc: `${oppPlan.hint}（投手へのサインを出せ！）`
      };
      playTone(340, 0.14);
    }
    saveState();
    renderMatch();
    return;
  }

  const isMyAttackNow = m.isTop;
  const bId = state.lineup[m.batterIdx % 9];
  const myBatter = state.players.find(x => x.id === bId) || state.players.find(x => x.role === 'fielder');
  const myPitcher = state.players.find(x => x.id === state.starterId) || state.players.find(x => x.role === 'pitcher');
  const oppPitcher = getOppPitcher(m);
  const oppBatter = getOppBatter(m);
  const oppOrderIdx = ((typeof m.oppBatterIdx === 'number' && !isNaN(m.oppBatterIdx)) ? m.oppBatterIdx : 0) % 9;

  const batter = isMyAttackNow ? myBatter : oppBatter;
  const pitcher = isMyAttackNow ? oppPitcher : myPitcher;
  const machineBonus = Math.max(0, getFacilityLevel(state.schoolRank) - 1);
  const oppDefAvg = getOppTeamDefenseAvg(m);
  const abMod = computeSpecialAbilityModifiers(batter, pitcher, m, false);
  const modifiers = isMyAttackNow
    ? {
        batterMeetBonus: machineBonus,
        defenseAvg: oppDefAvg,
        walkBonus: abMod.walkBonus,
        kBonus: abMod.kBonus,
        kPowerBonus: abMod.kPowerBonus,
        hitBonus: abMod.hitBonus,
        xbhBonus: abMod.xbhBonus,
        hrShareBonus: abMod.hrShareBonus
      }
    : {
        pitcherVelBonus: machineBonus,
        defenseAvg: getMyTeamDefenseAvg(),
        walkBonus: abMod.walkBonus,
        kBonus: abMod.kBonus,
        kPowerBonus: abMod.kPowerBonus,
        hitBonus: abMod.hitBonus,
        xbhBonus: abMod.xbhBonus,
        hrShareBonus: abMod.hrShareBonus
      };

  const pa = resolvePlateAppearance(batter, pitcher, modifiers);
  const bName = isMyAttackNow
    ? `${(m.batterIdx % 9) + 1}番 ${batter.name}`
    : `${oppOrderIdx + 1}番 ${batter.name}`;

  m.balls = Math.floor(Math.random() * 4);
  m.strikes = Math.floor(Math.random() * 3);

  const playRes = applyPlateAppearancePlay(m, pa, batter, isMyAttackNow);
  recordMatchPlateAppearanceStats(m, myBatter, myPitcher, isMyAttackNow, pa, playRes.scored, playRes.outsAdded);

  if (playRes.playKind === 'SAC_FLY') {
    m.lastPlayText = `${bName}：犠牲フライ！（+${playRes.scored}点 / ${m.outs}アウト）`;
  } else if (playRes.playKind === 'DOUBLE_PLAY') {
    m.lastPlayText = `${bName}：${playRes.displayLabel}（${m.outs}アウト）`;
  } else if (pa.isOut) {
    m.lastPlayText = `${bName}：${playRes.displayLabel}（${m.outs}アウト）`;
  } else {
    const suffix = pa.type === 'BB'
      ? `で出塁${playRes.scored > 0 ? `（押し出し+${playRes.scored}点）` : ''}`
      : `！${playRes.scored > 0 ? `（+${playRes.scored}点）` : ''}`;
    m.lastPlayText = `${bName}：${playRes.displayLabel}${suffix}`;
  }
  m.logs.unshift(`${m.inning}回${isMyAttackNow ? '表' : '裏'} ${m.lastPlayText}`);

  if (playRes.isSayonara) {
    m.logs.unshift(`${m.inning}回裏 サヨナラ決着！`);
    finishMatch();
  } else if (m.outs >= 3) {
    switchHalfInning(m);
  }

  if (isMyAttackNow) {
    m.batterIdx = (m.batterIdx + 1) % 9;
  } else {
    m.oppBatterIdx = (oppOrderIdx + 1) % 9;
  }
  if (m.logs.length > 30) m.logs.pop();
  if (!skipMode) {
    saveState();
    renderMatch();
  }
}

function sendDenrei(signId) {
  const m = state.match;
  if (!m || !m.denrei) return;
  m.bases = normalizeMatchBases(m.bases);
  const p = m.denrei.player;
  const opp = m.denrei.oppPlan;

  const BAT_SIGNS = {
    fullswing: { label: 'フルスイングだ！',   strong: 'straight', normal: 'corner',   weak: 'changeup' },
    watch:     { label: '見極めろ！',       strong: 'corner',   normal: 'changeup', weak: 'straight' },
    compact:   { label: 'コンパクトに行け！', strong: 'changeup', normal: 'straight', weak: 'corner' }
  };
  const PIT_SIGNS = {
    straight: { label: '真っ向勝負だ！',   strong: 'watch',     normal: 'compact',   weak: 'fullswing' },
    corner:   { label: 'コーナーを攻めろ', strong: 'compact',   normal: 'fullswing', weak: 'watch' },
    changeup: { label: '緩急で惑わせろ！', strong: 'fullswing', normal: 'watch',     weak: 'compact' }
  };

  const machineBonus = Math.max(0, getFacilityLevel(state.schoolRank) - 1);

  if (m.denrei.side === 'attack') {
    const mySign = BAT_SIGNS[signId];
    let compat = '○ 互角';
    let hitCompat = 0;
    let kCompat = 0;
    if (mySign.strong === opp.id) { compat = '◎ 相性抜群！'; hitCompat = 6; kCompat = -4; }
    else if (mySign.weak === opp.id) { compat = '△ 相性不利…'; hitCompat = -6; kCompat = 4; }

    const oppPit = getOppPitcher(m);
    const abMod = computeSpecialAbilityModifiers(p, oppPit, m, true);
    const mod = {
      batterMeetBonus: machineBonus,
      defenseAvg: getOppTeamDefenseAvg(m),
      walkBonus: (signId === 'watch' ? 8 : 0) + abMod.walkBonus,
      kBonus: (signId === 'watch' ? 3 : 0) + kCompat + abMod.kBonus,
      kPowerBonus: abMod.kPowerBonus,
      hitBonus: (signId === 'fullswing' ? -3 : signId === 'compact' ? 5 : 0) + hitCompat + abMod.hitBonus,
      xbhBonus: (signId === 'fullswing' ? 15 : signId === 'compact' ? -10 : 0) + abMod.xbhBonus,
      hrShareBonus: (signId === 'fullswing' ? 15 : 0) + abMod.hrShareBonus
    };

    const pa = resolveOutPlayVariant(m, resolvePlateAppearance(p, oppPit, mod));
    const matchSummary = `【${mySign.label} vs ${oppPit.name}:${opp.label}（${compat}）】`;
    const mapAtk = {
      HR:  { ok: true,  badge: '本塁打！！', headline: '特大ホームラン！！' },
      '3B':{ ok: true,  badge: '三塁打！',   headline: '快打！スリーベース！！' },
      '2B':{ ok: true,  badge: '二塁打！',   headline: '痛烈！ツーベース！！' },
      '1B':{ ok: true,  badge: '単打！',     headline: '見事なヒット！' },
      BB:  { ok: true,  badge: '四球！',     headline: '冷静に選んで四球出塁！' },
      SAC_FLY: { ok: true, badge: '犠牲フライ！', headline: '見事な犠牲フライで得点！！' },
      DOUBLE_PLAY: { ok: false, badge: '併殺打…', headline: `痛恨の併殺打（${pa.dpPattern}）、、、` },
      K:   { ok: false, badge: '三振…',     headline: '無念の三振、、、' },
      OUT: { ok: false, badge: '凡打…',     headline: `${pa.label}に倒れた、、、` }
    };
    const info = mapAtk[pa.playKind] || mapAtk[pa.type];
    m.lastResult = {
      success: info.ok,
      badge: info.badge,
      headline: info.headline,
      detail: `${matchSummary} OKを押して打席結果を確認しよう`,
      pendingPlay: { side: 'attack', playerId: p.id, playerName: p.name, pa, compat }
    };
    playTone(info.ok ? 920 : 260, info.ok ? 0.16 : 0.14);
  } else {
    const mySign = PIT_SIGNS[signId];
    let compat = '○ 互角';
    let hitCompat = 0;
    let kCompat = 0;
    if (mySign.strong === opp.id) { compat = '◎ 相性抜群！'; hitCompat = -6; kCompat = 4; }
    else if (mySign.weak === opp.id) { compat = '△ 相性不利…'; hitCompat = 6; kCompat = -4; }

    const oppBat = getOppBatter(m);
    const oppOrderIdx = ((typeof m.oppBatterIdx === 'number' && !isNaN(m.oppBatterIdx)) ? m.oppBatterIdx : 0) % 9;
    const oppBatterDisp = `${oppOrderIdx + 1}番 ${oppBat.name}`;
    const abMod = computeSpecialAbilityModifiers(oppBat, p, m, true);
    const mod = {
      pitcherVelBonus: machineBonus,
      defenseAvg: getMyTeamDefenseAvg(),
      walkBonus: (signId === 'corner' ? 3 : 0) + abMod.walkBonus,
      kBonus: (signId === 'straight' ? 6 : signId === 'changeup' ? 5 : 0) + kCompat + abMod.kBonus,
      kPowerBonus: abMod.kPowerBonus,
      hitBonus: (signId === 'corner' ? -5 : signId === 'changeup' ? 4 : 0) + hitCompat + abMod.hitBonus,
      xbhBonus: (signId === 'straight' ? 12 : 0) + abMod.xbhBonus,
      hrShareBonus: abMod.hrShareBonus
    };

    const pa = resolveOutPlayVariant(m, resolvePlateAppearance(oppBat, p, mod));
    const matchSummary = `【${mySign.label} vs ${oppBat.name}:${opp.label}（${compat}）】`;
    const mapDef = {
      K:   { ok: true,  badge: '三振！',     headline: '気迫の三振斬り！！' },
      DOUBLE_PLAY: { ok: true, badge: '併殺打！！', headline: `見事な併殺打（${pa.dpPattern}）に打ち取った！！` },
      OUT: { ok: true,  badge: '凡打！',     headline: `${pa.label}に打ち取った！！` },
      SAC_FLY: { ok: false, badge: '犠牲フライ…', headline: '犠牲フライで得点を許した…' },
      BB:  { ok: false, badge: '四球…',     headline: '四球で出塁を許した…' },
      '1B':{ ok: false, badge: '単打…',     headline: 'ヒットを許した、、、' },
      '2B':{ ok: false, badge: '二塁打…',   headline: '痛恨のツーベースを浴びた、、、' },
      '3B':{ ok: false, badge: '三塁打…',   headline: 'スリーベースを浴びた、、、' },
      HR:  { ok: false, badge: '本塁打…',   headline: '痛恨の一発を浴びてしまった、、、' }
    };
    const info = mapDef[pa.playKind] || mapDef[pa.type];
    m.lastResult = {
      success: info.ok,
      badge: info.badge,
      headline: info.headline,
      detail: `${matchSummary} OKを押して投球結果を確認しよう`,
      pendingPlay: { side: 'defense', playerId: p.id, playerName: p.name, oppBatterName: oppBatterDisp, pa, compat }
    };
    playTone(info.ok ? 820 : 240, 0.16);
  }
  m.denrei = null;
  saveState();
  renderMatch();
}

function applyPendingPlayAndResume() {
  const m = state.match;
  if (!m || !m.lastResult || !m.lastResult.pendingPlay) return;
  const pp = m.lastResult.pendingPlay;
  const pa = pp.pa;
  m.lastResult = null;
  m.bases = normalizeMatchBases(m.bases);

  if (pp.side === 'attack') {
    const myBat = state.players.find(x => x.id === pp.playerId) || state.players.find(x => x.name === pp.playerName);
    const playRes = applyPlateAppearancePlay(m, pa, myBat, true);
    recordMatchPlateAppearanceStats(m, myBat, null, true, pa, playRes.scored, playRes.outsAdded);

    if (playRes.playKind === 'SAC_FLY') {
      m.lastPlayText = `${pp.playerName}：犠牲フライ！（+${playRes.scored}点 / ${m.outs}アウト）`;
      m.lastPlayStyle = 'hit';
      m.logs.unshift(`${m.inning}回表【結果】${pp.playerName}：犠牲フライ（+${playRes.scored}点） ${pp.compat}`);
      playTone(920, 0.18);
    } else if (playRes.playKind === 'DOUBLE_PLAY') {
      m.lastPlayText = `${pp.playerName}：${playRes.displayLabel}（${m.outs}アウト）`;
      m.lastPlayStyle = 'out';
      m.logs.unshift(`${m.inning}回表【結果】${pp.playerName}：${playRes.displayLabel} ${pp.compat}`);
      playTone(230, 0.16);
    } else if (pa.isOut) {
      m.lastPlayText = `${pp.playerName}：${playRes.displayLabel}（${m.outs}アウト）`;
      m.lastPlayStyle = 'out';
      m.logs.unshift(`${m.inning}回表【結果】${pp.playerName}：${playRes.displayLabel} ${pp.compat}`);
      playTone(250, 0.14);
    } else {
      const suffix = pa.type === 'BB'
        ? `で出塁${playRes.scored > 0 ? `（押し出し+${playRes.scored}点）` : ''}`
        : `！${playRes.scored > 0 ? `（+${playRes.scored}点）` : ''}`;
      m.lastPlayText = `${pp.playerName}：${playRes.displayLabel}${suffix}`;
      m.lastPlayStyle = 'hit';
      m.logs.unshift(`${m.inning}回表【結果】${pp.playerName}：${playRes.displayLabel}${playRes.scored > 0 ? `（+${playRes.scored}点）` : ''} ${pp.compat}`);
      playTone(980, 0.2);
    }
    if (m.outs >= 3) switchHalfInning(m);
    m.batterIdx = (m.batterIdx + 1) % 9;
  } else {
    const myPit = state.players.find(x => x.id === pp.playerId) || state.players.find(x => x.id === state.starterId);
    const oppBat = getOppBatter(m);
    const oppOrderIdx = ((typeof m.oppBatterIdx === 'number' && !isNaN(m.oppBatterIdx)) ? m.oppBatterIdx : 0) % 9;
    const oppBatDisp = pp.oppBatterName || `${oppOrderIdx + 1}番 ${oppBat.name}`;
    const playRes = applyPlateAppearancePlay(m, pa, oppBat, false);
    recordMatchPlateAppearanceStats(m, null, myPit, false, pa, playRes.scored, playRes.outsAdded);

    if (playRes.playKind === 'SAC_FLY') {
      m.lastPlayText = `${oppBatDisp}：犠牲フライ（-${playRes.scored}点 / ${m.outs}アウト）`;
      m.lastPlayStyle = 'out';
      m.logs.unshift(`${m.inning}回裏【結果】${oppBatDisp}：犠牲フライ（-${playRes.scored}点 / ${m.outs}アウト） ${pp.compat}`);
      playTone(240, 0.16);
    } else if (playRes.playKind === 'DOUBLE_PLAY') {
      m.lastPlayText = `${pp.playerName}：${oppBatDisp}を${playRes.displayLabel}に打ち取った！（${m.outs}アウト）`;
      m.lastPlayStyle = 'hit';
      m.logs.unshift(`${m.inning}回裏【結果】${pp.playerName}：${oppBatDisp}を${playRes.displayLabel}（${m.outs}アウト） ${pp.compat}`);
      playTone(900, 0.2);
    } else if (pa.isOut) {
      m.lastPlayText = `${pp.playerName}：${oppBatDisp}を${playRes.displayLabel}で打ち取った！（${m.outs}アウト）`;
      m.lastPlayStyle = 'hit';
      m.logs.unshift(`${m.inning}回裏【結果】${pp.playerName}：${oppBatDisp}を${playRes.displayLabel}（${m.outs}アウト） ${pp.compat}`);
      playTone(860, 0.18);
    } else {
      const suffix = pa.type === 'BB'
        ? `で出塁${playRes.scored > 0 ? `（押し出し-${playRes.scored}点）` : ''}`
        : `${playRes.scored > 0 ? `（-${playRes.scored}点）` : ''}`;
      m.lastPlayText = `${oppBatDisp}：${playRes.displayLabel}${suffix}`;
      m.lastPlayStyle = 'out';
      m.logs.unshift(`${m.inning}回裏【結果】${oppBatDisp}：${playRes.displayLabel}${playRes.scored > 0 ? `（-${playRes.scored}点）` : ''} ${pp.compat}`);
      playTone(230, 0.16);
    }

    if (playRes.isSayonara) {
      m.logs.unshift(`${m.inning}回裏 サヨナラ決着！`);
      finishMatch();
    } else if (m.outs >= 3) {
      switchHalfInning(m);
    }
    m.oppBatterIdx = (oppOrderIdx + 1) % 9;
  }

  saveState();
  renderMatch();
  if (!m.finished) {
    setTimeout(() => {
      if (state.match && !state.match.finished && !state.match.denrei && !state.match.lastResult) {
        startMatchTimer();
      }
    }, 1200);
  }
}

function finishMatch() {
  stopMatchTimer();
  const m = state.match;
  m.finished = true;
  syncBgmPlayback();
  const win = m.myTotal > m.oppTotal;
  const draw = m.myTotal === m.oppTotal;
  const res = win ? `勝利！（${m.myTotal}-${m.oppTotal}）` : draw ? `引き分け（${m.myTotal}-${m.oppTotal}）` : `惜敗（${m.myTotal}-${m.oppTotal}）`;
  const oppLabel = getOppSchoolName(m);
  const mySchool = getMySchoolName(state);
  m.lastPlayText = `試合終了！${mySchool} ${m.myTotal} - ${m.oppTotal} ${oppLabel}（${win ? '勝利！' : (draw ? '引き分け' : '惜敗')}）`;
  m.logs.unshift(`試合終了！${mySchool} vs ${oppLabel} ${res}`);

  // 出場選手中心に少し成長（内部計算式は変更せず、表示用の整数アップも別途集計）
  const participantIds = new Set([state.starterId, ...(state.lineup || [])]);
  const matchGrowths = [];
  const matchGrowthRaw = [];
  const intGrowthMap = {};
  const ensureIntEntry = (p) => {
    if (!intGrowthMap[p.id]) {
      intGrowthMap[p.id] = {
        playerId: p.id,
        name: p.name,
        grade: p.grade,
        pos: p.pos,
        role: p.role,
        statUps: [],
        abilities: [],
        awakened: false
      };
    }
    return intGrowthMap[p.id];
  };
  const recordIntStatUp = (p, key, label, res) => {
    if (!res) return;
    if (key === 'breakingVal') {
      const bCntBefore = Math.floor(res.before / 10);
      const bCntAfter = Math.floor(res.after / 10);
      if (bCntAfter > bCntBefore || (Array.isArray(res.learned) && res.learned.length > 0)) {
        const entry = ensureIntEntry(p);
        entry.statUps.push({
          key,
          label,
          beforeInt: bCntBefore,
          afterInt: bCntAfter,
          intGain: Math.max(1, bCntAfter - bCntBefore),
          beforeRank: getPitchRank({ breakingVal: res.before }),
          afterRank: getPitchRank({ breakingVal: res.after }),
          unit: '球種',
          learned: Array.isArray(res.learned) ? [...res.learned] : []
        });
      }
      return;
    }
    const beforeInt = Math.floor(res.before);
    const afterInt = Math.floor(res.after);
    if (afterInt > beforeInt) {
      const entry = ensureIntEntry(p);
      entry.statUps.push({
        key,
        label,
        beforeInt,
        afterInt,
        intGain: afterInt - beforeInt,
        beforeRank: getRank(res.before),
        afterRank: getRank(res.after),
        unit: '',
        learned: []
      });
    }
  };

  state.players.forEach(p => {
    if (!participantIds.has(p.id)) return;
    const changes = [];
    const condMult = getConditionMult(p);
    const d = () => Math.round((0.2 + Math.random() * 0.3) * condMult * 10) / 10;
    if (p.role === 'pitcher') {
      const d1 = d(); const r1 = addStatFloat(p, 'velocity', d1); changes.push(`球速+${d1.toFixed(1)}`); matchGrowthRaw.push({ playerId: p.id, label: '球速', delta: d1 }); recordIntStatUp(p, 'velocity', '球速', r1);
      const d2 = d(); const r2 = addStatFloat(p, 'control', d2); changes.push(`制球+${d2.toFixed(1)}`); matchGrowthRaw.push({ playerId: p.id, label: '制球', delta: d2 }); recordIntStatUp(p, 'control', '制球', r2);
      const d3 = d(); const r3 = addStatFloat(p, 'breakingVal', d3); changes.push(`変化球+${d3.toFixed(1)}${r3.learned.length ? `(新:${r3.learned.join(',')})` : ''}`); matchGrowthRaw.push({ playerId: p.id, label: '変化球', delta: d3, learned: r3.learned }); recordIntStatUp(p, 'breakingVal', '変化球', r3);
    } else {
      const keys = [['meet', 'ミート'], ['power', 'パワー'], ['speed', '走力'], ['defense', '守備']];
      const pick = keys[Math.floor(Math.random() * keys.length)];
      const d1 = d(); const r1 = addStatFloat(p, pick[0], d1); changes.push(`${pick[1]}+${d1.toFixed(1)}`); matchGrowthRaw.push({ playerId: p.id, label: pick[1], delta: d1 }); recordIntStatUp(p, pick[0], pick[1], r1);
    }
    if (changes.length > 0) matchGrowths.push({ name: p.name, changes });
  });

  // 年間イベント出場条件・県大会勝ち上がり更新・3年生退部判定
  const flags = getEventFlags(state);
  m.triggersRetirement = false;
  m.retirementReason = null;
  let prefWonChampionship = false;
  let natWonChampionship = false;
  let tournamentOutcomeNote = '';
  if (isBracketTournamentId(m.eventId)) {
    const curYear = Math.floor((state.weekIndex || 0) / 48) + 1;
    const tState = getBracketTournamentState(m.eventId, state, curYear);
    const totalRounds = tState.rounds.length;
    const roundPlayed = m.tournamentRound || tState.nextRound || 1;
    recordMyBracketMatchResult(tState, roundPlayed, m.myTotal, m.oppTotal, state);
    if (win) {
      if (roundPlayed >= totalRounds) {
        tState.status = 'won';
        tState.nextRound = totalRounds + 1;
        tState.completedWeekIndex = state.weekIndex;
        if (isPrefTournamentId(m.eventId)) {
          prefWonChampionship = true;
          if (m.eventId === 'summer_pref') {
            flags.summerPrefWon = true;
            tournamentOutcomeNote = '🏆 夏季県大会優勝！夏の全国大会への出場が決定しました！';
          } else if (m.eventId === 'autumn_pref') {
            flags.autumnPrefWon = true;
            tournamentOutcomeNote = '🏆 秋季県大会優勝！翌春の全国大会への出場が決定しました！';
          } else {
            tournamentOutcomeNote = '🏆 春季県大会優勝！見事、県の頂点に立ちました！';
          }
        } else {
          natWonChampionship = true;
          tournamentOutcomeNote = m.eventId === 'koshien'
            ? '🏆 夏の全国大会優勝！！悲願の全国制覇を達成しました！'
            : '🏆 春の全国大会優勝！！見事、全国の頂点に輝きました！';
          if (m.eventId === 'koshien' && state.players.some(p => p.grade === 3)) {
            m.triggersRetirement = true;
            m.retirementReason = '夏の全国大会優勝';
          }
        }
      } else {
        tState.status = 'active';
        tState.nextRound = roundPlayed + 1;
        const nextRoundLbl = getTournamentRoundLabel(m.eventId, roundPlayed + 1);
        tournamentOutcomeNote = `勝利で勝ち上がり！次は${nextRoundLbl}に挑みます。`;
      }
    } else {
      tState.status = 'eliminated';
      tState.completedWeekIndex = state.weekIndex;
      tournamentOutcomeNote = '今大会はここで敗退となりました。悔しさを糧に次へ進みましょう。';
      // 敗退後は他校の残り回戦を最後まで確定させる
      resolveAllRemainingCpuRounds(tState, roundPlayed + 1, state);
      if (m.eventId === 'summer_pref') {
        flags.summerPrefWon = false;
        if (state.players.some(p => p.grade === 3)) {
          m.triggersRetirement = true;
          m.retirementReason = '夏季県大会敗退';
        }
      } else if (m.eventId === 'autumn_pref') {
        flags.autumnPrefWon = false;
      } else if (m.eventId === 'koshien') {
        if (state.players.some(p => p.grade === 3)) {
          m.triggersRetirement = true;
          m.retirementReason = '夏の全国大会敗退';
        }
      }
    }
  } else if (m.eventId === 'invite') {
    tournamentOutcomeNote = win
      ? '春の招待試合で見事勝利！シーズン開幕に向けて弾みがつきました。'
      : draw
        ? '春の招待試合は熱戦の末に引き分け。手応えを次戦へ活かしましょう。'
        : '春の招待試合は惜敗。大会本番までにチームを鍛え上げましょう。';
  } else {
    tournamentOutcomeNote = win
      ? '練習試合で勝利！実戦を通じてチームの連携が高まりました。'
      : draw
        ? '練習試合は引き分け。実戦の課題を次の練習に活かしましょう。'
        : '練習試合は惜敗。見つかった課題を次の指導で克服しましょう。';
  }

  // 年間成績・大会履歴へ反映
  recordFinishedMatchToYearlyHistory(m, win, draw);

  // 特殊試合（招待試合・公式戦）の活躍による特殊能力獲得＆低確率覚醒
  const spRewards = evaluateSpecialMatchRewards(m, win);
  m.specialAbilityGains = spRewards.abilityGains || [];
  m.specialAwakenings = spRewards.awakenings || [];
  m.specialAbilityGains.forEach(ab => {
    matchGrowths.unshift({ name: ab.playerName, changes: [`🌟${ab.label}`] });
    const tp = state.players.find(x => x.id === ab.playerId) || state.players.find(x => x.name === ab.playerName);
    if (tp) {
      const entry = ensureIntEntry(tp);
      entry.abilities.push({ label: ab.label, newTier: ab.newTier || 1, newName: ab.newName || ab.label });
    }
  });
  m.specialAwakenings.forEach(awk => {
    matchGrowths.unshift({ name: awk.name, changes: [`✨覚醒！(${awk.summaryText})`] });
    const tp = state.players.find(x => x.id === awk.playerId);
    const entry = tp ? ensureIntEntry(tp) : null;
    if (entry) entry.awakened = true;
    (awk.statUps || []).forEach(su => {
      matchGrowthRaw.push({ playerId: awk.playerId, label: su.label, delta: su.delta, learned: su.learned });
      if (entry) {
        if (su.key === 'breakingVal') {
          const bBefore = Math.floor((su.before || 0) / 10);
          const bAfter = Math.floor((su.after || 0) / 10);
          if (bAfter > bBefore || (Array.isArray(su.learned) && su.learned.length > 0)) {
            entry.statUps.push({
              key: su.key,
              label: su.label,
              beforeInt: bBefore,
              afterInt: bAfter,
              intGain: Math.max(1, bAfter - bBefore),
              beforeRank: getPitchRank({ breakingVal: su.before }),
              afterRank: getPitchRank({ breakingVal: su.after }),
              unit: '球種',
              learned: Array.isArray(su.learned) ? [...su.learned] : []
            });
          }
        } else if ((su.after || 0) > (su.before || 0)) {
          const existing = entry.statUps.find(x => x.key === su.key);
          if (existing) {
            existing.afterInt = su.after;
            existing.intGain = existing.afterInt - existing.beforeInt;
            existing.afterRank = getRank(su.after);
          } else {
            entry.statUps.push({
              key: su.key,
              label: su.label,
              beforeInt: su.before,
              afterInt: su.after,
              intGain: su.after - su.before,
              beforeRank: getRank(su.before),
              afterRank: getRank(su.after),
              unit: '',
              learned: []
            });
          }
        }
      }
    });
  });

  // 試合後能力変化一覧（出場順：先発投手 → スタメン1〜9番 → その他、整数アップ・特能・覚醒のみ）
  const orderedIds = [state.starterId, ...(state.lineup || [])];
  const matchIntGrowths = Object.values(intGrowthMap)
    .filter(g => g.statUps.length > 0 || g.abilities.length > 0 || g.awakened)
    .sort((a, b) => {
      const ia = orderedIds.indexOf(a.playerId);
      const ib = orderedIds.indexOf(b.playerId);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

  m.matchGrowths = matchGrowths;
  m.matchGrowthRaw = matchGrowthRaw;
  m.matchIntGrowths = matchIntGrowths;
  m.postMatchStep = 'summary';
  m.tournamentOutcomeNote = tournamentOutcomeNote;

  if (!m.silentAutoSim) {
    if (m.eventId === 'invite') {
      state.fixedTournamentDoneWeek = state.weekIndex;
    }
    const extraTags = [];
    if (m.specialAbilityGains.length > 0) {
      extraTags.push(`特能:${m.specialAbilityGains.map(a => `${a.playerName}[${a.newName}]`).join('・')}`);
    }
    if (m.specialAwakenings.length > 0) {
      extraTags.push(`✨覚醒:${m.specialAwakenings.map(a => a.name).join('・')}`);
    }
    const extraSuffix = extraTags.length > 0 ? `（${extraTags.join(' / ')}）` : '（出場選手成長）';
    state.weekActions.push(`【試合】${m.oppName}：${res}${extraSuffix}`);
    addLog(`${mySchool} vs ${oppLabel}（${m.oppName}）：${res}`, win ? 'good' : 'event');
    m.specialAbilityGains.forEach(ab => {
      addLog(`🌟 試合での活躍により ${ab.playerName} が特殊能力「${ab.newName}」を獲得！`, 'good');
    });
    m.specialAwakenings.forEach(awk => {
      addLog(`✨ ${awk.name} が激闘の中で覚醒！！（${awk.summaryText}）`, 'good');
    });
    if (m.eventId === 'summer_pref' && prefWonChampionship) {
      addLog('🏆 夏季県大会で優勝！8月第1週からの夏の全国大会出場が決定！', 'good');
    } else if (m.eventId === 'autumn_pref' && prefWonChampionship) {
      addLog('🏆 秋季県大会で優勝！翌年3月の春の全国大会出場が決定！', 'good');
    } else if (m.eventId === 'spring_pref' && prefWonChampionship) {
      addLog('🏆 春季県大会で優勝しました！', 'good');
    } else if (m.eventId === 'koshien' && natWonChampionship) {
      addLog('🏆 夏の全国大会で優勝！！全国制覇を達成しました！', 'good');
    } else if (m.eventId === 'senbatsu' && natWonChampionship) {
      addLog('🏆 春の全国大会で優勝！！全国制覇を達成しました！', 'good');
    }
    renderTop();
  }
}

const POS_FULL_NAME = {
  '投': '投手', '捕': '捕手', '一': '一塁手', '二': '二塁手',
  '三': '三塁手', '遊': '遊撃手', '左': '左翼手', '中': '中堅手',
  '右': '右翼手', 'DH': 'DH'
};

function getRankColor(r) {
  const map = { S: '#d99b00', A: '#ec4899', B: '#e1361e', C: '#f97316', D: '#d9a400', E: '#16a34a', F: '#0288d1', G: '#64748b' };
  return map[r] || '#ffffff';
}

function formatRankVal(r, val) {
  return `<span style="color:${getRankColor(r)};">${r}</span>${val}`;
}

function renderPreMatchLineup() {
  const pm = state.preMatch;
  if (typeof scheduleBgmPreload === 'function') {
    scheduleBgmPreload('match', 60);
  }
  ensureValidLineup();
  const defAvg = Math.round(getMyTeamDefenseAvg());
  const defRank = getRank(defAvg);
  const defAvgEl = document.getElementById('lineup-def-avg');
  if (defAvgEl) {
    defAvgEl.innerHTML = `守備平均 <strong style="color:${getRankColor(defRank)};">${defRank}${defAvg}</strong>`;
  }
  const msgEl = document.getElementById('lineup-msg');
  if (msgEl) {
    if (lineupMsg) {
      msgEl.textContent = lineupMsg;
      msgEl.classList.remove('hidden');
    } else {
      msgEl.textContent = '';
      msgEl.classList.add('hidden');
    }
  }
  const backBtn = document.getElementById('btn-lineup-back');
  if (backBtn) backBtn.classList.toggle('hidden', !pm.isPractice);
  const oppMatch = /^【([^】]+)】\s*(.+)$/.exec(pm.oppName || '');
  const matchType = oppMatch ? oppMatch[1] : (pm.isPractice ? '練習試合' : '試合');
  const schoolName = oppMatch ? oppMatch[2] : (pm.oppName || '');
  document.getElementById('lineup-opp-title').innerHTML = `${escapeHtmlText(matchType)}（DH制）<br>${escapeHtmlText(getMySchoolName(state))} vs ${escapeHtmlText(schoolName)}`;
  const pitchers = state.players.filter(p => p.role === 'pitcher');
  const starter = pitchers.find(p => p.id === state.starterId) || pitchers[0];
  const starterCard = document.getElementById('starter-card');
  if (starterCard) {
    starterCard.classList.toggle('selected-swap', selectedStarterPitcher);
    starterCard.onclick = () => {
      selectedPosIndex = null;
      if (selectedStarterPitcher) {
        selectedStarterPitcher = false;
        lineupMsg = '';
      } else if (selectedBenchId !== null) {
        const bp = state.players.find(x => x.id === selectedBenchId);
        if (bp && bp.role === 'pitcher') {
          state.starterId = bp.id;
          clearLineupSelection();
          lineupMsg = '';
          playSelectSE();
        } else {
          lineupMsg = '野手と投手は交換できません';
          playTone(260, 0.08);
        }
      } else if (swapIndex !== null) {
        lineupMsg = '野手と投手は交換できません';
        playTone(260, 0.08);
      } else {
        selectedStarterPitcher = true;
        lineupMsg = '';
        playSelectSE();
      }
      saveState();
      renderPreMatchLineup();
    };
  }
  const sel = document.getElementById('starter-select');
  sel.innerHTML = pitchers.map(p =>
    `<option value="${p.id}" style="color:#131c2e;" ${p.id === state.starterId ? 'selected' : ''}>${p.name} ${getConditionInfo(p).arrow}</option>`
  ).join('');
  sel.onclick = e => e.stopPropagation();
  sel.onchange = e => {
    state.starterId = Number(e.target.value);
    clearLineupSelection();
    lineupMsg = '';
    saveState();
    renderPreMatchLineup();
  };
  if (starter) {
    document.getElementById('starter-face-wrap').innerHTML = renderAvatarSVG(starter, 42);
    const sCondEl = document.getElementById('starter-cond-arrow');
    if (sCondEl) sCondEl.innerHTML = renderConditionArrowHTML(starter);
    const sOvrEl = document.getElementById('starter-ovr-badge');
    if (sOvrEl) {
      const sOvr = getPlayerOverall(starter);
      sOvrEl.innerHTML = `総合 ${formatRankVal(getRank(sOvr), sOvr)}`;
    }
    const vR = getRank(starter.velocity);
    const cR = getRank(starter.control);
    const bR = getPitchRank(starter);
    const bCnt = getBreakingCount(starter);
    document.getElementById('starter-stats-grid').innerHTML = `
      <div><div class="lineup-stat-hdr">球速</div><div class="lineup-stat-val">${formatRankVal(vR, Math.floor(starter.velocity))}</div></div>
      <div><div class="lineup-stat-hdr">制球</div><div class="lineup-stat-val">${formatRankVal(cR, Math.floor(starter.control))}</div></div>
      <div><div class="lineup-stat-hdr">変化球</div><div class="lineup-stat-val">${formatRankVal(bR, bCnt)}</div></div>
    `;
  }

  const list = document.getElementById('lineup-list');
  list.innerHTML = state.lineup.map((pid, idx) => {
    const p = state.players.find(x => x.id === pid) || state.players.find(x => x.role === 'fielder');
    const assignedPos = state.lineupPositions[idx] || p.pos;
    const isSel = swapIndex === idx;
    const isPosSel = selectedPosIndex === idx;
    const isSub = assignedPos !== 'DH' && assignedPos !== p.pos;
    let posBtnInner = '';
    if (assignedPos === 'DH') {
      posBtnInner = `<span class="lineup-vcol-pos">D</span><span class="lineup-vcol-pos">H</span>`;
    } else {
      const posDef = getPosDefense(p, assignedPos);
      const defRank = getRank(posDef !== null ? posDef : Math.floor(p.defense || 50));
      const subLvHtml = isSub
        ? `<span class="lineup-vcol-sublv">Lv${(p.subPos && p.subPos[assignedPos]) || 1}</span>`
        : '';
      posBtnInner = `<span class="lineup-vcol-pos">${assignedPos}</span><span class="lineup-vcol-rank" style="color:${getRankColor(defRank)};">${defRank}</span>${subLvHtml}`;
    }
    const ovr = getPlayerOverall(p);
    const ovrR = getRank(ovr);
    const mR = getRank(p.meet);
    const pR = getRank(p.power);
    const sR = getRank(p.speed);
    return `
      <div class="lineup-row ${isSel ? 'selected-swap' : ''}" data-lidx="${idx}">
        <div class="lineup-pos-col lineup-pos-v2">
          <div class="lineup-vcol lineup-vcol-order"><span>${idx + 1}</span><span>番</span></div>
          <button type="button" class="lineup-pos-btn ${isPosSel ? 'is-pos-selected' : ''}" data-pos-idx="${idx}" title="タップで守備位置を入替">
            ${posBtnInner}
          </button>
        </div>
        ${renderAvatarSVG(p, 42)}
        <div class="lineup-main-col">
          <div class="lineup-name-row">
            <span class="lineup-name-meta">
              <span class="lineup-player-name">${p.name}</span>
              ${renderConditionArrowHTML(p)}
              <span class="roster-overall-badge lineup-ovr-badge">総合 ${formatRankVal(ovrR, ovr)}</span>
            </span>
            <span class="lineup-swap-tag">${isSel ? '入替先を選択' : '入替'}</span>
          </div>
          <div class="lineup-stats-grid">
            <div><div class="lineup-stat-hdr">ミート</div><div class="lineup-stat-val">${formatRankVal(mR, Math.floor(p.meet))}</div></div>
            <div><div class="lineup-stat-hdr">パワー</div><div class="lineup-stat-val">${formatRankVal(pR, Math.floor(p.power))}</div></div>
            <div><div class="lineup-stat-hdr">走力</div><div class="lineup-stat-val">${formatRankVal(sR, Math.floor(p.speed))}</div></div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('[data-pos-idx]').forEach(posEl => {
    posEl.addEventListener('click', e => {
      e.stopPropagation();
      const idx = Number(posEl.dataset.posIdx);
      swapIndex = null;
      selectedBenchId = null;
      selectedStarterPitcher = false;
      if (selectedPosIndex === idx) {
        selectedPosIndex = null;
        lineupMsg = '';
        playSelectSE();
      } else if (selectedPosIndex === null) {
        selectedPosIndex = idx;
        lineupMsg = '';
        playSelectSE();
      } else {
        const idxA = selectedPosIndex;
        const idxB = idx;
        const pA = state.players.find(x => x.id === state.lineup[idxA]);
        const pB = state.players.find(x => x.id === state.lineup[idxB]);
        const posA = state.lineupPositions[idxA];
        const posB = state.lineupPositions[idxB];
        if (!canPlayPosition(pA, posB)) {
          lineupMsg = '';
          selectedPosIndex = null;
          playTone(260, 0.08);
          openLineupAlert(`${pA.name}は${POS_FULL_NAME[posB] || posB}を守れません`);
        } else if (!canPlayPosition(pB, posA)) {
          lineupMsg = '';
          selectedPosIndex = null;
          playTone(260, 0.08);
          openLineupAlert(`${pB.name}は${POS_FULL_NAME[posA] || posA}を守れません`);
        } else {
          state.lineupPositions[idxA] = posB;
          state.lineupPositions[idxB] = posA;
          selectedPosIndex = null;
          lineupMsg = '';
          playSelectSE();
        }
      }
      saveState();
      renderPreMatchLineup();
    });
  });

  list.querySelectorAll('.lineup-row').forEach(row => {
    row.addEventListener('click', () => {
      const idx = Number(row.dataset.lidx);
      selectedPosIndex = null;
      if (selectedStarterPitcher) {
        lineupMsg = '投手と野手は交換できません';
        playTone(260, 0.08);
      } else if (selectedBenchId !== null) {
        const bp = state.players.find(x => x.id === selectedBenchId);
        if (!bp || bp.role !== 'fielder') {
          lineupMsg = '投手と野手は交換できません';
          playTone(260, 0.08);
        } else {
          const assignedPos = state.lineupPositions[idx];
          if (!canPlayPosition(bp, assignedPos)) {
            const posName = POS_FULL_NAME[assignedPos] || assignedPos;
            lineupMsg = '';
            playTone(260, 0.08);
            openLineupAlert(`${bp.name}は${posName}を守れません`);
          } else {
            state.lineup[idx] = bp.id;
            clearLineupSelection();
            lineupMsg = '';
            playSelectSE();
          }
        }
      } else if (swapIndex === null) {
        swapIndex = idx;
        lineupMsg = '';
        playSelectSE();
      } else {
        if (swapIndex !== idx) {
          const tmpId = state.lineup[swapIndex];
          state.lineup[swapIndex] = state.lineup[idx];
          state.lineup[idx] = tmpId;
          const tmpPos = state.lineupPositions[swapIndex];
          state.lineupPositions[swapIndex] = state.lineupPositions[idx];
          state.lineupPositions[idx] = tmpPos;
          playSelectSE();
        }
        clearLineupSelection();
        lineupMsg = '';
      }
      saveState();
      renderPreMatchLineup();
    });
  });

  // Bench players (everyone not in starting 9 or starting pitcher)
  const starterIds = new Set(state.lineup.concat([state.starterId]));
  const benchPlayers = state.players.filter(p => !starterIds.has(p.id));
  const benchCountEl = document.getElementById('lineup-bench-count');
  if (benchCountEl) benchCountEl.textContent = `${benchPlayers.length}名`;
  const benchList = document.getElementById('lineup-bench-list');
  if (benchList) {
    benchList.innerHTML = benchPlayers.map(p => {
      const isSel = selectedBenchId === p.id;
      const isPit = p.role === 'pitcher';
      const fullPos = isPit ? '投手' : (POS_FULL_NAME[p.pos] || p.pos);
      const ovr = getPlayerOverall(p);
      const ovrR = getRank(ovr);
      let statsHtml = '';
      if (isPit) {
        const vR = getRank(p.velocity);
        const cR = getRank(p.control);
        const bR = getPitchRank(p);
        const bCnt = getBreakingCount(p);
        statsHtml = `
          <div><div class="lineup-stat-hdr">球速</div><div class="lineup-stat-val">${formatRankVal(vR, Math.floor(p.velocity))}</div></div>
          <div><div class="lineup-stat-hdr">制球</div><div class="lineup-stat-val">${formatRankVal(cR, Math.floor(p.control))}</div></div>
          <div><div class="lineup-stat-hdr">変化球</div><div class="lineup-stat-val">${formatRankVal(bR, bCnt)}</div></div>
        `;
      } else {
        const mR = getRank(p.meet);
        const pR = getRank(p.power);
        const sR = getRank(p.speed);
        statsHtml = `
          <div><div class="lineup-stat-hdr">ミート</div><div class="lineup-stat-val">${formatRankVal(mR, Math.floor(p.meet))}</div></div>
          <div><div class="lineup-stat-hdr">パワー</div><div class="lineup-stat-val">${formatRankVal(pR, Math.floor(p.power))}</div></div>
          <div><div class="lineup-stat-hdr">走力</div><div class="lineup-stat-val">${formatRankVal(sR, Math.floor(p.speed))}</div></div>
        `;
      }
      return `
        <div class="lineup-row ${isSel ? 'selected-swap' : ''}" data-bench-id="${p.id}">
          <div class="lineup-pos-col" style="${isPit ? 'background:rgba(230,46,83,0.24);' : ''}">
            <div class="lineup-pos-name" style="${isPit ? 'color:#fda4af;' : ''}">${fullPos}</div>
            <div class="lineup-order-lbl">控え</div>
          </div>
          ${renderAvatarSVG(p, 42)}
          <div class="lineup-main-col">
            <div class="lineup-name-row">
              <span class="lineup-name-meta">
                <span class="lineup-player-name">${p.name}</span>
                ${renderConditionArrowHTML(p)}
                <span class="roster-overall-badge lineup-ovr-badge">総合 ${formatRankVal(ovrR, ovr)}</span>
              </span>
              <span class="lineup-swap-tag">${isSel ? '交換先を選択' : '交換'}</span>
            </div>
            <div class="lineup-stats-grid">${statsHtml}</div>
          </div>
        </div>
      `;
    }).join('');

    benchList.querySelectorAll('[data-bench-id]').forEach(row => {
      row.addEventListener('click', () => {
        const bid = Number(row.dataset.benchId);
        const bp = state.players.find(x => x.id === bid);
        if (!bp) return;
        selectedPosIndex = null;
        if (selectedBenchId === bid) {
          selectedBenchId = null;
          lineupMsg = '';
        } else if (selectedStarterPitcher) {
          if (bp.role === 'pitcher') {
            state.starterId = bp.id;
            clearLineupSelection();
            lineupMsg = '';
            playSelectSE();
          } else {
            lineupMsg = '野手と投手は交換できません';
            playTone(260, 0.08);
          }
        } else if (swapIndex !== null) {
          if (bp.role !== 'fielder') {
            lineupMsg = '投手と野手は交換できません';
            playTone(260, 0.08);
          } else {
            const assignedPos = state.lineupPositions[swapIndex];
            if (!canPlayPosition(bp, assignedPos)) {
              const posName = POS_FULL_NAME[assignedPos] || assignedPos;
              lineupMsg = '';
              playTone(260, 0.08);
              openLineupAlert(`${bp.name}は${posName}を守れません`);
            } else {
              state.lineup[swapIndex] = bp.id;
              clearLineupSelection();
              lineupMsg = '';
              playSelectSE();
            }
          }
        } else {
          selectedBenchId = bid;
          lineupMsg = '';
          playSelectSE();
        }
        saveState();
        renderPreMatchLineup();
      });
    });
  }
}

function isMatchModeActive() {
  return Boolean(state.preMatch || state.match);
}

function updateMatchFullscreenMode() {
  const active = isMatchModeActive();
  const frame = document.querySelector('.phone-frame');
  if (frame) frame.classList.toggle('match-mode', active);
  const hdrWrap = document.getElementById('main-top-header-wrap');
  if (hdrWrap) hdrWrap.classList.toggle('hidden', active);
}

function renderMatch() {
  updateMatchFullscreenMode();
  const idle = document.getElementById('match-idle');
  const lineupCard = document.getElementById('match-lineup-card');
  const active = document.getElementById('match-active');
  if (state.preMatch && !state.match) {
    stopMatchTimer();
    idle.classList.add('hidden');
    active.classList.add('hidden');
    lineupCard.classList.remove('hidden');
    renderPreMatchLineup();
    return;
  }
  if (!state.match) {
    stopMatchTimer();
    idle.classList.remove('hidden');
    lineupCard.classList.add('hidden');
    active.classList.add('hidden');
    return;
  }
  idle.classList.add('hidden');
  lineupCard.classList.add('hidden');
  active.classList.remove('hidden');
  const m = state.match;
  document.getElementById('match-title').textContent = m.oppName;
  document.getElementById('match-state-tag').textContent = m.finished
    ? '試合終了'
    : m.lastResult ? m.lastResult.badge
    : m.denrei ? 'サイン待機中'
    : m.speed === 'pause' ? '一時停止中' : (m.speed === 'fast' ? '早送り進行' : '標準進行');

  const c = v => (v === null || typeof v === 'undefined') ? '-' : v;
  const activeIdx = m.finished ? -1 : (m.inning - 1);
  const totalCols = Math.max(7, m.myScores.length, m.oppScores.length, m.inning || 7);
  const colNums = Array.from({ length: totalCols }, (_, i) => i + 1);
  const oppCellText = idx => {
    const v = m.oppScores[idx];
    if (m.finished && m.oppTotal > m.myTotal && idx === m.inning - 1 && (v === null || typeof v === 'undefined')) {
      return 'X';
    }
    return c(v);
  };
  document.getElementById('scoreboard-head').innerHTML = `
    <tr>
      <th class="team-col">チーム</th>
      ${colNums.map((num, idx) => `<th class="${idx === activeIdx ? 'now-inning-head' : ''}">${num}</th>`).join('')}
      <th class="total-col">計</th>
      <th class="stat-col">安</th>
      <th class="stat-col">失</th>
    </tr>
  `;
  document.getElementById('scoreboard-body').innerHTML = `
    <tr>
      <td class="team-col">${escapeHtmlText(getMySchoolName(state))}</td>
      ${colNums.map((_, idx) => `<td class="${!m.finished && m.isTop && idx === activeIdx ? 'now-cell' : ''}">${c(m.myScores[idx])}</td>`).join('')}
      <td class="total-col">${m.myTotal}</td>
      <td class="stat-col">${m.myHits || 0}</td>
      <td class="stat-col">${m.myErrors || 0}</td>
    </tr>
    <tr>
      <td class="team-col">${escapeHtmlText(getOppSchoolName(m))}</td>
      ${colNums.map((_, idx) => `<td class="${!m.finished && !m.isTop && idx === activeIdx ? 'now-cell' : ''}">${oppCellText(idx)}</td>`).join('')}
      <td class="total-col">${m.oppTotal}</td>
      <td class="stat-col">${m.oppHits || 0}</td>
      <td class="stat-col">${m.oppErrors || 0}</td>
    </tr>
  `;

  const dispBases = normalizeMatchBases(m.bases);
  document.getElementById('sn-b1').setAttribute('fill', dispBases[0] ? '#facc15' : '#ffffff');
  document.getElementById('sn-b2').setAttribute('fill', dispBases[1] ? '#facc15' : '#ffffff');
  document.getElementById('sn-b3').setAttribute('fill', dispBases[2] ? '#facc15' : '#ffffff');

  const lamps = (count, max, cls) => {
    let h = '';
    for (let i = 0; i < max; i++) h += `<span class="lamp ${i < count ? cls : ''}"></span>`;
    return h;
  };
  document.getElementById('sn-bso').innerHTML = `
    <div class="bso-line"><span class="bso-lbl">B</span>${lamps(m.balls, 3, 'b-on')}</div>
    <div class="bso-line"><span class="bso-lbl">S</span>${lamps(m.strikes, 2, 's-on')}</div>
    <div class="bso-line"><span class="bso-lbl">O</span>${lamps(m.outs, 2, 'o-on')}</div>
  `;

  document.getElementById('sn-inning').textContent = m.finished ? '試合終了' : `${m.inning}回${m.isTop ? '表' : '裏'}${m.inning >= 10 && isTournamentMatch(m) ? '（タイブレーク）' : (m.inning >= 8 && isTournamentMatch(m) ? '（延長）' : '')}`;
  document.getElementById('sn-score-diff').textContent = `${m.myTotal} - ${m.oppTotal}`;
  const cbId = state.lineup[m.batterIdx % 9];
  const curBatter = state.players.find(x => x.id === cbId) || state.players.find(x => x.role === 'fielder');
  const ace = state.players.find(x => x.id === state.starterId) || state.players.find(x => x.role === 'pitcher');
  const oppPitcher = getOppPitcher(m);
  const oppBatter = getOppBatter(m);
  const pCard = document.getElementById('vs-pitcher-card');
  const bCard = document.getElementById('vs-batter-card');

  if (m.isTop) {
    document.getElementById('sn-pitcher-face').innerHTML = renderAvatarSVG(oppPitcher, 40);
    const oppLabel = getOppSchoolName(m);
    document.getElementById('sn-pitcher-lbl').textContent = `投手（${oppLabel}）`;
    document.getElementById('sn-pitcher-name').textContent = oppPitcher.name;
    document.getElementById('sn-pitcher-stats').textContent = `球${getRank(oppPitcher.velocity)} 制${getRank(oppPitcher.control)} 変${getBreakingCount(oppPitcher)}`;
    pCard.onclick = () => openPlayerObjectModal(oppPitcher, true);

    document.getElementById('sn-batter-face').innerHTML = renderAvatarSVG(curBatter, 40);
    const bPos = (state.lineupPositions && state.lineupPositions[m.batterIdx % 9]) || curBatter.pos;
    document.getElementById('sn-batter-lbl').textContent = `打者（${getMySchoolName(state)} ${(m.batterIdx % 9) + 1}番/${bPos}）`;
    document.getElementById('sn-batter-name').textContent = curBatter.name;
    document.getElementById('sn-batter-stats').textContent = `ミ${getRank(curBatter.meet)}${Math.floor(curBatter.meet)} パ${getRank(curBatter.power)}${Math.floor(curBatter.power)}`;
    bCard.onclick = () => openModal(curBatter.id);
  } else {
    document.getElementById('sn-pitcher-face').innerHTML = renderAvatarSVG(ace, 40);
    document.getElementById('sn-pitcher-lbl').textContent = `投手（${getMySchoolName(state)}）`;
    document.getElementById('sn-pitcher-name').textContent = ace.name;
    document.getElementById('sn-pitcher-stats').textContent = `球${getRank(ace.velocity)} 制${getRank(ace.control)} 変${getBreakingCount(ace)}`;
    pCard.onclick = () => openModal(ace.id);

    document.getElementById('sn-batter-face').innerHTML = renderAvatarSVG(oppBatter, 40);
    const oppLabel = getOppSchoolName(m);
    const oppOrderNum = (((typeof m.oppBatterIdx === 'number' && !isNaN(m.oppBatterIdx)) ? m.oppBatterIdx : 0) % 9) + 1;
    const oppBatPos = oppBatter.lineupPos || oppBatter.pos;
    document.getElementById('sn-batter-lbl').textContent = `打者（${oppLabel} ${oppOrderNum}番/${oppBatPos}）`;
    document.getElementById('sn-batter-name').textContent = oppBatter.name;
    document.getElementById('sn-batter-stats').textContent = `ミ${getRank(oppBatter.meet)}${Math.floor(oppBatter.meet)} パ${getRank(oppBatter.power)}${Math.floor(oppBatter.power)}`;
    bCard.onclick = () => openPlayerObjectModal(oppBatter, true);
  }
  const lpEl = document.getElementById('sn-last-play');
  lpEl.textContent = m.lastPlayText || '進行中...';
  lpEl.className = 'last-play-pill' + (m.lastPlayStyle === 'hit' ? ' play-hit' : m.lastPlayStyle === 'out' ? ' play-out' : '');
  m.lastPlayStyle = null;

  const spdBar = document.getElementById('speed-bar');
  spdBar.classList.toggle('hidden', Boolean(m.finished || m.lastResult));
  spdBar.querySelectorAll('.speed-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.spd === m.speed);
    btn.onclick = () => {
      if (btn.dataset.spd === 'skip') {
        openSkipConfirm();
        return;
      }
      m.speed = btn.dataset.spd;
      saveState();
      renderMatch();
      startMatchTimer();
    };
  });

  const liveEl = document.getElementById('sponavi-live');
  const logsEl = document.getElementById('match-logs');
  const showFinishedPanels = Boolean(m.finished && !m.lastResult);
  if (liveEl) liveEl.classList.toggle('hidden', showFinishedPanels);
  if (logsEl) logsEl.classList.toggle('hidden', showFinishedPanels);

  const shobuEl = document.getElementById('shobudokoro-panel');
  const denreiEl = document.getElementById('denrei-panel');
  const resEl = document.getElementById('match-result-panel');
  const finEl = document.getElementById('match-finish-box');
  if (m.lastResult) {
    shobuEl.classList.add('hidden');
    denreiEl.classList.add('hidden');
    finEl.classList.add('hidden');
    resEl.classList.remove('hidden');
    resEl.innerHTML = `
      <div class="result-box ${m.lastResult.success ? 'success' : 'fail'}">
        <div class="result-badge">${m.lastResult.badge}</div>
        <div class="result-headline">${m.lastResult.headline}</div>
        <div class="result-detail">${m.lastResult.detail}</div>
        <button type="button" class="btn-3d-gold" style="width:100%; padding: var(--space-3); font-size:14px;" id="btn-match-continue">OK</button>
      </div>
    `;
    document.getElementById('btn-match-continue').addEventListener('click', () => {
      applyPendingPlayAndResume();
    });
  } else if (m.finished) {
    shobuEl.classList.add('hidden');
    resEl.classList.add('hidden');
    denreiEl.classList.add('hidden');
    finEl.classList.remove('hidden');

    const mySchoolDisp = escapeHtmlText(getMySchoolName(state));
    const oppSchoolDisp = escapeHtmlText(getOppSchoolName(m));
    const isWin = m.myTotal > m.oppTotal;
    const isDraw = m.myTotal === m.oppTotal;
    const outcomeClass = isWin ? 'is-win' : (isDraw ? 'is-draw' : 'is-lose');
    const resBadgeText = isWin ? '勝利！！' : (isDraw ? '引き分け' : '敗戦…');
    const intGrowths = Array.isArray(m.matchIntGrowths) ? m.matchIntGrowths : [];
    const postStep = m.postMatchStep === 'growth' ? 'growth' : 'summary';

    if (postStep === 'summary') {
      const spAbilities = Array.isArray(m.specialAbilityGains) ? m.specialAbilityGains : [];
      const spAwakenings = Array.isArray(m.specialAwakenings) ? m.specialAwakenings : [];
      const statUpPlayerCount = intGrowths.filter(g => g.statUps && g.statUps.length > 0).length;
      const highlights = [];
      if (statUpPlayerCount > 0) {
        highlights.push(`<span class="postmatch-hl-pill is-up">能力アップ：${statUpPlayerCount}名</span>`);
      } else {
        highlights.push(`<span class="postmatch-hl-pill">能力の数値に変動なし</span>`);
      }
      if (spAbilities.length > 0) {
        highlights.push(`<span class="postmatch-hl-pill is-ab">🌟 特能獲得：${spAbilities.length}名</span>`);
      }
      if (spAwakenings.length > 0) {
        highlights.push(`<span class="postmatch-hl-pill is-awk">✨ 覚醒：${spAwakenings.length}名</span>`);
      }
      const noteText = m.tournamentOutcomeNote || (isWin ? '見事勝利を収めました！' : (isDraw ? '熱戦の末に引き分けとなりました。' : '悔しい結果となりました。次戦に向けて鍛えましょう。'));

      finEl.innerHTML = `
        <div class="postmatch-card postmatch-summary ${outcomeClass}">
          <div class="postmatch-hero">
            <div class="postmatch-step-tag">試合総括（1/2）</div>
            <div class="postmatch-result-title">${resBadgeText}</div>
            <div class="postmatch-score-row">
              <div class="postmatch-team">
                <div class="postmatch-team-name">${mySchoolDisp}</div>
                <div class="postmatch-team-score">${m.myTotal}</div>
              </div>
              <div class="postmatch-vs-dash">-</div>
              <div class="postmatch-team">
                <div class="postmatch-team-name">${oppSchoolDisp}</div>
                <div class="postmatch-team-score">${m.oppTotal}</div>
              </div>
            </div>
            <div class="postmatch-boxscore-bar">
              <span>安打 ${m.myHits || 0} - ${m.oppHits || 0}</span>
              <span>失策 ${m.myErrors || 0} - ${m.oppErrors || 0}</span>
            </div>
          </div>
          <div class="postmatch-body">
            <div class="postmatch-note">${escapeHtmlText(noteText)}</div>
            <div class="postmatch-highlights">${highlights.join('')}</div>
          </div>
          <button type="button" class="btn-3d-primary postmatch-next-btn" id="btn-match-to-growth">能力変化を見る →</button>
        </div>
      `;
      document.getElementById('btn-match-to-growth').addEventListener('click', () => runAfterTap(() => {
        if (!state.match) return;
        state.match.postMatchStep = 'growth';
        playSelectSE();
        saveState();
        renderMatch();
      }));
    } else {
      const growthRowsHtml = intGrowths.length > 0
        ? intGrowths.map(g => {
            const livePlayer = state.players.find(x => x.id === g.playerId);
            const avatarHtml = livePlayer ? renderAvatarSVG(livePlayer, 38) : '';
            const chipsHtml = [
              ...(g.awakened ? [`<span class="eikan-stat-chip is-awk">✨ 覚醒！</span>`] : []),
              ...(g.abilities || []).map(ab => `<span class="ability-chip tier-${ab.newTier || 1}">🌟 ${escapeHtmlText(ab.label)}</span>`),
              ...(g.statUps || []).map(su => {
                const rankUpTag = (su.afterRank && su.beforeRank && su.afterRank !== su.beforeRank)
                  ? `<span class="eikan-rank-up">${su.beforeRank}→${su.afterRank}</span>`
                  : '';
                const learnedTag = (su.learned && su.learned.length > 0)
                  ? `<span class="eikan-learned-tag">新:${escapeHtmlText(su.learned.join(','))}</span>`
                  : '';
                return `
                  <span class="eikan-stat-chip">
                    <span class="eikan-stat-lbl">${escapeHtmlText(su.label)}</span>
                    <span class="eikan-stat-vals">${su.beforeInt}${su.unit || ''} → <strong>${su.afterInt}${su.unit || ''}</strong></span>
                    <span class="eikan-stat-plus">+${su.intGain}</span>
                    ${rankUpTag}${learnedTag}
                  </span>
                `;
              })
            ].join('');
            return `
              <div class="eikan-growth-row">
                <div class="eikan-growth-head">
                  ${avatarHtml}
                  <div class="eikan-growth-ident">
                    <div class="eikan-growth-name">${escapeHtmlText(g.name)}</div>
                    <div class="eikan-growth-sub">${g.grade}年 / ${POS_FULL_NAME[g.pos] || g.pos}</div>
                  </div>
                </div>
                <div class="eikan-growth-chips">${chipsHtml}</div>
              </div>
            `;
          }).join('')
        : `
          <div class="eikan-growth-empty">
            <div style="font-size:13px; font-weight:900; color:var(--navy); margin-bottom: var(--space-1);">能力の数値に変動はありませんでした</div>
            <div style="font-size:12px; color:var(--text-muted); line-height:1.5;">出場した選手の経験値はしっかり蓄積されています。次の試合や個別指導での成長に期待しましょう！</div>
          </div>
        `;

      finEl.innerHTML = `
        <div class="postmatch-card postmatch-growth">
          <div class="postmatch-growth-hdr">
            <div>
              <div class="postmatch-step-tag is-dark">試合後 能力変化（2/2）</div>
              <div class="postmatch-growth-title">能力アップ一覧</div>
            </div>
            <span class="postmatch-growth-count">${intGrowths.length}名</span>
          </div>
          <div class="eikan-growth-list">${growthRowsHtml}</div>
          <button type="button" class="btn-3d-primary postmatch-next-btn" id="btn-match-done">次へ</button>
        </div>
      `;
      document.getElementById('btn-match-done').addEventListener('click', () => runAfterTap(() => {
        stopMatchTimer();
        const shouldRetire = Boolean(state.match && state.match.triggersRetirement);
        const retireReason = (state.match && state.match.retirementReason) || '夏の大会終了';
        const matchAwakenings = (state.match && Array.isArray(state.match.specialAwakenings))
          ? state.match.specialAwakenings.slice()
          : [];
        state.match = null;
        if (matchAwakenings.length > 0) {
          if (!Array.isArray(state.pendingAwakenings)) state.pendingAwakenings = [];
          matchAwakenings.forEach(a => state.pendingAwakenings.push(a));
        }
        if (shouldRetire) {
          state.pendingRetireReport = buildThirdYearRetirementPlan(retireReason);
        }
        playSelectSE();
        saveState();
        updateMatchFullscreenMode();
        switchTab('home');
        renderAll();
      }));
    }
  } else if (m.denrei && m.denrei.introPending) {
    resEl.classList.add('hidden');
    finEl.classList.add('hidden');
    denreiEl.classList.add('hidden');
    shobuEl.classList.remove('hidden');

    const diffPts = m.myTotal - m.oppTotal;
    const wlText = diffPts > 0
      ? `${diffPts}点リード（勝ち）`
      : diffPts < 0
      ? `${Math.abs(diffPts)}点ビハインド（負け）`
      : '同点';
    const p = m.denrei.player;
    const roleLabel = m.denrei.side === 'attack' ? '打者' : '投手';

    shobuEl.innerHTML = `
      <div class="shobudokoro-box">
        <div class="shobu-title">勝負所！</div>
        <div class="shobu-score-pill">${escapeHtmlText(getMySchoolName(state))} ${m.myTotal} - ${m.oppTotal} ${escapeHtmlText(getOppSchoolName(m))}（${wlText}）</div>
        <div class="shobu-sit">${m.denrei.situationText}</div>
        <div class="shobu-player-box">
          ${renderAvatarSVG(p, 48)}
          <div style="text-align:left;">
            <div style="font-size: var(--text-caption); color:#fed7aa; font-weight:800;">自チーム ${roleLabel}</div>
            <div style="font-size:15px; font-weight:900;">${p.name}</div>
          </div>
        </div>
        <div>
          <button type="button" class="btn-3d-gold" style="width:100%; padding: var(--space-3); font-size:14px;" id="btn-shobudokoro-ok">OK</button>
        </div>
      </div>
    `;
    document.getElementById('btn-shobudokoro-ok').addEventListener('click', () => {
      m.denrei.introPending = false;
      playSelectSE();
      saveState();
      renderMatch();
    });
  } else if (m.denrei) {
    shobuEl.classList.add('hidden');
    resEl.classList.add('hidden');
    finEl.classList.add('hidden');
    denreiEl.classList.remove('hidden');
    if (m.denrei.side === 'attack') {
      denreiEl.innerHTML = `
        <div style="font-size:14px; font-weight:900; color:#ffd166; margin-bottom: var(--space-1);">サインを出せ！ ${m.denrei.title}</div>
        <div style="font-size:12px; margin-bottom: var(--space-2);">${m.denrei.desc}</div>
        <div style="font-size: var(--text-caption); color:#fed7aa; margin-bottom: var(--space-2);">相性: フルスイング＞真っ向勝負 / 見極めろ＞コーナー / コンパクト＞緩急</div>
        <button type="button" class="choice-btn" data-dn="fullswing">「フルスイングだ！」（真っ向◎ / コーナー○ / 緩急△）</button>
        <button type="button" class="choice-btn" data-dn="watch">「見極めろ！」（コーナー◎ / 緩急○ / 真っ向△）</button>
        <button type="button" class="choice-btn" data-dn="compact">「コンパクトに行け！」（緩急◎ / 真っ向○ / コーナー△）</button>
      `;
    } else {
      denreiEl.innerHTML = `
        <div style="font-size:14px; font-weight:900; color:#ffd166; margin-bottom: var(--space-1);">サインを出せ！ ${m.denrei.title}</div>
        <div style="font-size:12px; margin-bottom: var(--space-2);">${m.denrei.desc}</div>
        <div style="font-size: var(--text-caption); color:#fed7aa; margin-bottom: var(--space-2);">相性: 真っ向＞見極め / コーナー＞コンパクト / 緩急＞フルスイング</div>
        <button type="button" class="choice-btn" data-dn="straight">「真っ向勝負だ！」（見極め◎ / コンパクト○ / フルスイング△）</button>
        <button type="button" class="choice-btn" data-dn="corner">「コーナーを攻めろ」（コンパクト◎ / フルスイング○ / 見極め△）</button>
        <button type="button" class="choice-btn" data-dn="changeup">「緩急で惑わせろ！」（フルスイング◎ / 見極め○ / コンパクト△）</button>
      `;
    }
    denreiEl.querySelectorAll('[data-dn]').forEach(b => {
      b.addEventListener('click', () => sendDenrei(b.dataset.dn));
    });
  } else {
    shobuEl.classList.add('hidden');
    resEl.classList.add('hidden');
    denreiEl.classList.add('hidden');
    finEl.classList.add('hidden');
  }

  document.getElementById('match-logs').innerHTML = m.logs.slice(0, 12).map(t => `<div class="log-item">${t}</div>`).join('');
}

