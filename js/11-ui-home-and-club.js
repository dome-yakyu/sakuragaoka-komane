function renderTop() {
  const yearNum = Math.floor(state.weekIndex / 48) + 1;
  const months = ['4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月', '1月', '2月', '3月'];
  const monthStr = months[Math.floor(state.weekIndex / 4) % 12];
  const weekNum = (state.weekIndex % 4) + 1;
  const scoutedCnt = getScoutedCount();
  const scoutMax = getMaxScoutSlots(state.schoolRank);
  const rankInfo = getSchoolRankInfo(state.schoolRank);

  const pwr = getTeamPower();
  const rnk = getRank(pwr);
  const monthNum = monthStr.replace('月', '');
  const wkLbl = document.getElementById('hdr-week-label');
  if (wkLbl) {
    wkLbl.innerHTML = `<span class="hdr-num-gold">${yearNum}</span><span class="hdr-unit">年目</span> <span class="hdr-num-gold">${monthNum}</span><span class="hdr-unit">月</span> <span class="hdr-unit">第</span><span class="hdr-num-gold">${weekNum}</span><span class="hdr-unit">週</span>`;
  }
  const rankScoutEl = document.getElementById('hdr-rank-scout');
  if (rankScoutEl) {
    rankScoutEl.textContent = `${rankInfo.label}　内定${scoutedCnt}/${scoutMax}人`;
  }
  const pwrRankEl = document.getElementById('hdr-power-rank');
  if (pwrRankEl) {
    pwrRankEl.className = `power-rank-lg rank-${rnk}`;
    pwrRankEl.textContent = rnk;
  }
  const pwrValEl = document.getElementById('hdr-power-val');
  if (pwrValEl) {
    pwrValEl.textContent = String(pwr);
  }

  const soundBtn = document.getElementById('btn-sound');
  if (soundBtn) soundBtn.textContent = `音:${state.soundOn ? 'ON' : 'OFF'}`;
  const bgmBtn = document.getElementById('btn-bgm');
  if (bgmBtn) bgmBtn.textContent = `BGM:${state.bgmOn ? 'ON' : 'OFF'}`;
  const setSchoolEl = document.getElementById('settings-school-name');
  if (setSchoolEl) setSchoolEl.textContent = getMySchoolName(state);
  const setAdvEl = document.getElementById('settings-advisor-name');
  if (setAdvEl) {
    const curAdv = getAdvisorDef(state.advisorId);
    setAdvEl.textContent = `${curAdv.name}（${curAdv.ageLabel}）`;
  }

  const nextMatchEl = document.getElementById('next-match-tag');
  if (nextMatchEl) nextMatchEl.textContent = getNextUpcomingEventLabel(state);

  const skipLocked = isMatchModeActive() || Boolean(state.pendingNewYearReport) || Boolean(state.pendingRetireReport) || Boolean(state.pendingSeasonalEvent) || Boolean(state.pendingAdvisorWeekNotice) || Boolean(state.pendingDraftReport) || Boolean(state.pendingGraduationCeremony) || Boolean(state.pendingHomecoming) || Boolean(Array.isArray(state.pendingAwakenings) && state.pendingAwakenings.length > 0);
  const skipWeekBtn = document.getElementById('btn-skip-week');
  if (skipWeekBtn) skipWeekBtn.disabled = skipLocked;
  const skipMonthBtn = document.getElementById('btn-skip-month');
  if (skipMonthBtn) skipMonthBtn.disabled = skipLocked;
  const homeSkipBtn = document.getElementById('btn-home-skip');
  if (homeSkipBtn) {
    const homeTabEl = document.getElementById('tab-home');
    const isHomeMain = Boolean(homeTabEl && !homeTabEl.classList.contains('hidden') && !state.subMode && !isMatchModeActive());
    homeSkipBtn.classList.toggle('hidden', !isHomeMain);
    homeSkipBtn.disabled = skipLocked;
  }
  Object.keys(PROGRESS_SKIP_DESTINATIONS).forEach(key => {
    const dest = PROGRESS_SKIP_DESTINATIONS[key];
    const btn = document.getElementById(dest.btnId);
    if (btn) {
      const passed = isAtOrPastSkipTarget(state.weekIndex, dest.targetWeekInYear);
      btn.disabled = skipLocked || passed;
      btn.classList.toggle('btn-skip-passed', passed);
      const baseLabel = dest.btnLabel || dest.label;
      btn.textContent = passed ? `${baseLabel}（過ぎました）` : baseLabel;
    }
  });

  let dots = '';
  for (let i = 0; i < 4; i++) {
    dots += `<span class="ap-dot ${i < state.ap ? 'active' : 'used'}"></span>`;
  }
  const dotsWrap = document.getElementById('ap-dots-wrap');
  if (dotsWrap) dotsWrap.innerHTML = dots;
  const tournWeekInfo = getPrefTournamentWeekInfo(state.weekIndex, state);
  const fixedWeekEv = getScheduledEventForWeek(state.weekIndex % 48, state);
  const isTournWeek = Boolean(tournWeekInfo) || Boolean(fixedWeekEv) || isFixedTournamentWeekDone(state);

  const topApPill = document.getElementById('top-ap-pill');
  if (topApPill) topApPill.style.display = isTournWeek ? 'none' : '';
  const apLbl = document.getElementById('ap-pill-lbl');
  if (apLbl) apLbl.style.display = (!isTournWeek && state.ap > 0) ? '' : 'none';
  const apRem = document.getElementById('ap-rem-text');
  if (apRem) apRem.textContent = state.ap > 0 ? `残り${state.ap}回` : '今週の行動は終了！';

  const disabled = isTournWeek || state.ap <= 0 || state.subMode !== null;
  const scoutFull = scoutedCnt >= scoutMax;
  const scoutDisabled = isTournWeek || state.ap < 2 || state.subMode !== null || scoutFull;
  document.getElementById('act-coach').disabled = disabled;
  document.getElementById('act-practice-match').disabled = isTournWeek || state.ap < 2 || state.subMode !== null;
  document.getElementById('act-scout').disabled = scoutDisabled;

  let scoutReason = '';
  if (scoutFull) {
    scoutReason = `内定枠消費済（${scoutedCnt}/${scoutMax}人）`;
  } else if (isTournWeek) {
    scoutReason = '大会・特別試合週のため不可';
  } else if (state.ap < 2) {
    scoutReason = '行動回数不足（必要:2回）';
  } else if (state.subMode !== null) {
    scoutReason = '他の操作を進行中';
  }
  const scoutCostEl = document.getElementById('act-scout-cost');
  const scoutReasonEl = document.getElementById('act-scout-reason');
  if (scoutCostEl) scoutCostEl.classList.toggle('hidden', Boolean(scoutDisabled && scoutReason));
  if (scoutReasonEl) {
    scoutReasonEl.textContent = scoutReason;
    scoutReasonEl.classList.toggle('hidden', !(scoutDisabled && scoutReason));
  }
  const scoutDescEl = document.getElementById('act-scout-desc');
  if (scoutDescEl) {
    scoutDescEl.textContent = scoutReason || '47都道府県から新星を発掘';
  }
  document.getElementById('act-interact').disabled = disabled;
}

