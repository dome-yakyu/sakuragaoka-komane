// =========================================================================
// === Ver1.6.0 New Features (All defined strictly before loadState()) ===
// =========================================================================
const GAME_VERSION = 'Ver1.8.8';
const GAME_TITLE = 'マドンナ甲子園';
const GAME_SHORT_TITLE = 'マド甲';
const DEFAULT_SCHOOL_NAME = '桜ヶ丘女子高校';
const DEFAULT_PLAYER_AFFECTION = 20;
const COMMITTED_FRESHMAN_AFFECTION = 35;

let titleScreenDismissed = false;
let titleConfirmNewGame = false;

// --- Ver1.7.1 ホーム画面3層構造（背景副顧問レイヤー表示同期・loadState()より前に定義） ---
function syncHomeAdvisorBgState() {
  const frame = document.querySelector('.phone-frame');
  if (!frame) return;
  const homeTab = document.getElementById('tab-home');
  const isHomeVisible = Boolean(homeTab && !homeTab.classList.contains('hidden'));
  const showBg = Boolean(titleScreenDismissed && isHomeVisible && !state.subMode && !isMatchModeActive());
  frame.classList.toggle('home-advisor-active', showBg);
  const homeSkipBtn = document.getElementById('btn-home-skip');
  if (homeSkipBtn) {
    homeSkipBtn.classList.toggle('hidden', !showBg);
  }
}

// --- Ver1.7.2 / Ver1.7.3 次の予定を副顧問セリフへ自然に織り込む補助（3行収まり調整・loadState()より前に定義） ---
function appendNextEventToAdvisorSpeech(advisorId, baseSpeech, st) {
  if (!st || typeof getNextUpcomingEventLabel !== 'function') return baseSpeech;
  const raw = String(getNextUpcomingEventLabel(st) || '').trim();
  if (!raw) return baseSpeech;
  const parts = raw.split(':');
  const timing = (parts[0] || '').trim();
  const evName = (parts.slice(1).join(':') || '').trim();
  if (!timing || !evName) return baseSpeech;
  const cleanBase = String(baseSpeech || '').replace(/^「|」$/g, '');
  if (advisorId === 'hiiragi_yuki') {
    const evClause = `次は${timing}の${evName}です。`;
    const firstSentence = cleanBase.split('。')[0] ? `${cleanBase.split('。')[0]}。` : cleanBase;
    if ((evClause.length + firstSentence.length) > 40) {
      return `「${evClause}計画的に準備を進めましょう。」`;
    }
    return `「${evClause}${firstSentence}」`;
  }
  const evTail = `次は${timing}の${evName}ですねっ！`;
  const exParts = cleanBase.split('！').filter(Boolean);
  let shortBase = cleanBase;
  if (exParts.length >= 2 && exParts[0].length < 10) {
    shortBase = `${exParts[0]}！${exParts[1]}！`;
  } else if (exParts.length >= 1) {
    shortBase = `${exParts[0]}！`;
  }
  if ((shortBase.length + evTail.length) > 41) {
    return `「監督っ！${evTail}今日もがんばりましょう！」`;
  }
  return `「${shortBase}${evTail}」`;
}

// --- Ver1.7.0 副顧問システム（すべて loadState() より前に定義） ---
const DEFAULT_ADVISOR_ID = 'sakura_momoka';
const VALID_ADVISOR_IDS = ['sakura_momoka', 'hiiragi_yuki'];
const ADVISOR_DEFS = {
  sakura_momoka: {
    id: 'sakura_momoka',
    name: '佐倉 桃香',
    reading: 'さくら ももか',
    ageLabel: '新卒22歳',
    roleTitle: '副顧問',
    tag: '明るくポジティブ・おっちょこちょい',
    bio: '新卒22歳の元気いっぱいな副顧問。ちょっとおっちょこちょいだけど、いつも前向きな笑顔でチームを明るく盛り上げます。',
    themeClass: 'advisor-theme-momoka',
    speeches: {
      normal: [
        '「監督っ！今週も元気いっぱいいきましょう！あっ、スコアブック逆さまに持ってました、えへへ！」',
        '「みんな今日もいい顔してますね！監督の指導でぐんぐん伸びてますよ〜！」',
        '「春風がきもちいいですね！あっ、ストップウォッチどこ置いたっけ……あ、首にかけてました！」',
        '「よしっ、今週の練習メニューもバッチリ準備しました！監督、指示をお願いしますっ！」'
      ],
      preTournament: [
        '「いよいよ来週は大会ですねっ！ドキドキしてきたけど、みんななら絶対勝てますよ！」',
        '「大会直前です！オーダーも体調も今のうちにチェックしておきましょうね、監督！」'
      ],
      camp: [
        '「合宿シーズンですね！たくさん練習して、ひと回りもふた回りも強くなっちゃいましょう！」',
        '「暑い日こそ水分補給ですよ〜！あっ、スポーツドリンクの氷、私が全部こぼしかけました……セーフ！」'
      ],
      tournament: [
        '「ついに本番ですね、監督っ！ここまでの努力、全部出し切りましょう！私も全力で応援します！」',
        '「公式戦の空気って気が引き締まりますね……！監督、最高の采配をお願いしますっ！」'
      ],
      weekDone: [
        '「今週もお疲れさまでしたっ！さあ次の週に進んで、みんなの成長を見守りましょう！」'
      ],
      win: [
        '「やりましたね監督っ！！ナイス采配でした！みんなすっごく嬉しそうですよ〜！」',
        '「勝利おめでとうございますっ！思わずベンチで飛び跳ねちゃいました！」'
      ],
      lose: [
        '「くやしいですね……でも、みんな最後まで諦めませんでした！次こそ絶対リベンジしましょうね、監督！」',
        '「大丈夫です、この悔しさはきっと次につながります！まずはみんなを労ってあげましょう。」'
      ],
      draw: [
        '「すごい接戦でしたね……！引き分けでしたが、ナイスゲームでしたよ監督！」'
      ]
    }
  },
  hiiragi_yuki: {
    id: 'hiiragi_yuki',
    name: '柊 友紀',
    reading: 'ひいらぎ ゆき',
    ageLabel: '31歳',
    roleTitle: '副顧問',
    tag: 'クールで上品・秘書のような敬語',
    bio: '31歳の落ち着いたベテラン副顧問。丁寧な敬語と的確な状況整理で、監督の采配と部員管理を秘書のように支えます。',
    themeClass: 'advisor-theme-yuki',
    speeches: {
      normal: [
        '「監督、今週のスケジュールと部員のコンディションを整理いたしました。ご指示をお願いいたします。」',
        '「部員たちの基礎力が着実に向上しております。今週も計画的に育成を進めてまいりましょう。」',
        '「練習環境の準備は万全です。個別指導・スカウト・交流、いずれから着手されますか？」',
        '「冷静な判断こそ勝利への近道です。今週も最善の一手を選びましょう、監督。」'
      ],
      preTournament: [
        '「まもなく公式戦を迎えます。主力メンバーの調子と守備位置の最終確認をおすすめいたします。」',
        '「大会直前の重要な週です。無理のない調整で、万全の状態を整えましょう。」'
      ],
      camp: [
        '「強化合宿の時期に入りました。集中的な指導で、チーム全体の底上げを図りましょう。」',
        '「暑さ対策と休養の配分も管理しております。どうぞ安心して指導に専念なさってください。」'
      ],
      tournament: [
        '「いよいよ公式戦の週でございます。相手校の分析は完了しております。どうぞ、ご采配を。」',
        '「一戦必勝の場面ですね。監督の采配を、私もベンチから全力でお支えいたします。」'
      ],
      weekDone: [
        '「今週の予定はすべて完了いたしました。よろしければ次の週へお進みください。」'
      ],
      win: [
        '「見事な勝利でございます、監督。これまでの積み重ねが確かな結果として表れましたね。」',
        '「素晴らしい采配でした。選手たちも自信を深めたことと存じます。」'
      ],
      lose: [
        '「残念な結果となりましたが、貴重なデータが得られました。課題を整理し、次戦へ活かしましょう。」',
        '「敗戦の中にも収穫はございます。気持ちを切り替え、次の練習計画を立ててまいります。」'
      ],
      draw: [
        '「互いに譲らぬ好試合でした。引き分けの結果を踏まえ、次戦に向けて調整いたしましょう。」'
      ]
    }
  }
};

function getAdvisorDef(advisorId) {
  if (advisorId && ADVISOR_DEFS[advisorId]) return ADVISOR_DEFS[advisorId];
  return ADVISOR_DEFS[DEFAULT_ADVISOR_ID];
}

function getAdvisorImagePath(advisorId, pattern) {
  const def = getAdvisorDef(advisorId);
  const pat = ['01_normal', '02_win', '03_lose', '04_focus'].includes(pattern) ? pattern : '01_normal';
  return `./assets/images/advisor/${def.id}/${pat}.webp`;
}

function getAdvisorHomeContext(st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  const def = getAdvisorDef(s ? s.advisorId : DEFAULT_ADVISOR_ID);
  const weekIdx = s && typeof s.weekIndex === 'number' ? s.weekIndex : 0;
  const weekInYear = weekIdx % 48;
  const monthIdx = Math.floor(weekInYear / 4); // 0:4月 .. 4:8月
  const tWeekInfo = s ? getPrefTournamentWeekInfo(weekIdx, s) : null;
  const nextTWeekInfo = s ? getPrefTournamentWeekInfo(weekIdx + 1, s) : null;
  const fixedNow = s ? getScheduledEventForWeek(weekInYear, s) : null;
  const fixedNext = s ? getScheduledEventForWeek((weekInYear + 1) % 48, s) : null;
  const isTournamentWeek = Boolean((tWeekInfo && !tWeekInfo.weekDone) || (fixedNow && !isFixedTournamentWeekDone(s)));
  const isPreTournament = Boolean(!isTournamentWeek && (nextTWeekInfo || fixedNext));
  const isCampSeason = (monthIdx === 4 || monthIdx === 8); // 8月夏合宿 / 12月冬強化

  const pick = (arr) => arr[weekIdx % arr.length];
  if (isTournamentWeek) {
    return { pattern: '04_focus', speech: pick(def.speeches.tournament), mood: '大会モード' };
  }
  if (s && (s.ap <= 0 || (tWeekInfo && tWeekInfo.weekDone) || isFixedTournamentWeekDone(s))) {
    return { pattern: '01_normal', speech: pick(def.speeches.weekDone), mood: '週完了' };
  }
  if (isPreTournament) {
    return { pattern: '01_normal', speech: appendNextEventToAdvisorSpeech(def.id, pick(def.speeches.preTournament), s), mood: '大会直前' };
  }
  if (isCampSeason) {
    return { pattern: '01_normal', speech: appendNextEventToAdvisorSpeech(def.id, pick(def.speeches.camp), s), mood: '強化期間' };
  }
  return { pattern: '01_normal', speech: appendNextEventToAdvisorSpeech(def.id, pick(def.speeches.normal), s), mood: '通常' };
}

function getAdvisorMatchResultContext(advisorId, myTotal, oppTotal) {
  const def = getAdvisorDef(advisorId);
  const seed = Math.abs((myTotal || 0) * 7 + (oppTotal || 0) * 3);
  if (myTotal > oppTotal) {
    return {
      def,
      pattern: '02_win',
      toneClass: 'win',
      speech: def.speeches.win[seed % def.speeches.win.length]
    };
  }
  if (myTotal < oppTotal) {
    return {
      def,
      pattern: '03_lose',
      toneClass: 'lose',
      speech: def.speeches.lose[seed % def.speeches.lose.length]
    };
  }
  return {
    def,
    pattern: '01_normal',
    toneClass: 'draw',
    speech: def.speeches.draw[0]
  };
}

// --- Ver1.8.4 重要な週（大会週・招待試合・合宿・季節イベント）前の副顧問セリフ画面 ---
function buildAdvisorWeekNotice(weekIndex, st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  if (!s || typeof weekIndex !== 'number') return null;
  const weekInYear = weekIndex % 48;
  const adv = getAdvisorDef(s.advisorId);
  const isYuki = adv.id === 'hiiragi_yuki';
  const weekLabel = typeof getCalendarLabel === 'function' ? getCalendarLabel(weekIndex) : '';

  const tInfo = typeof getPrefTournamentWeekInfo === 'function' ? getPrefTournamentWeekInfo(weekIndex, s) : null;
  if (tInfo && !tInfo.weekDone && tInfo.match) {
    const def = (typeof PREF_TOURNAMENT_DEFS !== 'undefined' && PREF_TOURNAMENT_DEFS[tInfo.eventId])
      || (typeof NATIONAL_TOURNAMENT_DEFS !== 'undefined' && NATIONAL_TOURNAMENT_DEFS[tInfo.eventId])
      || null;
    const dayIdx = (def && Array.isArray(def.weeks)) ? def.weeks.indexOf(weekInYear) : -1;
    const dayStr = dayIdx >= 0 ? `${dayIdx + 1}日目` : '';
    const roundLbl = tInfo.match.roundLabel || '';
    const speech = isYuki
      ? `「監督、今週はいよいよ${tInfo.eventName}${dayStr}（${roundLbl}）でございます。万全の采配で、必ず勝利を掴みましょう。」`
      : `「今週は${tInfo.eventName}${dayStr}です！まずは${roundLbl}、絶対に勝ちましょう！」`;
    return {
      weekIndex,
      category: 'tournament',
      badge: tInfo.isNational ? '全国大会' : '公式戦・大会週',
      title: `${tInfo.eventName}${dayStr ? ' ' + dayStr : ''}`,
      sub: `${weekLabel} ／ ${roundLbl} vs ${tInfo.match.oppDisplay || tInfo.match.oppSchool}`,
      speech,
      pattern: '04_focus',
      runSeasonalOnClose: false
    };
  }

  const fixedEv = typeof getScheduledEventForWeek === 'function' ? getScheduledEventForWeek(weekInYear, s) : null;
  if (fixedEv && !(typeof isFixedTournamentWeekDone === 'function' && isFixedTournamentWeekDone(s))) {
    const speech = isYuki
      ? `「監督、今週は${fixedEv.oppSchool}との${fixedEv.eventName}でございます。大会前の大切な実戦ですので、確実に勝利を狙いましょう。」`
      : `「今週は${fixedEv.oppSchool}との${fixedEv.eventName}です！新チームの力を見せるチャンス、絶対に勝ちましょう！」`;
    return {
      weekIndex,
      category: 'invite',
      badge: '春の特別試合',
      title: fixedEv.eventName,
      sub: `${weekLabel} ／ vs ${fixedEv.oppSchool}`,
      speech,
      pattern: '04_focus',
      runSeasonalOnClose: false
    };
  }

  const seasonalEv = typeof getSeasonalEventDefForWeek === 'function' ? getSeasonalEventDefForWeek(weekInYear) : null;
  if (seasonalEv && s.lastSeasonalEventWeek !== weekIndex) {
    let speech = '';
    if (seasonalEv.type === 'camp') {
      speech = isYuki
        ? `「監督、今週は${seasonalEv.name}を実施いたします。集中的な強化練習で、チーム全体の底上げを図りましょう。」`
        : `「今週はいよいよ${seasonalEv.name}です！全員でみっちり鍛えて、ひと回り大きくなりましょう！」`;
    } else if (seasonalEv.id === 'christmas') {
      speech = isYuki
        ? '「監督、今週はクリスマスイベントでございます。日頃の鍛錬を労い、チームの結束をさらに深めましょう。」'
        : '「メリークリスマス、監督っ！今週はクリスマスイベントです！みんなとの絆が深まるといいですね！」';
    } else {
      speech = isYuki
        ? `「監督、今週は${seasonalEv.name}でございます。部員たちの士気も高まっておりますよ。」`
        : `「監督っ！今週は${seasonalEv.name}ですよ〜！部員のみんなもソワソワしてるみたいです！」`;
    }
    return {
      weekIndex,
      category: seasonalEv.type === 'camp' ? 'camp' : 'seasonal',
      badge: seasonalEv.type === 'camp' ? '強化合宿' : '季節イベント',
      title: `${seasonalEv.icon} ${seasonalEv.name}`,
      sub: weekLabel,
      speech,
      pattern: '01_normal',
      runSeasonalOnClose: true
    };
  }

  return null;
}

function renderAdvisorWeekNoticeOverlay() {
  const ov = document.getElementById('advisor-week-notice-overlay');
  if (!ov) return;
  const notice = state && state.pendingAdvisorWeekNotice;
  if (!notice || !titleScreenDismissed || !state.introDone || !state.schoolNameConfirmed || !state.advisorConfirmed || !state.homePref || state.pendingWeekReport || state.pendingNewYearReport || state.pendingRetireReport) {
    ov.classList.add('hidden');
    return;
  }
  const adv = getAdvisorDef(state.advisorId);
  const imgSrc = getAdvisorImagePath(adv.id, notice.pattern || '01_normal');
  ov.classList.remove('hidden');
  ov.innerHTML = `
    <div class="advisor-notice-card ${adv.themeClass} is-${notice.category || 'tournament'}">
      <div class="advisor-notice-top">
        <span class="advisor-notice-badge">${escapeHtmlText(notice.badge || '重要なお知らせ')}</span>
        <div class="advisor-notice-title">${escapeHtmlText(notice.title || '')}</div>
        ${notice.sub ? `<div class="advisor-notice-sub">${escapeHtmlText(notice.sub)}</div>` : ''}
      </div>
      <div class="advisor-notice-stage">
        <img src="${imgSrc}" alt="${escapeHtmlText(adv.name)} 立ち絵" class="advisor-notice-img">
      </div>
      <div class="advisor-notice-dialog">
        <div class="advisor-notice-speaker">
          <span class="advisor-notice-name">${escapeHtmlText(adv.name)}</span>
          <span class="advisor-notice-role">${escapeHtmlText(adv.roleTitle)}</span>
        </div>
        <div class="advisor-notice-speech">${escapeHtmlText(notice.speech || '')}</div>
      </div>
      <button type="button" class="btn-3d-primary advisor-notice-next-btn" id="btn-advisor-notice-next">次へ</button>
    </div>
  `;
  const nextBtn = document.getElementById('btn-advisor-notice-next');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => runAfterTap(() => {
      const shouldRunSeasonal = Boolean(state.pendingAdvisorWeekNotice && state.pendingAdvisorWeekNotice.runSeasonalOnClose);
      state.pendingAdvisorWeekNotice = null;
      playSelectSE();
      if (shouldRunSeasonal && getSeasonalEventDefForWeek(state.weekIndex % 48) && state.lastSeasonalEventWeek !== state.weekIndex) {
        runSeasonalEventForWeek(state.weekIndex, { silent: false });
      }
      saveState();
      renderAll();
    }));
  }
}

