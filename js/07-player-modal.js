// =========================================================================
// === Ver1.6.5: Player Detail 3-Tab (Career Stats, Growth Graph, Memo) ===
// =========================================================================
const PLAYER_MODAL_TABS = ['detail', 'stats', 'growth'];
const GROWTH_SERIES_FIELDER = [
  { key: 'ovr',     label: '総合',   color: '#152b54', width: 2.6 },
  { key: 'meet',    label: 'ミート', color: '#e62e53', width: 1.8 },
  { key: 'power',   label: 'パワー', color: '#f59e0b', width: 1.8 },
  { key: 'speed',   label: '走力',   color: '#10b981', width: 1.8 },
  { key: 'defense', label: '守備',   color: '#6366f1', width: 1.8 }
];
const GROWTH_SERIES_PITCHER = [
  { key: 'ovr',      label: '総合',   color: '#152b54', width: 2.6 },
  { key: 'velocity', label: '球速',   color: '#e62e53', width: 1.8 },
  { key: 'control',  label: '制球',   color: '#2563eb', width: 1.8 },
  { key: 'stamina',  label: 'スタミ', color: '#10b981', width: 1.8 },
  { key: 'breaking', label: '変化球', color: '#8b5cf6', width: 1.8 }
];

let activePlayerModalTab = 'detail';
let activePlayerModalTarget = null;
let activeGrowthMetricFilter = 'all';

function ensurePlayerMemoAndGrowth(p) {
  if (!p || typeof p !== 'object') return false;
  let changed = false;
  if (typeof p.memo !== 'string') {
    p.memo = '';
    changed = true;
  }
  if (!Array.isArray(p.growthHistory)) {
    p.growthHistory = [];
    changed = true;
  }
  return changed;
}

function buildPlayerGrowthPoint(p, weekIdx) {
  const w = typeof weekIdx === 'number' && !isNaN(weekIdx) ? Math.max(0, Math.floor(weekIdx)) : 0;
  const y = Math.floor(w / 48) + 1;
  const monthIdx = Math.floor((w % 48) / 4);
  const m = ((monthIdx + 3) % 12) + 1;
  const r1 = v => Math.round((Number(v) || 0) * 10) / 10;
  if (p.role === 'pitcher') {
    const bVal = typeof p.breakingVal === 'number' ? p.breakingVal : (getBreakingCount(p) * 10);
    return {
      w, y, m,
      ovr: getPlayerOverall(p),
      velocity: r1(p.velocity),
      control: r1(p.control),
      stamina: r1(p.stamina),
      breaking: r1(bVal)
    };
  }
  return {
    w, y, m,
    ovr: getPlayerOverall(p),
    meet: r1(p.meet),
    power: r1(p.power),
    speed: r1(p.speed),
    defense: r1(p.defense)
  };
}

function recordPlayerGrowthSnapshot(p, weekIdx) {
  if (!p || typeof p !== 'object' || (typeof p.id === 'number' && p.id < 0)) return;
  ensurePlayerMemoAndGrowth(p);
  const pt = buildPlayerGrowthPoint(p, weekIdx);
  const hist = p.growthHistory;
  if (hist.length > 0 && hist[hist.length - 1] && hist[hist.length - 1].w === pt.w) {
    hist[hist.length - 1] = pt;
  } else {
    hist.push(pt);
    if (hist.length > 72) hist.shift();
  }
}

function recordAllPlayersGrowthSnapshot(st, weekIdx) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  if (!s || !Array.isArray(s.players)) return;
  const w = typeof weekIdx === 'number' ? weekIdx : (s.weekIndex || 0);
  s.players.forEach(p => recordPlayerGrowthSnapshot(p, w));
}