function renderHomeMain(panel) {
  panel.classList.add('hidden');
  const dash = document.getElementById('home-main-dashboard');
  if (dash) dash.classList.remove('hidden');

  // Selected Advisor Background Layer (01_normal normally / 04_focus on tournament weeks)
  const adv = getAdvisorDef(state.advisorId);
  const advCtx = getAdvisorHomeContext(state);
  const advBgImgEl = document.getElementById('ui-advisor-bg-img');
  if (advBgImgEl) {
    const nextSrc = getAdvisorImagePath(adv.id, advCtx.pattern);
    if (advBgImgEl.getAttribute('src') !== nextSrc) {
      advBgImgEl.setAttribute('src', nextSrc);
    }
    advBgImgEl.alt = `${adv.name} 立ち絵`;
  }
  const advBgLayer = document.getElementById('advisor-bg-layer');
  if (advBgLayer) {
    advBgLayer.classList.toggle('advisor-theme-momoka', adv.id === 'sakura_momoka');
    advBgLayer.classList.toggle('advisor-theme-yuki', adv.id === 'hiiragi_yuki');
    advBgLayer.classList.toggle('is-focus-week', advCtx.pattern === '04_focus');
  }
  const advStage = document.getElementById('ui-hero-card');
  if (advStage) {
    advStage.classList.toggle('advisor-theme-momoka', adv.id === 'sakura_momoka');
    advStage.classList.toggle('advisor-theme-yuki', adv.id === 'hiiragi_yuki');
    advStage.classList.toggle('is-focus-week', advCtx.pattern === '04_focus');
  }
  const advRoleEl = document.getElementById('ui-advisor-role');
  if (advRoleEl) advRoleEl.textContent = advCtx.pattern === '04_focus' ? '大会モード・副顧問' : `${adv.roleTitle}・${adv.ageLabel}`;
  const advNameEl = document.getElementById('ui-advisor-name');
  if (advNameEl) advNameEl.textContent = adv.name;
  const advSpeechEl = document.getElementById('ui-advisor-speech');
  if (advSpeechEl) advSpeechEl.textContent = advCtx.speech;

  // Team summary bar (single source of truth: no duplicate school rank or remaining actions)
  const schoolNameEl = document.getElementById('ui-school-name');
  if (schoolNameEl) schoolNameEl.textContent = getMySchoolName(state);
  const subEl = document.getElementById('ui-school-sub');
  if (subEl) {
    const loc = state.homePref || '所在地未設定';
    subEl.textContent = `${loc}・部員${state.players.length}名`;
  }
  const pwr = getTeamPower();
  const rnk = getRank(pwr);
  const pwrEl = document.getElementById('ui-team-power');
  if (pwrEl) pwrEl.innerHTML = `${pwr} <span class="rank-badge rank-${rnk}">${rnk}</span>`;

  // 大会週・招待試合・週終了時のコマンド差し替え表示
  const cmdGridEl = document.getElementById('cmd-action-grid');
  const tournPanelEl = document.getElementById('tournament-week-panel');
  const tWeekInfo = getPrefTournamentWeekInfo(state.weekIndex, state);
  const fixedEv = tWeekInfo ? null : getScheduledEventForWeek(state.weekIndex % 48, state);
  const fixedTournDone = isFixedTournamentWeekDone(state);
  if (cmdGridEl && tournPanelEl) {
    if (tWeekInfo && !tWeekInfo.weekDone && tWeekInfo.match) {
      cmdGridEl.classList.add('hidden');
      tournPanelEl.classList.remove('hidden');
      const tm = tWeekInfo.match;
      const scaleBadge = tm.isNational ? '49校トーナメント 公式戦' : '32校トーナメント 公式戦';
      const oppText = tm.oppDisplay || tm.oppSchool;
      const mySchoolDisp = escapeHtmlText(getMySchoolName(state));
      tournPanelEl.innerHTML = `
        <button type="button" class="tournament-hero-btn" id="btn-tournament-start">
          <span class="tournament-hero-badge">${scaleBadge}</span>
          <span class="tournament-hero-title">${tm.eventName} ${tm.roundLabel}</span>
          <span class="tournament-hero-sub">${mySchoolDisp} vs ${escapeHtmlText(oppText)}（タップして試合開始）</span>
        </button>
        <button type="button" class="tournament-bracket-btn" id="btn-open-bracket">🏆 トーナメント表を見る</button>
      `;
      const tBtn = document.getElementById('btn-tournament-start');
      if (tBtn) {
        tBtn.addEventListener('click', () => runAfterTap(() => {
          tournamentConfirmTarget = tm;
          const msgEl = document.getElementById('tournament-confirm-msg');
          if (msgEl) {
            msgEl.innerHTML = `${tm.eventName} ${tm.roundLabel}<br>${mySchoolDisp} vs <span style="color:var(--crimson);">${escapeHtmlText(oppText)}</span> を始めますか？`;
          }
          const modal = document.getElementById('tournament-confirm-modal');
          if (modal) modal.classList.remove('hidden');
          playSelectSE();
        }));
      }
      const brBtn = document.getElementById('btn-open-bracket');
      if (brBtn) {
        brBtn.addEventListener('click', () => runAfterTap(() => {
          bracketViewEventId = tm.eventId;
          bracketViewRound = tm.tournamentRound || 1;
          bracketViewMode = 'list';
          state.subMode = 'tournament_bracket';
          playSelectSE();
          saveState();
          renderAll();
        }));
      }
    } else if (fixedEv && !fixedTournDone) {
      cmdGridEl.classList.add('hidden');
      tournPanelEl.classList.remove('hidden');
      const oppText = fixedEv.oppSchool || fixedEv.oppName;
      const mySchoolDisp = escapeHtmlText(getMySchoolName(state));
      const fixedMatchTarget = {
        eventId: fixedEv.eventId,
        eventName: fixedEv.eventName,
        oppSchool: fixedEv.oppSchool,
        oppName: fixedEv.oppName,
        oppPower: fixedEv.oppPower
      };
      tournPanelEl.innerHTML = `
        <button type="button" class="tournament-hero-btn" id="btn-tournament-start">
          <span class="tournament-hero-badge">春の特別試合</span>
          <span class="tournament-hero-title">${fixedEv.eventName}</span>
          <span class="tournament-hero-sub">${mySchoolDisp} vs ${escapeHtmlText(oppText)}（タップして試合開始）</span>
        </button>
      `;
      const tBtn = document.getElementById('btn-tournament-start');
      if (tBtn) {
        tBtn.addEventListener('click', () => runAfterTap(() => {
          tournamentConfirmTarget = fixedMatchTarget;
          const msgEl = document.getElementById('tournament-confirm-msg');
          if (msgEl) {
            msgEl.innerHTML = `${fixedEv.eventName}<br>${mySchoolDisp} vs <span style="color:var(--crimson);">${escapeHtmlText(oppText)}</span> を始めますか？`;
          }
          const modal = document.getElementById('tournament-confirm-modal');
          if (modal) modal.classList.remove('hidden');
          playSelectSE();
        }));
      }
    } else if ((tWeekInfo && tWeekInfo.weekDone) || fixedTournDone) {
      cmdGridEl.classList.add('hidden');
      tournPanelEl.classList.remove('hidden');
      let doneSub = '次の週に進んで次の戦いに備えましょう。';
      if (tWeekInfo && tWeekInfo.status === 'won') {
        doneSub = tWeekInfo.eventId === 'summer_pref'
          ? `🏆 ${tWeekInfo.eventName}優勝！夏の全国大会出場決定！`
          : tWeekInfo.eventId === 'autumn_pref'
            ? `🏆 ${tWeekInfo.eventName}優勝！翌年3月の春の全国大会出場決定！`
            : tWeekInfo.eventId === 'koshien'
              ? '🏆 夏の全国大会優勝！！全国制覇おめでとう！'
              : tWeekInfo.eventId === 'senbatsu'
                ? '🏆 春の全国大会優勝！！全国制覇おめでとう！'
                : `🏆 ${tWeekInfo.eventName}優勝おめでとう！`;
      } else if (tWeekInfo && tWeekInfo.status === 'eliminated') {
        doneSub = `${tWeekInfo.eventName}は敗退で終了しました。次の週から通常の行動に戻ります。`;
      }
      const showBracketBtn = Boolean(tWeekInfo && isBracketTournamentId(tWeekInfo.eventId));
      tournPanelEl.innerHTML = `
        <div class="tournament-done-box">
          <div class="tournament-done-title">今週の行動は全て終了しました</div>
          <div class="tournament-done-sub">${doneSub}</div>
          <button type="button" class="btn-3d-primary week-end-next-btn" id="btn-tournament-next-week">次の週に進む</button>
          ${showBracketBtn ? '<button type="button" class="tournament-bracket-btn" id="btn-open-bracket-done">🏆 トーナメント表を見る</button>' : ''}
        </div>
      `;
      const brDoneBtn = document.getElementById('btn-open-bracket-done');
      if (brDoneBtn && tWeekInfo) {
        brDoneBtn.addEventListener('click', () => runAfterTap(() => {
          const curYear = Math.floor((state.weekIndex || 0) / 48) + 1;
          const ts = getBracketTournamentState(tWeekInfo.eventId, state, curYear);
          bracketViewEventId = tWeekInfo.eventId;
          bracketViewRound = ts ? Math.min(ts.rounds.length, Math.max(1, (ts.nextRound || 1) - 1)) : 1;
          bracketViewMode = 'list';
          state.subMode = 'tournament_bracket';
          playSelectSE();
          saveState();
          renderAll();
        }));
      }
      const nwBtn = document.getElementById('btn-tournament-next-week');
      if (nwBtn) {
        nwBtn.addEventListener('click', () => runAfterTap(() => {
          advanceToNextWeek();
        }));
      }
    } else if (state.ap <= 0) {
      cmdGridEl.classList.add('hidden');
      tournPanelEl.classList.remove('hidden');
      tournPanelEl.innerHTML = `
        <div class="tournament-done-box">
          <div class="tournament-done-title">今週の行動は全て終了しました</div>
          <div class="tournament-done-sub">次の週に進むと平日練習の成長・調子の変化が反映されます。</div>
          <button type="button" class="btn-3d-primary week-end-next-btn" id="btn-week-end-next">次の週に進む</button>
        </div>
      `;
      const nextBtn = document.getElementById('btn-week-end-next');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => runAfterTap(() => {
          advanceToNextWeek();
        }));
      }
    } else {
      tournPanelEl.classList.add('hidden');
      tournPanelEl.innerHTML = '';
      cmdGridEl.classList.remove('hidden');
    }
  }
}