function renderAdvisorSelectOverlay() {
  const ov = document.getElementById('advisor-select-overlay');
  if (!ov) return;
  if (!titleScreenDismissed || !state.introDone || !state.schoolNameConfirmed || state.advisorConfirmed) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const mySchoolEsc = escapeHtmlText(getMySchoolName(state));
  const cardsHtml = VALID_ADVISOR_IDS.map(id => {
    const a = ADVISOR_DEFS[id];
    const imgSrc = getAdvisorImagePath(id, '01_normal');
    return `
      <div class="advisor-pick-card ${a.themeClass}">
        <div class="advisor-pick-visual">
          <img src="${imgSrc}" alt="${a.name} 立ち絵" class="advisor-pick-img">
        </div>
        <div class="advisor-pick-info">
          <div class="advisor-pick-head">
            <span class="advisor-pick-name">${a.name}</span>
            <span class="advisor-pick-age">${a.ageLabel}</span>
          </div>
          <div class="advisor-pick-reading">${a.reading}・${a.tag}</div>
          <div class="advisor-pick-bio">${a.bio}</div>
          <button type="button" class="btn-3d-primary advisor-pick-btn" data-select-advisor="${a.id}">${a.name}を副顧問にする</button>
        </div>
      </div>
    `;
  }).join('');

  ov.innerHTML = `
    <div class="week-report-card advisor-select-card">
      <div class="week-banner">
        <div class="week-banner-sub">${mySchoolEsc} 野球部</div>
        <div class="week-banner-main">副顧問を選択</div>
      </div>
      <div class="advisor-select-lead">
        監督を支えてくれる副顧問を選んでください。<br>
        <span>（あとから「記録・設定」タブでいつでも変更できます）</span>
      </div>
      <div class="advisor-pick-grid">${cardsHtml}</div>
    </div>
  `;

  ov.querySelectorAll('[data-select-advisor]').forEach(btn => {
    btn.addEventListener('click', () => runAfterTap(() => {
      const id = btn.dataset.selectAdvisor;
      if (!VALID_ADVISOR_IDS.includes(id)) return;
      state.advisorId = id;
      state.advisorConfirmed = true;
      playSelectSE();
      saveState();
      renderAll();
    }));
  });
}

function openAdvisorChangeModal() {
  const modal = document.getElementById('advisor-change-modal');
  const body = document.getElementById('advisor-change-list');
  if (!modal || !body) return;
  const curId = getAdvisorDef(state.advisorId).id;
  body.innerHTML = VALID_ADVISOR_IDS.map(id => {
    const a = ADVISOR_DEFS[id];
    const isSelected = id === curId;
    const imgSrc = getAdvisorImagePath(id, '01_normal');
    return `
      <div class="advisor-pick-card ${a.themeClass} ${isSelected ? 'is-selected' : ''}">
        <div class="advisor-pick-visual">
          <img src="${imgSrc}" alt="${a.name} 立ち絵" class="advisor-pick-img">
        </div>
        <div class="advisor-pick-info">
          <div class="advisor-pick-head">
            <span class="advisor-pick-name">${a.name}</span>
            <span class="advisor-pick-age">${a.ageLabel}</span>
            ${isSelected ? '<span class="advisor-cur-badge">現在選択中</span>' : ''}
          </div>
          <div class="advisor-pick-reading">${a.reading}・${a.tag}</div>
          <div class="advisor-pick-bio">${a.bio}</div>
          <button type="button" class="${isSelected ? 'btn-3d-blue' : 'btn-3d-primary'} advisor-pick-btn" data-change-advisor="${a.id}">
            ${isSelected ? 'この副顧問のままにする' : `${a.name}に変更する`}
          </button>
        </div>
      </div>
    `;
  }).join('');

  body.querySelectorAll('[data-change-advisor]').forEach(btn => {
    btn.addEventListener('click', () => runAfterTap(() => {
      const id = btn.dataset.changeAdvisor;
      if (!VALID_ADVISOR_IDS.includes(id)) return;
      state.advisorId = id;
      state.advisorConfirmed = true;
      playSelectSE();
      saveState();
      closeAdvisorChangeModal();
      renderAll();
    }));
  });

  modal.classList.remove('hidden');
  playSelectSE();
}

function closeAdvisorChangeModal() {
  const modal = document.getElementById('advisor-change-modal');
  if (modal) modal.classList.add('hidden');
}

let introPageIndex = 0;
let bgmUnlocked = false;

// --- 0. タイトル画面（Ver1.8.1 マドンナ甲子園・佐倉桃香メイン） ---
function hasExistingSaveData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.players) || parsed.players.length === 0) return false;
    return Boolean(parsed.introDone || parsed.schoolNameConfirmed || (parsed.weekIndex || 0) > 0);
  } catch (e) {
    return false;
  }
}

function renderTitleScreenOverlay() {
  const ov = document.getElementById('title-screen-overlay');
  if (!ov) return;
  if (titleScreenDismissed) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const hasSave = hasExistingSaveData();
  const momokaImg = getAdvisorImagePath('sakura_momoka', '01_normal');
  const stadiumBgSrc = (window.__PREVIEW_BG_STADIUM_URI) || './assets/images/bg-stadium.jpg';

  let saveMetaHtml = '';
  if (hasSave && state) {
    const yr = Math.floor((state.weekIndex || 0) / 48) + 1;
    const cal = typeof getCalendarLabel === 'function' ? getCalendarLabel(state.weekIndex || 0) : '';
    saveMetaHtml = `<div class="title-save-meta">${escapeHtmlText(getMySchoolName(state))} ／ ${yr}年目 ${cal}</div>`;
  }

  let actionsHtml = '';
  if (hasSave && titleConfirmNewGame) {
    actionsHtml = `
      <div class="title-confirm-card">
        <div class="title-confirm-text">
          現在のセーブデータを初期化して、<br>1年目4月1週から新しく始めますか？
        </div>
        <div class="title-confirm-btns">
          <button type="button" class="btn-3d-blue btn-modal-secondary" id="btn-title-confirm-no">やめる</button>
          <button type="button" class="btn-3d-primary" id="btn-title-confirm-yes">新しく始める</button>
        </div>
      </div>
    `;
  } else if (hasSave) {
    actionsHtml = `
      ${saveMetaHtml}
      <button type="button" class="title-btn-primary" id="btn-title-continue">つづきから</button>
      <button type="button" class="title-btn-secondary" id="btn-title-start">はじめる</button>
    `;
  } else {
    actionsHtml = `
      <button type="button" class="title-btn-primary" id="btn-title-start">はじめる</button>
    `;
  }

  ov.innerHTML = `
    <div class="title-bg-layer" aria-hidden="true">
      <img class="title-bg-stadium" src="${stadiumBgSrc}" alt="">
      <div class="title-bg-sky-scrim"></div>
      <div class="sakura-petals">
        <span class="petal p1"></span>
        <span class="petal p2"></span>
        <span class="petal p3"></span>
        <span class="petal p4"></span>
        <span class="petal p5"></span>
        <span class="petal p6"></span>
      </div>
    </div>
    <div class="title-advisor-layer" aria-hidden="true">
      <img class="title-advisor-img" src="${momokaImg}" alt="副顧問 佐倉桃香">
    </div>
    <div class="title-ui-layer">
      <div class="title-logo-wrap">
        <div class="title-logo-kicker">女子高校野球 監督シミュレーション</div>
        <h1 class="title-logo-main">マドンナ<span class="title-logo-accent">甲子園</span></h1>
        <div class="title-logo-subrow">
          <span class="title-short-pill">${GAME_SHORT_TITLE}</span>
          <span class="title-ver-pill">${GAME_VERSION}</span>
        </div>
      </div>
      <div class="title-actions-wrap">
        ${actionsHtml}
      </div>
    </div>
  `;

  if (typeof scheduleBgmPreload === 'function') {
    scheduleBgmPreload('menu', 120);
  }

  const continueBtn = document.getElementById('btn-title-continue');
  if (continueBtn) {
    continueBtn.addEventListener('click', () => runAfterTap(() => {
      bgmUnlocked = true;
      playSelectSE();
      titleConfirmNewGame = false;
      titleScreenDismissed = true;
      if (typeof isMatchModeActive === 'function' && isMatchModeActive() && typeof switchTab === 'function') {
        switchTab('match');
      }
      renderAll();
    }));
  }

  const startBtn = document.getElementById('btn-title-start');
  if (startBtn) {
    startBtn.addEventListener('click', () => runAfterTap(() => {
      bgmUnlocked = true;
      playSelectSE();
      if (hasSave) {
        titleConfirmNewGame = true;
        renderTitleScreenOverlay();
        syncBgmPlayback();
        return;
      }
      titleConfirmNewGame = false;
      titleScreenDismissed = true;
      renderAll();
    }));
  }

  const confirmYesBtn = document.getElementById('btn-title-confirm-yes');
  if (confirmYesBtn) {
    confirmYesBtn.addEventListener('click', () => runAfterTap(() => {
      bgmUnlocked = true;
      playSelectSE();
      if (typeof stopMatchTimer === 'function') stopMatchTimer();
      introPageIndex = 0;
      state = createDefaultState();
      saveState();
      titleConfirmNewGame = false;
      titleScreenDismissed = true;
      if (typeof switchTab === 'function') switchTab('home');
      renderAll();
    }));
  }

  const confirmNoBtn = document.getElementById('btn-title-confirm-no');
  if (confirmNoBtn) {
    confirmNoBtn.addEventListener('click', () => runAfterTap(() => {
      playSelectSE();
      titleConfirmNewGame = false;
      renderTitleScreenOverlay();
    }));
  }
}

// --- 1. イントロストーリー & 高校名管理 ---
const INTRO_STORY_PAGES = [
  {
    badge: 'PROLOGUE 1 / 4',
    title: '春風と、白球の音',
    body: '桜の花びらが舞う4月。<br>あなたは新任監督として、女子硬式野球部のグラウンドに足を踏み入れた。<br>まだ全国では無名のチームだが、白球を追う選手たちの瞳はまっすぐに輝いている。'
  },
  {
    badge: 'PROLOGUE 2 / 4',
    title: '「私たちを、全国へ！」',
    body: '「監督！今日からよろしくお願いします！」<br>駆け寄ってきた部員たちの夢はただひとつ――県大会を勝ち抜き、全国の頂点に立つこと。<br>個性豊かな選手たちの才能をどう伸ばすかは、あなたの采配にかかっている。'
  },
  {
    badge: 'PROLOGUE 3 / 4',
    title: '育成・交流・そして覚醒へ',
    body: '平日は自動練習で基礎を磨き、週末4回の行動で【個別指導・練習試合・スカウト・交流】を選択。<br>夏冬の合宿や季節イベント、公式戦での活躍を通じて、選手たちは「特殊能力」や「覚醒」を掴み取っていく。'
  },
  {
    badge: 'PROLOGUE 4 / 4',
    title: 'いざ、夢の舞台へ！',
    body: 'まずは3年間の物語で、最高のチームを作り上げよう。<br>最初に、あなたが率いる高校の名前と所在地を決めて「マドンナ甲子園」の監督生活をスタートしてください！'
  }
];

function escapeHtmlText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeSchoolName(raw) {
  const cleaned = String(raw || '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return DEFAULT_SCHOOL_NAME;
  return cleaned.slice(0, 16);
}

function getMySchoolName(st) {
  const target = st || (typeof state !== 'undefined' ? state : null);
  if (!target || !target.schoolName) return DEFAULT_SCHOOL_NAME;
  return normalizeSchoolName(target.schoolName);
}

function syncMySchoolNameInBrackets(st) {
  const s = st || state;
  if (!s) return;
  const myName = getMySchoolName(s);
  const updateEntry = (entry) => {
    if (!entry || !Array.isArray(entry.teams)) return;
    entry.teams.forEach(tm => {
      if (tm && tm.isMyTeam) tm.name = myName;
    });
  };
  if (s.prefTournaments && typeof s.prefTournaments === 'object') {
    Object.values(s.prefTournaments).forEach(updateEntry);
  }
  if (s.nationalTournaments && typeof s.nationalTournaments === 'object') {
    Object.values(s.nationalTournaments).forEach(updateEntry);
  }
  if (s.yearlyHistory && typeof s.yearlyHistory === 'object') {
    const curY = Math.floor((s.weekIndex || 0) / 48) + 1;
    if (s.yearlyHistory[curY]) s.yearlyHistory[curY].schoolName = myName;
  }
}

function updateMySchoolName(newName, logChange) {
  const normalized = normalizeSchoolName(newName);
  const prev = getMySchoolName(state);
  state.schoolName = normalized;
  syncMySchoolNameInBrackets(state);
  if (logChange && prev !== normalized) {
    addLog(`🏫 高校名を「${normalized}」に変更しました。`, 'event');
  }
  saveState();
  renderAll();
}

function renderIntroOverlay() {
  const ov = document.getElementById('intro-overlay');
  if (!ov) return;
  if (!titleScreenDismissed || state.introDone) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const idx = Math.max(0, Math.min(INTRO_STORY_PAGES.length - 1, introPageIndex));
  const page = INTRO_STORY_PAGES[idx];
  const isLast = idx >= INTRO_STORY_PAGES.length - 1;
  const dotsHtml = INTRO_STORY_PAGES.map((_, i) =>
    `<span class="intro-dot ${i === idx ? 'active' : ''}"></span>`
  ).join('');
  ov.innerHTML = `
    <div class="intro-card">
      <div class="intro-top-row">
        <span class="intro-scene-badge">${GAME_TITLE} ・ ${page.badge}</span>
        <button type="button" class="intro-skip-btn" id="btn-intro-skip">スキップ ≫</button>
      </div>
      <h2 class="intro-title">${page.title}</h2>
      <div class="intro-body-box">${page.body}</div>
      <div class="intro-dots">${dotsHtml}</div>
      <div style="display:flex; gap: var(--space-2);">
        ${idx > 0 ? '<button type="button" class="btn-3d-blue" id="btn-intro-prev" style="padding: var(--space-3) var(--space-3); font-size:13px; flex-shrink:0;">戻る</button>' : ''}
        <button type="button" class="btn-3d-primary" id="btn-intro-next" style="padding: var(--space-3) var(--space-3); font-size:14px;">${isLast ? '高校名の設定へ進む' : '次へ ›'}</button>
      </div>
    </div>
  `;
  const finishIntro = () => {
    state.introDone = true;
    introPageIndex = 0;
    playSelectSE();
    saveState();
    renderAll();
  };
  const skipBtn = document.getElementById('btn-intro-skip');
  if (skipBtn) skipBtn.addEventListener('click', () => runAfterTap(finishIntro));
  const prevBtn = document.getElementById('btn-intro-prev');
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      introPageIndex = Math.max(0, idx - 1);
      playSelectSE();
      renderIntroOverlay();
    });
  }
  const nextBtn = document.getElementById('btn-intro-next');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      if (isLast) {
        runAfterTap(finishIntro);
      } else {
        introPageIndex = idx + 1;
        playSelectSE();
        renderIntroOverlay();
      }
    });
  }
}

function renderInitialSchoolNameOverlay() {
  const ov = document.getElementById('school-name-overlay');
  if (!ov) return;
  if (!titleScreenDismissed || !state.introDone || state.schoolNameConfirmed) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const curName = escapeHtmlText(getMySchoolName(state));
  ov.innerHTML = `
    <div class="week-report-card" style="text-align:center;">
      <div class="week-banner">
        <div class="week-banner-sub">${GAME_TITLE} ・ 監督就任・チーム登録</div>
        <div class="week-banner-main">高校名を設定</div>
      </div>
      <div style="font-size:12px; color:var(--text-muted); margin-bottom: var(--space-3); line-height:1.55;">
        あなたが指揮を執る高校の名前を入力してください。<br>
        <span style="font-size: var(--text-caption);">（あとから「記録・設定」タブでいつでも変更できます）</span>
      </div>
      <div style="margin-bottom: var(--space-3);">
        <input type="text" id="initial-school-name-input" class="school-name-input" maxlength="16" value="${curName}" placeholder="${DEFAULT_SCHOOL_NAME}">
      </div>
      <button type="button" class="btn-3d-primary" id="btn-initial-school-ok">この高校名で次へ（副顧問選択）</button>
    </div>
  `;
  const inputEl = document.getElementById('initial-school-name-input');
  const okBtn = document.getElementById('btn-initial-school-ok');
  const confirmName = () => {
    const val = inputEl ? inputEl.value : DEFAULT_SCHOOL_NAME;
    state.schoolName = normalizeSchoolName(val);
    state.schoolNameConfirmed = true;
    syncMySchoolNameInBrackets(state);
    playSelectSE();
    saveState();
    renderAll();
  };
  if (okBtn) okBtn.addEventListener('click', () => runAfterTap(confirmName));
  if (inputEl) {
    inputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        confirmName();
      }
    });
  }
}

function openSchoolNameEditModal() {
  const modal = document.getElementById('school-name-modal');
  const input = document.getElementById('school-name-edit-input');
  if (!modal || !input) return;
  input.value = getMySchoolName(state);
  modal.classList.remove('hidden');
  playSelectSE();
  setTimeout(() => { try { input.focus(); input.select(); } catch (e) {} }, 60);
}