function renderPlayerModalMiniHeroHTML(p, isOpponent) {
  const fullPos = POS_FULL_NAME[p.pos] || p.pos;
  const handStr = `${p.throwHand || '右'}投${p.batHand || '右'}打`;
  const ovrVal = getPlayerOverall(p);
  const ovrRank = getRank(ovrVal);
  const gradeLabel = p.isGraduate ? `${p.gradYear || '-'}年目卒業生` : `${p.grade}年`;
  return `
    <div class="pmodal-mini-hero">
      ${renderAvatarSVG({ ...p, id: 0 }, 40)}
      <div style="flex:1; min-width:0;">
        <div style="display:flex; align-items:center; flex-wrap:wrap; gap: var(--space-1);">
          <span style="font-size:14px; font-weight:900; color:#ffffff;">${escapeHtmlText(p.name)}</span>
          <span style="font-size: var(--text-caption); font-weight:800; color:#e2e8f0;">${gradeLabel}</span>
          <span style="font-size: var(--text-caption); font-weight:900; color:#fde68a; background:rgba(0,0,0,0.28); padding: var(--space-1) var(--space-2); border-radius: var(--radius-sm);">総合 ${formatRankVal(ovrRank, ovrVal)}</span>
        </div>
        <div style="font-size: var(--text-caption); color:#cbd5e1; margin-top: var(--space-1);">${fullPos}　${handStr}　性格：${escapeHtmlText(p.personality || '')}${isOpponent ? '・相手/候補' : (p.isGraduate && p.career ? `・${escapeHtmlText(p.career.title)}` : '')}</div>
      </div>
    </div>
  `;
}

function collectPlayerCareerStats(p, st) {
  if (p && p.isGraduate && p.careerStatsSnapshot && Array.isArray(p.careerStatsSnapshot.rows)) {
    return p.careerStatsSnapshot;
  }
  const s = st || (typeof state !== 'undefined' ? state : null);
  const rows = [];
  const isPit = p.role === 'pitcher';
  const totals = isPit
    ? { games: 0, wins: 0, losses: 0, outs: 0, runs: 0, hits: 0, hr: 0, bb: 0, so: 0 }
    : { games: 0, pa: 0, ab: 0, hits: 0, doubles: 0, triples: 0, hr: 0, bb: 0, so: 0, rbi: 0 };

  if (!s || !s.yearlyHistory || typeof s.yearlyHistory !== 'object' || !p || !(p.id > 0)) {
    return { isPit, rows, totals };
  }
  const years = Object.keys(s.yearlyHistory)
    .map(Number)
    .filter(n => !isNaN(n) && n >= 1)
    .sort((a, b) => a - b);

  years.forEach(y => {
    const yEntry = s.yearlyHistory[y];
    const rec = yEntry && yEntry.playerRecords ? yEntry.playerRecords[p.id] : null;
    if (!rec) return;
    if (isPit) {
      const pt = rec.pitching;
      if (!pt || ((pt.games || 0) <= 0 && (pt.outs || 0) <= 0)) return;
      const row = {
        year: y,
        grade: rec.grade || '-',
        games: pt.games || 0,
        wins: pt.wins || 0,
        losses: pt.losses || 0,
        outs: pt.outs || 0,
        runs: pt.runs || 0,
        hits: pt.hits || 0,
        hr: pt.hr || 0,
        bb: pt.bb || 0,
        so: pt.so || 0
      };
      rows.push(row);
      totals.games += row.games;
      totals.wins += row.wins;
      totals.losses += row.losses;
      totals.outs += row.outs;
      totals.runs += row.runs;
      totals.hits += row.hits;
      totals.hr += row.hr;
      totals.bb += row.bb;
      totals.so += row.so;
    } else {
      const bt = rec.batting;
      if (!bt || ((bt.games || 0) <= 0 && (bt.pa || 0) <= 0)) return;
      const row = {
        year: y,
        grade: rec.grade || '-',
        games: bt.games || 0,
        pa: bt.pa || 0,
        ab: bt.ab || 0,
        hits: bt.hits || 0,
        doubles: bt.doubles || 0,
        triples: bt.triples || 0,
        hr: bt.hr || 0,
        bb: bt.bb || 0,
        so: bt.so || 0,
        rbi: bt.rbi || 0
      };
      rows.push(row);
      totals.games += row.games;
      totals.pa += row.pa;
      totals.ab += row.ab;
      totals.hits += row.hits;
      totals.doubles += row.doubles;
      totals.triples += row.triples;
      totals.hr += row.hr;
      totals.bb += row.bb;
      totals.so += row.so;
      totals.rbi += row.rbi;
    }
  });
  return { isPit, rows, totals };
}