function renderCoach(panel) {
  panel.classList.remove('hidden');
  if (state.subMode === 'coach_pick_player') {
    panel.innerHTML = `
      <h3 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>指導：選手を1人選んでください</span></span>
        <button type="button" class="btn-3d-blue btn-back" id="btn-coach-cancel">戻る</button>
      </h3>
      <div class="coach-grid">
        ${state.players.map(p => `
          <button type="button" class="coach-player-btn" data-cpid="${p.id}">
            ${renderAvatarSVG(p, 34)}
            <div style="min-width:0;">
              <div style="font-size:12px; font-weight:900; color:var(--navy); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.name}</div>
              <div style="font-size: var(--text-caption); color:var(--text-muted);">${p.grade}年/${p.pos} (${p.role === 'pitcher' ? '投手' : '野手'})</div>
            </div>
          </button>
        `).join('')}
      </div>
    `;
    document.getElementById('btn-coach-cancel').addEventListener('click', () => runAfterTap(() => {
      state.subMode = null;
      saveState();
      renderAll();
    }));
    panel.querySelectorAll('[data-cpid]').forEach(b => {
      b.addEventListener('click', () => runAfterTap(() => {
        coachTargetId = Number(b.dataset.cpid);
        state.subMode = 'coach_pick_stat';
        playSelectSE();
        saveState();
        renderAll();
      }));
    });
  } else if (state.subMode === 'coach_pick_stat') {
    const p = state.players.find(x => x.id === coachTargetId) || state.players[0];
    const statOpts = p.role === 'pitcher'
      ? [
          { key: 'velocity', label: '球速', disp: `${Math.floor(p.velocity)}`, prog: Math.round((p.velocity % 1) * 100) },
          { key: 'control', label: '制球', disp: `${Math.floor(p.control)}`, prog: Math.round((p.control % 1) * 100) },
          { key: 'stamina', label: 'スタミナ', disp: `${Math.floor(p.stamina)}`, prog: Math.round((p.stamina % 1) * 100) },
          { key: 'breakingVal', label: '変化球', disp: `${getBreakingCount(p)}球種`, prog: Math.round((p.breakingVal % 10) * 10) }
        ]
      : [
          { key: 'power', label: 'パワー', disp: `${Math.floor(p.power)}`, prog: Math.round((p.power % 1) * 100) },
          { key: 'meet', label: 'ミート', disp: `${Math.floor(p.meet)}`, prog: Math.round((p.meet % 1) * 100) },
          { key: 'speed', label: '走力', disp: `${Math.floor(p.speed)}`, prog: Math.round((p.speed % 1) * 100) },
          { key: 'defense', label: '守備', disp: `${Math.floor(p.defense)}`, prog: Math.round((p.defense % 1) * 100) }
        ];
    panel.innerHTML = `
      <h3 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>指導：伸ばす能力を選択</span></span>
        <button type="button" class="btn-3d-blue btn-back" id="btn-coach-back">選び直す</button>
      </h3>
      <div style="display:flex; align-items:center; gap: var(--space-2); margin-bottom: var(--space-2);">
        ${renderAvatarSVG(p, 44)}
        <div>
          <div style="font-size:13px; font-weight:900; color:var(--navy);">${p.name}（${p.grade}年/${p.pos}）</div>
          <div style="font-size: var(--text-caption); color:var(--text-muted);">指導すると +0.3〜+1.0 アップ！</div>
        </div>
      </div>
      <div class="coach-grid">
        ${statOpts.map(s => `
          <button type="button" class="choice-btn" style="margin-top: 0; text-align:center;" data-stat="${s.key}">
            <div style="font-size:13px; font-weight:900;">${s.label}</div>
            <div style="font-size: var(--text-caption); color:#fde68a; margin-top: var(--space-1);">現在: ${s.disp} (次 ${s.prog}%)</div>
          </button>
        `).join('')}
      </div>
      ${p.role === 'fielder' ? `
        <button type="button" class="choice-btn" style="margin-top: var(--space-2); text-align:center; background:linear-gradient(180deg, #169859 0%, #0b5e35 100%); border-color:#34d399;" id="btn-go-convert">
          <div style="font-size:13px; font-weight:900;">コンバート（守備位置増加）</div>
          <div style="font-size: var(--text-caption); color:#d1fae5;">2回の指導でサブポジLv+1（最大Lv5）</div>
        </button>
      ` : ''}
    `;
    const goConvBtn = document.getElementById('btn-go-convert');
    if (goConvBtn) {
      goConvBtn.addEventListener('click', () => runAfterTap(() => {
        state.subMode = 'coach_convert';
        playSelectSE();
        saveState();
        renderAll();
      }));
    }
    document.getElementById('btn-coach-back').addEventListener('click', () => runAfterTap(() => {
      state.subMode = 'coach_pick_player';
      saveState();
      renderAll();
    }));
    panel.querySelectorAll('[data-stat]').forEach(b => {
      b.addEventListener('click', () => runAfterTap(() => {
        const key = b.dataset.stat;
        const label = statOpts.find(x => x.key === key).label;
        const rawGain = 0.3 + Math.pow(Math.random(), 2.2) * 0.7;
        const isGreat = (Math.round(rawGain * 10) / 10) >= 0.9;
        const gain = Math.round(rawGain * getConditionMult(p) * 10) / 10;
        const res = addStatFloat(p, key, gain);
        state.ap = Math.max(0, state.ap - 1);
        const learnedTxt = res.learned.length > 0 ? ` 新球種「${res.learned.join('・')}」を習得！` : '';
        state.weekActions.push(`【指導】${p.name}の${label}+${gain.toFixed(1)}${isGreat ? '（大成功！）' : ''}${learnedTxt}`);
        addLog(`${p.name}の${label}を指導！${isGreat ? '【大成功！】' : ''}+${gain.toFixed(1)}アップ！${learnedTxt}`, isGreat ? 'good' : 'normal');
        state.coachResult = {
          player: p,
          label,
          gain,
          isGreat,
          learnedTxt,
          beforeDisp: key === 'breakingVal' ? `${Math.floor(res.before / 10)}球種 (${res.before.toFixed(1)})` : `${res.before.toFixed(1)}`,
          afterDisp: key === 'breakingVal' ? `${Math.floor(res.after / 10)}球種 (${res.after.toFixed(1)})` : `${res.after.toFixed(1)}`
        };
        state.subMode = 'coach_result';
        playTone(isGreat ? 980 : 720, isGreat ? 0.18 : 0.1);
        saveState();
        renderAll();
      }));
    });
  } else if (state.subMode === 'coach_convert') {
    const p = state.players.find(x => x.id === coachTargetId) || state.players.find(x => x.role === 'fielder');
    ensurePlayerSubAndHands(p);
    panel.innerHTML = `
      <h3 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>コンバート（守備位置増加）</span></span>
        <button type="button" class="btn-3d-blue btn-back" id="btn-conv-back">戻る</button>
      </h3>
      <div style="display:flex; align-items:center; gap: var(--space-2); margin-bottom: var(--space-2);">
        ${renderAvatarSVG(p, 40)}
        <div>
          <div style="font-size:13px; font-weight:900; color:var(--navy);">${p.name}（メイン: ${POS_FULL_NAME[p.pos] || p.pos}）</div>
          <div style="font-size: var(--text-caption); color:var(--text-muted);">ポジションを押すと行動1回で進捗50%アップ（2回でLv+1）</div>
        </div>
      </div>
      ${renderFieldDiamondHTML(p, true)}
    `;
    document.getElementById('btn-conv-back').addEventListener('click', () => runAfterTap(() => {
      state.subMode = 'coach_pick_stat';
      saveState();
      renderAll();
    }));
    panel.querySelectorAll('[data-conv-pos]').forEach(btn => {
      btn.addEventListener('click', () => runAfterTap(() => {
        const targetPos = btn.dataset.convPos;
        if (targetPos === p.pos) return;
        const curLv = (p.subPos && p.subPos[targetPos]) || 0;
        if (curLv >= 5) return;
        const curProg = (p.subProg && p.subProg[targetPos]) || 0;
        const nextProg = curProg + 1;
        let leveledUp = false;
        let newLv = curLv;
        if (nextProg >= 2) {
          newLv = curLv + 1;
          p.subPos[targetPos] = newLv;
          p.subProg[targetPos] = 0;
          leveledUp = true;
        } else {
          p.subProg[targetPos] = nextProg;
        }
        state.ap = Math.max(0, state.ap - 1);
        const posFull = POS_FULL_NAME[targetPos] || targetPos;
        const statusMsg = leveledUp
          ? `${posFull}が Lv${newLv} にアップ！`
          : `あと1回で Lv${curLv + 1}`;
        state.weekActions.push(`【指導】${p.name}の${posFull}コンバート（${statusMsg}）`);
        addLog(`${p.name}の${posFull}守備練習！${statusMsg}`, leveledUp ? 'good' : 'normal');
        state.coachResult = {
          player: p,
          label: `${posFull}適性`,
          isConvert: true,
          isGreat: leveledUp,
          headline: leveledUp ? `Lv${newLv}にアップ！` : `あと1回でLv${curLv + 1}`,
          detail: leveledUp
            ? `${p.name}の${posFull}守備値が向上！（守備 ${getPosDefense(p, targetPos)}）`
            : `${p.name}の${posFull}適性進捗：50% → 次の指導でLv${curLv + 1}！`,
          progPct: leveledUp ? 100 : 50
        };
        state.subMode = 'coach_result';
        playTone(leveledUp ? 960 : 700, leveledUp ? 0.18 : 0.1);
        saveState();
        renderAll();
      }));
    });
  } else if (state.subMode === 'coach_result' && state.coachResult) {
    const cr = state.coachResult;
    const crBadge = cr.isConvert ? (cr.isGreat ? 'Lvアップ！！' : '進捗アップ！') : (cr.isGreat ? '大成功！！' : '指導完了！');
    const crHead = cr.isConvert ? `${cr.label} ${cr.headline}` : `${cr.label} +${cr.gain.toFixed(1)}`;
    const crDetail = cr.isConvert ? cr.detail : `${cr.player.name}：${cr.beforeDisp} → ${cr.afterDisp}${cr.learnedTxt}`;
    const crProgBar = cr.isConvert
      ? `<div style="background:rgba(255,255,255,0.2); height:8px; border-radius: var(--radius-full); overflow:hidden; margin: 0 auto var(--space-3); max-width:220px;"><div style="width:${cr.progPct}%; height:100%; background:#facc15;"></div></div>`
      : '';
    panel.innerHTML = `
      <div class="result-box ${cr.isGreat ? 'success' : ''}" style="${cr.isGreat ? '' : 'background:linear-gradient(135deg, #1c3a6e 0%, #2b5499 100%); border:2px solid #93c5fd;'}">
        <div class="result-badge" style="${cr.isGreat ? '' : 'background:#93c5fd; color:#0e1e3a;'}">${crBadge}</div>
        <div class="result-headline">${crHead}</div>
        <div class="result-detail">${crDetail}</div>
        ${crProgBar}
        <button type="button" class="btn-3d-gold" style="width:100%; padding: var(--space-3); font-size:14px;" id="btn-coach-ok">OK</button>
      </div>
    `;
    document.getElementById('btn-coach-ok').addEventListener('click', () => runAfterTap(() => {
      state.coachResult = null;
      state.subMode = null;
      saveState();
      renderAll();
    }));
  }
}