function closeSchoolNameEditModal() {
  const modal = document.getElementById('school-name-modal');
  if (modal) modal.classList.add('hidden');
}

// --- 2. 実ファイルBGM再生（クロスフェード対応）＆ 低遅延多重SE再生 ---
const BGM_VOLUME = 0.5;
const SE_SELECT_VOLUME = 0.9;
const BGM_FADE_MS = 400;
const BGM_RESUME_DELAY_MS = 160;
const SE_POOL_SIZE = 8;

const AUDIO_ASSET_PATHS = {
  menu: './assets/audio/bgm_menu.mp3',
  match: './assets/audio/bgm_match.mp3',
  graduation: './assets/audio/bgm_graduation.mp3',
  selectSe: './assets/audio/se_main_03_marimba_sunny.wav'
};

const BGM_KEYS = ['menu', 'match', 'graduation'];
const bgmAudioMap = { menu: null, match: null, graduation: null };
const bgmLoadState = { menu: 'idle', match: 'idle', graduation: 'idle' };
const bgmPreloadScheduled = { menu: false, match: false, graduation: false };
const bgmFadeRafMap = { menu: 0, match: 0, graduation: 0 };
let bgmActiveKey = null;
let bgmPendingPlayKey = null;
let bgmResumeTimer = 0;

let seSelectBuffer = null;
let seSelectLoading = false;
let seSelectPool = [];
let seSelectPoolIdx = 0;
let audioCtxUnlockedOnce = false;

function getAudioAssetUrl(key) {
  const fallback = AUDIO_ASSET_PATHS[key] || '';
  if (typeof window !== 'undefined' && window.__PREVIEW_AUDIO_URIS) {
    if (window.__PREVIEW_AUDIO_URIS[key]) return window.__PREVIEW_AUDIO_URIS[key];
    if (fallback && window.__PREVIEW_AUDIO_URIS[fallback]) return window.__PREVIEW_AUDIO_URIS[fallback];
  }
  return fallback;
}

function ensureBgmAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function unlockAudioSystem() {
  const ctx = ensureBgmAudioCtx();
  if (ctx) {
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
    if (!audioCtxUnlockedOnce) {
      audioCtxUnlockedOnce = true;
      try {
        const silentBuf = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = silentBuf;
        src.connect(ctx.destination);
        src.start(0);
      } catch (e) {}
    }
  }
  preloadSelectSE();
}

function initSelectSEPool() {
  if (seSelectPool.length > 0) return;
  const src = getAudioAssetUrl('selectSe');
  for (let i = 0; i < SE_POOL_SIZE; i++) {
    try {
      const a = new Audio(src);
      a.preload = 'auto';
      a.volume = SE_SELECT_VOLUME;
      seSelectPool.push(a);
    } catch (e) {}
  }
}

function preloadSelectSE() {
  initSelectSEPool();
  if (seSelectBuffer || seSelectLoading) return;
  const ctx = ensureBgmAudioCtx();
  if (!ctx || typeof fetch !== 'function') return;
  seSelectLoading = true;
  const src = getAudioAssetUrl('selectSe');
  fetch(src)
    .then(res => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('SE fetch failed'))))
    .then(buf => ctx.decodeAudioData(buf.slice(0)))
    .then(decoded => {
      seSelectBuffer = decoded;
      seSelectLoading = false;
    })
    .catch(() => {
      seSelectLoading = false;
    });
}

function playDecodedSelectSE(ctx) {
  if (!ctx || !seSelectBuffer || ctx.state !== 'running') return false;
  if (typeof document !== 'undefined' && document.hidden) return false;
  try {
    const now = ctx.currentTime;
    const srcNode = ctx.createBufferSource();
    const gainNode = ctx.createGain();
    srcNode.buffer = seSelectBuffer;
    gainNode.gain.setValueAtTime(SE_SELECT_VOLUME, now);
    srcNode.connect(gainNode);
    gainNode.connect(ctx.destination);
    srcNode.start(now);
    return true;
  } catch (e) {
    return false;
  }
}

function playFallbackPoolSelectSE() {
  if (typeof document !== 'undefined' && document.hidden) return;
  initSelectSEPool();
  if (seSelectPool.length === 0) return;
  let picked = null;
  for (let i = 0; i < seSelectPool.length; i++) {
    const idx = (seSelectPoolIdx + i) % seSelectPool.length;
    const cand = seSelectPool[idx];
    if (cand && (cand.paused || cand.ended)) {
      picked = cand;
      seSelectPoolIdx = (idx + 1) % seSelectPool.length;
      break;
    }
  }
  if (!picked) {
    picked = seSelectPool[seSelectPoolIdx % seSelectPool.length];
    seSelectPoolIdx = (seSelectPoolIdx + 1) % seSelectPool.length;
  }
  try {
    if (!picked.paused) picked.pause();
    picked.volume = SE_SELECT_VOLUME;
    picked.currentTime = 0;
    const p = picked.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch (e) {}
}

function playSelectSE() {
  if (typeof state !== 'undefined' && state && !state.soundOn) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  try {
    preloadSelectSE();
    const ctx = ensureBgmAudioCtx();
    if (ctx && seSelectBuffer) {
      if (ctx.state === 'running') {
        if (playDecodedSelectSE(ctx)) return;
      } else if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        const reqTime = performance.now();
        ctx.resume()
          .then(() => {
            if (performance.now() - reqTime <= 280) {
              if (!playDecodedSelectSE(ctx)) {
                playFallbackPoolSelectSE();
              }
            }
          })
          .catch(() => {
            playFallbackPoolSelectSE();
          });
        return;
      }
    }
    playFallbackPoolSelectSE();
  } catch (e) {}
}

function getOrCreateBgmAudio(key) {
  if (!BGM_KEYS.includes(key)) return null;
  if (!bgmAudioMap[key]) {
    const a = new Audio();
    a.loop = true;
    a.preload = 'none';
    a.volume = 0;
    const onReady = () => {
      bgmLoadState[key] = 'ready';
      if (bgmPendingPlayKey === key && !document.hidden && bgmUnlocked && typeof state !== 'undefined' && state && state.bgmOn && getDesiredBgmKey() === key) {
        bgmPendingPlayKey = null;
        startBgmLoop();
      }
    };
    const onErr = () => {
      if (bgmLoadState[key] === 'loading') {
        bgmLoadState[key] = 'error';
      }
      if (bgmPendingPlayKey === key) {
        bgmPendingPlayKey = null;
      }
    };
    if (typeof a.addEventListener === 'function') {
      a.addEventListener('canplay', onReady);
      a.addEventListener('canplaythrough', onReady);
      a.addEventListener('error', onErr);
    }
    bgmAudioMap[key] = a;
  }
  return bgmAudioMap[key];
}

function preloadBgmTrack(key) {
  if (!BGM_KEYS.includes(key)) return null;
  const a = getOrCreateBgmAudio(key);
  if (!a) return null;
  if (bgmLoadState[key] === 'loading' || bgmLoadState[key] === 'ready') {
    return a;
  }
  const src = getAudioAssetUrl(key);
  if (!src) return a;
  bgmLoadState[key] = 'loading';
  try {
    a.preload = 'auto';
    if (a.src !== src) {
      a.src = src;
    }
    if (typeof a.load === 'function') {
      a.load();
    }
    if (typeof a.readyState === 'number' && a.readyState >= 2) {
      bgmLoadState[key] = 'ready';
    }
  } catch (e) {
    bgmLoadState[key] = 'error';
  }
  return a;
}

function scheduleBgmPreload(key, delayMs) {
  if (!BGM_KEYS.includes(key)) return;
  if (bgmPreloadScheduled[key] || bgmLoadState[key] === 'loading' || bgmLoadState[key] === 'ready') return;
  bgmPreloadScheduled[key] = true;
  const wait = typeof delayMs === 'number' && delayMs >= 0 ? delayMs : 60;
  const kick = () => {
    setTimeout(() => {
      preloadBgmTrack(key);
    }, wait);
  };
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => kick());
  } else {
    kick();
  }
}

function isBgmTrackReady(key, audioEl) {
  const a = audioEl || bgmAudioMap[key];
  if (!a) return false;
  if (bgmLoadState[key] === 'ready') return true;
  if (typeof a.readyState === 'number') {
    if (a.readyState >= 2) {
      bgmLoadState[key] = 'ready';
      return true;
    }
    return false;
  }
  return Boolean(a.src);
}

function isGraduationCeremonyVisible() {
  if (typeof state === 'undefined' || !state || !state.pendingGraduationCeremony) return false;
  if (!titleScreenDismissed || !state.introDone || !state.schoolNameConfirmed || !state.advisorConfirmed || !state.homePref) return false;
  if (state.pendingWeekReport || state.pendingNewYearReport || state.pendingRetireReport || state.pendingAdvisorWeekNotice || state.pendingDraftReport) return false;
  return true;
}

function getDesiredBgmKey() {
  if (isGraduationCeremonyVisible()) {
    return 'graduation';
  }
  if (typeof state !== 'undefined' && state && state.match && !state.match.finished) {
    return 'match';
  }
  return 'menu';
}

function cancelBgmFade(key) {
  if (bgmFadeRafMap[key]) {
    cancelAnimationFrame(bgmFadeRafMap[key]);
    bgmFadeRafMap[key] = 0;
  }
}

function fadeBgmAudio(key, targetVol, durationMs, onDone) {
  const a = bgmAudioMap[key];
  cancelBgmFade(key);
  if (!a) {
    if (typeof onDone === 'function') onDone();
    return;
  }
  const clampedTarget = Math.max(0, Math.min(1, targetVol));
  const startVol = typeof a.volume === 'number' ? a.volume : 0;
  if (!durationMs || durationMs <= 0 || Math.abs(clampedTarget - startVol) < 0.002) {
    try { a.volume = clampedTarget; } catch (e) {}
    if (typeof onDone === 'function') onDone();
    return;
  }
  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / durationMs);
    const nextVol = Math.max(0, Math.min(1, startVol + (clampedTarget - startVol) * progress));
    try { a.volume = nextVol; } catch (e) {}
    if (progress < 1) {
      bgmFadeRafMap[key] = requestAnimationFrame(step);
    } else {
      bgmFadeRafMap[key] = 0;
      if (typeof onDone === 'function') onDone();
    }
  };
  bgmFadeRafMap[key] = requestAnimationFrame(step);
}

function stopBgmLoop(immediate) {
  if (bgmResumeTimer) {
    clearTimeout(bgmResumeTimer);
    bgmResumeTimer = 0;
  }
  const prevKey = bgmActiveKey;
  bgmActiveKey = null;
  bgmPendingPlayKey = null;
  BGM_KEYS.forEach(k => {
    const a = bgmAudioMap[k];
    if (!a) return;
    cancelBgmFade(k);
    if (immediate || a.paused) {
      try { a.volume = 0; } catch (e) {}
      try { a.pause(); } catch (e) {}
    } else {
      const fadeMs = k === prevKey ? 320 : 200;
      fadeBgmAudio(k, 0, fadeMs, () => {
        if (bgmActiveKey !== k) {
          try { a.pause(); } catch (e) {}
        }
      });
    }
  });
}

function startBgmLoop(opts) {
  if (typeof state === 'undefined' || !state || !state.bgmOn) {
    stopBgmLoop(false);
    return;
  }
  if (document.hidden || !bgmUnlocked) return;

  const desired = getDesiredBgmKey();
  const nextAudio = preloadBgmTrack(desired);
  if (!nextAudio) return;

  if (bgmActiveKey === desired && !nextAudio.paused) {
    if (nextAudio.volume < BGM_VOLUME - 0.01 && !bgmFadeRafMap[desired]) {
      fadeBgmAudio(desired, BGM_VOLUME, BGM_FADE_MS);
    }
    return;
  }

  BGM_KEYS.forEach(other => {
    if (other === desired) return;
    const prevAudio = bgmAudioMap[other];
    if (prevAudio && !prevAudio.paused) {
      fadeBgmAudio(other, 0, BGM_FADE_MS, () => {
        if (bgmActiveKey !== other) {
          try { prevAudio.pause(); } catch (e) {}
        }
      });
    } else if (prevAudio) {
      cancelBgmFade(other);
      try { prevAudio.volume = 0; } catch (e) {}
    }
  });

  if (!isBgmTrackReady(desired, nextAudio)) {
    // 読み込み中は無音のままUI操作を止めず、再生可能になり次第フェードイン開始
    bgmPendingPlayKey = desired;
    bgmActiveKey = null;
    cancelBgmFade(desired);
    try { nextAudio.volume = 0; } catch (e) {}
    try {
      const p = nextAudio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          if (getDesiredBgmKey() === desired && !document.hidden && state && state.bgmOn && bgmUnlocked) {
            bgmLoadState[desired] = 'ready';
            bgmPendingPlayKey = null;
            bgmActiveKey = desired;
            fadeBgmAudio(desired, BGM_VOLUME, BGM_FADE_MS);
          } else {
            try { nextAudio.volume = 0; nextAudio.pause(); } catch (e) {}
          }
        }).catch(() => {});
      }
    } catch (e) {}
    return;
  }

  if ((opts && opts.resetTime) || ((desired === 'match' || desired === 'graduation') && bgmActiveKey !== desired)) {
    try { nextAudio.currentTime = 0; } catch (e) {}
  }

  bgmPendingPlayKey = null;
  bgmActiveKey = desired;
  cancelBgmFade(desired);
  try { nextAudio.volume = 0; } catch (e) {}
  const playPromise = nextAudio.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        if (bgmActiveKey === desired && !document.hidden && state && state.bgmOn) {
          fadeBgmAudio(desired, BGM_VOLUME, BGM_FADE_MS);
        } else {
          try { nextAudio.volume = 0; nextAudio.pause(); } catch (e) {}
        }
      })
      .catch(() => {
        if (bgmActiveKey === desired) {
          bgmActiveKey = null;
        }
      });
  } else {
    fadeBgmAudio(desired, BGM_VOLUME, BGM_FADE_MS);
  }
}

function handleAppAudioHide() {
  stopBgmLoop(true);
  seSelectPool.forEach(a => {
    try {
      if (a && !a.paused) a.pause();
    } catch (e) {}
  });
  if (audioCtx && audioCtx.state === 'running') {
    try { audioCtx.suspend().catch(() => {}); } catch (e) {}
  }
}

function handleAppAudioShow() {
  if (bgmResumeTimer) {
    clearTimeout(bgmResumeTimer);
    bgmResumeTimer = 0;
  }
  bgmResumeTimer = setTimeout(() => {
    bgmResumeTimer = 0;
    if (document.hidden) return;
    if (audioCtx && (audioCtx.state === 'suspended' || audioCtx.state === 'interrupted')) {
      try { audioCtx.resume().catch(() => {}); } catch (e) {}
    }
    if (bgmUnlocked && typeof state !== 'undefined' && state && state.bgmOn) {
      startBgmLoop();
    }
  }, BGM_RESUME_DELAY_MS);
}

function syncBgmPlayback(opts) {
  if (typeof state === 'undefined' || !state || !state.bgmOn) {
    stopBgmLoop(false);
    return;
  }
  if (document.hidden) {
    handleAppAudioHide();
    return;
  }
  if (bgmUnlocked) {
    startBgmLoop(opts);
  }
}

function playAwakeningFanfare() {
  if (!state || !state.soundOn) return;
  const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
  notes.forEach((f, idx) => {
    setTimeout(() => playTone(f, idx === notes.length - 1 ? 0.28 : 0.11), idx * 75);
  });
}

// --- 3. 好感度（生徒ごと 0〜100） ---
function ensurePlayerAffection(p, defaultVal) {
  if (!p || typeof p !== 'object') return false;
  const fallback = typeof defaultVal === 'number' ? defaultVal : DEFAULT_PLAYER_AFFECTION;
  if (typeof p.affection !== 'number' || isNaN(p.affection)) {
    p.affection = fallback;
    return true;
  }
  const clamped = Math.max(0, Math.min(100, Math.round(p.affection)));
  if (clamped !== p.affection) {
    p.affection = clamped;
    return true;
  }
  return false;
}

function getPlayerAffection(p) {
  if (!p || typeof p.affection !== 'number' || isNaN(p.affection)) return 0;
  return Math.max(0, Math.min(100, Math.round(p.affection)));
}

function addPlayerAffection(p, delta) {
  ensurePlayerAffection(p);
  const before = getPlayerAffection(p);
  const after = Math.max(0, Math.min(100, Math.round(before + delta)));
  p.affection = after;
  return { before, after, gain: after - before };
}

// 好感度の試合能力ボーナス（影響幅は小さく固定：好感度0〜100で +0.0〜+3.0）
function getAffectionStatBonus(p) {
  if (!p || typeof p.affection !== 'number' || (typeof p.id === 'number' && p.id < 0)) return 0;
  return Math.round((getPlayerAffection(p) / 100) * 3.0 * 100) / 100;
}