function renderPlayerCareerStatsTabHTML(p, isOpponent) {
  const hero = renderPlayerModalMiniHeroHTML(p, isOpponent);
  if (isOpponent || !(p && p.id > 0)) {
    return `${hero}<div class="pmodal-empty-box">相手選手・スカウト候補の通算成績は記録されていません。</div>`;
  }
  const { isPit, rows, totals } = collectPlayerCareerStats(p, state);
  if (rows.length === 0) {
    return `
      ${hero}
      <div class="pmodal-empty-box">
        まだ出場記録がありません。<br>
        試合に出場すると年度ごとの詳細成績と通算合計がここに記録されます。
      </div>
    `;
  }

  if (isPit) {
    const totalEra = formatPitcherEra(totals.runs, totals.outs);
    const totalInn = formatInningsPitched(totals.outs);
    const trs = rows.map(r => `
      <tr>
        <td>${r.year}年目</td>
        <td>${r.games}</td>
        <td>${r.wins}-${r.losses}</td>
        <td>${formatPitcherEra(r.runs, r.outs)}</td>
        <td>${formatInningsPitched(r.outs)}</td>
        <td>${r.so}</td>
        <td>${r.bb}</td>
        <td>${r.hits}</td>
        <td>${r.runs}</td>
      </tr>
    `).join('');
    return `
      ${hero}
      <div class="pmodal-career-grid">
        <div class="pmodal-career-card">
          <div class="pmodal-career-lbl">通算防御率</div>
          <div class="pmodal-career-val">${totalEra}</div>
        </div>
        <div class="pmodal-career-card">
          <div class="pmodal-career-lbl">通算勝敗</div>
          <div class="pmodal-career-val">${totals.wins}勝${totals.losses}敗</div>
        </div>
        <div class="pmodal-career-card">
          <div class="pmodal-career-lbl">通算奪三振</div>
          <div class="pmodal-career-val">${totals.so}</div>
        </div>
      </div>
      <div style="font-size: var(--text-caption); font-weight:900; color:var(--navy); margin-bottom: var(--space-1);">年度別 投手成績（記録開始以降）</div>
      <div class="stats-table-wrap">
        <table class="stats-table">
          <thead>
            <tr><th>年度</th><th>登</th><th>勝敗</th><th>防御率</th><th>回</th><th>奪三</th><th>四球</th><th>被安</th><th>失点</th></tr>
          </thead>
          <tbody>
            ${trs}
            <tr class="pmodal-total-row">
              <td>通算</td>
              <td>${totals.games}</td>
              <td>${totals.wins}-${totals.losses}</td>
              <td>${totalEra}</td>
              <td>${totalInn}</td>
              <td>${totals.so}</td>
              <td>${totals.bb}</td>
              <td>${totals.hits}</td>
              <td>${totals.runs}</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  const totalAvg = formatBattingAvg(totals.hits, totals.ab);
  const trs = rows.map(r => `
    <tr>
      <td>${r.year}年目</td>
      <td>${r.games}</td>
      <td>${formatBattingAvg(r.hits, r.ab)}</td>
      <td>${r.ab}</td>
      <td>${r.hits}</td>
      <td>${r.hr}</td>
      <td>${r.rbi}</td>
      <td>${r.bb}</td>
      <td>${r.so}</td>
    </tr>
  `).join('');
  return `
    ${hero}
    <div class="pmodal-career-grid">
      <div class="pmodal-career-card">
        <div class="pmodal-career-lbl">通算打率</div>
        <div class="pmodal-career-val">${totalAvg}</div>
      </div>
      <div class="pmodal-career-card">
        <div class="pmodal-career-lbl">通算本塁打</div>
        <div class="pmodal-career-val">${totals.hr}本</div>
      </div>
      <div class="pmodal-career-card">
        <div class="pmodal-career-lbl">通算打点</div>
        <div class="pmodal-career-val">${totals.rbi}点</div>
      </div>
    </div>
    <div style="font-size: var(--text-caption); font-weight:900; color:var(--navy); margin-bottom: var(--space-1);">年度別 野手成績（記録開始以降）</div>
    <div class="stats-table-wrap">
      <table class="stats-table">
        <thead>
          <tr><th>年度</th><th>試</th><th>打率</th><th>打数</th><th>安打</th><th>本</th><th>打点</th><th>四球</th><th>三振</th></tr>
        </thead>
        <tbody>
          ${trs}
          <tr class="pmodal-total-row">
            <td>通算</td>
            <td>${totals.games}</td>
            <td>${totalAvg}</td>
            <td>${totals.ab}</td>
            <td>${totals.hits}</td>
            <td>${totals.hr}</td>
            <td>${totals.rbi}</td>
            <td>${totals.bb}</td>
            <td>${totals.so}</td>
          </tr>
        </tbody>
      </table>
    </div>
  `;
}

function renderPlayerGrowthChartSVG(p, filterKey) {
  const hist = Array.isArray(p && p.growthHistory)
    ? p.growthHistory.filter(pt => pt && typeof pt.w === 'number')
    : [];
  if (hist.length === 0) {
    return `<div class="pmodal-empty-box">まだ成長記録がありません。<br>週を進めると月ごとの能力推移がここに折れ線で記録されます。</div>`;
  }
  const seriesAll = p.role === 'pitcher' ? GROWTH_SERIES_PITCHER : GROWTH_SERIES_FIELDER;
  const activeSeries = (filterKey && filterKey !== 'all')
    ? seriesAll.filter(s => s.key === filterKey)
    : seriesAll;
  const usedSeries = activeSeries.length > 0 ? activeSeries : seriesAll;

  const legendHtml = `
    <div class="growth-legend-bar">
      <button type="button" class="growth-legend-chip ${filterKey === 'all' ? 'active' : ''}" data-gmetric="all">全項目</button>
      ${seriesAll.map(s => `
        <button type="button" class="growth-legend-chip ${filterKey === s.key ? 'active' : ''}" data-gmetric="${s.key}">
          <span class="growth-legend-dot" style="background:${s.color};"></span>${s.label}
        </button>
      `).join('')}
    </div>
  `;

  const firstPt = hist[0];
  const lastPt = hist[hist.length - 1];
  const ovrDiff = Math.round(((lastPt.ovr || 0) - (firstPt.ovr || 0)) * 10) / 10;
  const ovrDiffText = ovrDiff > 0 ? `+${ovrDiff}` : `${ovrDiff}`;
  const summaryNote = `
    <div style="display:flex; justify-content:space-between; align-items:center; font-size: var(--text-caption); font-weight:800; color:#475569; margin-bottom: var(--space-2); gap: var(--space-2); flex-wrap:wrap;">
      <span>記録期間：${firstPt.y}年${firstPt.m}月〜${lastPt.y}年${lastPt.m}月（${hist.length}点）</span>
      <span style="color:var(--crimson);">総合 ${Math.floor(firstPt.ovr || 0)} → ${Math.floor(lastPt.ovr || 0)}（${ovrDiffText}）</span>
    </div>
  `;

  if (hist.length === 1) {
    return `
      ${legendHtml}
      ${summaryNote}
      <div class="pmodal-empty-box" style="padding: var(--space-3) var(--space-3);">
        現在 <strong>${firstPt.y}年${firstPt.m}月</strong> の1点が記録されています。<br>
        次の月へ進むと成長の折れ線グラフが表示されます。
      </div>
    `;
  }

  // Y軸範囲を記録データに合わせて自動調整（10刻みグリッド、0〜100範囲内）
  let minVal = 99;
  let maxVal = 0;
  hist.forEach(pt => {
    usedSeries.forEach(s => {
      const v = Number(pt[s.key]);
      if (!isNaN(v)) {
        if (v < minVal) minVal = v;
        if (v > maxVal) maxVal = v;
      }
    });
  });
  let yMin = Math.max(0, Math.floor((minVal - 5) / 10) * 10);
  let yMax = Math.min(100, Math.ceil((maxVal + 5) / 10) * 10);
  if (yMax - yMin < 20) {
    yMax = Math.min(100, yMin + 20);
    yMin = Math.max(0, yMax - 20);
  }

  const W = 340, H = 178;
  const padL = 30, padR = 14, padT = 12, padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xForIdx = i => padL + (hist.length <= 1 ? plotW / 2 : (i / (hist.length - 1)) * plotW);
  const yForVal = v => padT + plotH - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * plotH;

  // グリッド線（4分割）
  const gridLines = [];
  const stepCount = 4;
  for (let i = 0; i <= stepCount; i++) {
    const val = Math.round(yMin + ((yMax - yMin) * i) / stepCount);
    const y = yForVal(val);
    gridLines.push(
      `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>` +
      `<text x="${padL - 4}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="#64748b" font-weight="700">${val}</text>`
    );
  }

  // X軸ラベル（最初・中間・最後の最大4点のみ表示して重なり防止）
  const xLabelIndices = new Set([0, hist.length - 1]);
  if (hist.length >= 4) {
    xLabelIndices.add(Math.floor((hist.length - 1) / 3));
    xLabelIndices.add(Math.floor(((hist.length - 1) * 2) / 3));
  } else if (hist.length === 3) {
    xLabelIndices.add(1);
  }
  const xLabels = Array.from(xLabelIndices).sort((a, b) => a - b).map(idx => {
    const pt = hist[idx];
    const x = xForIdx(idx);
    const anchor = idx === 0 ? 'start' : (idx === hist.length - 1 ? 'end' : 'middle');
    return `<text x="${x.toFixed(1)}" y="${H - 7}" text-anchor="${anchor}" font-size="9" fill="#475569" font-weight="700">${pt.y}年${pt.m}月</text>`;
  }).join('');

  // 各系列の折れ線＋端点ドット
  const polylines = usedSeries.map(s => {
    const coords = hist.map((pt, idx) => {
      const v = Number(pt[s.key]) || 0;
      return `${xForIdx(idx).toFixed(1)},${yForVal(v).toFixed(1)}`;
    });
    const lastCoord = coords[coords.length - 1].split(',');
    const dots = hist.length <= 14
      ? hist.map((pt, idx) => {
          const v = Number(pt[s.key]) || 0;
          return `<circle cx="${xForIdx(idx).toFixed(1)}" cy="${yForVal(v).toFixed(1)}" r="${s.key === 'ovr' ? 2.6 : 2}" fill="${s.color}"/>`;
        }).join('')
      : `<circle cx="${lastCoord[0]}" cy="${lastCoord[1]}" r="3" fill="${s.color}"/>`;
    return `<polyline fill="none" stroke="${s.color}" stroke-width="${s.width}" stroke-linejoin="round" stroke-linecap="round" points="${coords.join(' ')}"/>${dots}`;
  }).join('');

  return `
    ${legendHtml}
    ${summaryNote}
    <div class="growth-svg-wrap">
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block; height:auto;">
        ${gridLines.join('')}
        ${polylines}
        ${xLabels}
      </svg>
    </div>
  `;
}

