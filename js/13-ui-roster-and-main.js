function renderRoster() {
  const graduates = Array.isArray(state.graduates) ? state.graduates : [];
  const viewMode = state.rosterViewMode === 'graduates' ? 'graduates' : 'active';
  const sortVal = VALID_ROSTER_SORTS.includes(state.rosterSort) ? state.rosterSort : 'grade';
  const gradeVal = VALID_ROSTER_GRADES.includes(String(state.rosterFilterGrade)) ? String(state.rosterFilterGrade) : 'all';
  const posVal = VALID_ROSTER_POS.includes(state.rosterFilterPos) ? state.rosterFilterPos : 'all';

  const modeBarHtml = `
    <div class="roster-mode-bar" role="tablist" aria-label="名簿切替">
      <button type="button" class="roster-mode-btn ${viewMode === 'active' ? 'active' : ''}" data-rmode="active" role="tab" aria-selected="${viewMode === 'active'}">⚾ 現役部員（${state.players.length}名）</button>
      <button type="button" class="roster-mode-btn ${viewMode === 'graduates' ? 'active' : ''}" data-rmode="graduates" role="tab" aria-selected="${viewMode === 'graduates'}">🎓 卒業生名簿（${graduates.length}名）</button>
    </div>
  `;

  const ctrlEl = document.getElementById('roster-controls');
  const listEl = document.getElementById('roster-list');
  const countTag = document.getElementById('roster-count-tag');

  if (viewMode === 'graduates') {
    const years = Array.from(new Set(graduates.map(g => g && g.gradYear).filter(Boolean))).sort((a, b) => b - a);
    let yearVal = String(state.graduateFilterYear || 'all');
    if (yearVal !== 'all' && !years.map(String).includes(yearVal)) {
      yearVal = 'all';
      state.graduateFilterYear = 'all';
    }
    if (ctrlEl) {
      const yearChips = [
        { id: 'all', label: '全年度' },
        ...years.map(y => ({ id: String(y), label: `${y}年目卒` }))
      ];
      ctrlEl.innerHTML = `
        ${modeBarHtml}
        ${years.length > 0 ? `
          <div class="roster-filter-row roster-filter-row--grad-year" role="group" aria-label="卒業年度フィルター">
            ${yearChips.map(c => `<button type="button" class="roster-chip ${yearVal === c.id ? 'active' : ''}" data-gyear="${c.id}" aria-pressed="${yearVal === c.id}">${c.label}</button>`).join('')}
          </div>
        ` : ''}
      `;
      ctrlEl.querySelectorAll('[data-rmode]').forEach(b => {
        b.addEventListener('click', () => {
          state.rosterViewMode = b.dataset.rmode === 'graduates' ? 'graduates' : 'active';
          playSelectSE();
          saveState();
          renderRoster();
        });
      });
      ctrlEl.querySelectorAll('[data-gyear]').forEach(b => {
        b.addEventListener('click', () => {
          state.graduateFilterYear = b.dataset.gyear || 'all';
          playSelectSE();
          saveState();
          renderRoster();
        });
      });
    }

    const filteredGrads = graduates.filter(g => {
      if (!g) return false;
      if (yearVal !== 'all' && String(g.gradYear) !== yearVal) return false;
      return true;
    }).sort((a, b) => ((b.gradYear || 0) - (a.gradYear || 0)) || (getPlayerOverall(b) - getPlayerOverall(a)));

    if (countTag) {
      countTag.textContent = yearVal !== 'all'
        ? `${filteredGrads.length}名／${graduates.length}名`
        : `卒業生 ${graduates.length}名`;
    }

    if (filteredGrads.length === 0) {
      listEl.innerHTML = `<div class="roster-empty">${graduates.length === 0
        ? 'まだ卒業生はいません。<br>3年生が退部・卒業すると、成績やメモごとここに保存されます。'
        : '該当する年度の卒業生がいません。'}</div>`;
      return;
    }

    listEl.innerHTML = filteredGrads.map((g, idx) => {
      const ovr = getPlayerOverall(g);
      const r = getRank(ovr);
      const isPit = g.role === 'pitcher';
      const posLabel = isPit ? '投手' : (POS_FULL_NAME[g.pos] || g.pos);
      const career = g.careerConfirmed && g.career ? g.career : null;
      const careerBadgeHtml = career
        ? `<span class="grad-career-chip ${career.badgeClass || ''}">${career.icon || '🎓'} ${escapeHtmlText(career.title)}</span>`
        : (g.drafted
          ? `<span class="grad-career-chip career-pro">⚾ プロ指名済（${escapeHtmlText(g.draftTeam || '')}）</span>`
          : `<span class="grad-career-chip career-pending">🎓 進路未定（3月卒業式で決定）</span>`);
      const statsHtml = isPit
        ? `
          <div><div class="lineup-stat-hdr">球速</div><div class="lineup-stat-val">${formatRankVal(getRank(g.velocity), Math.floor(g.velocity))}</div></div>
          <div><div class="lineup-stat-hdr">制球</div><div class="lineup-stat-val">${formatRankVal(getRank(g.control), Math.floor(g.control))}</div></div>
          <div><div class="lineup-stat-hdr">スタミナ</div><div class="lineup-stat-val">${formatRankVal(getRank(g.stamina), Math.floor(g.stamina))}</div></div>
          <div><div class="lineup-stat-hdr">変化球</div><div class="lineup-stat-val">${formatRankVal(getPitchRank(g), `${getBreakingCount(g)}球種`)}</div></div>
        `
        : `
          <div><div class="lineup-stat-hdr">ミート</div><div class="lineup-stat-val">${formatRankVal(getRank(g.meet), Math.floor(g.meet))}</div></div>
          <div><div class="lineup-stat-hdr">パワー</div><div class="lineup-stat-val">${formatRankVal(getRank(g.power), Math.floor(g.power))}</div></div>
          <div><div class="lineup-stat-hdr">走力</div><div class="lineup-stat-val">${formatRankVal(getRank(g.speed), Math.floor(g.speed))}</div></div>
          <div><div class="lineup-stat-hdr">守備力</div><div class="lineup-stat-val">${formatRankVal(getRank(g.defense), Math.floor(g.defense))}</div></div>
        `;
      return `
        <div class="${isPit ? 'starter-card' : 'lineup-row'} grad-roster-card tap-bounce" data-grad-id="${g.id}" data-grad-year="${g.gradYear || 1}" data-grad-idx="${idx}">
          <div class="lineup-pos-col grad-pos-col">
            <div class="lineup-pos-name">${posLabel}</div>
            <div class="lineup-order-lbl">${g.gradYear || 1}年卒</div>
          </div>
          ${renderAvatarSVG({ ...g, id: 0 }, 42)}
          <div class="lineup-main-col">
            <div class="lineup-name-row" style="justify-content:flex-start; flex-wrap:wrap; gap: var(--space-1);">
              <span class="lineup-player-name">${escapeHtmlText(g.name)}</span>
              <span class="roster-overall-badge">総合 ${formatRankVal(r, ovr)}</span>
              <span class="aff-mini-pill">♥${getPlayerAffection(g)}</span>
            </div>
            <div class="grad-career-row">${careerBadgeHtml}</div>
            <div class="roster-stats-grid">
              ${statsHtml}
            </div>
            ${renderAbilityChipsHTML(g, true)}
          </div>
        </div>
      `;
    }).join('');

    listEl.querySelectorAll('[data-grad-id]').forEach(row => {
      row.addEventListener('click', () => {
        playSelectSE();
        openGraduateModal(Number(row.dataset.gradId), Number(row.dataset.gradYear));
      });
    });
    return;
  }

  if (ctrlEl) {
    const sortBtns = [
      { id: 'grade', label: '学年順' },
      { id: 'pos', label: '守備位置順' },
      { id: 'overall', label: '総合力順' }
    ];
    const gradeChips = [
      { id: 'all', label: '全学年' },
      { id: '3', label: '3年' },
      { id: '2', label: '2年' },
      { id: '1', label: '1年' }
    ];
    const posChips = [
      { id: 'all', label: '全位置' },
      ...['投', '捕', '一', '二', '三', '遊', '左', '中', '右'].map(x => ({ id: x, label: x }))
    ];
    ctrlEl.innerHTML = `
      ${modeBarHtml}
      <div class="roster-sort-bar" role="group" aria-label="並び替え">
        ${sortBtns.map(b => `<button type="button" class="roster-sort-btn ${sortVal === b.id ? 'active' : ''}" data-rsort="${b.id}" aria-pressed="${sortVal === b.id}">${b.label}</button>`).join('')}
      </div>
      <div class="roster-filter-row roster-filter-row--grade" role="group" aria-label="学年フィルター">
        ${gradeChips.map(c => `<button type="button" class="roster-chip ${gradeVal === c.id ? 'active' : ''}" data-rgrade="${c.id}" aria-pressed="${gradeVal === c.id}">${c.label}</button>`).join('')}
      </div>
      <div class="roster-filter-row roster-filter-row--pos" role="group" aria-label="守備位置フィルター">
        ${posChips.map(c => `<button type="button" class="roster-chip ${posVal === c.id ? 'active' : ''}" data-rpos="${c.id}" aria-pressed="${posVal === c.id}">${c.label}</button>`).join('')}
      </div>
    `;
    ctrlEl.querySelectorAll('[data-rmode]').forEach(b => {
      b.addEventListener('click', () => {
        state.rosterViewMode = b.dataset.rmode === 'graduates' ? 'graduates' : 'active';
        playSelectSE();
        saveState();
        renderRoster();
      });
    });
    ctrlEl.querySelectorAll('[data-rsort]').forEach(b => {
      b.addEventListener('click', () => {
        state.rosterSort = b.dataset.rsort;
        playSelectSE();
        saveState();
        renderRoster();
      });
    });
    ctrlEl.querySelectorAll('[data-rgrade]').forEach(b => {
      b.addEventListener('click', () => {
        state.rosterFilterGrade = b.dataset.rgrade;
        playSelectSE();
        saveState();
        renderRoster();
      });
    });
    ctrlEl.querySelectorAll('[data-rpos]').forEach(b => {
      b.addEventListener('click', () => {
        state.rosterFilterPos = b.dataset.rpos;
        playSelectSE();
        saveState();
        renderRoster();
      });
    });
  }

  const isFiltered = gradeVal !== 'all' || posVal !== 'all';
  const filtered = state.players.filter(p => {
    if (gradeVal !== 'all' && String(p.grade) !== gradeVal) return false;
    if (posVal !== 'all' && p.pos !== posVal) return false;
    return true;
  });

  const posIdx = pos => {
    const i = ROSTER_POS_ORDER.indexOf(pos);
    return i === -1 ? 99 : i;
  };
  const sorted = [...filtered].sort((a, b) => {
    if (sortVal === 'pos') {
      return (posIdx(a.pos) - posIdx(b.pos)) || (getPlayerOverall(b) - getPlayerOverall(a));
    }
    if (sortVal === 'overall') {
      return (getPlayerOverall(b) - getPlayerOverall(a)) || (b.grade - a.grade);
    }
    return (b.grade - a.grade) || (getPlayerOverall(b) - getPlayerOverall(a));
  });

  if (countTag) {
    countTag.textContent = isFiltered
      ? `${sorted.length}名／${state.players.length}名`
      : `${state.players.length}名`;
  }

  if (sorted.length === 0) {
    listEl.innerHTML = '<div class="roster-empty">該当する部員がいません</div>';
    return;
  }

  listEl.innerHTML = sorted.map(p => {
    const ovr = getPlayerOverall(p);
    const r = getRank(ovr);
    const isPit = p.role === 'pitcher';
    const posLabel = isPit ? '投手' : (POS_FULL_NAME[p.pos] || p.pos);
    const statsHtml = isPit
      ? `
        <div><div class="lineup-stat-hdr">球速</div><div class="lineup-stat-val">${formatRankVal(getRank(p.velocity), Math.floor(p.velocity))}</div></div>
        <div><div class="lineup-stat-hdr">制球</div><div class="lineup-stat-val">${formatRankVal(getRank(p.control), Math.floor(p.control))}</div></div>
        <div><div class="lineup-stat-hdr">スタミナ</div><div class="lineup-stat-val">${formatRankVal(getRank(p.stamina), Math.floor(p.stamina))}</div></div>
        <div><div class="lineup-stat-hdr">変化球</div><div class="lineup-stat-val">${formatRankVal(getPitchRank(p), `${getBreakingCount(p)}球種`)}</div></div>
      `
      : `
        <div><div class="lineup-stat-hdr">ミート</div><div class="lineup-stat-val">${formatRankVal(getRank(p.meet), Math.floor(p.meet))}</div></div>
        <div><div class="lineup-stat-hdr">パワー</div><div class="lineup-stat-val">${formatRankVal(getRank(p.power), Math.floor(p.power))}</div></div>
        <div><div class="lineup-stat-hdr">走力</div><div class="lineup-stat-val">${formatRankVal(getRank(p.speed), Math.floor(p.speed))}</div></div>
        <div><div class="lineup-stat-hdr">守備力</div><div class="lineup-stat-val">${formatRankVal(getRank(p.defense), Math.floor(p.defense))}</div></div>
      `;
    return `
      <div class="${isPit ? 'starter-card' : 'lineup-row'} cond-card-lv-${getPlayerCondition(p)} tap-bounce" data-pid="${p.id}">
        <div class="lineup-pos-col">
          <div class="lineup-pos-name">${posLabel}</div>
          <div class="lineup-order-lbl">${p.grade}年</div>
        </div>
        ${renderAvatarSVG(p, 42)}
        <div class="lineup-main-col">
          <div class="lineup-name-row" style="justify-content:flex-start; flex-wrap:wrap; gap: var(--space-1);">
            <span class="lineup-player-name">${p.name}</span>
            ${renderConditionArrowHTML(p)}
            <span class="roster-overall-badge">総合 ${formatRankVal(r, ovr)}</span>
            <span class="aff-mini-pill">♥${getPlayerAffection(p)}</span>
          </div>
          <div class="roster-stats-grid">
            ${statsHtml}
          </div>
          ${renderAbilityChipsHTML(p, true)}
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('#roster-list [data-pid]').forEach(row => {
    row.addEventListener('click', () => openModal(Number(row.dataset.pid)));
  });
}

function openModal(pid) {
  const p = state.players.find(x => x.id === pid);
  if (p) openPlayerObjectModal(p, false);
}

function openGraduateModal(gradId, gradYear) {
  const grads = Array.isArray(state.graduates) ? state.graduates : [];
  const g = grads.find(x => x && x.id === gradId && (!gradYear || x.gradYear === gradYear))
    || grads.find(x => x && x.id === gradId);
  if (g) openPlayerObjectModal(g, false);
}

function renderPitchCompass(owned) {
  const set = new Set(owned || ['st']);
  const chip = (id) => {
    const abbr = getPitchAbbr(id);
    return `<span class="pitch-chip ${set.has(id) ? 'owned' : 'unowned'}">${abbr}</span>`;
  };
  return `
    <div style="margin-top: var(--space-3); font-size:12px; font-weight:800; color:var(--navy);">変化球チャート（所持 ${set.size}球種）</div>
    <div class="pitch-compass">
      <div class="pitch-cell" style="opacity:0.45;"><span class="pitch-dir-lbl">左上</span><span style="font-size: var(--text-caption);">-</span></div>
      <div class="pitch-cell"><span class="pitch-dir-lbl">上（直球）</span><div>${chip('st')}</div></div>
      <div class="pitch-cell" style="opacity:0.45;"><span class="pitch-dir-lbl">右上</span><span style="font-size: var(--text-caption);">-</span></div>

      <div class="pitch-cell"><span class="pitch-dir-lbl">左</span><div>${chip('sl')}${chip('ct')}</div></div>
      <div class="pitch-cell" style="background:var(--navy); color:#fff;"><span style="font-size: var(--text-caption); font-weight:900;">投手</span></div>
      <div class="pitch-cell"><span class="pitch-dir-lbl">右</span><div>${chip('sh')}${chip('ts')}</div></div>

      <div class="pitch-cell"><span class="pitch-dir-lbl">左下</span><div>${chip('cb')}${chip('sc')}</div></div>
      <div class="pitch-cell"><span class="pitch-dir-lbl">下</span><div>${chip('fk')}${chip('sf')}${chip('ch')}</div></div>
      <div class="pitch-cell"><span class="pitch-dir-lbl">右下</span><div>${chip('sk')}${chip('cc')}</div></div>
    </div>
  `;
}

function openPlayerObjectModal(p, isOpponent) {
  ensurePlayerSubAndHands(p);
  const isGrad = Boolean(p && p.isGraduate);
  const fullPos = POS_FULL_NAME[p.pos] || p.pos;
  const handStr = `${p.throwHand || '右'}投${p.batHand || '右'}打`;
  const ovrVal = getPlayerOverall(p);
  const ovrRank = getRank(ovrVal);

  const barsEl = document.getElementById('modal-bars');
  const pitchesEl = document.getElementById('modal-pitches');

  const renderCardStat = (label, val, dispText, subPct, rankOverride) => {
    const r = rankOverride || getRank(val);
    return `
      <div class="modal-stat-cell">
        <div class="modal-stat-lbl">${label}</div>
        <div class="modal-stat-val">${formatRankVal(r, dispText)}</div>
        <div class="modal-sub-track"><div class="modal-sub-fill" style="width:${subPct}%"></div></div>
      </div>
    `;
  };

  let statGridHtml = '';
  if (p.role === 'pitcher') {
    const bVal = typeof p.breakingVal === 'number' ? p.breakingVal : (getBreakingCount(p) * 10);
    const bCount = Math.floor(bVal / 10);
    const bPct = Math.round((bVal % 10) * 10);
    statGridHtml = [
      renderCardStat('球速', p.velocity, Math.floor(p.velocity), Math.round((p.velocity % 1) * 100)),
      renderCardStat('制球', p.control, Math.floor(p.control), Math.round((p.control % 1) * 100)),
      renderCardStat('スタミナ', p.stamina, Math.floor(p.stamina), Math.round((p.stamina % 1) * 100)),
      renderCardStat('変化球', bVal, bCount, bPct, getPitchRank(p))
    ].join('');
  } else {
    statGridHtml = [
      renderCardStat('ミート', p.meet, Math.floor(p.meet), Math.round((p.meet % 1) * 100)),
      renderCardStat('パワー', p.power, Math.floor(p.power), Math.round((p.power % 1) * 100)),
      renderCardStat('走力', p.speed, Math.floor(p.speed), Math.round((p.speed % 1) * 100)),
      renderCardStat('守備', p.defense, Math.floor(p.defense), Math.round((p.defense % 1) * 100))
    ].join('');
  }

  let affectionBoxHtml = '';
  if (!isOpponent) {
    const aff = getPlayerAffection(p);
    const affBonus = getAffectionStatBonus(p);
    affectionBoxHtml = `
      <div class="modal-aff-box">
        <div class="modal-aff-head">
          <span>♥ 好感度：${aff} / 100</span>
          <span style="color:#fde68a;">${isGrad ? '卒業時の絆' : `試合能力 +${affBonus.toFixed(1)}`}</span>
        </div>
        <div class="modal-aff-track">
          <div class="modal-aff-fill" style="width:${Math.max(0, Math.min(100, aff))}%"></div>
        </div>
      </div>
    `;
  }

  let gradCareerBoxHtml = '';
  if (isGrad) {
    const c = p.careerConfirmed && p.career ? p.career : null;
    if (c) {
      gradCareerBoxHtml = `
        <div class="pmodal-grad-career-box ${c.badgeClass || ''}">
          <div class="pmodal-grad-career-title">${c.icon || '🎓'} 進路：${escapeHtmlText(c.title)}</div>
          ${c.detail ? `<div class="pmodal-grad-career-detail">${escapeHtmlText(c.detail)}</div>` : ''}
        </div>
      `;
    } else if (p.drafted) {
      gradCareerBoxHtml = `
        <div class="pmodal-grad-career-box career-pro">
          <div class="pmodal-grad-career-title">⚾ ドラフト指名済：${escapeHtmlText(p.draftTeam || '')}（${escapeHtmlText(p.draftRound || '指名')}）</div>
          <div class="pmodal-grad-career-detail">3月の卒業式で正式に進路が確定します</div>
        </div>
      `;
    } else {
      gradCareerBoxHtml = `
        <div class="pmodal-grad-career-box career-pending">
          <div class="pmodal-grad-career-title">🎓 進路：未定（3月の卒業式で確定）</div>
          <div class="pmodal-grad-career-detail">2月にドラフト会議、3月の卒業式で進路が決まります</div>
        </div>
      `;
    }
  }

  const gradeBadgeHtml = isGrad
    ? `<span class="pmodal-grad-tag">🌸 ${p.gradYear || 1}年目卒業生</span>`
    : `<span style="font-size:12px; font-weight:800; color:#e2e8f0;">${p.grade}年</span>`;

  barsEl.innerHTML = `
    <div class="modal-hero-card">
      <div class="modal-hero-top">
        ${renderAvatarSVG({ ...p, id: 0 }, 58)}
        <div style="flex:1; min-width:0;">
          <div style="display:flex; align-items:center; flex-wrap:wrap; gap: var(--space-2); margin-bottom: var(--space-1);">
            <span style="font-size:16px; font-weight:900; color:#ffffff;">${escapeHtmlText(p.name)}</span>
            ${gradeBadgeHtml}
            <span style="font-size:12px; font-weight:900; color:#fde68a; background:rgba(0,0,0,0.28); padding: var(--space-1) var(--space-2); border-radius: var(--radius-sm);">総合 ${formatRankVal(ovrRank, ovrVal)}</span>
          </div>
          <div style="font-size: var(--text-caption); color:#cbd5e1;">${fullPos}　${handStr}　性格：${p.personality}${isGrad && p.enrolledYears ? `　在籍：${p.enrolledYears}` : ''}${isOpponent ? '・相手/候補' : ''}</div>
          ${!isOpponent && !isGrad && typeof p.condition === 'number' ? `<div style="display:flex; align-items:center; gap: var(--space-2); font-size:12px; font-weight:800; color:#f8fafc; margin-top: var(--space-1);"><span>調子：</span>${renderConditionBadgeHTML(p, { large: true })}</div>` : ''}
        </div>
      </div>
      ${gradCareerBoxHtml}
      ${affectionBoxHtml}
      <div class="modal-stat-grid">${statGridHtml}</div>
    </div>
  `;

  const abList = getPlayerAbilityList(p);
  const abilitySecHtml = `
    <div style="margin-bottom: var(--space-3); background:#f8fafc; border:1px solid #e2e8f0; border-radius: var(--radius-sm); padding: var(--space-2) var(--space-3);">
      <div style="font-size:12px; font-weight:900; color:var(--navy); margin-bottom: var(--space-1);">特殊能力（${abList.length}個）</div>
      ${abList.length > 0
        ? `<div style="display:flex; flex-direction:column; gap: var(--space-1);">
            ${abList.map(ab => `
              <div style="display:flex; align-items:center; justify-content:space-between; gap: var(--space-2); flex-wrap:wrap;">
                <span class="ability-chip tier-${ab.tier}">${escapeHtmlText(ab.name)}</span>
                <span style="font-size: var(--text-caption); color:#475569; font-weight:700;">${escapeHtmlText(ab.desc)}</span>
              </div>
            `).join('')}
          </div>`
        : `<div style="font-size: var(--text-caption); color:var(--text-muted);">なし${!isOpponent && !isGrad ? '（合宿・公式戦・季節イベントで獲得）' : ''}</div>`
      }
    </div>
  `;

  let seasonRecHtml = '';
  if (!isOpponent && !isGrad && p.id > 0 && state.yearlyHistory) {
    const curYear = Math.floor((state.weekIndex || 0) / 48) + 1;
    const yEntry = state.yearlyHistory[curYear];
    const rec = yEntry && yEntry.playerRecords ? yEntry.playerRecords[p.id] : null;
    if (rec) {
      if (p.role === 'pitcher' && rec.pitching && rec.pitching.games > 0) {
        const pt = rec.pitching;
        seasonRecHtml = `
          <div style="margin-bottom: var(--space-3); background:#fff7ed; border:1px solid #fed7aa; border-radius: var(--radius-sm); padding: var(--space-2) var(--space-3); font-size: var(--text-caption); color:#7c2d12; font-weight:700;">
            📊 ${curYear}年目成績：${pt.games}登板 ${pt.wins}勝${pt.losses}敗 / 防御率 ${formatPitcherEra(pt.runs, pt.outs)} / ${formatInningsPitched(pt.outs)}回 ${pt.so}奪三振
          </div>
        `;
      } else if (p.role === 'fielder' && rec.batting && rec.batting.games > 0) {
        const bt = rec.batting;
        seasonRecHtml = `
          <div style="margin-bottom: var(--space-3); background:#fff7ed; border:1px solid #fed7aa; border-radius: var(--radius-sm); padding: var(--space-2) var(--space-3); font-size: var(--text-caption); color:#7c2d12; font-weight:700;">
            📊 ${curYear}年目成績：${bt.games}試合 打率 ${formatBattingAvg(bt.hits, bt.ab)}（${bt.ab}打数${bt.hits}安打） / ${bt.hr}本塁打 ${bt.rbi}打点
          </div>
        `;
      }
    }
  }

  if (p.role === 'pitcher') {
    pitchesEl.innerHTML = abilitySecHtml + seasonRecHtml + renderPitchCompass(p.pitches) + `<div style="margin-top: var(--space-2); text-align:center;"><span class="pill-tag">投手専任（サブポジションなし）</span></div>`;
  } else {
    pitchesEl.innerHTML = abilitySecHtml + seasonRecHtml + `
      <div style="font-size:12px; font-weight:900; color:var(--navy); margin-bottom: var(--space-1);">守備適性</div>
      ${renderFieldDiamondHTML(p, false)}
    `;
  }

  activePlayerModalTarget = { player: p, isOpponent: Boolean(isOpponent) };
  activeGrowthMetricFilter = 'all';
  setPlayerModalTab('detail');
  document.getElementById('player-modal').classList.remove('hidden');
}

function switchTab(name) {
  if (isMatchModeActive() && name !== 'match') name = 'match';
  updateMatchFullscreenMode();
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  ['home', 'match', 'club', 'roster', 'awards', 'record'].forEach(t => {
    const el = document.getElementById(`tab-${t}`);
    if (el) el.classList.toggle('hidden', t !== name);
  });
  if (name === 'awards') {
    renderAwardsTab();
  }
  if (name === 'match' && state.match && !state.match.finished && !state.match.denrei && !state.match.lastResult) {
    startMatchTimer();
  } else if (name !== 'match') {
    stopMatchTimer();
  }
  syncBgmPlayback();
  syncHomeAdvisorBgState();
}

function renderWeekTransition() {
  const ov = document.getElementById('week-transition-overlay');
  const rep = state.pendingWeekReport;
  if (!rep) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const actionsHtml = rep.prevActions.length > 0
    ? rep.prevActions.map(a => `<div>・${a}</div>`).join('')
    : '<div>・全体基礎トレーニングを実施</div>';
  const growthHtml = rep.growths.length > 0
    ? rep.growths.map(g => `
        <div class="growth-row">
          <span style="font-weight:800; color:var(--navy);">${g.name}</span>
          <span class="growth-badge">${g.changes.join(' / ')}</span>
        </div>
      `).join('')
    : '<div style="font-size: var(--text-caption); color:var(--text-muted);">今週はコンディション調整中心でした</div>';

  ov.innerHTML = `
    <div class="week-report-card">
      <div class="week-banner">
        <div class="week-banner-sub">${rep.prevWeekLabel} → 新しい1週間へ</div>
        <div class="week-banner-main">${rep.nextWeekLabel} スタート！</div>
      </div>
      <div class="report-sec">
        <div class="report-sec-title">前週の動き（土日行動・試合）</div>
        <div style="font-size:12px; color:var(--text); line-height:1.5;">${actionsHtml}</div>
      </div>
      <div class="report-sec">
        <div class="report-sec-title">今週の予定</div>
        <div style="font-size:12px; font-weight:700; color:var(--crimson);">${rep.scheduleText}</div>
      </div>
      <div class="report-sec">
        <div class="report-sec-title">平日の自動練習（能力変化）</div>
        <div style="max-height:140px; overflow-y:auto;">${growthHtml}</div>
      </div>
      <div class="report-sec">
        <div class="report-sec-title">選手の調子変化</div>
        <div style="max-height:110px; overflow-y:auto;">${
          Array.isArray(rep.condChanges) && rep.condChanges.length > 0
            ? rep.condChanges.map(c => {
                const lv = typeof c.condId === 'number'
                  ? c.condId
                  : Math.max(0, CONDITION_LEVELS.findIndex(x => x.label === c.label));
                return `<div class="growth-row"><span style="font-weight:800; color:var(--navy);">${c.name}</span>${renderConditionBadgeHTML(lv, { compact: true })}</div>`;
              }).join('')
            : '<div style="font-size: var(--text-caption); color:var(--text-muted);">今週は調子の変化はありませんでした</div>'
        }</div>
      </div>
      <button type="button" class="btn-3d-primary" id="btn-week-ok">OK</button>
    </div>
  `;
  document.getElementById('btn-week-ok').addEventListener('click', () => runAfterTap(() => {
    const trig = rep.triggerMatch;
    state.pendingWeekReport = null;
    playSelectSE();
    if (!trig) {
      const advNotice = (state.lastAdvisorNoticeWeek !== state.weekIndex && typeof buildAdvisorWeekNotice === 'function')
        ? buildAdvisorWeekNotice(state.weekIndex, state)
        : null;
      if (advNotice) {
        state.pendingAdvisorWeekNotice = advNotice;
        state.lastAdvisorNoticeWeek = state.weekIndex;
      } else if (getSeasonalEventDefForWeek(state.weekIndex % 48) && state.lastSeasonalEventWeek !== state.weekIndex) {
        runSeasonalEventForWeek(state.weekIndex, { silent: false });
      }
      const curWInYear = state.weekIndex % 48;
      const curYNum = Math.floor(state.weekIndex / 48) + 1;
      if (curWInYear === 42 && typeof resolveDraftForYear === 'function') {
        resolveDraftForYear(curYNum, { silent: false, state });
      } else if (curWInYear === 44 && typeof finalizeGraduationForYear === 'function') {
        finalizeGraduationForYear(curYNum, { silent: false, state });
      }
      if (typeof maybeTriggerHomecomingEvent === 'function') {
        maybeTriggerHomecomingEvent(state.weekIndex, state);
      }
    }
    saveState();
    renderWeekTransition();
    if (trig) {
      startMatch(trig.oppName, trig.oppPower, { eventId: trig.eventId || null });
    } else {
      renderAll();
    }
  }));
}

function renderHomePrefOverlay() {
  const ov = document.getElementById('home-pref-overlay');
  if (!ov) return;
  if (!titleScreenDismissed || !state.introDone || !state.schoolNameConfirmed || !state.advisorConfirmed) {
    ov.classList.add('hidden');
    return;
  }
  if (state.homePref && PREFECTURES.includes(state.homePref)) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const mySchoolEsc = escapeHtmlText(getMySchoolName(state));
  ov.innerHTML = `
    <div class="week-report-card">
      <div class="week-banner">
        <div class="week-banner-sub">${mySchoolEsc} 野球部</div>
        <div class="week-banner-main">学校の所在地を選択</div>
      </div>
      <div style="font-size:12px; color:var(--text-muted); margin-bottom: var(--space-2); line-height:1.5;">
        ${mySchoolEsc}がある都道府県を選んでください。<br>
        同じ地方へのスカウトは<strong>行動2回</strong>、他の地方は<strong>行動3回</strong>消費します。
      </div>
      <div style="max-height:54vh; overflow-y:auto; padding-right: var(--space-1);">
        ${PREFECTURE_REGIONS.map(reg => `
          <div class="pref-region-box">
            <div class="pref-region-title">${reg.name}</div>
            <div class="pref-btn-grid">
              ${reg.prefs.map(pf => `<button type="button" class="pref-btn" data-home-pref="${pf}">${pf}</button>`).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  ov.querySelectorAll('[data-home-pref]').forEach(btn => {
    btn.addEventListener('click', () => runAfterTap(() => {
      const pf = btn.dataset.homePref;
      state.homePref = pf;
      if (state.weekIndex === 0 && !state.scoutResult) {
        state.scoutPref = pf;
      }
      syncMySchoolNameInBrackets(state);
      addLog(`${getMySchoolName(state)}の所在地を「${pf}（${getPrefRegion(pf)}）」に設定！`, 'event');
      playSelectSE();
      saveState();
      renderAll();
    }));
  });
}

function renderNewYearOverlay() {
  const ov = document.getElementById('new-year-overlay');
  if (!ov) return;
  const plan = state.pendingNewYearReport;
  if (!plan) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const trendInfo = SCOUT_TRENDS[plan.trendId] || SCOUT_TRENDS.none;
  const renderPreviewCard = (p, extra) => {
    const previewObj = { ...p, id: -(Math.abs(p.id || 1) + 900000) };
    const r = p.rank || getRank(getPlayerOverall(p));
    return `
      <div class="ny-player-chip">
        ${renderAvatarSVG(previewObj, 38)}
        <div class="ny-player-info">
          <div class="ny-player-name">${p.name}</div>
          <div class="ny-player-meta">${p.pos} / ランク${r}${extra ? '・' + extra : ''}</div>
        </div>
      </div>
    `;
  };

  const commHtml = (plan.committedIncoming && plan.committedIncoming.length > 0)
    ? `<div class="ny-grid">${plan.committedIncoming.map(p => renderPreviewCard(p, p.school || '内定')).join('')}</div>`
    : '<div style="font-size: var(--text-caption); color:var(--text-muted);">今年度のスカウト内定者はいませんでした</div>';

  const autoHtml = (plan.autoIncoming && plan.autoIncoming.length > 0)
    ? `<div class="ny-grid">${plan.autoIncoming.map(p => renderPreviewCard(p, p.personality || '')).join('')}</div>`
    : '<div style="font-size: var(--text-caption); color:var(--text-muted);">内定選手で入部枠が埋まりました</div>';

  const rc = plan.rankChange || null;
  const effRankKey = (plan.schoolRank && VALID_SCHOOL_RANKS.includes(plan.schoolRank)) ? plan.schoolRank : state.schoolRank;
  const effRankInfo = getSchoolRankInfo(effRankKey);
  let rankBannerHtml = '';
  if (rc && (rc.direction === 'up' || rc.direction === 'down')) {
    const prevInfo = getSchoolRankInfo(rc.prevRank);
    const nextInfo = getSchoolRankInfo(rc.nextRank);
    const isUp = rc.direction === 'up';
    const headTxt = isUp
      ? `🏆 学校の格が上がりました！ ${prevInfo.label} → ${nextInfo.label}`
      : `📉 学校の格が下がりました ${prevInfo.label} → ${nextInfo.label}`;
    rankBannerHtml = `
      <div class="ny-rank-card ${isUp ? 'is-up' : 'is-down'}" id="ny-rank-change-card">
        <div class="ny-rank-head">${headTxt}</div>
        <div class="ny-rank-transition">
          <span class="ny-rank-pill is-prev">${prevInfo.label}</span>
          <span class="ny-rank-arrow" aria-hidden="true">→</span>
          <span class="ny-rank-pill is-next">${nextInfo.label}</span>
        </div>
        <div class="ny-rank-reason">${rc.endedYear || Math.max(1, plan.newYear - 1)}年度実績：${escapeHtmlText(rc.reason || '')}</div>
        <div class="ny-rank-perks">
          <span class="ny-rank-perk-pill">入部 ${nextInfo.freshmenCount}名</span>
          <span class="ny-rank-perk-pill">内定枠 ${getMaxScoutSlots(nextInfo.key)}人</span>
          <span class="ny-rank-perk-pill">スカウト ${nextInfo.scopeLabel}</span>
          <span class="ny-rank-perk-pill">設備Lv.${getFacilityLevel(nextInfo.key)}</span>
        </div>
      </div>
    `;
  }

  ov.innerHTML = `
    <div class="week-report-card">
      <div class="ny-banner">
        <div class="week-banner-sub">${escapeHtmlText(getMySchoolName(state))} 野球部</div>
        <div class="week-banner-main">🌸 ${plan.newYear}年目 新年度レポート</div>
        <div class="ny-sub-pill">${plan.newYear}年4月 第1週 ／ 進級・新入生${plan.totalFreshmen}名（${effRankInfo.label}）</div>
      </div>
      ${rankBannerHtml}
      <div class="report-sec">
        <div class="report-sec-title">内定で入部する選手（${(plan.committedIncoming || []).length}名）</div>
        ${commHtml}
      </div>
      <div class="report-sec">
        <div class="report-sec-title" style="display:flex; align-items:center; justify-content:space-between; gap: var(--space-2);">
          <span>一般入学生（${(plan.autoIncoming || []).length}名）</span>
          <span style="font-size: var(--text-caption); font-weight:800; padding: var(--space-1) var(--space-2); border-radius: var(--radius-full); background:${trendInfo.chipBg}; color:${trendInfo.chipColor}; border:1px solid ${trendInfo.chipBorder};">${plan.homePref || ''}・流行:${trendInfo.name}</span>
        </div>
        ${autoHtml}
      </div>
      <button type="button" class="btn-3d-primary" id="btn-new-year-start">🌸 新年度スタート</button>
    </div>
  `;
  const btn = document.getElementById('btn-new-year-start');
  if (btn) {
    btn.addEventListener('click', () => runAfterTap(() => {
      playSelectSE();
      applyNewYearTransition(state.pendingNewYearReport);
    }));
  }
}

function renderRankRetroOverlay() {
  const ov = document.getElementById('rank-retro-overlay');
  if (!ov) return;
  const notice = state.pendingRankRetroNotice;
  if (!notice || !titleScreenDismissed || !state.introDone || !state.schoolNameConfirmed || !state.advisorConfirmed) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const prevInfo = getSchoolRankInfo(notice.prevRank);
  const nextInfo = getSchoolRankInfo(notice.nextRank);
  const stepsHtml = (Array.isArray(notice.steps) ? notice.steps : []).map(st => {
    const fLbl = getSchoolRankInfo(st.from).label;
    const tLbl = getSchoolRankInfo(st.to).label;
    return `
      <div class="rank-retro-step-row">
        <strong>${st.year}年度</strong>：${fLbl} → <strong>${tLbl}</strong>（${escapeHtmlText(st.reason || '')}）
      </div>
    `;
  }).join('');

  ov.innerHTML = `
    <div class="week-report-card">
      <div class="ny-banner">
        <div class="week-banner-sub">${escapeHtmlText(getMySchoolName(state))} 野球部</div>
        <div class="week-banner-main">🏆 学校の格 遡及適用のお知らせ</div>
      </div>
      <div class="ny-rank-card is-up">
        <div class="ny-rank-head">過去の戦績を反映し、学校の格が上がりました！</div>
        <div class="ny-rank-transition">
          <span class="ny-rank-pill is-prev">${prevInfo.label}</span>
          <span class="ny-rank-arrow" aria-hidden="true">→</span>
          <span class="ny-rank-pill is-next">${nextInfo.label}</span>
        </div>
        <div class="ny-rank-perks">
          <span class="ny-rank-perk-pill">入部 ${nextInfo.freshmenCount}名</span>
          <span class="ny-rank-perk-pill">内定枠 ${getMaxScoutSlots(nextInfo.key)}人</span>
          <span class="ny-rank-perk-pill">スカウト ${nextInfo.scopeLabel}</span>
          <span class="ny-rank-perk-pill">設備Lv.${getFacilityLevel(nextInfo.key)}</span>
        </div>
      </div>
      ${stepsHtml ? `<div class="report-sec"><div class="report-sec-title">判定された過去年度の実績</div><div class="rank-retro-steps">${stepsHtml}</div></div>` : ''}
      <button type="button" class="btn-3d-primary" id="btn-rank-retro-ok">確認して続ける</button>
    </div>
  `;
  const okBtn = document.getElementById('btn-rank-retro-ok');
  if (okBtn) {
    okBtn.addEventListener('click', () => runAfterTap(() => {
      playSelectSE();
      addLog(`🏆 過去年度の戦績反映により、学校の格が ${prevInfo.label} → ${nextInfo.label} に上がりました！`, 'good');
      state.pendingRankRetroNotice = null;
      saveState();
      renderAll();
    }));
  }
}

function renderRetireOverlay() {
  const ov = document.getElementById('retire-overlay');
  if (!ov) return;
  const plan = state.pendingRetireReport;
  if (!plan || !Array.isArray(plan.retiring) || plan.retiring.length === 0) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const cardsHtml = plan.retiring.map(p => {
    const previewObj = { ...p, id: -(Math.abs(p.id || 1) + 950000) };
    const r = p.rank || getRank(getPlayerOverall(p));
    return `
      <div class="ny-player-chip">
        ${renderAvatarSVG(previewObj, 40)}
        <div class="ny-player-info">
          <div class="ny-player-name">${p.name}</div>
          <div class="ny-player-meta">3年 / ${p.pos} / ランク${r}</div>
        </div>
      </div>
    `;
  }).join('');

  ov.innerHTML = `
    <div class="week-report-card">
      <div class="week-banner">
        <div class="week-banner-sub">${escapeHtmlText(getMySchoolName(state))} ／ ${plan.reasonTitle || '夏の大会終了'}</div>
        <div class="week-banner-main">💐 3年生 退部レポート</div>
      </div>
      <div class="report-sec">
        <div class="report-sec-title">退部する3年生（${plan.retiring.length}名）</div>
        <div style="font-size: var(--text-caption); color:var(--text-muted); margin-bottom: var(--space-2);">これまでチームを支えてくれた3年生が引退し、1・2年生の新チームが始動します。</div>
        <div class="ny-grid">${cardsHtml}</div>
      </div>
      <button type="button" class="btn-3d-primary" id="btn-retire-start">新チームスタート</button>
    </div>
  `;
  const btn = document.getElementById('btn-retire-start');
  if (btn) {
    btn.addEventListener('click', () => runAfterTap(() => {
      applyThirdYearRetirement(state.pendingRetireReport);
    }));
  }
}

function renderAll() {
  renderTop();
  renderHome();
  renderClub();
  renderMatch();
  renderRoster();
  renderAwardsTab();
  renderWeekTransition();
  renderNewYearOverlay();
  renderRetireOverlay();
  renderAdvisorWeekNoticeOverlay();
  renderSeasonalEventOverlay();
  renderAwakeningOverlay();
  renderDraftOverlay();
  renderGraduationOverlay();
  renderHomecomingOverlay();
  renderRankRetroOverlay();
  renderHomePrefOverlay();
  renderAdvisorSelectOverlay();
  renderInitialSchoolNameOverlay();
  renderIntroOverlay();
  renderTitleScreenOverlay();
  syncBgmPlayback();
  syncHomeAdvisorBgState();
}

document.querySelectorAll('.nav-item').forEach(b => {
  b.addEventListener('click', () => runAfterTap(() => { playSelectSE(); switchTab(b.dataset.tab); }));
});

const goRosterBtn = document.getElementById('btn-go-roster');
if (goRosterBtn) {
  goRosterBtn.addEventListener('click', () => runAfterTap(() => { playSelectSE(); switchTab('roster'); }));
}

document.getElementById('act-coach').addEventListener('click', () => runAfterTap(() => {
  if (isPrefTournamentWeekLocked(state) || isFixedTournamentWeekDone(state) || state.ap <= 0 || state.subMode) return;
  playSelectSE();
  state.subMode = 'coach_pick_player';
  saveState();
  renderAll();
}));

document.getElementById('act-practice-match').addEventListener('click', () => runAfterTap(() => {
  if (isPrefTournamentWeekLocked(state) || isFixedTournamentWeekDone(state) || state.ap < 2 || state.subMode) return;
  playSelectSE();
  if (!state.pendingPracticeOpp) {
    const opp = PRACTICE_OPPONENTS[Math.floor(Math.random() * PRACTICE_OPPONENTS.length)];
    const oppPower = Math.max(30, Math.min(95, getTeamPower() + Math.floor(Math.random() * 7) - 3));
    state.pendingPracticeOpp = { oppName: `【練習試合】${opp}`, oppPower };
  }
  startMatch(state.pendingPracticeOpp.oppName, state.pendingPracticeOpp.oppPower, { isPractice: true });
}));

document.getElementById('btn-lineup-back').addEventListener('click', () => {
  if (!state.preMatch || !state.preMatch.isPractice) return;
  playSelectSE();
  state.preMatch = null;
  clearLineupSelection();
  lineupMsg = '';
  saveState();
  switchTab('home');
  renderAll();
});

document.getElementById('act-scout').addEventListener('click', () => runAfterTap(() => {
  if (isPrefTournamentWeekLocked(state) || isFixedTournamentWeekDone(state) || state.ap < 2 || state.subMode || isScoutSlotsFull()) return;
  playSelectSE();
  state.subMode = 'scout_region';
  saveState();
  renderAll();
}));

document.getElementById('act-interact').addEventListener('click', () => runAfterTap(() => {
  if (isPrefTournamentWeekLocked(state) || isFixedTournamentWeekDone(state) || state.ap <= 0 || state.subMode) return;
  playSelectSE();
  state.interactTargetId = null;
  state.interactResult = null;
  state.subMode = 'interact_pick_player';
  saveState();
  renderAll();
}));

document.getElementById('btn-start-match-now').addEventListener('click', () => runAfterTap(() => {
  playSelectSE();
  const opp = PRACTICE_OPPONENTS[Math.floor(Math.random() * PRACTICE_OPPONENTS.length)];
  const oppPower = Math.max(30, Math.min(95, getTeamPower() + Math.floor(Math.random() * 7) - 3));
  startMatch(`【練習試合】${opp}`, oppPower);
}));

document.getElementById('btn-playball').addEventListener('click', () => {
  clearLineupSelection();
  lineupMsg = '';
  playSelectSE();
  launchMatchFromLineup();
});
document.getElementById('btn-auto-lineup').addEventListener('click', () => {
  const prevPosById = {};
  if (Array.isArray(state.lineup) && Array.isArray(state.lineupPositions)) {
    state.lineup.forEach((pid, i) => { prevPosById[pid] = state.lineupPositions[i]; });
  }
  const fielders = state.players.filter(p => p.role === 'fielder')
    .sort((a, b) => (b.meet + b.power + b.speed) - (a.meet + a.power + a.speed));
  state.lineup = fielders.slice(0, 9).map(p => p.id);
  const mapped = state.lineup.map(pid => prevPosById[pid] || null);
  if (isValidLineupPositions(mapped, state.lineup, state.players)) {
    state.lineupPositions = mapped;
  } else {
    state.lineupPositions = buildDefaultLineupPositions(state.lineup, state.players);
  }
  const bestPit = state.players.filter(p => p.role === 'pitcher')
    .sort((a, b) => getPlayerOverall(b) - getPlayerOverall(a))[0];
  if (bestPit) state.starterId = bestPit.id;
  clearLineupSelection();
  lineupMsg = '';
  playSelectSE();
  saveState();
  renderPreMatchLineup();
});

document.getElementById('btn-sound').addEventListener('click', () => {
  state.soundOn = !state.soundOn;
  if (state.soundOn) playSelectSE();
  saveState();
  renderTop();
});

const bgmToggleBtn = document.getElementById('btn-bgm');
if (bgmToggleBtn) {
  bgmToggleBtn.addEventListener('click', () => {
    state.bgmOn = !state.bgmOn;
    bgmUnlocked = true;
    syncBgmPlayback();
    playSelectSE();
    saveState();
    renderTop();
  });
}

const editSchoolBtn = document.getElementById('btn-edit-school-name');
if (editSchoolBtn) {
  editSchoolBtn.addEventListener('click', () => {
    playSelectSE();
    openSchoolNameEditModal();
  });
}
const saveSchoolBtn = document.getElementById('btn-school-name-save');
if (saveSchoolBtn) {
  saveSchoolBtn.addEventListener('click', () => {
    const inp = document.getElementById('school-name-edit-input');
    updateMySchoolName(inp ? inp.value : '', true);
    closeSchoolNameEditModal();
    playSelectSE();
  });
}
const cancelSchoolBtn = document.getElementById('btn-school-name-cancel');
if (cancelSchoolBtn) {
  cancelSchoolBtn.addEventListener('click', () => {
    closeSchoolNameEditModal();
    playSelectSE();
  });
}
const schoolModalEl = document.getElementById('school-name-modal');
if (schoolModalEl) {
  schoolModalEl.addEventListener('click', e => {
    if (e.target.id === 'school-name-modal') {
      closeSchoolNameEditModal();
      playSelectSE();
    }
  });
}
const editAdvisorBtn = document.getElementById('btn-edit-advisor');
if (editAdvisorBtn) {
  editAdvisorBtn.addEventListener('click', () => {
    openAdvisorChangeModal();
  });
}
const closeAdvisorBtn = document.getElementById('btn-advisor-modal-close');
if (closeAdvisorBtn) {
  closeAdvisorBtn.addEventListener('click', () => {
    closeAdvisorChangeModal();
    playSelectSE();
  });
}
const advisorModalEl = document.getElementById('advisor-change-modal');
if (advisorModalEl) {
  advisorModalEl.addEventListener('click', e => {
    if (e.target.id === 'advisor-change-modal') {
      closeAdvisorChangeModal();
      playSelectSE();
    }
  });
}
const schoolEditInputEl = document.getElementById('school-name-edit-input');
if (schoolEditInputEl) {
  schoolEditInputEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      updateMySchoolName(schoolEditInputEl.value, true);
      closeSchoolNameEditModal();
      playSelectSE();
    }
  });
}

document.getElementById('btn-reset').addEventListener('click', () => {
  stopMatchTimer();
  stopBgmLoop(false);
  introPageIndex = 0;
  titleScreenDismissed = false;
  titleConfirmNewGame = false;
  state = createDefaultState();
  saveState();
  switchTab('home');
  renderAll();
});

const skipWeekEl = document.getElementById('btn-skip-week');
if (skipWeekEl) {
  skipWeekEl.addEventListener('click', () => openProgressSkipConfirm('week'));
}
const homeSkipEl = document.getElementById('btn-home-skip');
if (homeSkipEl) {
  homeSkipEl.addEventListener('click', () => openProgressSkipConfirm('week'));
}
const skipMonthEl = document.getElementById('btn-skip-month');
if (skipMonthEl) {
  skipMonthEl.addEventListener('click', () => openProgressSkipConfirm('month'));
}
Object.keys(PROGRESS_SKIP_DESTINATIONS).forEach(key => {
  const el = document.getElementById(PROGRESS_SKIP_DESTINATIONS[key].btnId);
  if (el) el.addEventListener('click', () => openProgressSkipConfirm(key));
});
document.getElementById('btn-progress-skip-yes').addEventListener('click', () => {
  const mode = progressSkipMode;
  closeProgressSkipConfirm();
  if (mode === 'week') {
    if (!Array.isArray(state.weekActions)) state.weekActions = [];
    let weekSkipRetirePlan = null;
    const handleWeekSkipRetire = (reason, evName) => {
      if (!weekSkipRetirePlan) {
        const rPlan = buildThirdYearRetirementPlan(reason || `${evName}終了`);
        if (rPlan) {
          rPlan.alreadyApplied = true;
          weekSkipRetirePlan = rPlan;
        }
      }
      const retiredCnt = applyThirdYearRetirement(null, { silent: true });
      if (retiredCnt > 0) {
        state.weekActions.push(`💐 ${evName}の結果を受け、3年生${retiredCnt}名が退部（新チーム始動）`);
      }
    };
    const wkSeasonal = runSeasonalEventForWeek(state.weekIndex, { silent: true });
    if (wkSeasonal && wkSeasonal.summaryLine) {
      state.weekActions.push(wkSeasonal.summaryLine);
    }
    simulateSkippedPrefTournamentWeek(state.weekIndex, null, null, state.weekActions, handleWeekSkipRetire);
    const startWeekEvent = getScheduledEventForWeek(state.weekIndex % 48, state);
    if (startWeekEvent && !isFixedTournamentWeekDone(state) && !hasPlayedFixedEventThisWeek(startWeekEvent, state.weekActions)) {
      const simRes = simulateSkippedFixedEventMatch(startWeekEvent, null, null);
      if (simRes && simRes.msg) state.weekActions.push(simRes.msg);
      if (simRes && simRes.triggersRetirement) {
        const rPlan = buildThirdYearRetirementPlan(simRes.retirementReason || `${startWeekEvent.eventName}終了`);
        if (rPlan) {
          rPlan.alreadyApplied = true;
          weekSkipRetirePlan = rPlan;
        }
        const retiredCnt = applyThirdYearRetirement(null, { silent: true });
        if (retiredCnt > 0) {
          state.weekActions.push(`💐 ${startWeekEvent.eventName}の結果を受け、3年生${retiredCnt}名が退部（新チーム始動）`);
        }
      }
    }
    const skipWInYear = state.weekIndex % 48;
    const skipYNum = Math.floor(state.weekIndex / 48) + 1;
    if (skipWInYear === 42 && typeof resolveDraftForYear === 'function') {
      resolveDraftForYear(skipYNum, { silent: true, state });
    } else if (skipWInYear === 44 && typeof finalizeGraduationForYear === 'function') {
      finalizeGraduationForYear(skipYNum, { silent: true, state });
    }
    if (typeof maybeTriggerHomecomingEvent === 'function') {
      maybeTriggerHomecomingEvent(state.weekIndex, state);
    }
    state.weekActions.push('今週をスキップ');
    switchTab('home');
    advanceToNextWeek({ isSkip: true });
    if (weekSkipRetirePlan) {
      state.pendingRetireReport = weekSkipRetirePlan;
      saveState();
      renderAll();
    }
  } else if (mode === 'month') {
    executeSkipToNextMonth();
  } else if (PROGRESS_SKIP_DESTINATIONS[mode]) {
    executeSkipToDestination(mode);
  }
});
document.getElementById('btn-progress-skip-no').addEventListener('click', () => {
  closeProgressSkipConfirm();
  playSelectSE();
});
document.getElementById('progress-skip-modal').addEventListener('click', e => {
  if (e.target.id === 'progress-skip-modal') {
    closeProgressSkipConfirm();
    playSelectSE();
  }
});

document.getElementById('btn-tournament-confirm-yes').addEventListener('click', () => {
  const tm = tournamentConfirmTarget;
  document.getElementById('tournament-confirm-modal').classList.add('hidden');
  tournamentConfirmTarget = null;
  if (!tm) return;
  playSelectSE();
  startMatch(tm.oppName, tm.oppPower, {
    eventId: tm.eventId,
    tournamentRound: tm.tournamentRound,
    oppSchool: tm.oppSchool,
    oppPref: tm.oppPref,
    oppSchoolIdx: tm.oppSchoolIdx
  });
});
document.getElementById('btn-tournament-confirm-no').addEventListener('click', () => {
  document.getElementById('tournament-confirm-modal').classList.add('hidden');
  tournamentConfirmTarget = null;
  playSelectSE();
});
document.getElementById('tournament-confirm-modal').addEventListener('click', e => {
  if (e.target.id === 'tournament-confirm-modal') {
    document.getElementById('tournament-confirm-modal').classList.add('hidden');
    tournamentConfirmTarget = null;
    playSelectSE();
  }
});


document.getElementById('btn-scout-confirm-yes').addEventListener('click', () => {
  const tgt = scoutConfirmTarget;
  document.getElementById('scout-confirm-modal').classList.add('hidden');
  scoutConfirmTarget = null;
  if (!tgt) return;
  if (!isPrefInScoutRange(tgt.pf) || state.ap < tgt.cost || isScoutSlotsFull()) return;
  scoutSelectedPref = null;
  state.scoutPref = tgt.pf;
  if (!Array.isArray(state.scoutVisitedPrefs)) state.scoutVisitedPrefs = [];
  if (!state.scoutVisitedPrefs.includes(tgt.pf)) state.scoutVisitedPrefs.push(tgt.pf);
  state.ap = Math.max(0, state.ap - tgt.cost);
  state.subMode = 'scout_list';
  playSelectSE();
  saveState();
  renderAll();
});
document.getElementById('btn-scout-confirm-no').addEventListener('click', () => {
  document.getElementById('scout-confirm-modal').classList.add('hidden');
  scoutConfirmTarget = null;
  playSelectSE();
});
document.getElementById('scout-confirm-modal').addEventListener('click', e => {
  if (e.target.id === 'scout-confirm-modal') {
    document.getElementById('scout-confirm-modal').classList.add('hidden');
    scoutConfirmTarget = null;
  }
});

document.getElementById('btn-skip-confirm-yes').addEventListener('click', () => {
  closeSkipConfirm(false);
  skipMatchToEnd();
});
document.getElementById('btn-skip-confirm-no').addEventListener('click', () => {
  closeSkipConfirm(true);
  playSelectSE();
});
document.getElementById('skip-confirm-modal').addEventListener('click', e => {
  if (e.target.id === 'skip-confirm-modal') {
    closeSkipConfirm(true);
    playSelectSE();
  }
});

document.getElementById('btn-lineup-alert-ok').addEventListener('click', () => {
  document.getElementById('lineup-alert-modal').classList.add('hidden');
  playSelectSE();
});

document.querySelectorAll('#player-modal-tabs [data-pmtab]').forEach(btn => {
  btn.addEventListener('click', () => {
    playSelectSE();
    setPlayerModalTab(btn.dataset.pmtab);
  });
});
document.getElementById('btn-close-modal').addEventListener('click', () => closePlayerModal());
document.getElementById('player-modal').addEventListener('click', e => {
  if (e.target.id === 'player-modal') closePlayerModal();
});

document.addEventListener('click', e => {
  const av = e.target && e.target.closest ? e.target.closest('[data-avatar-pid]') : null;
  if (av) {
    e.stopPropagation();
    openModal(Number(av.dataset.avatarPid));
  }
}, true);

// Audio unlock on first user interaction & clean background tab pause/resume
const unlockBgmOnGesture = () => {
  if (typeof unlockAudioSystem === 'function') {
    unlockAudioSystem();
  } else {
    preloadSelectSE();
  }
  if (!bgmUnlocked) {
    bgmUnlocked = true;
    syncBgmPlayback();
  } else if (state && state.bgmOn && !document.hidden) {
    syncBgmPlayback();
  }
};
document.addEventListener('touchstart', unlockBgmOnGesture, { passive: true });
document.addEventListener('pointerdown', unlockBgmOnGesture, { passive: true });
document.addEventListener('click', unlockBgmOnGesture, { passive: true });
document.addEventListener('keydown', unlockBgmOnGesture, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    handleAppAudioHide();
  } else {
    handleAppAudioShow();
  }
});
window.addEventListener('pagehide', () => {
  handleAppAudioHide();
});
window.addEventListener('pageshow', () => {
  if (!document.hidden) {
    handleAppAudioShow();
  }
});

// Release wobble for buttons & .tap-bounce elements
(function setupTapBounce() {
  const triggerRelease = (e) => {
    const el = e.target && e.target.closest ? e.target.closest('button:not(:disabled), .tap-bounce:not(:disabled):not([aria-disabled="true"])') : null;
    if (!el) return;
    if (el.closest && el.closest('#match-lineup-card')) return;
    el.classList.remove('tap-bounce-anim');
    void el.offsetWidth;
    el.classList.add('tap-bounce-anim');
  };
  document.addEventListener('pointerup', triggerRelease, { passive: true });
  document.addEventListener('pointercancel', triggerRelease, { passive: true });
  document.addEventListener('animationend', e => {
    if (e.animationName === 'tapPurun' && e.target && e.target.classList) {
      e.target.classList.remove('tap-bounce-anim');
    }
  }, { passive: true });
})();

// Accessibility: close active dialog modals with Escape key
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const playerModal = document.getElementById('player-modal');
  if (playerModal && !playerModal.classList.contains('hidden')) {
    closePlayerModal();
    return;
  }
  const schoolModal = document.getElementById('school-name-modal');
  if (schoolModal && !schoolModal.classList.contains('hidden')) {
    closeSchoolNameEditModal();
    return;
  }
  const advisorModal = document.getElementById('advisor-change-modal');
  if (advisorModal && !advisorModal.classList.contains('hidden')) {
    closeAdvisorChangeModal();
    return;
  }
  const progressSkipModal = document.getElementById('progress-skip-modal');
  if (progressSkipModal && !progressSkipModal.classList.contains('hidden')) {
    closeProgressSkipConfirm();
    return;
  }
  const skipModal = document.getElementById('skip-confirm-modal');
  if (skipModal && !skipModal.classList.contains('hidden')) {
    closeSkipConfirm();
    return;
  }
  ['scout-confirm-modal', 'tournament-confirm-modal', 'lineup-alert-modal'].forEach(id => {
    const m = document.getElementById(id);
    if (m && !m.classList.contains('hidden')) m.classList.add('hidden');
  });
});

renderAll();
if (isMatchModeActive()) {
  switchTab('match');
}