// --- 4. 特殊能力（○→◎→金特級の3段階） & 覚醒 ---
const SPECIAL_ABILITY_DEFS = {
  // 野手系
  avg_hitter: {
    id: 'avg_hitter',
    role: 'fielder',
    tiers: {
      1: { name: 'アベレージヒッター', desc: 'ヒット率+3%', hitBonus: 3.0 },
      2: { name: 'アベレージヒッター◎', desc: 'ヒット率+6%', hitBonus: 6.0 },
      3: { name: '★安打製造機', desc: 'ヒット率+10%（金特）', hitBonus: 10.0 }
    }
  },
  pow_hitter: {
    id: 'pow_hitter',
    role: 'fielder',
    tiers: {
      1: { name: 'パワーヒッター', desc: '長打率・本塁打割合+5%', xbhBonus: 5.0, hrShareBonus: 5.0 },
      2: { name: 'パワーヒッター◎', desc: '長打率・本塁打割合+9%', xbhBonus: 9.0, hrShareBonus: 9.0 },
      3: { name: '★アーチスト', desc: '長打率・本塁打割合+14%（金特）', xbhBonus: 14.0, hrShareBonus: 14.0 }
    }
  },
  eye: {
    id: 'eye',
    role: 'fielder',
    tiers: {
      1: { name: '選球眼', desc: '四球率+3%', walkBonus: 3.0 },
      2: { name: '選球眼◎', desc: '四球率+5.5%', walkBonus: 5.5 },
      3: { name: '★慧眼', desc: '四球率+8.5%（金特）', walkBonus: 8.5 }
    }
  },
  chance: {
    id: 'chance',
    role: 'fielder',
    tiers: {
      1: { name: 'チャンス○', desc: '得点圏でヒット率+4%', rispHitBonus: 4.0 },
      2: { name: 'チャンス◎', desc: '得点圏でヒット率+7.5%', rispHitBonus: 7.5 },
      3: { name: '★勝負師', desc: '得点圏でヒット率+12%（金特）', rispHitBonus: 12.0 }
    }
  },
  def_master: {
    id: 'def_master',
    role: 'fielder',
    tiers: {
      1: { name: '守備職人', desc: '守備値+6', defBonus: 6 },
      2: { name: '守備職人◎', desc: '守備値+11', defBonus: 11 },
      3: { name: '★魔術師', desc: '守備値+17（金特）', defBonus: 17 }
    }
  },
  // 投手系
  dr_k: {
    id: 'dr_k',
    role: 'pitcher',
    tiers: {
      1: { name: '奪三振', desc: '三振率+4%', kBonus: 4.0 },
      2: { name: '奪三振◎', desc: '三振率+7.5%', kBonus: 7.5 },
      3: { name: '★ドクターK', desc: '三振率+12%（金特）', kBonus: 12.0 }
    }
  },
  control: {
    id: 'control',
    role: 'pitcher',
    tiers: {
      1: { name: 'コントロール○', desc: '四球率-2%・被ヒット率-2.5%', walkBonus: -2.0, hitBonus: -2.5 },
      2: { name: 'コントロール◎', desc: '四球率-3.5%・被ヒット率-4.5%', walkBonus: -3.5, hitBonus: -4.5 },
      3: { name: '★精密機械', desc: '四球率-5.5%・被ヒット率-7%（金特）', walkBonus: -5.5, hitBonus: -7.0 }
    }
  },
  breaking: {
    id: 'breaking',
    role: 'pitcher',
    tiers: {
      1: { name: '変化球○', desc: '奪三振力+6', kPowerBonus: 6.0 },
      2: { name: '変化球◎', desc: '奪三振力+11', kPowerBonus: 11.0 },
      3: { name: '★変幻自在', desc: '奪三振力+17（金特）', kPowerBonus: 17.0 }
    }
  },
  // 投打共通
  clutch: {
    id: 'clutch',
    role: 'both',
    tiers: {
      1: { name: '勝負強さ', desc: '勝負所で投打補正+', clutchHit: 3.0, clutchXbh: 3.0, clutchK: 3.0, clutchPitHit: -2.5 },
      2: { name: '勝負強さ◎', desc: '勝負所で投打補正++', clutchHit: 5.5, clutchXbh: 5.5, clutchK: 5.5, clutchPitHit: -4.5 },
      3: { name: '★不屈の魂', desc: '勝負所で投打補正+++（金特）', clutchHit: 9.0, clutchXbh: 9.0, clutchK: 9.0, clutchPitHit: -7.5 }
    }
  }
};

const FIELDER_ABILITY_IDS = ['avg_hitter', 'pow_hitter', 'eye', 'chance', 'def_master', 'clutch'];
const PITCHER_ABILITY_IDS = ['dr_k', 'control', 'breaking', 'clutch'];

function ensurePlayerAbilities(p) {
  if (!p || typeof p !== 'object') return false;
  let changed = false;
  if (!p.abilities || typeof p.abilities !== 'object' || Array.isArray(p.abilities)) {
    p.abilities = {};
    changed = true;
  } else {
    Object.keys(p.abilities).forEach(k => {
      const def = SPECIAL_ABILITY_DEFS[k];
      const lv = Number(p.abilities[k]);
      if (!def || !lv || lv < 1 || (def.role !== 'both' && def.role !== p.role)) {
        delete p.abilities[k];
        changed = true;
      } else if (lv > 3) {
        p.abilities[k] = 3;
        changed = true;
      } else {
        p.abilities[k] = Math.floor(lv);
      }
    });
  }
  return changed;
}

function getPlayerAbilityList(p) {
  if (!p || !p.abilities || typeof p.abilities !== 'object') return [];
  const order = p.role === 'pitcher' ? PITCHER_ABILITY_IDS : FIELDER_ABILITY_IDS;
  const out = [];
  order.forEach(id => {
    const lv = p.abilities[id];
    const def = SPECIAL_ABILITY_DEFS[id];
    if (def && lv >= 1 && lv <= 3) {
      const tInfo = def.tiers[lv];
      out.push({ id, tier: lv, name: tInfo.name, desc: tInfo.desc, info: tInfo });
    }
  });
  return out;
}

function renderAbilityChipsHTML(p, isMini) {
  const list = getPlayerAbilityList(p);
  if (list.length === 0) return '';
  return `<div class="ability-chips">${list.map(ab =>
    `<span class="ability-chip tier-${ab.tier} ${isMini ? 'ability-chip-mini' : ''}" title="${escapeHtmlText(ab.desc)}">${escapeHtmlText(ab.name)}</span>`
  ).join('')}</div>`;
}

function getDefenseAbilityBonus(p) {
  if (!p || !p.abilities || p.role !== 'fielder') return 0;
  const lv = p.abilities.def_master || 0;
  if (lv >= 1 && lv <= 3) {
    return SPECIAL_ABILITY_DEFS.def_master.tiers[lv].defBonus || 0;
  }
  return 0;
}

function computeSpecialAbilityModifiers(batter, pitcher, m, isDenrei) {
  const bonus = {
    walkBonus: 0,
    kBonus: 0,
    kPowerBonus: 0,
    hitBonus: 0,
    xbhBonus: 0,
    hrShareBonus: 0
  };
  const inScoringPos = Boolean(m && m.bases && (m.bases[1] || m.bases[2]));
  const lateClose = Boolean(m && m.inning >= 6 && Math.abs((m.myTotal || 0) - (m.oppTotal || 0)) <= 2);
  const isClutch = Boolean(isDenrei || inScoringPos || lateClose);

  if (batter && batter.abilities && typeof batter.abilities === 'object') {
    FIELDER_ABILITY_IDS.forEach(id => {
      const lv = batter.abilities[id];
      if (!lv || !SPECIAL_ABILITY_DEFS[id]) return;
      const t = SPECIAL_ABILITY_DEFS[id].tiers[lv];
      if (!t) return;
      if (t.hitBonus) bonus.hitBonus += t.hitBonus;
      if (t.xbhBonus) bonus.xbhBonus += t.xbhBonus;
      if (t.hrShareBonus) bonus.hrShareBonus += t.hrShareBonus;
      if (t.walkBonus) bonus.walkBonus += t.walkBonus;
      if (inScoringPos && t.rispHitBonus) bonus.hitBonus += t.rispHitBonus;
      if (isClutch && id === 'clutch') {
        bonus.hitBonus += (t.clutchHit || 0);
        bonus.xbhBonus += (t.clutchXbh || 0);
      }
    });
  }

  if (pitcher && pitcher.abilities && typeof pitcher.abilities === 'object') {
    PITCHER_ABILITY_IDS.forEach(id => {
      const lv = pitcher.abilities[id];
      if (!lv || !SPECIAL_ABILITY_DEFS[id]) return;
      const t = SPECIAL_ABILITY_DEFS[id].tiers[lv];
      if (!t) return;
      if (t.kBonus) bonus.kBonus += t.kBonus;
      if (t.kPowerBonus) bonus.kPowerBonus += t.kPowerBonus;
      if (t.walkBonus) bonus.walkBonus += t.walkBonus;
      if (t.hitBonus) bonus.hitBonus += t.hitBonus;
      if (isClutch && id === 'clutch') {
        bonus.kBonus += (t.clutchK || 0);
        bonus.hitBonus += (t.clutchPitHit || 0);
      }
    });
  }
  return bonus;
}

function grantOrUpgradeAbility(p, opts) {
  if (!p) return null;
  ensurePlayerAbilities(p);
  const options = opts || {};
  const allowTier3 = Boolean(options.allowTier3);
  const preferUpgrade = Boolean(options.preferUpgrade);
  const directTier2 = Boolean(options.directTier2);
  const maxTier = allowTier3 ? 3 : 2;
  const poolIds = p.role === 'pitcher' ? PITCHER_ABILITY_IDS : FIELDER_ABILITY_IDS;

  const upgradeable = poolIds.filter(id => {
    const cur = p.abilities[id] || 0;
    return cur >= 1 && cur < maxTier;
  });
  const unowned = poolIds.filter(id => !(p.abilities[id] >= 1));

  let chosenId = null;
  const prefList = Array.isArray(options.preferredIds)
    ? options.preferredIds.filter(id => poolIds.includes(id) && (p.abilities[id] || 0) < maxTier)
    : [];

  if (prefList.length > 0) {
    chosenId = prefList[Math.floor(Math.random() * prefList.length)];
  } else if (preferUpgrade && upgradeable.length > 0 && (unowned.length === 0 || Math.random() < 0.72)) {
    chosenId = upgradeable[Math.floor(Math.random() * upgradeable.length)];
  } else if (unowned.length > 0 && (upgradeable.length === 0 || Math.random() < 0.65)) {
    chosenId = unowned[Math.floor(Math.random() * unowned.length)];
  } else if (upgradeable.length > 0) {
    chosenId = upgradeable[Math.floor(Math.random() * upgradeable.length)];
  }
  if (!chosenId) return null;

  const oldTier = p.abilities[chosenId] || 0;
  let newTier = oldTier + 1;
  if (oldTier === 0 && directTier2) newTier = 2;
  newTier = Math.min(maxTier, newTier);
  if (newTier <= oldTier) return null;

  p.abilities[chosenId] = newTier;
  const def = SPECIAL_ABILITY_DEFS[chosenId];
  const newName = def.tiers[newTier].name;
  const oldName = oldTier > 0 ? def.tiers[oldTier].name : null;
  const label = oldTier > 0 ? `${oldName} → ${newName}` : `${newName} 習得！`;
  return {
    playerId: p.id,
    playerName: p.name,
    abilityId: chosenId,
    oldTier,
    newTier,
    oldName,
    newName,
    isUpgrade: oldTier > 0,
    label
  };
}

function triggerPlayerAwakening(p, sourceLabel, statTotalsById, learnedById) {
  if (!p) return null;
  const keys = p.role === 'pitcher'
    ? [['velocity', '球速'], ['control', '制球'], ['stamina', 'スタミナ'], ['breakingVal', '変化球']]
    : [['meet', 'ミート'], ['power', 'パワー'], ['speed', '走力'], ['defense', '守備']];
  const statUps = [];
  keys.forEach(([key, label]) => {
    const delta = 5 + Math.floor(Math.random() * 6); // +5〜+10
    const res = addStatFloat(p, key, delta);
    const actualGain = Math.round((res.after - res.before) * 10) / 10;
    statUps.push({
      key,
      label,
      delta,
      actualGain,
      before: Math.floor(res.before),
      after: Math.floor(res.after),
      learned: res.learned || []
    });
    if (statTotalsById) {
      if (!statTotalsById[p.id]) statTotalsById[p.id] = {};
      statTotalsById[p.id][label] = Math.round(((statTotalsById[p.id][label] || 0) + delta) * 10) / 10;
    }
    if (learnedById && Array.isArray(res.learned) && res.learned.length > 0) {
      if (!learnedById[p.id]) learnedById[p.id] = [];
      learnedById[p.id].push(...res.learned);
    }
  });
  const summaryParts = statUps.map(s =>
    `${s.label}+${s.delta}${s.learned.length ? `(新:${s.learned.join(',')})` : ''}`
  );
  return {
    playerId: p.id,
    name: p.name,
    grade: p.grade,
    pos: p.pos,
    role: p.role,
    face: (typeof FaceSystem !== 'undefined' && FaceSystem.ensureFace)
      ? cloneFaceObj(FaceSystem.ensureFace(p))
      : cloneFaceObj(p.face),
    hair: p.hair,
    hairColor: p.hairColor,
    skin: p.skin,
    sourceLabel: sourceLabel || '特別練習',
    statUps,
    summaryText: summaryParts.join(' / ')
  };
}

function renderAwakeningOverlay() {
  const ov = document.getElementById('awakening-overlay');
  if (!ov) return;
  if (!Array.isArray(state.pendingAwakenings) || state.pendingAwakenings.length === 0) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  const awk = state.pendingAwakenings[0];
  const livePlayer = state.players.find(x => x.id === awk.playerId) || awk;
  const previewObj = { ...livePlayer, id: -(Math.abs(awk.playerId || 1) + 980000) };
  const rowsHtml = (awk.statUps || []).map(s => {
    const learnTag = (s.learned && s.learned.length > 0) ? ` <span style="font-size: var(--text-caption); color:#7dd3fc;">(新球種:${s.learned.join('・')})</span>` : '';
    return `
      <div class="awaken-stat-row">
        <span style="color:#e2e8f0;">${s.label}${learnTag}</span>
        <span>
          <span style="color:#94a3b8;">${s.before}</span>
          <span style="color:#fde047; margin: 0 var(--space-1);">→</span>
          <span style="color:#ffffff; font-size:15px;">${s.after}</span>
          <span style="color:#4ade80; margin-left: var(--space-2);">(+${s.delta})</span>
        </span>
      </div>
    `;
  }).join('');
  ov.innerHTML = `
    <div class="awakening-card">
      <div class="awaken-sparkle-badge">✨ AWAKENING ・ ${escapeHtmlText(awk.sourceLabel)} ✨</div>
      <div class="awaken-headline">選 手 覚 醒 ！！</div>
      <div class="awaken-avatar-ring">
        <div class="awaken-avatar-inner">${renderAvatarSVG(previewObj, 86)}</div>
      </div>
      <div style="font-size:17px; font-weight:900; color:#ffffff; margin-bottom: var(--space-1);">${escapeHtmlText(awk.name)}</div>
      <div style="font-size: var(--text-caption); color:#fbcfe8; font-weight:800; margin-bottom: var(--space-2);">${awk.grade}年 / ${POS_FULL_NAME[awk.pos] || awk.pos} — 眠っていた才能が一気に開花した！</div>
      <div class="awaken-stats-box">${rowsHtml}</div>
      <button type="button" class="btn-3d-gold" id="btn-awakening-ok" style="width:100%; padding: var(--space-3); font-size:15px;">最高だ！！（OK）</button>
    </div>
  `;
  playAwakeningFanfare();
  const okBtn = document.getElementById('btn-awakening-ok');
  if (okBtn) {
    okBtn.addEventListener('click', () => runAfterTap(() => {
      state.pendingAwakenings.shift();
      saveState();
      renderAll();
    }));
  }
}

// --- 5. 合宿（8月・1月）・季節イベント（12月クリスマス・2月バレンタイン） ---
const SEASONAL_EVENTS_BY_WEEK = {
  19: {
    id: 'summer_camp',
    type: 'camp',
    weekInYear: 19,
    name: '夏合宿',
    icon: '⛺',
    scheduleNotice: '⛺ 今週は【夏合宿】を実施します！（OKで合宿結果を確認）',
    speech: '「暑い夏を全員で乗り越えました！一回りたくましくなった気がします！」'
  },
  35: {
    id: 'christmas',
    type: 'seasonal',
    weekInYear: 35,
    name: 'クリスマス',
    icon: '🎄',
    scheduleNotice: '🎄 今週は季節イベント【クリスマス】です！（OKでイベント結果へ）',
    speech: '「メリークリスマス監督！みんなとの絆がもっと深まりました！」'
  },
  38: {
    id: 'winter_camp',
    type: 'camp',
    weekInYear: 38,
    name: '冬合宿',
    icon: '🔥',
    scheduleNotice: '🔥 今週は【冬合宿】を実施します！（OKで合宿結果を確認）',
    speech: '「厳しい冬の走り込みと振り込みを全員で完走しました！」'
  },
  41: {
    id: 'valentine',
    type: 'seasonal',
    weekInYear: 41,
    name: 'バレンタイン',
    icon: '🍫',
    scheduleNotice: '🍫 今週は季節イベント【バレンタイン】です！（OKでイベント結果へ）',
    speech: '「監督、いつも指導ありがとうございます！春に向けてもっと頑張ります！」'
  }
};

const SEASONAL_EVENT_WEEKS = [19, 35, 38, 41];

function getSeasonalEventDefForWeek(weekInYear) {
  return SEASONAL_EVENTS_BY_WEEK[weekInYear] || null;
}

function pickWeightedUniquePlayers(players, count) {
  const pool = [...players];
  const picked = [];
  while (picked.length < count && pool.length > 0) {
    let totalW = 0;
    const weights = pool.map(p => {
      const w = 1 + (getPlayerAffection(p) / 35);
      totalW += w;
      return w;
    });
    let r = Math.random() * totalW;
    let chosenIdx = 0;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picked.push(pool.splice(chosenIdx, 1)[0]);
  }
  return picked;
}