function renderPlayerGrowthMemoTabHTML(p, isOpponent) {
  const hero = renderPlayerModalMiniHeroHTML(p, isOpponent);
  if (isOpponent || !(p && p.id > 0)) {
    return `${hero}<div class="pmodal-empty-box">相手選手・スカウト候補の成長グラフ・監督メモは保存されません。</div>`;
  }
  ensurePlayerMemoAndGrowth(p);
  const memoVal = p.memo || '';
  return `
    ${hero}
    <div class="growth-chart-box">
      <div style="font-size:12px; font-weight:900; color:var(--navy); margin-bottom: var(--space-2);">📈 成長グラフ</div>
      ${renderPlayerGrowthChartSVG(p, activeGrowthMetricFilter)}
    </div>
    <div class="pmodal-memo-box">
      <div style="font-size:12px; font-weight:900; color:var(--navy); margin-bottom: var(--space-2);">📝 監督メモ（自由記入）</div>
      <textarea id="modal-player-memo" class="pmodal-memo-textarea" maxlength="300" placeholder="育成方針・起用メモ・印象などを自由に書き込めます…">${escapeHtmlText(memoVal)}</textarea>
      <div class="pmodal-memo-footer">
        <span id="modal-memo-status" style="font-size: var(--text-caption); font-weight:800; color:var(--text-muted);">${memoVal.length}/300文字</span>
        <button type="button" class="btn-3d-blue" id="btn-save-player-memo" style="padding: var(--space-1) var(--space-3); font-size: var(--text-caption);">メモを保存</button>
      </div>
    </div>
  `;
}