function renderScoutRegion(panel) {
  const homeReg = state.homePref ? getPrefRegion(state.homePref) : '未設定';
  const homeIdx = state.homePref ? getPrefRegionIndex(state.homePref) : -1;
  const selRegIdx = (typeof state.scoutRegionIdx === 'number' && PREFECTURE_REGIONS[state.scoutRegionIdx]) ? state.scoutRegionIdx : -1;
  const rankInfo = getSchoolRankInfo(state.schoolRank);

  const renderS1Group = (groupKey, filterFn) => {
    const tf = SCOUT_S1_TF[groupKey];
    const items = PREFECTURE_REGIONS.map((reg, regIdx) => {
      const st = SCOUT_REGION_STYLES[regIdx];
      const inRange = isRegionInScoutRange(regIdx);
      const isHome = regIdx === homeIdx;
      const isSel = regIdx === selRegIdx;
      const prefPaths = SCOUT_JAPAN_PREF_PATHS.filter(p => p.regIdx === regIdx && filterFn(p));
      if (!prefPaths.length) return '';
      const strokeCol = isHome ? '#e11d48' : (isSel ? '#f97316' : '#64748b');
      const strokeW = (isHome || isSel) ? 1.4 : 0.85;
      return `
        <g class="map-region ${inRange ? '' : 'map-disabled'}" data-pick-region="${regIdx}" role="button" aria-label="${reg.name}">
          ${prefPaths.map(p => {
            const tr = SCOUT_TRENDS[getPrefTrendId(p.pref)] || SCOUT_TRENDS.none;
            return `<path d="${p.d}" class="map-hit-path"/><path d="${p.d}" fill="${tr.fill}" stroke="${strokeCol}" stroke-width="${strokeW}" stroke-linejoin="round"/>`;
          }).join('')}
        </g>
      `;
    }).join('');
    return `<g transform="${tf}">${items}</g>`;
  };

  const mainShapes = renderS1Group('main', p => p.pref !== '北海道' && p.pref !== '沖縄');
  const hokShapes = renderS1Group('hokkaido', p => p.pref === '北海道');
  const okiShapes = renderS1Group('okinawa', p => p.pref === '沖縄');

  const regionLabelItems = SCOUT_S1_LABELS.map(item => {
    const reg = PREFECTURE_REGIONS[item.regIdx];
    const inRange = isRegionInScoutRange(item.regIdx);
    const isHome = item.regIdx === homeIdx;
    const isSel = item.regIdx === selRegIdx;
    const costTxt = isHome ? '行動2回' : '行動3回';
    const pw = item.w;
    const ph = 31;
    const px = item.lx - pw / 2;
    const py = item.ly - ph / 2;
    const leader = (typeof item.tx === 'number' && typeof item.ty === 'number')
      ? `<line x1="${item.tx}" y1="${item.ty}" x2="${item.lx}" y2="${item.ly}" class="map-leader-line-halo"/><line x1="${item.tx}" y1="${item.ty}" x2="${item.lx}" y2="${item.ly}" class="map-leader-line"/><circle cx="${item.tx}" cy="${item.ty}" r="2.6" class="map-leader-dot"/>`
      : '';
    const badgeHtml = isHome
      ? `<rect x="${item.lx - 18}" y="${py - 11}" width="36" height="13" rx="6.5" fill="#e11d48" class="map-badge-rect"/><text x="${item.lx}" y="${py - 4.5}" class="map-home-badge">地元</text>`
      : (isSel
        ? `<rect x="${item.lx - 21}" y="${py - 11}" width="42" height="13" rx="6.5" fill="#ea580c" class="map-badge-rect"/><text x="${item.lx}" y="${py - 4.5}" class="map-home-badge">選択中</text>`
        : '');
    const pillCls = `map-region map-pill ${inRange ? '' : 'map-disabled'} ${isHome ? 'is-home' : (isSel ? 'is-selected' : '')}`;
    return `
      <g class="${pillCls}" data-pick-region="${item.regIdx}" role="button" aria-label="${reg.name}">
        ${leader}
        <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="6" class="map-pill-bg"/>
        ${badgeHtml}
        <text x="${item.lx}" y="${item.ly - 5}" class="map-label">${reg.name}</text>
        ${inRange
          ? `<text x="${item.lx}" y="${item.ly + 8.5}" class="map-sublabel" fill="${isHome ? '#047857' : '#b45309'}">${costTxt}</text>`
          : `<text x="${item.lx}" y="${item.ly + 8.5}" class="map-sublabel" fill="#475569">格が足りません</text>`}
      </g>
    `;
  }).join('');

  panel.innerHTML = `
    <h3 class="sec-title">
      <span class="sec-title-left"><span class="title-bar"></span><span>全国スカウト：地方を選択</span></span>
      <button type="button" class="btn-3d-blue btn-back" id="btn-scout-cancel">戻る</button>
    </h3>
    <div class="scout-map-notice">
      <span>格：<strong>${rankInfo.label}</strong>（${rankInfo.scopeLabel}） / 地元：${homeReg} / 内定：<strong>${getScoutedCount()}/${getMaxScoutSlots(state.schoolRank)}人</strong></span>
      <span class="scout-map-legend"><span class="scout-legend-chip home">地元</span>${selRegIdx >= 0 ? '<span class="scout-legend-chip selected">選択中</span>' : ''}</span>
    </div>
    <div class="scout-map-wrap">
      <svg class="scout-map-svg" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-label="日本地図（地方選択）">
        ${buildMapGridSVG(360, 360, 18)}
        ${mainShapes}
        ${hokShapes}
        ${okiShapes}
        <path d="${SCOUT_S1_TF.hokDivider}" class="map-divider"/>
        <path d="${SCOUT_S1_TF.okiDivider}" class="map-divider"/>
        ${regionLabelItems}
      </svg>
    </div>
    <div class="scout-trend-legend" style="margin-top: var(--space-2);"><span style="color:var(--text-muted);">流行:</span>${SCOUT_TREND_ORDER.map(id => {
      const tr = SCOUT_TRENDS[id];
      return `<span class="trend-legend-item"><span class="trend-dot" style="background:${tr.fill};"></span>${tr.name}</span>`;
    }).join('')}</div>
    <div id="scout-region-reason" class="scout-reason-banner hidden"></div>
  `;
  document.getElementById('btn-scout-cancel').addEventListener('click', () => runAfterTap(() => {
    state.subMode = null;
    saveState();
    renderAll();
  }));
  panel.querySelectorAll('[data-pick-region]').forEach(g => {
    g.addEventListener('click', () => {
      const rIdx = Number(g.dataset.pickRegion);
      if (!isRegionInScoutRange(rIdx)) {
        const regName = (PREFECTURE_REGIONS[rIdx] && PREFECTURE_REGIONS[rIdx].name) || 'この地方';
        const reasonEl = document.getElementById('scout-region-reason');
        if (reasonEl) {
          reasonEl.textContent = `※ ${regName}は現在の学校の格（${rankInfo.label}）ではスカウト範囲外です`;
          reasonEl.classList.remove('hidden');
        }
        playTone(260, 0.08);
        return;
      }
      runAfterTap(() => {
        state.scoutRegionIdx = rIdx;
        scoutSelectedPref = null;
        state.subMode = 'scout_pref';
        playSelectSE();
        saveState();
        renderAll();
      });
    });
  });
}