function runSeasonalEventForWeek(weekIndex, opts) {
  const options = opts || {};
  const silent = Boolean(options.silent);
  const statTotalsById = options.statTotalsById || null;
  const learnedById = options.learnedById || null;
  const weekInYear = weekIndex % 48;
  const evDef = getSeasonalEventDefForWeek(weekInYear);
  if (!evDef) return null;
  if (state.lastSeasonalEventWeek === weekIndex) return null;
  state.lastSeasonalEventWeek = weekIndex;

  const facBonus = (getFacilityLevel(state.schoolRank) - 1) * 0.12;
  const playerOutcomes = [];
  const abilityGains = [];
  const awakenings = [];

  if (evDef.type === 'camp') {
    // 合宿：全選手の能力が上昇 ＋ 特殊能力獲得チャンス ＋ 低確率で覚醒チャンス
    state.players.forEach(p => {
      const condMult = getConditionMult(p);
      const changes = [];
      const keys = p.role === 'pitcher'
        ? [['velocity', '球速'], ['control', '制球'], ['stamina', 'スタミナ'], ['breakingVal', '変化球']]
        : [['meet', 'ミート'], ['power', 'パワー'], ['speed', '走力'], ['defense', '守備']];
      keys.forEach(([key, label]) => {
        const d = Math.round((0.8 + Math.random() * 0.9 + facBonus) * condMult * 10) / 10;
        const res = addStatFloat(p, key, d);
        const lTxt = res.learned.length ? `(新:${res.learned.join(',')})` : '';
        changes.push(`${label}+${d.toFixed(1)}${lTxt}`);
        if (statTotalsById) {
          if (!statTotalsById[p.id]) statTotalsById[p.id] = {};
          statTotalsById[p.id][label] = Math.round(((statTotalsById[p.id][label] || 0) + d) * 10) / 10;
        }
        if (learnedById && res.learned.length) {
          if (!learnedById[p.id]) learnedById[p.id] = [];
          learnedById[p.id].push(...res.learned);
        }
      });
      playerOutcomes.push({
        playerId: p.id,
        name: p.name,
        pos: p.pos,
        grade: p.grade,
        affection: getPlayerAffection(p),
        changes
      });
    });

    // 特殊能力獲得チャンス（2〜3名）
    const abCount = Math.min(state.players.length, 2 + (Math.random() < 0.55 ? 1 : 0));
    const shuffledForAb = [...state.players].sort(() => Math.random() - 0.5);
    for (let i = 0; i < shuffledForAb.length && abilityGains.length < abCount; i++) {
      const p = shuffledForAb[i];
      const allowGold = Math.random() < 0.12;
      const abRes = grantOrUpgradeAbility(p, { allowTier3: allowGold, preferUpgrade: Math.random() < 0.45 });
      if (abRes) abilityGains.push(abRes);
    }

    // 覚醒チャンス（低確率：個人あたり約2.2%、1合宿最大2名）
    const shuffledForAwk = [...state.players].sort(() => Math.random() - 0.5);
    shuffledForAwk.forEach(p => {
      if (awakenings.length >= 2) return;
      if (Math.random() < 0.022) {
        const awk = triggerPlayerAwakening(p, evDef.name, statTotalsById, learnedById);
        if (awk) awakenings.push(awk);
      }
    });
  } else {
    // 季節イベント（クリスマス・バレンタイン）：ランダムな選手が能力上昇＆上位特殊能力チャンス（好感度が高いほど効果UP）
    const pickCnt = Math.min(state.players.length, 3);
    const targets = pickWeightedUniquePlayers(state.players, pickCnt);
    targets.forEach(p => {
      const affBefore = getPlayerAffection(p);
      const affFactor = 1 + (affBefore / 100) * 1.15; // 好感度0で1.0倍、100で2.15倍
      const affUp = addPlayerAffection(p, 6);
      const keys = p.role === 'pitcher'
        ? [['velocity', '球速'], ['control', '制球'], ['stamina', 'スタミナ'], ['breakingVal', '変化球']]
        : [['meet', 'ミート'], ['power', 'パワー'], ['speed', '走力'], ['defense', '守備']];
      const pickedStats = [...keys].sort(() => Math.random() - 0.5).slice(0, affBefore >= 60 ? 3 : 2);
      const changes = [];
      pickedStats.forEach(([key, label]) => {
        const d = Math.round((1.1 + Math.random() * 0.8) * affFactor * 10) / 10;
        const res = addStatFloat(p, key, d);
        const lTxt = res.learned.length ? `(新:${res.learned.join(',')})` : '';
        changes.push(`${label}+${d.toFixed(1)}${lTxt}`);
        if (statTotalsById) {
          if (!statTotalsById[p.id]) statTotalsById[p.id] = {};
          statTotalsById[p.id][label] = Math.round(((statTotalsById[p.id][label] || 0) + d) * 10) / 10;
        }
        if (learnedById && res.learned.length) {
          if (!learnedById[p.id]) learnedById[p.id] = [];
          learnedById[p.id].push(...res.learned);
        }
      });
      if (affUp.gain > 0) changes.push(`好感度+${affUp.gain}`);

      // 上位特殊能力チャンス（好感度が高いほど高確率＆金特級チャンス解放）
      const specialChance = 0.35 + (affBefore / 100) * 0.50;
      if (Math.random() < specialChance) {
        const abRes = grantOrUpgradeAbility(p, {
          allowTier3: affBefore >= 45 || Math.random() < 0.35,
          preferUpgrade: true,
          directTier2: affBefore >= 70 && Math.random() < 0.5
        });
        if (abRes) abilityGains.push(abRes);
      }

      playerOutcomes.push({
        playerId: p.id,
        name: p.name,
        pos: p.pos,
        grade: p.grade,
        affection: affBefore,
        afterAffection: p.affection,
        changes
      });
    });
  }

  // ログ・スキップ記録用の簡潔なサマリー作成
  const abSummary = abilityGains.length > 0
    ? ` / 特能：${abilityGains.map(a => `${a.playerName}(${a.newName})`).join('・')}`
    : '';
  const awkSummary = awakenings.length > 0
    ? ` / ✨覚醒：${awakenings.map(a => a.name).join('・')}！`
    : '';
  const baseSummary = evDef.type === 'camp'
    ? `${evDef.icon}【${evDef.name}】部員${playerOutcomes.length}名が強化練習で能力UP${abSummary}${awkSummary}`
    : `${evDef.icon}【${evDef.name}】${playerOutcomes.map(o => `${o.name}(${o.changes[0] || '能力UP'})`).join('・')}${abSummary}`;

  addLog(baseSummary, (awakenings.length > 0 || abilityGains.length > 0) ? 'good' : 'event');

  const report = {
    id: evDef.id,
    type: evDef.type,
    name: evDef.name,
    icon: evDef.icon,
    weekLabel: getCalendarLabel(weekIndex),
    speech: evDef.speech,
    playerOutcomes,
    abilityGains,
    awakenings,
    summaryLine: baseSummary
  };

  if (!silent) {
    if (!Array.isArray(state.pendingAwakenings)) state.pendingAwakenings = [];
    awakenings.forEach(a => state.pendingAwakenings.push(a));
    state.pendingSeasonalEvent = report;
  }
  return report;
}

function renderSeasonalEventOverlay() {
  const ov = document.getElementById('seasonal-event-overlay');
  if (!ov) return;
  // 覚醒演出がある場合は先に覚醒カットインを見せる
  if ((Array.isArray(state.pendingAwakenings) && state.pendingAwakenings.length > 0) || !state.pendingSeasonalEvent) {
    ov.classList.add('hidden');
    return;
  }
  const rep = state.pendingSeasonalEvent;
  ov.classList.remove('hidden');

  const awkSec = (Array.isArray(rep.awakenings) && rep.awakenings.length > 0)
    ? `
      <div class="report-sec" style="background:#fffdf0; border-color:#f59e0b;">
        <div class="report-sec-title" style="border-left-color:#f59e0b; color:#92400e;">✨ 覚醒した選手</div>
        ${rep.awakenings.map(a => `
          <div class="growth-row">
            <span style="font-weight:900; color:#92400e;">${escapeHtmlText(a.name)}</span>
            <span class="growth-badge" style="background:#fef3c7; color:#92400e;">${escapeHtmlText(a.summaryText)}</span>
          </div>
        `).join('')}
      </div>
    `
    : '';

  const abSec = (Array.isArray(rep.abilityGains) && rep.abilityGains.length > 0)
    ? `
      <div class="report-sec" style="background:#eff6ff; border-color:#93c5fd;">
        <div class="report-sec-title" style="border-left-color:#2563eb;">🌟 特殊能力の習得・強化</div>
        ${rep.abilityGains.map(ab => `
          <div class="growth-row">
            <span style="font-weight:900; color:var(--navy);">${escapeHtmlText(ab.playerName)}</span>
            <span class="ability-chip tier-${ab.newTier}">${escapeHtmlText(ab.label)}</span>
          </div>
        `).join('')}
      </div>
    `
    : '';

  const outcomesHtml = (rep.playerOutcomes || []).map(o => {
    const affBadge = rep.type === 'seasonal'
      ? `<span class="aff-mini-pill" style="margin-left: var(--space-1);">♥${o.affection}</span>`
      : '';
    return `
      <div class="growth-row" style="gap: var(--space-2); align-items:flex-start;">
        <span style="font-weight:800; color:var(--navy); white-space:nowrap;">${escapeHtmlText(o.name)}${affBadge}</span>
        <span class="growth-badge" style="text-align:right; white-space:normal;">${o.changes.join(' / ')}</span>
      </div>
    `;
  }).join('');

  ov.innerHTML = `
    <div class="week-report-card seasonal-report-card">
      <div class="seasonal-banner ${rep.id}" style="flex-shrink:0;">
        <div class="week-banner-sub">${escapeHtmlText(getMySchoolName(state))} ・ ${rep.weekLabel}</div>
        <div class="week-banner-main">${rep.icon} ${rep.name} 結果</div>
      </div>
      <div class="seasonal-scroll-body" id="seasonal-event-scroll">
        <div style="background:#f8fafd; border-left:3.5px solid var(--crimson); border-radius: var(--radius-sm); padding: var(--space-2) var(--space-3); font-size:12px; font-weight:700; color:var(--text); margin-bottom: var(--space-2);">
          ${rep.speech}
        </div>
        ${awkSec}
        ${abSec}
        <div class="report-sec" style="margin-bottom:0;">
          <div class="report-sec-title">${rep.type === 'camp' ? `参加メンバーの能力上昇（${(rep.playerOutcomes || []).length}名）` : 'イベント対象選手の成長（好感度で効果UP）'}</div>
          <div class="camp-outcomes-scroll">${outcomesHtml}</div>
        </div>
      </div>
      <button type="button" class="btn-3d-primary" id="btn-seasonal-event-ok" style="flex-shrink:0;">確認して週末へ進む</button>
    </div>
  `;
  const okBtn = document.getElementById('btn-seasonal-event-ok');
  if (okBtn) {
    okBtn.addEventListener('click', () => runAfterTap(() => {
      state.pendingSeasonalEvent = null;
      playSelectSE();
      saveState();
      renderAll();
    }));
  }
}

// --- 6. 年間成績・受賞トラッキング & 特殊試合での活躍による特能/覚醒 ---
const YEARLY_TOURNAMENT_ORDER = [
  { id: 'invite',      name: '春の招待試合',   isNational: false },
  { id: 'spring_pref', name: '春季県大会',     isNational: false },
  { id: 'summer_pref', name: '夏季県大会',     isNational: false },
  { id: 'koshien',     name: '夏の全国大会',   isNational: true,  req: 'summer_pref' },
  { id: 'autumn_pref', name: '秋季県大会',     isNational: false },
  { id: 'senbatsu',    name: '春の全国大会',   isNational: true,  req: 'autumn_pref' }
];

function createEmptyYearHistoryEntry(yearNum, st) {
  return {
    year: yearNum,
    schoolName: getMySchoolName(st),
    teamStats: { games: 0, wins: 0, losses: 0, draws: 0, officialWins: 0, officialLosses: 0 },
    tournaments: {},
    playerRecords: {}
  };
}

function ensureYearHistoryEntry(st, yearNum) {
  const s = st || state;
  const y = yearNum || (Math.floor(((s && s.weekIndex) || 0) / 48) + 1);
  if (!s.yearlyHistory || typeof s.yearlyHistory !== 'object' || Array.isArray(s.yearlyHistory)) {
    s.yearlyHistory = {};
  }
  if (!s.yearlyHistory[y] || typeof s.yearlyHistory[y] !== 'object') {
    s.yearlyHistory[y] = createEmptyYearHistoryEntry(y, s);
  }
  const entry = s.yearlyHistory[y];
  if (!entry.teamStats) entry.teamStats = { games: 0, wins: 0, losses: 0, draws: 0, officialWins: 0, officialLosses: 0 };
  if (!entry.tournaments) entry.tournaments = {};
  if (!entry.playerRecords) entry.playerRecords = {};
  entry.schoolName = getMySchoolName(s);
  return entry;
}

function syncPlayersSnapshotToYearHistory(st, yearNum) {
  const s = st || state;
  if (!s || !Array.isArray(s.players)) return;
  const y = yearNum || (Math.floor((s.weekIndex || 0) / 48) + 1);
  const yEntry = ensureYearHistoryEntry(s, y);
  s.players.forEach(p => {
    if (!yEntry.playerRecords[p.id]) {
      yEntry.playerRecords[p.id] = {
        id: p.id,
        name: p.name,
        grade: p.grade,
        pos: p.pos,
        role: p.role,
        overall: getPlayerOverall(p),
        batting: { games: 0, pa: 0, ab: 0, hits: 0, doubles: 0, triples: 0, hr: 0, bb: 0, so: 0, rbi: 0 },
        pitching: { games: 0, wins: 0, losses: 0, outs: 0, runs: 0, hits: 0, hr: 0, bb: 0, so: 0 }
      };
    } else {
      const rec = yEntry.playerRecords[p.id];
      rec.name = p.name;
      rec.grade = p.grade;
      rec.pos = p.pos;
      rec.role = p.role;
      rec.overall = getPlayerOverall(p);
    }
  });
}

function ensureMatchBoxScore(m) {
  if (!m) return null;
  if (!m.boxScore || typeof m.boxScore !== 'object') {
    m.boxScore = { batters: {}, pitchers: {} };
  }
  return m.boxScore;
}

function recordMatchPlateAppearanceStats(m, batter, pitcher, isMyAttack, pa, runsScored, outsAdded) {
  const box = ensureMatchBoxScore(m);
  if (!box || !pa) return;
  const runs = Number(runsScored) || 0;
  const recordedOuts = typeof outsAdded === 'number' ? outsAdded : (pa.isOut ? 1 : 0);
  if (isMyAttack && batter && batter.id > 0) {
    if (!box.batters[batter.id]) {
      box.batters[batter.id] = { pa: 0, ab: 0, hits: 0, doubles: 0, triples: 0, hr: 0, bb: 0, so: 0, rbi: 0 };
    }
    const b = box.batters[batter.id];
    b.pa += 1;
    if (pa.type === 'BB') {
      b.bb += 1;
    } else {
      b.ab += 1;
      if (pa.isHit) {
        b.hits += 1;
        if (pa.type === '2B') b.doubles += 1;
        if (pa.type === '3B') b.triples += 1;
        if (pa.type === 'HR') b.hr += 1;
      }
      if (pa.type === 'K') b.so += 1;
    }
    b.rbi += runs;
  } else if (!isMyAttack && pitcher && pitcher.id > 0) {
    if (!box.pitchers[pitcher.id]) {
      box.pitchers[pitcher.id] = { outs: 0, runs: 0, hits: 0, hr: 0, bb: 0, so: 0 };
    }
    const pt = box.pitchers[pitcher.id];
    if (recordedOuts > 0) pt.outs += recordedOuts;
    if (pa.type === 'K') pt.so += 1;
    if (pa.type === 'BB') pt.bb += 1;
    if (pa.isHit) {
      pt.hits += 1;
      if (pa.type === 'HR') pt.hr += 1;
    }
    pt.runs += runs;
  }
}

function formatTournamentFinalStageLabel(eventId, roundNum, won) {
  const isNat = isNationalTournamentId(eventId);
  if (won) return isNat ? '👑 全国制覇（優勝）' : '🏆 優勝';
  if (isNat) {
    const mapNat = {
      1: '1回戦敗退',
      2: '2回戦敗退',
      3: '3回戦敗退',
      4: 'ベスト8（準々決勝）',
      5: 'ベスト4（準決勝）',
      6: '準優勝'
    };
    return mapNat[roundNum] || `${roundNum}回戦敗退`;
  }
  const mapPref = {
    1: '1回戦敗退',
    2: '2回戦敗退',
    3: '3回戦敗退',
    4: 'ベスト4（準決勝）',
    5: '準優勝'
  };
  return mapPref[roundNum] || `${roundNum}回戦敗退`;
}