function renderPlayerModalActiveTab() {
  const tabsEl = document.getElementById('player-modal-tabs');
  const oppTitleEl = document.getElementById('player-modal-opp-title');
  const detailEl = document.getElementById('modal-tab-detail');
  const statsEl = document.getElementById('modal-tab-stats');
  const growthEl = document.getElementById('modal-tab-growth');
  if (!detailEl || !statsEl || !growthEl || !activePlayerModalTarget) return;

  const { player: p, isOpponent } = activePlayerModalTarget;
  const hideTabs = Boolean(isOpponent);
  if (hideTabs && activePlayerModalTab !== 'detail') {
    activePlayerModalTab = 'detail';
  }
  if (tabsEl) {
    tabsEl.classList.toggle('hidden', hideTabs);
    if (!hideTabs) {
      tabsEl.querySelectorAll('[data-pmtab]').forEach(btn => {
        const isAct = btn.dataset.pmtab === activePlayerModalTab;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
    }
  }
  if (oppTitleEl) {
    oppTitleEl.classList.toggle('hidden', !hideTabs);
  }
  detailEl.classList.toggle('hidden', activePlayerModalTab !== 'detail');
  statsEl.classList.toggle('hidden', hideTabs || activePlayerModalTab !== 'stats');
  growthEl.classList.toggle('hidden', hideTabs || activePlayerModalTab !== 'growth');

  if (!hideTabs && activePlayerModalTab === 'stats') {
    statsEl.innerHTML = renderPlayerCareerStatsTabHTML(p, isOpponent);
  } else if (!hideTabs && activePlayerModalTab === 'growth') {
    growthEl.innerHTML = renderPlayerGrowthMemoTabHTML(p, isOpponent);
    growthEl.querySelectorAll('[data-gmetric]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeGrowthMetricFilter = btn.dataset.gmetric || 'all';
        playSelectSE();
        renderPlayerModalActiveTab();
      });
    });
    const memoTa = document.getElementById('modal-player-memo');
    const memoStatus = document.getElementById('modal-memo-status');
    const memoSaveBtn = document.getElementById('btn-save-player-memo');
    const commitMemo = (showSavedBadge) => {
      if (!memoTa || isOpponent) return;
      const val = String(memoTa.value || '').slice(0, 300);
      p.memo = val;
      saveState();
      if (memoStatus) {
        memoStatus.textContent = showSavedBadge ? `保存しました ✓（${val.length}/300文字）` : `${val.length}/300文字（自動保存済）`;
        memoStatus.style.color = showSavedBadge ? '#059669' : 'var(--text-muted)';
      }
    };
    if (memoTa) {
      memoTa.addEventListener('input', () => commitMemo(false));
      memoTa.addEventListener('blur', () => commitMemo(false));
    }
    if (memoSaveBtn) {
      memoSaveBtn.addEventListener('click', () => {
        commitMemo(true);
        playSelectSE();
      });
    }
  }
}

function setPlayerModalTab(tabName) {
  if (activePlayerModalTarget && activePlayerModalTarget.isOpponent) {
    tabName = 'detail';
  }
  if (!PLAYER_MODAL_TABS.includes(tabName)) tabName = 'detail';
  activePlayerModalTab = tabName;
  const body = document.getElementById('player-modal-body');
  if (body) body.scrollTop = 0;
  const panel = document.getElementById('player-modal-panel');
  if (panel) panel.scrollTop = 0;
  renderPlayerModalActiveTab();
}

function closePlayerModal() {
  const modal = document.getElementById('player-modal');
  if (modal) modal.classList.add('hidden');
  activePlayerModalTab = 'detail';
  activeGrowthMetricFilter = 'all';
  activePlayerModalTarget = null;
}