function renderScoutPref(panel) {
  const rIdx = (typeof state.scoutRegionIdx === 'number' && PREFECTURE_REGIONS[state.scoutRegionIdx])
    ? state.scoutRegionIdx
    : getPrefRegionIndex(state.scoutPref || state.homePref || '千葉');
  const reg = PREFECTURE_REGIONS[rIdx];
  const st = SCOUT_REGION_STYLES[rIdx] || SCOUT_REGION_STYLES[1];
  const rankInfo = getSchoolRankInfo(state.schoolRank);
  const prefList = SCOUT_PREF_MAPS[rIdx] || [];
  const s2Tf = SCOUT_S2_TF[rIdx] || SCOUT_S2_TF[1];
  const s2Labels = SCOUT_S2_LABELS[rIdx] || {};

  const visitedSet = new Set(Array.isArray(state.scoutVisitedPrefs) ? state.scoutVisitedPrefs : []);

  const renderPrefPathItem = item => {
    const pf = item.pref;
    const inRange = isPrefInScoutRange(pf);
    const cost = getScoutCost(pf);
    const lack = state.ap < cost;
    const disabled = !inRange || lack;
    const isHomePref = pf === state.homePref;
    const isSelPref = !disabled && pf === scoutSelectedPref;
    const trend = SCOUT_TRENDS[getPrefTrendId(pf)] || SCOUT_TRENDS.none;
    const fillCol = isSelPref ? '#fef08a' : trend.fill;
    const strokeCol = isSelPref ? '#eab308' : (isHomePref ? '#e11d48' : '#64748b');
    const strokeW = isSelPref ? 2.8 : (isHomePref ? 2.2 : 1.0);
    return `
      <g class="map-pref ${disabled ? 'map-disabled' : ''} ${isSelPref ? 'is-selected' : ''}" data-pick-pref="${pf}" role="button" aria-label="${pf}">
        <path d="${item.d}" class="map-hit-path"/>
        <path d="${item.d}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${strokeW}" stroke-linejoin="round"/>
      </g>
    `;
  };

  let prefShapeSVG = '';
  if (rIdx === 0) {
    const hokItems = prefList.filter(i => i.pref === '北海道').map(renderPrefPathItem).join('');
    const tohItems = prefList.filter(i => i.pref !== '北海道').map(renderPrefPathItem).join('');
    prefShapeSVG = `
      <g transform="${s2Tf.main}">${tohItems}</g>
      <g transform="${s2Tf.hokkaido}">${hokItems}</g>
      <path d="${s2Tf.hokDivider}" class="map-divider"/>
    `;
  } else if (rIdx === 5) {
    const okiItems = prefList.filter(i => i.pref === '沖縄').map(renderPrefPathItem).join('');
    const kyuItems = prefList.filter(i => i.pref !== '沖縄').map(renderPrefPathItem).join('');
    prefShapeSVG = `
      <g transform="${s2Tf.main}">${kyuItems}</g>
      <g transform="${s2Tf.okinawa}">${okiItems}</g>
      <path d="${s2Tf.okiDivider}" class="map-divider"/>
    `;
  } else {
    prefShapeSVG = `<g transform="${s2Tf.main}">${prefList.map(renderPrefPathItem).join('')}</g>`;
  }

  const prefLabelItems = prefList.map(item => {
    const pf = item.pref;
    const inRange = isPrefInScoutRange(pf);
    const cost = getScoutCost(pf);
    const lack = state.ap < cost;
    const disabled = !inRange || lack;
    const isHomePref = pf === state.homePref;
    const isSelPref = !disabled && pf === scoutSelectedPref;
    const subTxt = !inRange ? '格不足' : (lack ? `行動${cost}(不足)` : `行動${cost}回`);
    const subColor = !inRange ? '#475569' : (lack ? '#991b1b' : (cost === 2 ? '#047857' : '#b45309'));
    const lbl = s2Labels[pf] || { lx: item.lx, ly: item.ly, w: 58, tx: item.tx, ty: item.ty };
    const pw = lbl.w || 58;
    const ph = 29;
    const px = lbl.lx - pw / 2;
    const py = lbl.ly - ph / 2;
    const leader = (typeof lbl.tx === 'number' && typeof lbl.ty === 'number')
      ? `<line x1="${lbl.tx}" y1="${lbl.ty}" x2="${lbl.lx}" y2="${lbl.ly}" class="map-leader-line-halo"/><line x1="${lbl.tx}" y1="${lbl.ty}" x2="${lbl.lx}" y2="${lbl.ly}" class="map-leader-line"/><circle cx="${lbl.tx}" cy="${lbl.ty}" r="2.6" class="map-leader-dot"/>`
      : '';
    const isVisited = visitedSet.has(pf);
    const badgeHtml = isSelPref
      ? `<rect x="${lbl.lx - 19}" y="${py - 10.5}" width="38" height="12.5" rx="6" fill="#ca8a04" class="map-badge-rect"/><text x="${lbl.lx}" y="${py - 4.2}" class="map-home-badge">選択中</text>`
      : (isHomePref
        ? `<rect x="${lbl.lx - 16}" y="${py - 10.5}" width="32" height="12.5" rx="6" fill="#e11d48" class="map-badge-rect"/><text x="${lbl.lx}" y="${py - 4.2}" class="map-home-badge">地元</text>`
        : '');
    const visitedHtml = isVisited
      ? `<rect x="${px + pw - 13}" y="${py - 6}" width="16" height="13" rx="6.5" fill="#0f766e" stroke="#ffffff" stroke-width="1"/><text x="${px + pw - 5}" y="${py + 0.6}" class="map-visited-badge">済</text>`
      : '';
    const pillCls = `map-pref map-pill ${disabled ? 'map-disabled' : ''} ${isSelPref ? 'is-selected' : (isHomePref ? 'is-home' : '')}`;
    return `
      <g class="${pillCls}" data-pick-pref="${pf}" role="button" aria-label="${pf}">
        ${leader}
        <rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="6" class="map-pill-bg"/>
        ${badgeHtml}
        ${visitedHtml}
        <text x="${lbl.lx}" y="${lbl.ly - 4.5}" class="map-label">${pf}</text>
        <text x="${lbl.lx}" y="${lbl.ly + 8}" class="map-sublabel" fill="${subColor}">${subTxt}</text>
      </g>
    `;
  }).join('');

  const hasSelectedInReg = Boolean(scoutSelectedPref) && prefList.some(i => i.pref === scoutSelectedPref);
  const trendLegendHtml = SCOUT_TREND_ORDER.map(id => {
    const tr = SCOUT_TRENDS[id];
    return `<span class="trend-legend-item"><span class="trend-dot" style="background:${tr.fill};"></span>${tr.name}</span>`;
  }).join('');

  let prefDetailHtml = '<div class="scout-pref-detail">県をタップすると育成の流行と候補選手の内訳が表示されます（もう一度タップで移動確認）</div>';
  if (hasSelectedInReg) {
    const selPf = scoutSelectedPref;
    const selTrend = SCOUT_TRENDS[getPrefTrendId(selPf)] || SCOUT_TRENDS.none;
    const hadCache = Array.isArray(state.prefectureScouts[selPf]) && state.prefectureScouts[selPf].length === 6;
    const selCands = getPrefectureScouts(selPf);
    if (!hadCache) saveState();
    let cntPit = 0, cntCat = 0, cntInf = 0, cntOut = 0;
    selCands.forEach(c => {
      if (c.pos === '投') cntPit++;
      else if (c.pos === '捕') cntCat++;
      else if (['一', '二', '三', '遊'].includes(c.pos)) cntInf++;
      else cntOut++;
    });
    const visitedTag = visitedSet.has(selPf) ? ' <span class="scout-trend-tag" style="background:#ccfbf1; color:#0f766e; border-color:#5eead4;">訪問済</span>' : '';
    prefDetailHtml = `
      <div class="scout-pref-detail has-sel">
        <div style="font-weight:900; margin-bottom: var(--space-1);">
          ${formatPrefFullName(selPf)}（流行：<span class="scout-trend-tag" style="background:${selTrend.chipBg}; color:${selTrend.chipColor}; border-color:${selTrend.chipBorder};">${selTrend.name}</span>）${visitedTag}
        </div>
        <div style="font-weight:800; color:var(--text);">
          投手${cntPit}人・捕手${cntCat}人・内野手${cntInf}人・外野手${cntOut}人
        </div>
      </div>
    `;
  }

  panel.innerHTML = `
    <h3 class="sec-title">
      <span class="sec-title-left"><span class="title-bar"></span><span>${reg.name}：都道府県を選択</span></span>
      <button type="button" class="btn-3d-blue btn-back" id="btn-scout-back-region">地方選択に戻る</button>
    </h3>
    <div class="scout-map-notice">
      <span>格：<strong>${rankInfo.label}</strong> / 残り行動：<strong>${state.ap}回</strong> / 内定：<strong>${getScoutedCount()}/${getMaxScoutSlots(state.schoolRank)}人</strong>（1回目で選択・2回目で移動確認）</span>
      <span class="scout-map-legend"><span class="scout-legend-chip home">地元</span>${hasSelectedInReg ? '<span class="scout-legend-chip selected" style="background:#fef08a; color:#854d0e; border-color:#eab308;">選択中</span>' : ''}</span>
    </div>
    <div class="scout-trend-legend"><span style="color:var(--text-muted);">流行:</span>${trendLegendHtml}</div>
    <div class="scout-map-wrap">
      <svg class="scout-map-svg" viewBox="0 0 360 330" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg" aria-label="${reg.name}の都道府県地図">
        ${buildMapGridSVG(360, 330, 18)}
        ${prefShapeSVG}
        ${prefLabelItems}
      </svg>
    </div>
    ${prefDetailHtml}
  `;
  document.getElementById('btn-scout-back-region').addEventListener('click', () => runAfterTap(() => {
    scoutSelectedPref = null;
    state.subMode = 'scout_region';
    saveState();
    renderAll();
  }));
  panel.querySelectorAll('[data-pick-pref]').forEach(g => {
    g.addEventListener('click', () => {
      const pf = g.dataset.pickPref;
      const detailBox = panel.querySelector('.scout-pref-detail');
      if (!isPrefInScoutRange(pf)) {
        if (detailBox) {
          detailBox.classList.remove('has-sel');
          detailBox.innerHTML = `<span style="color:var(--crimson); font-weight:900;">※ ${formatPrefFullName(pf)}は現在の学校の格（${rankInfo.label}）ではスカウト範囲外です</span>`;
        }
        playTone(260, 0.08);
        return;
      }
      const cost = getScoutCost(pf);
      if (state.ap < cost) {
        if (detailBox) {
          detailBox.classList.remove('has-sel');
          detailBox.innerHTML = `<span style="color:var(--crimson); font-weight:900;">※ ${formatPrefFullName(pf)}への移動は行動${cost}回必要です（残り${state.ap}回のため不足）</span>`;
        }
        playTone(260, 0.08);
        return;
      }
      if (scoutSelectedPref !== pf) {
        scoutSelectedPref = pf;
        playSelectSE();
        renderAll();
      } else {
        scoutConfirmTarget = { pf, cost };
        document.getElementById('scout-confirm-msg').textContent = `${formatPrefFullName(pf)}に移動しますか？`;
        document.getElementById('btn-scout-confirm-yes').textContent = `はい（行動${cost}回消費）`;
        document.getElementById('scout-confirm-modal').classList.remove('hidden');
        playSelectSE();
      }
    });
  });
}