function recordFinishedMatchToYearlyHistory(m, win, draw) {
  if (!m) return;
  const curYear = Math.floor((state.weekIndex || 0) / 48) + 1;
  syncPlayersSnapshotToYearHistory(state, curYear);
  const yEntry = ensureYearHistoryEntry(state, curYear);

  yEntry.teamStats.games += 1;
  if (win) yEntry.teamStats.wins += 1;
  else if (draw) yEntry.teamStats.draws += 1;
  else yEntry.teamStats.losses += 1;

  const isOfficial = isBracketTournamentId(m.eventId);
  if (isOfficial) {
    if (win) yEntry.teamStats.officialWins += 1;
    else if (!draw) yEntry.teamStats.officialLosses += 1;
  }

  // 大会・招待試合の勝ち上がり記録
  if (m.eventId === 'invite') {
    const resWord = win ? '勝利' : (draw ? '引分' : '敗戦');
    yEntry.tournaments.invite = {
      status: win ? 'won' : (draw ? 'draw' : 'lost'),
      stageRank: win ? 3 : (draw ? 2 : 1),
      label: `${resWord}（${m.myTotal}-${m.oppTotal} vs ${getOppSchoolName(m)}）`
    };
  } else if (isOfficial) {
    const tState = getBracketTournamentState(m.eventId, state, curYear);
    const totalRounds = tState ? tState.rounds.length : (isNationalTournamentId(m.eventId) ? 6 : 5);
    const roundPlayed = m.tournamentRound || 1;
    if (win && roundPlayed >= totalRounds) {
      yEntry.tournaments[m.eventId] = {
        status: 'won',
        round: roundPlayed,
        stageRank: totalRounds + 1,
        label: formatTournamentFinalStageLabel(m.eventId, roundPlayed, true),
        lastScore: `${m.myTotal}-${m.oppTotal}`
      };
    } else if (win) {
      const nextLbl = getTournamentRoundLabel(m.eventId, roundPlayed + 1);
      yEntry.tournaments[m.eventId] = {
        status: 'active',
        round: roundPlayed,
        stageRank: roundPlayed,
        label: `${nextLbl}進出`,
        lastScore: `${m.myTotal}-${m.oppTotal}`
      };
    } else {
      yEntry.tournaments[m.eventId] = {
        status: 'eliminated',
        round: roundPlayed,
        stageRank: roundPlayed,
        label: formatTournamentFinalStageLabel(m.eventId, roundPlayed, false),
        lastScore: `${m.myTotal}-${m.oppTotal}`
      };
      if (m.eventId === 'summer_pref') {
        yEntry.tournaments.koshien = { status: 'dnq', stageRank: 0, label: '不出場（県大会敗退）' };
      } else if (m.eventId === 'autumn_pref') {
        yEntry.tournaments.senbatsu = { status: 'dnq', stageRank: 0, label: '不出場（秋県大会敗退）' };
      }
    }
  }

  // 出場選手の個人成績合算
  const box = ensureMatchBoxScore(m);
  const lineupSet = new Set(Array.isArray(state.lineup) ? state.lineup : []);
  lineupSet.forEach(pid => {
    const rec = yEntry.playerRecords[pid];
    if (rec) rec.batting.games += 1;
  });
  Object.keys(box.batters).forEach(pidStr => {
    const pid = Number(pidStr);
    const rec = yEntry.playerRecords[pid];
    const b = box.batters[pidStr];
    if (!rec || !b) return;
    if (!lineupSet.has(pid)) rec.batting.games += 1;
    rec.batting.pa += b.pa;
    rec.batting.ab += b.ab;
    rec.batting.hits += b.hits;
    rec.batting.doubles += b.doubles;
    rec.batting.triples += b.triples;
    rec.batting.hr += b.hr;
    rec.batting.bb += b.bb;
    rec.batting.so += b.so;
    rec.batting.rbi += b.rbi;
  });

  const starterPid = state.starterId;
  if (starterPid && yEntry.playerRecords[starterPid]) {
    const pRec = yEntry.playerRecords[starterPid];
    pRec.pitching.games += 1;
    if (win) pRec.pitching.wins += 1;
    else if (!draw) pRec.pitching.losses += 1;
  }
  Object.keys(box.pitchers).forEach(pidStr => {
    const pid = Number(pidStr);
    const rec = yEntry.playerRecords[pid];
    const pt = box.pitchers[pidStr];
    if (!rec || !pt) return;
    if (pid !== starterPid) rec.pitching.games += 1;
    rec.pitching.outs += pt.outs;
    rec.pitching.runs += pt.runs;
    rec.pitching.hits += pt.hits;
    rec.pitching.hr += pt.hr;
    rec.pitching.bb += pt.bb;
    rec.pitching.so += pt.so;
  });
}

// 特殊試合（招待試合・公式戦）での活躍による特殊能力獲得＆覚醒判定
function evaluateSpecialMatchRewards(m, win) {
  if (!m) return { abilityGains: [], awakenings: [] };
  const isSpecialMatch = (m.eventId === 'invite') || isTournamentMatch(m);
  if (!isSpecialMatch) return { abilityGains: [], awakenings: [] };

  const isNat = isNationalTournamentId(m.eventId);
  const box = ensureMatchBoxScore(m);
  const candidates = [];

  // 野手の活躍チェック
  (state.lineup || []).forEach(pid => {
    const p = state.players.find(x => x.id === pid);
    if (!p) return;
    const b = box.batters[pid] || { hits: 0, hr: 0, rbi: 0, bb: 0 };
    const prefs = [];
    if (b.hr >= 1) prefs.push('pow_hitter', 'clutch');
    if (b.hits >= 2) prefs.push('avg_hitter', 'chance');
    if (b.rbi >= 2) prefs.push('chance', 'clutch');
    if (b.bb >= 2) prefs.push('eye');
    if (win && m.oppTotal <= 1 && p.pos !== 'DH') prefs.push('def_master');
    if (prefs.length > 0) {
      candidates.push({ player: p, prefs, score: b.hr * 4 + b.hits * 2 + b.rbi * 1.5 + b.bb });
    }
  });

  // 投手の活躍チェック
  const starter = state.players.find(x => x.id === state.starterId);
  if (starter) {
    const pt = box.pitchers[starter.id] || { outs: 0, runs: 0, so: 0, bb: 0 };
    const prefs = [];
    if (pt.so >= 4) prefs.push('dr_k', 'breaking');
    if (pt.outs >= 15 && pt.bb <= 1) prefs.push('control');
    if (win && pt.runs <= 2) prefs.push('clutch', 'control', 'breaking');
    if (prefs.length > 0) {
      candidates.push({ player: starter, prefs, score: pt.so * 1.5 + (win ? 4 : 1) + Math.max(0, 3 - pt.runs) * 2 });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const abilityGains = [];
  const maxAb = isNat ? 2 : 1;
  const baseProb = win ? (isNat ? 0.55 : 0.42) : 0.22;
  for (let i = 0; i < candidates.length && abilityGains.length < maxAb; i++) {
    if (Math.random() < baseProb) {
      const c = candidates[i];
      const res = grantOrUpgradeAbility(c.player, {
        allowTier3: isNat && win,
        preferUpgrade: isNat,
        preferredIds: c.prefs
      });
      if (res) abilityGains.push(res);
    }
  }

  // 低確率で覚醒（特殊試合1試合あたり約9%）
  const awakenings = [];
  const participantPool = state.players.filter(p => p.id === state.starterId || (state.lineup || []).includes(p.id));
  if (participantPool.length > 0 && Math.random() < (isNat ? 0.11 : 0.08)) {
    const pickP = participantPool[Math.floor(Math.random() * participantPool.length)];
    const matchLbl = m.eventId === 'invite' ? '招待試合' : (isNat ? '全国大会' : '県大会');
    const awk = triggerPlayerAwakening(pickP, `${matchLbl}での激闘`);
    if (awk) awakenings.push(awk);
  }

  return { abilityGains, awakenings };
}

function formatBattingAvg(hits, ab) {
  if (!ab || ab <= 0) return '.---';
  const avg = hits / ab;
  if (avg >= 1) return '1.000';
  return '.' + String(Math.round(avg * 1000)).padStart(3, '0');
}

function formatInningsPitched(outs) {
  const o = Number(outs) || 0;
  const full = Math.floor(o / 3);
  const rem = o % 3;
  return rem === 0 ? `${full}` : `${full}.${rem}`;
}

function formatPitcherEra(runs, outs) {
  if (!outs || outs <= 0) return '-.--';
  // 7回制基準の防御率（完投7回=21アウト）
  const era = (runs * 21) / outs;
  return era.toFixed(2);
}

function computeYearlyAwards(yEntry) {
  const awards = [];
  if (!yEntry) return awards;
  const t = yEntry.tournaments || {};

  // 1. 大会チーム表彰
  if (t.koshien && t.koshien.status === 'won') {
    awards.push({ icon: '👑', title: '夏の全国大会 優勝', winner: yEntry.schoolName || getMySchoolName(state), stat: '夏・全国制覇達成！！' });
  } else if (t.koshien && t.koshien.stageRank >= 4) {
    awards.push({ icon: '🏆', title: '夏の全国大会 上位入賞', winner: yEntry.schoolName || getMySchoolName(state), stat: t.koshien.label });
  }
  if (t.senbatsu && t.senbatsu.status === 'won') {
    awards.push({ icon: '👑', title: '春の全国大会 優勝', winner: yEntry.schoolName || getMySchoolName(state), stat: '春・全国制覇達成！！' });
  } else if (t.senbatsu && t.senbatsu.stageRank >= 4) {
    awards.push({ icon: '🏆', title: '春の全国大会 上位入賞', winner: yEntry.schoolName || getMySchoolName(state), stat: t.senbatsu.label });
  }
  ['spring_pref', 'summer_pref', 'autumn_pref'].forEach(pid => {
    const pname = pid === 'spring_pref' ? '春季県大会' : (pid === 'summer_pref' ? '夏季県大会' : '秋季県大会');
    if (t[pid] && t[pid].status === 'won') {
      awards.push({ icon: '🏅', title: `${pname} 優勝`, winner: yEntry.schoolName || getMySchoolName(state), stat: '県大会制覇！' });
    } else if (t[pid] && t[pid].stageRank === 5) {
      awards.push({ icon: '🥈', title: `${pname} 準優勝`, winner: yEntry.schoolName || getMySchoolName(state), stat: '県大会決勝進出' });
    }
  });

  // 2. 個人タイトル・部内表彰
  const recs = Object.values(yEntry.playerRecords || {});
  const batters = recs.filter(r => r.role === 'fielder' && r.batting && r.batting.ab > 0);
  const pitchers = recs.filter(r => r.role === 'pitcher' && r.pitching && r.pitching.outs > 0);

  // 年間MVP
  let bestMvp = null;
  let bestMvpScore = -1;
  recs.forEach(r => {
    const b = r.batting || {};
    const pt = r.pitching || {};
    const bScore = (b.hits || 0) * 2.2 + (b.hr || 0) * 5 + (b.rbi || 0) * 2.5 + (b.bb || 0) * 0.8;
    const pScore = (pt.wins || 0) * 12 + ((pt.outs || 0) / 3) * 1.6 + (pt.so || 0) * 1.3 - (pt.runs || 0) * 1.8;
    const total = r.role === 'pitcher' ? pScore : bScore;
    if ((b.pa > 0 || pt.outs > 0) && total > bestMvpScore) {
      bestMvpScore = total;
      bestMvp = r;
    }
  });
  if (bestMvp) {
    const statTxt = bestMvp.role === 'pitcher'
      ? `${bestMvp.pitching.wins}勝${bestMvp.pitching.losses}敗 / 防御率${formatPitcherEra(bestMvp.pitching.runs, bestMvp.pitching.outs)} / ${bestMvp.pitching.so}奪三振`
      : `打率${formatBattingAvg(bestMvp.batting.hits, bestMvp.batting.ab)} / ${bestMvp.batting.hr}本塁打 / ${bestMvp.batting.rbi}打点`;
    awards.push({ icon: '🌟', title: '年間チームMVP', winner: `${bestMvp.name}（${bestMvp.grade}年/${bestMvp.pos}）`, stat: statTxt });
  }

  // 首位打者（規定目安: チーム最多打数の40%以上または最低3打数）
  if (batters.length > 0) {
    const maxAb = Math.max(...batters.map(b => b.batting.ab));
    const minAb = Math.max(3, Math.floor(maxAb * 0.4));
    const qual = batters.filter(b => b.batting.ab >= minAb);
    const pool = qual.length > 0 ? qual : batters;
    const topAvg = [...pool].sort((a, b) => {
      const avgDiff = (b.batting.hits / b.batting.ab) - (a.batting.hits / a.batting.ab);
      return avgDiff !== 0 ? avgDiff : (b.batting.hits - a.batting.hits);
    })[0];
    if (topAvg && topAvg.batting.hits > 0) {
      awards.push({
        icon: '🏏',
        title: '首位打者（最高打率）',
        winner: `${topAvg.name}（${topAvg.grade}年/${topAvg.pos}）`,
        stat: `打率 ${formatBattingAvg(topAvg.batting.hits, topAvg.batting.ab)}（${topAvg.batting.ab}打数${topAvg.batting.hits}安打）`
      });
    }

    // スラッガー賞（本塁打・打点トップ）
    const topPower = [...batters].sort((a, b) => {
      const sB = b.batting.rbi * 2 + b.batting.hr * 4 + b.batting.hits;
      const sA = a.batting.rbi * 2 + a.batting.hr * 4 + a.batting.hits;
      return sB - sA;
    })[0];
    if (topPower && (topPower.batting.rbi > 0 || topPower.batting.hr > 0)) {
      awards.push({
        icon: '💥',
        title: '打点・スラッガー賞',
        winner: `${topPower.name}（${topPower.grade}年/${topPower.pos}）`,
        stat: `${topPower.batting.rbi}打点 / ${topPower.batting.hr}本塁打`
      });
    }
  }

  // 最優秀投手
  if (pitchers.length > 0) {
    const topPit = [...pitchers].sort((a, b) => {
      if (b.pitching.wins !== a.pitching.wins) return b.pitching.wins - a.pitching.wins;
      const eraA = (a.pitching.runs * 21) / a.pitching.outs;
      const eraB = (b.pitching.runs * 21) / b.pitching.outs;
      if (eraA !== eraB) return eraA - eraB;
      return b.pitching.so - a.pitching.so;
    })[0];
    if (topPit) {
      awards.push({
        icon: '🔥',
        title: '最優秀投手賞',
        winner: `${topPit.name}（${topPit.grade}年/投）`,
        stat: `${topPit.pitching.wins}勝${topPit.pitching.losses}敗 / 防御率${formatPitcherEra(topPit.pitching.runs, topPit.pitching.outs)} / ${topPit.pitching.so}奪三振`
      });
    }
  }

  // 県ベスト4以上 or 全国出場でベストナイン選出
  const reachedNat = (t.koshien && t.koshien.stageRank >= 1) || (t.senbatsu && t.senbatsu.stageRank >= 1);
  const reachedPrefTop4 = ['spring_pref', 'summer_pref', 'autumn_pref'].some(k => t[k] && t[k].stageRank >= 4);
  if ((reachedNat || reachedPrefTop4) && bestMvp) {
    awards.push({
      icon: '🎖️',
      title: reachedNat ? '全国大会 優秀選手選出' : '県大会 ベストナイン選出',
      winner: `${bestMvp.name} ほか主力メンバー`,
      stat: reachedNat ? '全国の舞台で躍動！' : '県大会上位進出に貢献！'
    });
  }

  return awards;
}

function renderAwardsTab() {
  const container = document.getElementById('awards-tab-content');
  if (!container) return;
  const curYear = Math.floor((state.weekIndex || 0) / 48) + 1;
  syncPlayersSnapshotToYearHistory(state, curYear);
  ensureYearHistoryEntry(state, curYear);

  const years = Object.keys(state.yearlyHistory || {})
    .map(Number)
    .filter(n => n >= 1)
    .sort((a, b) => a - b);
  if (!years.includes(curYear)) years.push(curYear);

  let selYear = Number(state.awardsSelectedYear);
  if (!selYear || !years.includes(selYear)) {
    selYear = curYear;
    state.awardsSelectedYear = selYear;
  }

  const yEntry = ensureYearHistoryEntry(state, selYear);
  const isCurrentYear = selYear === curYear;
  const ts = yEntry.teamStats || { games: 0, wins: 0, losses: 0, draws: 0, officialWins: 0, officialLosses: 0 };

  const yearTabsHtml = years.map(y =>
    `<button type="button" class="year-tab-btn ${y === selYear ? 'active' : ''}" data-award-year="${y}">${y}年目${y === curYear ? '（現在）' : ''}</button>`
  ).join('');

  const tournRowsHtml = YEARLY_TOURNAMENT_ORDER.map(td => {
    const rec = yEntry.tournaments && yEntry.tournaments[td.id];
    let lbl = '未開催';
    let badgeCls = '';
    if (rec) {
      lbl = rec.label;
      if (rec.status === 'won') badgeCls = 'is-champ';
      else if (rec.stageRank >= 4) badgeCls = 'is-high';
      else if (rec.status !== 'dnq') badgeCls = 'is-mid';
    } else if (td.req && yEntry.tournaments && yEntry.tournaments[td.req] && yEntry.tournaments[td.req].status === 'eliminated') {
      lbl = '不出場';
    }
    return `
      <div class="tourn-res-row">
        <span class="tourn-res-name">${td.name}</span>
        <span class="tourn-res-badge ${badgeCls}">${escapeHtmlText(lbl)}</span>
      </div>
    `;
  }).join('');

  const awards = computeYearlyAwards(yEntry);
  const awardsHtml = awards.length > 0
    ? `<div class="award-list">${awards.map(a => `
        <div class="award-card">
          <span class="award-icon">${a.icon}</span>
          <div class="award-info">
            <div class="award-title">${escapeHtmlText(a.title)}</div>
            <div class="award-winner">${escapeHtmlText(a.winner)}</div>
            <div class="award-stat">${escapeHtmlText(a.stat)}</div>
          </div>
        </div>
      `).join('')}</div>`
    : '<div style="font-size:12px; color:var(--text-muted); padding: var(--space-2) 0;">試合を行うと年間受賞・タイトル候補が集計されます。</div>';

  const allRecs = Object.values(yEntry.playerRecords || {});
  const fielders = allRecs
    .filter(r => r.role === 'fielder')
    .sort((a, b) => {
      const paDiff = ((b.batting && b.batting.pa) || 0) - ((a.batting && a.batting.pa) || 0);
      if (paDiff !== 0) return paDiff;
      const avgB = (b.batting && b.batting.ab > 0) ? (b.batting.hits / b.batting.ab) : -1;
      const avgA = (a.batting && a.batting.ab > 0) ? (a.batting.hits / a.batting.ab) : -1;
      return avgB - avgA;
    });
  const pitchers = allRecs
    .filter(r => r.role === 'pitcher')
    .sort((a, b) => (((b.pitching && b.pitching.outs) || 0) - ((a.pitching && a.pitching.outs) || 0)) || ((b.overall || 0) - (a.overall || 0)));

  const batterRows = fielders.map(r => {
    const b = r.batting || { games: 0, ab: 0, hits: 0, hr: 0, rbi: 0, bb: 0 };
    return `
      <tr>
        <td><strong>${escapeHtmlText(r.name)}</strong> <span style="font-size: var(--text-caption); color:var(--text-muted);">(${r.grade}年/${r.pos})</span></td>
        <td style="font-weight:900; color:var(--crimson);">${formatBattingAvg(b.hits, b.ab)}</td>
        <td>${b.games}</td>
        <td>${b.ab}</td>
        <td>${b.hits}</td>
        <td>${b.hr}</td>
        <td>${b.rbi}</td>
        <td>${b.bb}</td>
      </tr>
    `;
  }).join('');

  const pitcherRows = pitchers.map(r => {
    const pt = r.pitching || { games: 0, wins: 0, losses: 0, outs: 0, runs: 0, so: 0 };
    return `
      <tr>
        <td><strong>${escapeHtmlText(r.name)}</strong> <span style="font-size: var(--text-caption); color:var(--text-muted);">(${r.grade}年)</span></td>
        <td style="font-weight:900; color:var(--crimson);">${formatPitcherEra(pt.runs, pt.outs)}</td>
        <td>${pt.games}</td>
        <td>${pt.wins}-${pt.losses}</td>
        <td>${formatInningsPitched(pt.outs)}</td>
        <td>${pt.so}</td>
        <td>${pt.runs}</td>
      </tr>
    `;
  }).join('');

  container.innerHTML = `
    <div class="card">
      <h2 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>年間成績・受賞アーカイブ</span></span>
        <span class="pill-tag">${selYear}年目</span>
      </h2>
      <div class="year-tabs">${yearTabsHtml}</div>
      <div style="background:linear-gradient(135deg, #0e1e3a 0%, #1c3a6e 100%); color:#ffffff; border-radius: var(--radius-md); padding: var(--space-2) var(--space-3); margin-bottom: var(--space-3); display:flex; justify-content:space-between; align-items:center; font-size: var(--text-caption); font-weight:800;">
        <span>${escapeHtmlText(yEntry.schoolName || getMySchoolName(state))}</span>
        <span style="color:#fde68a;">年間 ${ts.wins}勝 ${ts.losses}敗 ${ts.draws}分（公式戦 ${ts.officialWins}勝${ts.officialLosses}敗）</span>
      </div>
      <div class="tourn-res-list">${tournRowsHtml}</div>
    </div>

    <div class="card">
      <h2 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>受賞・タイトル一覧</span></span>
        <span class="pill-tag" style="${isCurrentYear ? '' : 'background:#fef3c7; color:#92400e; border-color:#f59e0b;'}">${isCurrentYear ? '今季集計中' : '年度確定'}</span>
      </h2>
      ${awardsHtml}
    </div>

    <div class="card">
      <h2 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>投手成績（${selYear}年目）</span></span>
      </h2>
      <div class="stats-table-wrap" style="margin-bottom: var(--space-3);">
        <table class="stats-table">
          <thead>
            <tr><th>選手</th><th>防御率</th><th>登板</th><th>勝-敗</th><th>回</th><th>奪三振</th><th>失点</th></tr>
          </thead>
          <tbody>${pitcherRows || '<tr><td colspan="7" style="text-align:center; color:var(--text-muted);">データなし</td></tr>'}</tbody>
        </table>
      </div>

      <h2 class="sec-title">
        <span class="sec-title-left"><span class="title-bar"></span><span>野手成績（${selYear}年目）</span></span>
      </h2>
      <div class="stats-table-wrap">
        <table class="stats-table">
          <thead>
            <tr><th>選手</th><th>打率</th><th>試</th><th>打数</th><th>安打</th><th>本</th><th>打点</th><th>四球</th></tr>
          </thead>
          <tbody>${batterRows || '<tr><td colspan="8" style="text-align:center; color:var(--text-muted);">データなし</td></tr>'}</tbody>
        </table>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-award-year]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.awardsSelectedYear = Number(btn.dataset.awardYear);
      playSelectSE();
      saveState();
      renderAwardsTab();
    });
  });
}

// =========================================================================
// === Ver1.8.6 卒業生システム（名簿保存・進路・ドラフト・卒業式・帰省） ===
// =========================================================================
const PRO_DRAFT_TEAMS = [
  '東京サクラスターズ',
  '大阪ゴールドフェニックス',
  '福岡ブルーウェーブス',
  '名古屋ロイヤルウィングス',
  '仙台ノースファルコンズ',
  '広島クリムゾンローズ'
];

const GRADUATE_CAREER_DEFS = {
  pro: {
    id: 'pro',
    title: 'プロ野球選手',
    icon: '⚾',
    badgeClass: 'career-pro',
    defaultDetail: '女子プロ野球の舞台へ羽ばたく',
    gradQuote: '「監督とこのグラウンドで流した汗は一生の宝物です！プロの舞台でも全力で戦ってきます！」',
    homecomingQuotes: [
      '「監督っ！プロの現場でも高校時代の基礎練習が一番活きてます！今日は後輩たちにも差し入れ持ってきました！」',
      '「シーズンオフで帰ってきました！やっぱりこのグラウンドの匂いを嗅ぐと背筋が伸びますね！」'
    ]
  },
  nurse: {
    id: 'nurse',
    title: '看護師',
    icon: '🏥',
    badgeClass: 'career-care',
    defaultDetail: '優しさと責任感で患者さんを支える看護師',
    gradQuote: '「部活で学んだ思いやりと粘り強さを活かして、たくさんの人を笑顔にできる看護師になります！」',
    homecomingQuotes: [
      '「監督、お元気ですか？病院は忙しいですけど、野球部で鍛えた体力のおかげで毎日頑張れてます！」',
      '「お休みをもらえたので顔を見に来ました！後輩のみんな、ケガだけは気をつけてね！」'
    ]
  },
  nursery: {
    id: 'nursery',
    title: '保育士',
    icon: '🧸',
    badgeClass: 'career-care',
    defaultDetail: '子どもたちと笑顔あふれる毎日をつくる保育士',
    gradQuote: '「監督にたくさん励ましてもらったように、今度は私が子どもたちを笑顔にできる保育士を目指します！」',
    homecomingQuotes: [
      '「監督ーっ！園の子どもたちとキャッチボールしてたら、高校時代を思い出して会いに来ちゃいました！」',
      '「みんな元気そうですね！今度、園のみんなと一緒に応援に来てもいいですか？」'
    ]
  },
  dancer: {
    id: 'dancer',
    title: 'ダンサー',
    icon: '💃',
    badgeClass: 'career-stage',
    defaultDetail: '抜群の俊敏さと表現力でステージを彩るダンサー',
    gradQuote: '「グラウンドを駆け抜けたフットワークを武器に、今度はステージの上で輝いてみせます！」',
    homecomingQuotes: [
      '「監督、お久しぶりです！こないだ大きなステージに立ったんです！高校の走り込みが効いてますよ〜！」',
      '「リハーサルの合間に帰ってきました！後輩たちのステップワーク、キレがあっていいですね！」'
    ]
  },
  singer: {
    id: 'singer',
    title: '歌手',
    icon: '🎤',
    badgeClass: 'career-stage',
    defaultDetail: '力強い歌声で多くの人に勇気を届ける歌手',
    gradQuote: '「ベンチで声を張り上げた毎日が私の原点です。いつかこのチームへの応援歌を歌わせてください！」',
    homecomingQuotes: [
      '「監督！新しい曲が決まったので一番に報告しに来ました！いつか球場でも歌えるように頑張ります！」',
      '「ライブツアーの合間に寄っちゃいました！みんなの元気な声出しを聞くとパワーもらえますね！」'
    ]
  },
  model: {
    id: 'model',
    title: 'モデル',
    icon: '✨',
    badgeClass: 'career-stage',
    defaultDetail: '凛とした佇まいと笑顔で魅せるファッションモデル',
    gradQuote: '「野球部で培った姿勢と芯の強さを大切に、新しい世界でも自分らしく輝いていきます！」',
    homecomingQuotes: [
      '「監督、お久しぶりです！撮影の帰りに近くを通ったので寄ってみました。相変わらず活気がありますね！」',
      '「雑誌のお仕事が増えてきたんです！でも、ユニフォームを着ていた頃の自分が今でも一番好きです。」'
    ]
  },
  trainer: {
    id: 'trainer',
    title: 'スポーツトレーナー',
    icon: '💪',
    badgeClass: 'career-sports',
    defaultDetail: 'アスリートの体と心を支える専門トレーナー',
    gradQuote: '「選手としての経験を活かして、次は支える側からスポーツの世界に貢献していきます！」',
    homecomingQuotes: [
      '「監督！最新のストレッチメニューを持ってきたので、よかったら後輩たちのアップに取り入れてみてください！」',
      '「トレーナーの勉強、すごく楽しいです！高校時代のフォーム分析メモが今でも役に立ってますよ！」'
    ]
  },
  university: {
    id: 'university',
    title: '大学進学',
    icon: '🎓',
    badgeClass: 'career-study',
    defaultDetail: '大学で学びながら夢をさらに広げる進学コース',
    gradQuote: '「高校野球でやり切った自信を胸に、大学でも勉強にスポーツに全力で挑戦してきます！」',
    homecomingQuotes: [
      '「監督、長期休みなので帰ってきました！大学でも野球サークルで白球を追いかけてますよ！」',
      '「後輩たち、すごく成長してますね！私も大学で負けないくらい頑張らないと！」'
    ]
  },
  civil_servant: {
    id: 'civil_servant',
    title: '公務員',
    icon: '🏛️',
    badgeClass: 'career-solid',
    defaultDetail: '堅実な仕事ぶりで地域社会を支える公務員',
    gradQuote: '「チームを支えた守りの意識を忘れず、地域のみなさんの力になれるよう誠実に働きます！」',
    homecomingQuotes: [
      '「監督、ご無沙汰しております。地元の役所で働いていると、母校の活躍が話題になって本当に嬉しいです！」',
      '「有給をいただけたので差し入れをお持ちしました。次の大会も応援しております！」'
    ]
  },
  office: {
    id: 'office',
    title: '会社員',
    icon: '💼',
    badgeClass: 'career-solid',
    defaultDetail: 'チームワークを武器に社会で活躍するビジネスパーソン',
    gradQuote: '「野球部で学んだ挨拶とチームワークを胸に、社会人としても全力プレーで頑張ります！」',
    homecomingQuotes: [
      '「監督、お疲れさまです！仕事の合間に母校の試合結果をチェックするのが一番の楽しみなんです！」',
      '「久しぶりにグラウンドを見に来ました！後輩たちにスポーツドリンク差し入れしておきましたよ！」'
    ]
  }
};

function computeGraduatePerfScore(grad, st) {
  const snap = (grad && grad.careerStatsSnapshot)
    ? grad.careerStatsSnapshot
    : (typeof collectPlayerCareerStats === 'function' ? collectPlayerCareerStats(grad, st) : null);
  if (!snap || !snap.totals) return 0;
  const t = snap.totals;
  if (snap.isPit) {
    const games = t.games || 0;
    const wins = t.wins || 0;
    const outs = t.outs || 0;
    const runs = t.runs || 0;
    const so = t.so || 0;
    const era = outs > 0 ? (runs * 27) / outs : 6.0;
    let sc = wins * 3.0 + Math.min(12, games * 0.8) + Math.min(10, so * 0.25);
    if (outs >= 15) {
      if (era <= 2.0) sc += 8;
      else if (era <= 3.2) sc += 4;
    }
    return Math.round(sc * 10) / 10;
  }
  const ab = t.ab || 0;
  const hits = t.hits || 0;
  const hr = t.hr || 0;
  const rbi = t.rbi || 0;
  const avg = ab > 0 ? hits / ab : 0;
  let sc = hr * 3.2 + rbi * 0.6 + Math.min(10, hits * 0.45);
  if (ab >= 10) {
    if (avg >= 0.35) sc += 8;
    else if (avg >= 0.28) sc += 4;
  }
  return Math.round(sc * 10) / 10;
}

function buildGraduateCareerStatsSummary(grad, st) {
  const snap = (grad && grad.careerStatsSnapshot)
    ? grad.careerStatsSnapshot
    : (typeof collectPlayerCareerStats === 'function' ? collectPlayerCareerStats(grad, st) : null);
  if (!snap || !snap.rows || snap.rows.length === 0) return '公式・練習試合の記録なし';
  const t = snap.totals;
  if (snap.isPit) {
    const era = typeof formatPitcherEra === 'function' ? formatPitcherEra(t.runs, t.outs) : '-';
    return `通算 ${t.games}登板 ${t.wins}勝${t.losses}敗 / 防御率${era} / ${t.so}奪三振`;
  }
  const avg = typeof formatBattingAvg === 'function' ? formatBattingAvg(t.hits, t.ab) : '.000';
  return `通算 ${t.games}試合 打率${avg} / ${t.hits}安打 ${t.hr}本 ${t.rbi}打点`;
}

function archiveRetiringPlayersAsGraduates(retiringPlayers, st, reasonTitle) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  if (!s || !Array.isArray(retiringPlayers) || retiringPlayers.length === 0) return [];
  if (!Array.isArray(s.graduates)) s.graduates = [];
  const curWeek = typeof s.weekIndex === 'number' ? s.weekIndex : 0;
  const gradYear = Math.floor(curWeek / 48) + 1;
  const enrolledStart = Math.max(1, gradYear - 2);
  const enrolledYears = enrolledStart === gradYear ? `${gradYear}年目` : `${enrolledStart}〜${gradYear}年目`;
  const archived = [];

  retiringPlayers.forEach(p => {
    if (!p || typeof p !== 'object') return;
    if (s.graduates.some(g => g && g.id === p.id && g.gradYear === gradYear)) return;
    if (typeof recordPlayerGrowthSnapshot === 'function') {
      recordPlayerGrowthSnapshot(p, curWeek);
    }
    const copy = JSON.parse(JSON.stringify(p));
    if (typeof FaceSystem !== 'undefined' && FaceSystem.ensureFace) {
      copy.face = cloneFaceObj(FaceSystem.ensureFace(copy));
    }
    ensurePlayerSubAndHands(copy);
    ensurePlayerAffection(copy);
    ensurePlayerAbilities(copy);
    ensurePlayerMemoAndGrowth(copy);
    copy.isGraduate = true;
    copy.gradYear = gradYear;
    copy.enrolledYears = enrolledYears;
    copy.retiredWeekIndex = curWeek;
    copy.retireReason = reasonTitle || '3年生退部';
    copy.careerStatsSnapshot = (typeof collectPlayerCareerStats === 'function')
      ? JSON.parse(JSON.stringify(collectPlayerCareerStats(p, s)))
      : { isPit: p.role === 'pitcher', rows: [], totals: {} };
    copy.draftProcessed = false;
    copy.proApplicant = false;
    copy.drafted = false;
    copy.draftTeam = null;
    copy.draftRound = null;
    copy.careerConfirmed = false;
    copy.career = null;
    s.graduates.push(copy);
    archived.push(copy);
  });
  return archived;
}

function resolveDraftForYear(yearNum, opts) {
  const s = (opts && opts.state) || (typeof state !== 'undefined' ? state : null);
  const silent = Boolean(opts && opts.silent);
  if (!s || !Array.isArray(s.graduates)) return null;
  if ((s.lastDraftYear || 0) >= yearNum) return null;

  const targets = s.graduates.filter(g => g && g.gradYear === yearNum && !g.draftProcessed);
  s.lastDraftYear = yearNum;
  if (targets.length === 0) return null;

  const applicants = [];
  targets.forEach(g => {
    const ovr = getPlayerOverall(g);
    const perf = computeGraduatePerfScore(g, s);
    const abCount = Object.keys(g.abilities || {}).length;
    const persBonus = (g.personality === '熱血' || g.personality === 'クール') ? 1.5 : 0;
    const proScore = ovr + perf * 0.45 + abCount * 2.5 + persBonus + (Math.random() * 6 - 3);
    const wantsPro = (ovr >= 66) || (proScore >= 70) || (ovr >= 60 && perf >= 5 && Math.random() < 0.6);

    g.draftProcessed = true;
    g.proApplicant = wantsPro;
    if (wantsPro) {
      let draftProb = 0.18;
      if (proScore >= 84) draftProb = 0.96;
      else if (proScore >= 78) draftProb = 0.82;
      else if (proScore >= 72) draftProb = 0.58;
      else if (proScore >= 66) draftProb = 0.36;
      const isDrafted = Math.random() < draftProb;
      g.drafted = isDrafted;
      if (isDrafted) {
        g.draftTeam = PRO_DRAFT_TEAMS[Math.floor(Math.random() * PRO_DRAFT_TEAMS.length)];
        if (proScore >= 85) g.draftRound = '1位';
        else if (proScore >= 79) g.draftRound = '2位';
        else if (proScore >= 74) g.draftRound = '3位';
        else if (proScore >= 69) g.draftRound = '4位';
        else g.draftRound = '育成1位';
      } else {
        g.draftTeam = null;
        g.draftRound = null;
      }
      applicants.push({
        id: g.id,
        name: g.name,
        pos: g.pos,
        ovr,
        rank: getRank(ovr),
        drafted: g.drafted,
        draftTeam: g.draftTeam,
        draftRound: g.draftRound
      });
    } else {
      g.drafted = false;
      g.draftTeam = null;
      g.draftRound = null;
    }
  });

  const draftedList = applicants.filter(a => a.drafted);
  if (draftedList.length > 0) {
    addLog(`📣 【${yearNum}年目 ドラフト会議】${draftedList.map(a => `${a.name}（${a.draftTeam} ${a.draftRound}指名）`).join('・')}がプロ指名！！`, 'good');
  } else if (applicants.length > 0) {
    addLog(`📣 【${yearNum}年目 ドラフト会議】プロ志望${applicants.length}名は惜しくも指名漏れとなりました。`, 'event');
  } else {
    addLog(`📣 【${yearNum}年目 ドラフト会議】今年度のプロ志望届提出者はいませんでした。`, 'normal');
  }

  const report = { yearNum, applicants, totalGraduates: targets.length };
  if (!silent) {
    s.pendingDraftReport = report;
  }
  return report;
}

function determineGraduateCareer(g, st) {
  if (g && g.drafted) {
    const def = GRADUATE_CAREER_DEFS.pro;
    const teamTxt = g.draftTeam || PRO_DRAFT_TEAMS[0];
    const roundTxt = g.draftRound || '指名';
    return {
      id: def.id,
      title: def.title,
      icon: def.icon,
      badgeClass: def.badgeClass,
      detail: `${teamTxt}（ドラフト${roundTxt}指名）`,
      gradQuote: def.gradQuote
    };
  }

  const ovr = getPlayerOverall(g);
  const aff = getPlayerAffection(g);
  const pers = g.personality || '';
  const speed = g.role === 'pitcher' ? (g.control || 50) : (g.speed || 50);
  const defense = g.role === 'pitcher' ? (g.control || 50) : (g.defense || 50);
  const stamina = g.role === 'pitcher' ? (g.stamina || 50) : ((g.power || 50) + (g.defense || 50)) / 2;
  const abCount = Object.keys(g.abilities || {}).length;
  const perf = computeGraduatePerfScore(g, st);

  const weights = {
    dancer: 8 + (g.role !== 'pitcher' && speed >= 64 ? (speed - 54) * 1.45 : 0) + (pers === 'お調子者' ? 12 : 0),
    nurse: 8 + (aff >= 45 ? (aff - 35) * 0.7 : 0) + (pers === '真面目' ? 12 : 0),
    nursery: 8 + (aff >= 45 ? (aff - 35) * 0.7 : 0) + (pers === 'お調子者' || pers === '真面目' ? 9 : 0),
    trainer: 8 + (stamina >= 60 ? (stamina - 52) * 1.05 : 0) + (g.role === 'pitcher' ? 8 : 0) + (pers === '熱血' || pers === '真面目' ? 8 : 0),
    singer: 6 + (aff >= 55 ? (aff - 45) * 0.45 : 0) + abCount * 5 + (pers === 'お調子者' || pers === 'クール' ? 9 : 0),
    model: 6 + (speed >= 62 ? 8 : 0) + (ovr >= 64 ? 7 : 0) + (pers === 'クール' || pers === 'お調子者' ? 9 : 0),
    university: 10 + (g.proApplicant ? 22 : 0) + (ovr >= 62 ? 9 : 0) + (perf >= 5 ? 6 : 0) + (pers === '真面目' || pers === 'クール' ? 8 : 0),
    civil_servant: 9 + (defense >= 62 ? (defense - 54) * 0.9 : 0) + (pers === '真面目' || pers === 'クール' ? 10 : 0),
    office: 12 + (pers === '真面目' || pers === '熱血' ? 6 : 0)
  };

  // 少しのランダム要素を加えて重み付き抽選
  const entries = Object.keys(weights).map(key => ({
    key,
    w: Math.max(2, weights[key] + Math.random() * 14)
  }));
  const totalW = entries.reduce((sum, e) => sum + e.w, 0);
  let r = Math.random() * totalW;
  let pickedKey = 'office';
  for (let i = 0; i < entries.length; i++) {
    r -= entries[i].w;
    if (r <= 0) {
      pickedKey = entries[i].key;
      break;
    }
  }
  const def = GRADUATE_CAREER_DEFS[pickedKey] || GRADUATE_CAREER_DEFS.office;
  return {
    id: def.id,
    title: def.title,
    icon: def.icon,
    badgeClass: def.badgeClass,
    detail: def.defaultDetail,
    gradQuote: def.gradQuote
  };
}

function finalizeGraduationForYear(yearNum, opts) {
  const s = (opts && opts.state) || (typeof state !== 'undefined' ? state : null);
  const silent = Boolean(opts && opts.silent);
  if (!s || !Array.isArray(s.graduates)) return null;
  if ((s.lastGraduationYear || 0) >= yearNum) return null;

  // ドラフト未処理なら先にサイレント確定
  if ((s.lastDraftYear || 0) < yearNum) {
    resolveDraftForYear(yearNum, { silent: true, state: s });
  }

  const targets = s.graduates.filter(g => g && g.gradYear === yearNum && !g.careerConfirmed);
  s.lastGraduationYear = yearNum;
  if (targets.length === 0) return null;

  targets.forEach(g => {
    g.career = determineGraduateCareer(g, s);
    g.careerConfirmed = true;
  });

  const proCount = targets.filter(g => g.career && g.career.id === 'pro').length;
  addLog(`🌸 【${yearNum}年目 卒業式】${targets.length}名の卒業生の進路が確定しました！${proCount > 0 ? `（プロ野球選手 ${proCount}名！）` : ''}`, 'good');

  const ceremony = {
    yearNum,
    graduateIds: targets.map(g => g.id),
    currentIndex: 0
  };
  if (!silent) {
    s.pendingGraduationCeremony = ceremony;
  }
  return ceremony;
}

function getHomecomingSeasonInfo(weekIndex) {
  if (typeof weekIndex !== 'number') return null;
  const weekInYear = weekIndex % 48;
  const yearNum = Math.floor(weekIndex / 48) + 1;
  if (weekInYear >= 16 && weekInYear <= 19) {
    return { key: `y${yearNum}_summer`, season: 'summer', title: '8月の帰省訪問', icon: '🌻', intro: '夏休みを利用して、卒業生がグラウンドに遊びに来てくれました！' };
  }
  if (weekInYear >= 34 && weekInYear <= 37) {
    return { key: `y${yearNum}_newyear`, season: 'newyear', title: '年末年始の帰省訪問', icon: '🎍', intro: '年末年始の帰省に合わせて、卒業生が顔を見せに来てくれました！' };
  }
  if (weekInYear === 46 || weekInYear === 47 || weekInYear === 0) {
    const springCycle = Math.floor((weekIndex + 2) / 48);
    return { key: `spring_${springCycle}`, season: 'spring', title: '春休みの帰省訪問', icon: '🌸', intro: '春の訪れとともに、卒業生が母校のグラウンドを訪ねてくれました！' };
  }
  return null;
}

function maybeTriggerHomecomingEvent(weekIndex, st) {
  const s = st || (typeof state !== 'undefined' ? state : null);
  if (!s || !Array.isArray(s.graduates)) return null;
  if (s.pendingHomecoming) return null;
  const win = getHomecomingSeasonInfo(weekIndex);
  if (!win) return null;
  if (!Array.isArray(s.homecomingVisitedWindows)) s.homecomingVisitedWindows = [];
  if (s.homecomingVisitedWindows.includes(win.key)) return null;

  const eligible = s.graduates.filter(g => g && g.careerConfirmed && g.career);
  if (eligible.length === 0) return null;
  if (typeof s.lastHomecomingRollWeek === 'number' && s.lastHomecomingRollWeek === weekIndex) return null;
  s.lastHomecomingRollWeek = weekIndex;

  const avgAff = eligible.reduce((sum, g) => sum + getPlayerAffection(g), 0) / eligible.length;
  const triggerProb = Math.min(0.75, 0.40 + (avgAff / 100) * 0.35);
  if (Math.random() >= triggerProb) return null;

  // 好感度が高い卒業生ほど遊びに来やすい重み付け
  const weights = eligible.map(g => 10 + Math.pow(getPlayerAffection(g), 1.5));
  const totalW = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * totalW;
  let picked = eligible[0];
  for (let i = 0; i < eligible.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      picked = eligible[i];
      break;
    }
  }

  const def = GRADUATE_CAREER_DEFS[picked.career.id] || GRADUATE_CAREER_DEFS.office;
  const quotes = Array.isArray(def.homecomingQuotes) && def.homecomingQuotes.length > 0
    ? def.homecomingQuotes
    : ['「監督、お久しぶりです！みんな元気そうで安心しました！」'];
  const quote = quotes[Math.floor(Math.random() * quotes.length)];

  s.homecomingVisitedWindows.push(win.key);
  if (s.homecomingVisitedWindows.length > 36) s.homecomingVisitedWindows.shift();

  const ev = {
    graduateId: picked.id,
    gradYear: picked.gradYear,
    seasonKey: win.key,
    season: win.season,
    title: win.title,
    icon: win.icon,
    intro: win.intro,
    quote
  };
  s.pendingHomecoming = ev;
  addLog(`${win.icon} 【帰省】${picked.gradYear}年目卒業生の${picked.name}（${picked.career.title}）がグラウンドに遊びに来ました！`, 'good');
  return ev;
}

function renderDraftOverlay() {
  const ov = document.getElementById('draft-overlay');
  if (!ov) return;
  const rep = state && state.pendingDraftReport;
  if (!rep || !titleScreenDismissed || !state.introDone || !state.schoolNameConfirmed || !state.advisorConfirmed || !state.homePref || state.pendingWeekReport || state.pendingNewYearReport || state.pendingRetireReport || state.pendingAdvisorWeekNotice) {
    ov.classList.add('hidden');
    return;
  }
  ov.classList.remove('hidden');
  if (typeof scheduleBgmPreload === 'function') {
    scheduleBgmPreload('graduation', 60);
  }
  const applicants = Array.isArray(rep.applicants) ? rep.applicants : [];
  const draftedCount = applicants.filter(a => a.drafted).length;
  const rowsHtml = applicants.length > 0
    ? applicants.map(a => {
        const g = (state.graduates || []).find(x => x.id === a.id && x.gradYear === rep.yearNum) || a;
        const avatarHtml = g.face || g.hair ? renderAvatarSVG({ ...g, id: 0 }, 46) : '';
        return `
          <div class="draft-row ${a.drafted ? 'is-drafted' : 'is-missed'}">
            ${avatarHtml}
            <div class="draft-row-info">
              <div class="draft-row-name">${escapeHtmlText(a.name)} <span class="draft-row-meta">${a.pos} / 総合${a.rank}${a.ovr}</span></div>
              ${a.drafted
                ? `<div class="draft-result-pill is-hit">🎉 ${escapeHtmlText(a.draftTeam)} ドラフト${escapeHtmlText(a.draftRound)}指名！</div>`
                : `<div class="draft-result-pill is-miss">今回は指名漏れ…（卒業式で新たな道へ）</div>`}
            </div>
          </div>
        `;
      }).join('')
    : `
      <div class="draft-empty-box">
        今年度のプロ志望届提出者はいませんでした。<br>
        来月の卒業式で、3年生みんなの進路が発表されます。
      </div>
    `;

  ov.innerHTML = `
    <div class="week-report-card draft-card">
      <div class="draft-banner">
        <div class="draft-banner-sub">${escapeHtmlText(getMySchoolName(state))} ・ ${rep.yearNum}年目 2月</div>
        <div class="draft-banner-main">⚾ プロ野球ドラフト会議</div>
        ${applicants.length > 0 ? `<div class="draft-banner-count">プロ志望 ${applicants.length}名 ／ 指名獲得 ${draftedCount}名</div>` : ''}
      </div>
      <div class="draft-list-scroll">${rowsHtml}</div>
      <button type="button" class="btn-3d-gold" id="btn-draft-close" style="width:100%; min-height:46px; font-size:15px;">確認して戻る</button>
    </div>
  `;
  const closeBtn = document.getElementById('btn-draft-close');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => runAfterTap(() => {
      state.pendingDraftReport = null;
      playSelectSE();
      saveState();
      renderAll();
    }));
  }
}

function renderGraduationOverlay() {
  const ov = document.getElementById('graduation-overlay');
  if (!ov) return;
  if (!isGraduationCeremonyVisible()) {
    ov.classList.add('hidden');
    return;
  }
  const cer = state.pendingGraduationCeremony;
  const ids = Array.isArray(cer.graduateIds) ? cer.graduateIds : [];
  const grads = ids.map(id => (state.graduates || []).find(g => g.id === id && g.gradYear === cer.yearNum)).filter(Boolean);
  if (grads.length === 0) {
    state.pendingGraduationCeremony = null;
    ov.classList.add('hidden');
    return;
  }
  const idx = Math.max(0, Math.min(grads.length - 1, cer.currentIndex || 0));
  cer.currentIndex = idx;
  const g = grads[idx];
  const isLast = idx >= grads.length - 1;
  const ovr = getPlayerOverall(g);
  const ovrR = getRank(ovr);
  const career = g.career || GRADUATE_CAREER_DEFS.office;
  const statsSummary = buildGraduateCareerStatsSummary(g, state);
  const fullPos = POS_FULL_NAME[g.pos] || g.pos;

  ov.classList.remove('hidden');
  ov.innerHTML = `
    <div class="grad-ceremony-screen">
      <div class="grad-petals" aria-hidden="true">
        <span class="grad-petal gp1"></span>
        <span class="grad-petal gp2"></span>
        <span class="grad-petal gp3"></span>
        <span class="grad-petal gp4"></span>
        <span class="grad-petal gp5"></span>
      </div>
      <div class="grad-ceremony-card">
        <div class="grad-ceremony-head">
          <div class="grad-ceremony-school">${escapeHtmlText(getMySchoolName(state))} ・ ${cer.yearNum}年目 3月</div>
          <div class="grad-ceremony-title">🌸 卒業証書授与式 🌸</div>
          <div class="grad-ceremony-progress">${idx + 1} / ${grads.length}人目</div>
        </div>

        <div class="grad-student-stage">
          <div class="grad-avatar-halo">
            ${renderAvatarSVG({ ...g, id: 0 }, 112)}
          </div>
          <div class="grad-student-name">${escapeHtmlText(g.name)}</div>
          <div class="grad-student-meta">
            <span>${fullPos}</span>
            <span>総合 ${formatRankVal(ovrR, ovr)}</span>
            <span>♥ 好感度 ${getPlayerAffection(g)}</span>
          </div>
          <div class="grad-student-stats">${escapeHtmlText(statsSummary)}</div>
        </div>

        <div class="grad-career-reveal ${career.badgeClass || ''}">
          <div class="grad-career-label">確定した進路</div>
          <div class="grad-career-main">
            <span class="grad-career-icon" aria-hidden="true">${career.icon || '🎓'}</span>
            <span class="grad-career-title">${escapeHtmlText(career.title)}</span>
          </div>
          <div class="grad-career-detail">${escapeHtmlText(career.detail || '')}</div>
        </div>

        <div class="grad-quote-box">${escapeHtmlText(career.gradQuote || '「3年間、本当にありがとうございました！」')}</div>

        <button type="button" class="btn-3d-primary grad-next-btn" id="btn-grad-next">
          ${isLast ? '🌸 卒業式を終える' : `次の卒業生へ（${idx + 2}/${grads.length}）→`}
        </button>
      </div>
    </div>
  `;

  const nextBtn = document.getElementById('btn-grad-next');
  if (nextBtn) {
    nextBtn.addEventListener('click', () => runAfterTap(() => {
      playSelectSE();
      if (!isLast) {
        state.pendingGraduationCeremony.currentIndex = idx + 1;
        saveState();
        renderGraduationOverlay();
      } else {
        state.pendingGraduationCeremony = null;
        saveState();
        renderAll();
      }
    }));
  }
}

function renderHomecomingOverlay() {
  const ov = document.getElementById('homecoming-overlay');
  if (!ov) return;
  const ev = state && state.pendingHomecoming;
  if (!ev || !titleScreenDismissed || !state.introDone || !state.schoolNameConfirmed || !state.advisorConfirmed || !state.homePref || state.pendingWeekReport || state.pendingNewYearReport || state.pendingRetireReport || state.pendingAdvisorWeekNotice || state.pendingDraftReport || state.pendingGraduationCeremony || state.pendingSeasonalEvent) {
    ov.classList.add('hidden');
    return;
  }
  const g = (state.graduates || []).find(x => x.id === ev.graduateId && x.gradYear === ev.gradYear)
    || (state.graduates || []).find(x => x.id === ev.graduateId);
  if (!g) {
    state.pendingHomecoming = null;
    ov.classList.add('hidden');
    return;
  }
  const career = g.career || GRADUATE_CAREER_DEFS.office;
  const fullPos = POS_FULL_NAME[g.pos] || g.pos;
  ov.classList.remove('hidden');
  ov.innerHTML = `
    <div class="week-report-card homecoming-card is-${ev.season || 'summer'}">
      <div class="homecoming-banner">
        <div class="homecoming-banner-sub">${escapeHtmlText(getMySchoolName(state))} ・ 卒業生が訪問！</div>
        <div class="homecoming-banner-main">${ev.icon || '🌸'} ${escapeHtmlText(ev.title || '帰省訪問')}</div>
      </div>
      <div class="homecoming-intro">${escapeHtmlText(ev.intro || '')}</div>
      <div class="homecoming-profile">
        <div class="homecoming-av-wrap">${renderAvatarSVG({ ...g, id: 0 }, 92)}</div>
        <div class="homecoming-name">${escapeHtmlText(g.name)}</div>
        <div class="homecoming-meta">${g.gradYear}年目卒業生 ／ 元${fullPos} ／ ♥好感度 ${getPlayerAffection(g)}</div>
        <div class="homecoming-career-pill ${career.badgeClass || ''}">
          <span>${career.icon || '🎓'}</span>
          <span>進路：${escapeHtmlText(career.title)}</span>
        </div>
        ${career.detail ? `<div class="homecoming-career-sub">${escapeHtmlText(career.detail)}</div>` : ''}
      </div>
      <div class="homecoming-quote-box">${escapeHtmlText(ev.quote || '「監督、お久しぶりです！」')}</div>
      <button type="button" class="btn-3d-primary" id="btn-homecoming-ok" style="width:100%; min-height:46px; font-size:14px;">また遊びにおいで！（閉じる）</button>
    </div>
  `;
  const okBtn = document.getElementById('btn-homecoming-ok');
  if (okBtn) {
    okBtn.addEventListener('click', () => runAfterTap(() => {
      state.pendingHomecoming = null;
      playSelectSE();
      saveState();
      renderAll();
    }));
  }
}