function renderScoutList(panel) {
  const cands = getPrefectureScouts(state.scoutPref);
  panel.innerHTML = `
    <h3 class="sec-title">
      <span class="sec-title-left"><span class="title-bar"></span><span>${state.scoutPref}の有望選手（6名）</span></span>
      <span class="pill-tag">1名選択</span>
    </h3>
    <div style="font-size: var(--text-caption); color:var(--text-muted); margin-bottom: var(--space-1);">視察する選手を1人タップしてください（顔タップで詳細確認）</div>
    <div class="eikan-grid">
      ${cands.map((c, idx) => {
        const keyStat = c.role === 'pitcher'
          ? `球${getRank(c.velocity)} 変${getBreakingCount(c)}`
          : `パ${getRank(c.power)} ミ${getRank(c.meet)}`;
        return `
          <div class="eikan-card tap-bounce ${c.committed ? 'committed' : ''}" data-scidx="${idx}">
            <div class="eikan-top">
              <span class="eikan-pos">${c.pos}</span>
              <span class="eikan-trait">${c.committed ? '内定済' : c.trait}</span>
              ${rankBadgeHTML(c.rank)}
            </div>
            <div style="display:flex; align-items:center; gap: var(--space-2);">
              <span class="avatar-tap tap-bounce" data-scout-av="${idx}">${renderAvatarSVG(c, 36)}</span>
              <div style="min-width:0; flex:1;">
                <div style="font-size: var(--text-caption); font-weight:900; color:var(--navy); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${c.name}</div>
                <div style="font-size: var(--text-caption); color:var(--text-muted);">${c.school}</div>
                <div style="font-size: var(--text-caption); font-weight:800; color:var(--crimson);">${keyStat}</div>
              </div>
            </div>
            <div>
              <div style="display:flex; justify-content:space-between; font-size: var(--text-caption); font-weight:800; color:var(--text-muted);">
                <span>${c.committed ? '内定確定' : '手応え'}</span><span>${c.affinity}%</span>
              </div>
              <div class="eikan-aff-track"><div class="eikan-aff-fill" style="width:${c.affinity}%"></div></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
    <button type="button" class="mini-btn" id="btn-scout-skip" style="width:100%; margin-top: var(--space-3); padding: var(--space-2); color:var(--navy); background:#eef3fb; border-color:#cbd8ec;">誰も選ばない</button>
  `;
  panel.querySelectorAll('[data-scout-av]').forEach(av => {
    av.addEventListener('click', e => {
      e.stopPropagation();
      const idx = Number(av.dataset.scoutAv);
      openPlayerObjectModal(cands[idx], true);
    });
  });
  panel.querySelectorAll('[data-scidx]').forEach(card => {
    card.addEventListener('click', () => {
      const c = cands[Number(card.dataset.scidx)];
      if (!c || c.committed) {
        playTone(260, 0.08);
        return;
      }
      runAfterTap(() => {
        const beforeAffinity = Number(c.affinity) || 0;
        const affGain = calcScoutAffinityGain(c);
        c.affinity = Math.min(100, beforeAffinity + affGain);
        let justCommitted = false;
        if (!c.committed && c.affinity >= 100) {
          c.committed = true;
          c.affinity = 100;
          justCommitted = true;
          if (!state.scouted.some(x => x.name === c.name && x.school === c.school)) {
            state.scouted.push({ name: c.name, school: c.school, pos: c.pos, role: c.role, rank: c.rank, personality: c.personality });
          }
        }
        const tegotae = getScoutTegotae(affGain, justCommitted);
        state.weekActions.push(`【スカウト】${c.pref}・${c.name}を視察（${tegotae}）`);
        addLog(`${c.school}の${c.name}をスカウト！${tegotae}（手応え${c.affinity}%）`, justCommitted ? 'good' : 'normal');
        state.scoutResult = { c, affGain, beforeAffinity, afterAffinity: c.affinity, tegotae, justCommitted };
        state.subMode = 'scout_result';
        playTone(justCommitted ? 900 : 660, 0.14);
        saveState();
        renderAll();
      });
    });
  });
  document.getElementById('btn-scout-skip').addEventListener('click', () => runAfterTap(() => {
    state.weekActions.push(`【スカウト】${state.scoutPref}を視察（見送り）`);
    addLog(`${state.scoutPref}のスカウトを見送った。`, 'normal');
    state.subMode = null;
    saveState();
    renderAll();
  }));
}

function renderScoutResult(panel) {
  const sr = state.scoutResult;
  const afterAff = Math.max(0, Math.min(100, typeof sr.afterAffinity === 'number' ? sr.afterAffinity : (sr.c.affinity || 0)));
  const beforeAff = Math.max(0, Math.min(afterAff, typeof sr.beforeAffinity === 'number' ? sr.beforeAffinity : Math.max(0, afterAff - (sr.affGain || 0))));
  const barGain = Math.max(0, afterAff - beforeAff);
  const displayGain = typeof sr.affGain === 'number' ? sr.affGain : barGain;
  if (scoutResultAnimId) {
    cancelAnimationFrame(scoutResultAnimId);
    scoutResultAnimId = null;
  }
  const headlineHtml = sr.justCommitted
    ? `<div class="result-headline">内定獲得！</div><div class="scout-commit-quote">「熱心な誘いに心を打たれました！」</div>`
    : `<div class="result-headline">${escapeHtmlText(sr.tegotae)}</div>`;
  panel.innerHTML = `
    <div class="result-box ${sr.justCommitted ? 'success' : ''}" style="${sr.justCommitted ? '' : 'background:linear-gradient(135deg, #1c3a6e 0%, #2b5499 100%); border:2px solid #93c5fd;'}">
      <div class="result-badge" style="${sr.justCommitted ? '' : 'background:#ffe27a; color:#5c2d00;'}">${sr.justCommitted ? '内定獲得！！' : 'スカウト視察'}</div>
      <div style="display:flex; justify-content:center; margin: var(--space-2) 0 var(--space-2);">
        ${renderAvatarSVG(sr.c, 78)}
      </div>
      ${headlineHtml}
      <div class="result-detail" style="margin-bottom: var(--space-1);">${sr.c.name}（${sr.c.school} / ${sr.c.pos}）</div>
      <div class="sr-aff-wrap">
        <div class="sr-aff-head">
          <span class="sr-aff-lbl">手応え</span>
          <div class="sr-aff-nums">
            <span class="sr-aff-val"><span id="sr-aff-val">${beforeAff}</span>%</span>
            <span class="sr-aff-delta" id="sr-aff-delta">+0%</span>
          </div>
        </div>
        <div class="sr-aff-track ${sr.justCommitted ? 'is-committed' : ''}" id="sr-aff-track">
          <div class="sr-aff-base" style="width:${beforeAff}%;"></div>
          <div class="sr-aff-gain" id="sr-aff-gain" style="left:${beforeAff}%; width:0%;"></div>
        </div>
      </div>
      <button type="button" class="btn-3d-gold" style="width:100%; padding: var(--space-3); font-size:14px;" id="btn-scout-ok">OK</button>
    </div>
  `;
  const gainEl = document.getElementById('sr-aff-gain');
  const valEl = document.getElementById('sr-aff-val');
  const deltaEl = document.getElementById('sr-aff-delta');
  const startTs = performance.now();
  const duration = 800;
  const tickAff = (now) => {
    if (!document.getElementById('sr-aff-gain')) {
      scoutResultAnimId = null;
      return;
    }
    const t = Math.min(1, (now - startTs) / duration);
    const eased = 1 - Math.pow(1 - t, 3);
    const curBarGain = barGain * eased;
    const curVal = Math.round(beforeAff + barGain * eased);
    const curDelta = Math.round(displayGain * eased);
    gainEl.style.width = `${curBarGain.toFixed(2)}%`;
    valEl.textContent = String(curVal);
    deltaEl.textContent = `+${curDelta}%`;
    if (t < 1) {
      scoutResultAnimId = requestAnimationFrame(tickAff);
    } else {
      scoutResultAnimId = null;
      gainEl.style.width = `${barGain}%`;
      valEl.textContent = String(afterAff);
      deltaEl.textContent = `+${displayGain}%`;
    }
  };
  scoutResultAnimId = requestAnimationFrame(tickAff);

  document.getElementById('btn-scout-ok').addEventListener('click', () => runAfterTap(() => {
    if (scoutResultAnimId) {
      cancelAnimationFrame(scoutResultAnimId);
      scoutResultAnimId = null;
    }
    state.scoutResult = null;
    state.subMode = null;
    saveState();
    renderAll();
  }));
}

function renderScout(panel) {
  panel.classList.remove('hidden');
  if (state.subMode === 'scout_region') {
    renderScoutRegion(panel);
  } else if (state.subMode === 'scout_pref') {
    renderScoutPref(panel);
  } else if (state.subMode === 'scout_list') {
    renderScoutList(panel);
  } else if (state.subMode === 'scout_result' && state.scoutResult) {
    renderScoutResult(panel);
  }
}

function renderInteract(panel) {
  panel.classList.remove('hidden');
  if (state.subMode === 'interact_pick_player') {
    const sorted = [...state.players].sort((a, b) => {
      const dc = getPlayerCondition(a) - getPlayerCondition(b);
      if (dc !== 0) return dc;
      if (b.grade !== a.grade) return b.grade - a.grade;
      return a.id - b.id;
    });
    panel.innerHTML = `
      <h3 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>交流：励ます選手を選択（行動1回）</span></span>
        <button type="button" class="btn-3d-blue btn-back" id="btn-interact-cancel">戻る</button>
      </h3>
      <div style="font-size: var(--text-caption); color:var(--text-muted); margin-bottom: var(--space-2);">
        調子が悪い順に表示しています。交流すると<strong>好感度</strong>が上がり、成功すると調子も1段階UP！
      </div>
      <div class="exchange-list">
        ${sorted.map(p => {
          const c = getPlayerCondition(p);
          const info = CONDITION_LEVELS[c] || CONDITION_LEVELS[DEFAULT_CONDITION];
          const isMax = c >= 4;
          const rate = getExchangeSuccessRate(c);
          const aff = getPlayerAffection(p);
          return `
            <button type="button" class="exchange-card cond-card-lv-${c}" data-ipid="${p.id}">
              ${renderAvatarSVG(p, 40)}
              <div style="flex:1; min-width:0;">
                <div style="display:flex; align-items:center; gap: var(--space-1);">
                  <span style="font-size:12.5px; font-weight:900; color:var(--navy); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${p.name}</span>
                  <span class="aff-mini-pill">♥${aff}</span>
                </div>
                <div style="font-size: var(--text-caption); color:var(--text-muted);">${p.grade}年 / ${p.pos}（${p.personality}）</div>
                ${isMax
                  ? '<div class="exchange-max-note" style="color:#be185d;">調子MAX（好感度UPのみ）</div>'
                  : `<div style="font-size: var(--text-caption); font-weight:800; color:#059669; margin-top: var(--space-1);">調子UP成功率 ${rate}% ＋ 好感度UP</div>`}
              </div>
              ${renderConditionBadgeHTML(c)}
            </button>
          `;
        }).join('')}
      </div>
    `;
    document.getElementById('btn-interact-cancel').addEventListener('click', () => runAfterTap(() => {
      state.subMode = null;
      state.interactTargetId = null;
      saveState();
      renderAll();
    }));
    panel.querySelectorAll('[data-ipid]:not(:disabled)').forEach(btn => {
      btn.addEventListener('click', () => runAfterTap(() => {
        state.interactTargetId = Number(btn.dataset.ipid);
        state.subMode = 'interact_confirm';
        playSelectSE();
        saveState();
        renderAll();
      }));
    });
  } else if (state.subMode === 'interact_confirm') {
    const p = state.players.find(x => x.id === state.interactTargetId);
    if (!p) {
      state.subMode = 'interact_pick_player';
      state.interactTargetId = null;
      saveState();
      renderInteract(panel);
      return;
    }
    const c = getPlayerCondition(p);
    const isMax = c >= 4;
    const nextC = Math.min(4, c + 1);
    const rate = getExchangeSuccessRate(c);
    const curAff = getPlayerAffection(p);
    panel.innerHTML = `
      <div class="exchange-confirm-box">
        <div style="display:flex; justify-content:center; margin-bottom: var(--space-3);">
          ${renderAvatarSVG(p, 76)}
        </div>
        <div style="font-size:15px; font-weight:900; line-height:1.45; margin-bottom: var(--space-2);">
          ${p.name}選手と交流しますか？${isMax ? '（調子MAX）' : `（調子UP成功率${rate}%）`}
        </div>
        <div style="display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap: var(--space-2); font-size: var(--text-caption); color:#cbd5e1; margin-bottom: var(--space-2);">
          ${isMax
            ? `<span>現在：</span>${renderConditionBadgeHTML(c)}<span>（維持）</span>`
            : `<span>現在：</span>${renderConditionBadgeHTML(c)}<span style="color:#fde047; font-weight:900;">→</span><span>成功時：</span>${renderConditionBadgeHTML(nextC)}`}
        </div>
        <div style="font-size: var(--text-caption); color:#fbcfe8; font-weight:800; margin-bottom: var(--space-3);">
          ♥ 現在の好感度：${curAff} / 100（交流で好感度UP！）
        </div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap: var(--space-2);">
          <button type="button" class="btn-3d-primary" id="btn-interact-do" style="padding: var(--space-3); font-size:14px;">励ます</button>
          <button type="button" class="btn-3d-blue" id="btn-interact-back" style="padding: var(--space-3); font-size:14px; background:linear-gradient(180deg,#64748b 0%,#475569 100%); border-color:#94a3b8; border-bottom-color:#334155;">やめる</button>
        </div>
      </div>
    `;
    document.getElementById('btn-interact-back').addEventListener('click', () => runAfterTap(() => {
      state.subMode = 'interact_pick_player';
      state.interactTargetId = null;
      saveState();
      renderAll();
    }));
    document.getElementById('btn-interact-do').addEventListener('click', () => runAfterTap(() => {
      if (state.ap <= 0) return;
      const curCond = getPlayerCondition(p);
      const wasMax = curCond >= 4;
      const ratePct = getExchangeSuccessRate(curCond);
      const isCondUp = !wasMax && ((Math.random() * 100) < ratePct);
      const isPositive = wasMax || isCondUp;
      const newCond = isCondUp ? Math.min(4, curCond + 1) : curCond;
      p.condition = newCond;
      const affRes = addPlayerAffection(p, isPositive ? 10 : 6);
      state.ap = Math.max(0, state.ap - 1);

      const oldInfo = CONDITION_LEVELS[curCond];
      const newInfo = CONDITION_LEVELS[newCond];
      const line = pickExchangeLine(p.personality, isPositive);
      const affTxt = affRes.gain > 0 ? `・好感度+${affRes.gain}(${affRes.after})` : `・好感度MAX(100)`;
      if (!Array.isArray(state.weekActions)) state.weekActions = [];
      if (isCondUp) {
        state.weekActions.push(`【交流】${p.name}を励まし成功（${oldInfo.label}${oldInfo.arrow}→${newInfo.label}${newInfo.arrow}${affTxt}）`);
        addLog(`${p.name}と交流！調子が ${oldInfo.label}${oldInfo.arrow} → ${newInfo.label}${newInfo.arrow} に上昇！（好感度 ${affRes.before}→${affRes.after}）`, 'good');
      } else if (wasMax) {
        state.weekActions.push(`【交流】${p.name}と交流（絶好調キープ${affTxt}）`);
        addLog(`${p.name}と交流！絶好調をキープし、好感度が ${affRes.before}→${affRes.after} に上がった！`, 'good');
      } else {
        state.weekActions.push(`【交流】${p.name}を励ました（調子変化なし${affTxt}）`);
        addLog(`${p.name}を励ました。調子は変わらなかったが好感度が ${affRes.before}→${affRes.after} に上がった！`, 'normal');
      }

      state.interactResult = {
        playerId: p.id,
        name: p.name,
        personality: p.personality,
        success: isPositive,
        condUp: isCondUp,
        wasMax,
        oldCond: curCond,
        newCond,
        beforeAff: affRes.before,
        afterAff: affRes.after,
        affGain: affRes.gain,
        line
      };
      state.interactTargetId = null;
      state.subMode = 'interact_result';
      playTone(isPositive ? 920 : 520, isPositive ? 0.16 : 0.12);
      saveState();
      renderAll();
    }));
  } else if (state.subMode === 'interact_result' && state.interactResult) {
    const ir = state.interactResult;
    const p = state.players.find(x => x.id === ir.playerId) || { id: -1, name: ir.name, personality: ir.personality };
    const affHtml = typeof ir.afterAff === 'number'
      ? `<div style="display:inline-flex; align-items:center; gap: var(--space-2); background:rgba(15,23,42,0.42); border:1px solid rgba(251,207,232,0.55); border-radius: var(--radius-full); padding: var(--space-1) var(--space-3); font-size:12.5px; font-weight:900; color:#fce7f3; margin-bottom: var(--space-3);">
           <span>♥ 好感度</span>
           <span>${ir.beforeAff} → ${ir.afterAff}</span>
           <span style="color:#fde047;">(${ir.affGain > 0 ? '+' + ir.affGain : 'MAX'})</span>
         </div>`
      : '';
    panel.innerHTML = `
      <div class="result-box ${ir.success ? 'success' : 'fail'}">
        <div class="result-badge">${ir.condUp ? '交流成功！' : (ir.wasMax ? '親睦アップ！' : '交流結果')}</div>
        <div style="display:flex; justify-content:center; margin: var(--space-2) 0 var(--space-2);">
          ${renderAvatarSVG(p, 88)}
        </div>
        <div style="font-size:13px; font-weight:900; opacity:0.95;">${ir.name}（${ir.personality}）</div>
        <div class="exchange-speech">${ir.line}</div>
        ${ir.condUp
          ? `<div class="exchange-arrow-up">
               ${renderConditionBadgeHTML(ir.oldCond)}
               <span style="color:#fef08a; font-weight:900;">→</span>
               ${renderConditionBadgeHTML(ir.newCond)}
             </div>
             <div class="result-headline" style="font-size:19px; margin-bottom: var(--space-2);">調子が上がった！</div>`
          : (ir.wasMax
            ? `<div style="margin-bottom: var(--space-2);">${renderConditionBadgeHTML(ir.newCond, { large: true })}</div><div class="result-headline" style="font-size:18px; margin-bottom: var(--space-2);">絶好調キープ＆絆が深まった！</div>`
            : `<div style="margin-bottom: var(--space-2);">${renderConditionBadgeHTML(ir.newCond)}</div><div class="result-headline" style="font-size:17px; margin-bottom: var(--space-2);">調子は変わらなかった…</div>`)}
        <div>${affHtml}</div>
        <button type="button" class="btn-3d-gold" style="width:100%; padding: var(--space-3); font-size:14px;" id="btn-interact-ok">OK</button>
      </div>
    `;
    document.getElementById('btn-interact-ok').addEventListener('click', () => runAfterTap(() => {
      state.interactResult = null;
      state.interactTargetId = null;
      state.subMode = null;
      saveState();
      renderAll();
    }));
  }
}

function renderTournamentBracket(panel) {
  panel.classList.remove('hidden');
  const curYear = Math.floor((state.weekIndex || 0) / 48) + 1;
  const tInfo = getPrefTournamentWeekInfo(state.weekIndex, state);
  const evId = bracketViewEventId || (tInfo ? tInfo.eventId : null);
  const tState = evId ? getBracketTournamentState(evId, state, curYear) : null;
  if (!tState) {
    state.subMode = null;
    renderHomeMain(panel);
    return;
  }
  syncMySchoolNameInBrackets(state);
  const totalRounds = tState.rounds.length;
  const isNat = tState.type === 'national49';
  const activeRound = Math.max(1, Math.min(totalRounds, bracketViewRound || 1));
  const finalMatch = tState.rounds[totalRounds - 1] && tState.rounds[totalRounds - 1][0];
  const champTeam = (finalMatch && finalMatch.winner !== null) ? tState.teams[finalMatch.winner] : null;
  const statusTxt = tState.status === 'won'
    ? '🏆 優勝！'
    : tState.status === 'eliminated'
      ? '敗退'
      : `${getTournamentRoundLabel(evId, tState.nextRound)} 進出`;

  const formatTeamLabel = (tIdx) => {
    if (tIdx === null || tIdx === undefined) return '<span style="color:#94a3b8;">未定</span>';
    const tm = tState.teams[tIdx];
    if (!tm) return '<span style="color:#94a3b8;">未定</span>';
    const prefTag = (isNat && (tm.repLabel || tm.pref)) ? `<span style="font-size: var(--text-caption); color:#64748b; margin-left: var(--space-1);">(${escapeHtmlText(tm.repLabel || tm.pref)})</span>` : '';
    const meBadge = tm.isMyTeam ? '<span style="font-size: var(--text-caption); background:var(--crimson); color:#fff; padding: 0 var(--space-1); border-radius: var(--radius-xs); margin-right: var(--space-1);">自校</span>' : '';
    return `${meBadge}${escapeHtmlText(tm.name)}${prefTag}`;
  };

  const renderMatchCard = (m, idx, rNum) => {
    const isMe = m.a === tState.myTeamIdx || m.b === tState.myTeamIdx;
    const decided = m.winner !== null;
    const clsA = decided ? (m.winner === m.a ? 'winner' : 'loser') : '';
    const clsB = decided ? (m.winner === m.b ? 'winner' : 'loser') : '';
    const meA = m.a === tState.myTeamIdx ? 'is-me' : '';
    const meB = m.b === tState.myTeamIdx ? 'is-me' : '';
    const rLbl = getTournamentRoundLabel(evId, rNum);
    return `
      <div class="bracket-match-card ${isMe ? 'my-match' : ''}">
        <div class="bracket-match-hdr">
          <span>${rLbl} 第${idx + 1}試合</span>
          <span>${decided ? '試合終了' : (m.a !== null && m.b !== null ? (isMe ? '★ 自チーム対戦' : '未実施') : '対戦待ち')}</span>
        </div>
        <div class="bracket-team-row ${clsA} ${meA}">
          <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${formatTeamLabel(m.a)}</span>
          <span class="bracket-score">${m.scoreA !== null ? m.scoreA : '-'}</span>
        </div>
        <div class="bracket-team-row ${clsB} ${meB}">
          <span style="min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${formatTeamLabel(m.b)}</span>
          <span class="bracket-score">${m.scoreB !== null ? m.scoreB : '-'}</span>
        </div>
      </div>
    `;
  };

  let bodyHtml = '';
  if (bracketViewMode === 'tree') {
    const cols = tState.rounds.map((rMatches, rIdx) => {
      const rNum = rIdx + 1;
      const rLbl = getTournamentRoundLabel(evId, rNum);
      return `
        <div class="bracket-tree-col">
          <div class="bracket-tree-col-title">${rLbl}（${rMatches.length}）</div>
          ${rMatches.map((m, idx) => renderMatchCard(m, idx, rNum)).join('')}
        </div>
      `;
    }).join('');
    bodyHtml = `<div class="bracket-tree-scroll"><div class="bracket-tree-cols">${cols}</div></div>`;
  } else {
    const rMatches = tState.rounds[activeRound - 1] || [];
    const roundTabs = tState.rounds.map((_, rIdx) => {
      const rNum = rIdx + 1;
      return `<button type="button" class="bracket-tab-btn ${activeRound === rNum ? 'active' : ''}" data-br-round="${rNum}">${getTournamentRoundLabel(evId, rNum)}</button>`;
    }).join('');
    bodyHtml = `
      <div class="bracket-tabs">${roundTabs}</div>
      <div class="bracket-match-list">
        ${rMatches.map((m, idx) => renderMatchCard(m, idx, activeRound)).join('')}
      </div>
    `;
  }

  panel.innerHTML = `
    <h3 class="sec-title">
      <span class="sec-title-left"><span class="title-bar"></span><span>${tState.eventName} トーナメント表（${tState.teams.length}校）</span></span>
      <button type="button" class="btn-3d-blue btn-back" id="btn-bracket-back">戻る</button>
    </h3>
    <div class="bracket-summary-bar">
      <span>${escapeHtmlText(getMySchoolName(state))}：${statusTxt}</span>
      <span style="font-size: var(--text-caption); color:#fde68a;">${champTeam ? `優勝：${escapeHtmlText(champTeam.name)}` : (isNat && tState.myStartRound === 2 ? '2回戦シード組' : (isNat ? '1回戦組' : `${tState.pref}大会`))}</span>
    </div>
    <div style="display:flex; gap: var(--space-2); margin-bottom: var(--space-2);">
      <button type="button" class="bracket-tab-btn ${bracketViewMode === 'list' ? 'active' : ''}" data-br-mode="list">回戦別一覧</button>
      <button type="button" class="bracket-tab-btn ${bracketViewMode === 'tree' ? 'active' : ''}" data-br-mode="tree">全体トーナメント図</button>
    </div>
    ${bodyHtml}
  `;

  const backBtn = document.getElementById('btn-bracket-back');
  if (backBtn) {
    backBtn.addEventListener('click', () => runAfterTap(() => {
      state.subMode = null;
      playSelectSE();
      saveState();
      renderAll();
    }));
  }
  panel.querySelectorAll('[data-br-round]').forEach(btn => {
    btn.addEventListener('click', () => {
      bracketViewRound = Number(btn.dataset.brRound);
      playSelectSE();
      renderTournamentBracket(panel);
    });
  });
  panel.querySelectorAll('[data-br-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      bracketViewMode = btn.dataset.brMode;
      playSelectSE();
      renderTournamentBracket(panel);
    });
  });
}

function renderHome() {
  const locNameEl = document.getElementById('home-loc-name');
  const locRegEl = document.getElementById('home-loc-region');
  if (locNameEl) locNameEl.textContent = state.homePref ? `${state.homePref}` : '未設定';
  if (locRegEl) locRegEl.textContent = state.homePref ? getPrefRegion(state.homePref) : '未設定';
  const panel = document.getElementById('interactive-panel');
  panel.classList.toggle('scout-map-panel', state.subMode === 'scout_region' || state.subMode === 'scout_pref');
  const dash = document.getElementById('home-main-dashboard');
  if (!state.subMode) {
    renderHomeMain(panel);
  } else {
    if (dash) dash.classList.add('hidden');
    if (state.subMode === 'coach_pick_player' || state.subMode === 'coach_pick_stat' || state.subMode === 'coach_convert' || state.subMode === 'coach_result') {
      renderCoach(panel);
    } else if (state.subMode === 'scout_region' || state.subMode === 'scout_pref' || state.subMode === 'scout_list' || state.subMode === 'scout_result') {
      renderScout(panel);
    } else if (state.subMode === 'interact_pick_player' || state.subMode === 'interact_confirm' || state.subMode === 'interact_result') {
      renderInteract(panel);
    } else if (state.subMode === 'tournament_bracket') {
      renderTournamentBracket(panel);
    }
  }

  document.getElementById('home-logs').innerHTML = state.logs.slice(0, 10).map(l =>
    `<div class="log-item ${l.type || ''}">${l.text}</div>`
  ).join('');
  syncHomeAdvisorBgState();
}

function renderClub() {
  const scEl = document.getElementById('scouted-list');
  if (state.scouted.length === 0) {
    scEl.textContent = 'まだ内定した選手はいません。今週の行動の「スカウト」から視察に向かいましょう！';
  } else {
    scEl.innerHTML = state.scouted.map(c =>
      `<div style="padding: var(--space-2) 0; border-bottom:1px solid #d5dfec;"><strong>${c.name}</strong>（${c.school}/${c.pos}/ランク${c.rank}/${c.personality}）</div>`
    ).join('');
  }
}

