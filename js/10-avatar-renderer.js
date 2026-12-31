const FaceSystem = (() => {
  const SIZE = 256;
  const SKIN_COLORS = [
    { base: '#FFF1E6', shadow: '#EED0BA' }, // 色白
    { base: '#FFE1C8', shadow: '#E4B898' }, // 標準
    { base: '#E9BA94', shadow: '#C8926A' }, // 小麦肌
    { base: '#C78D64', shadow: '#9E6640' }  // 褐色
  ];
  const HAIR_COLORS = [
    '#52382D', // ダークブラウン
    '#966642', // ライトブラウン
    '#30323D', // ブラック
    '#9A9AA6', // アッシュグレー
    '#E2E4EC', // シルバー・白髪
    '#F2D27C', // ブロンド・金髪
    '#E68442', // オレンジ
    '#CE4B52', // レッド・赤髪
    '#F08EAD', // ピンク
    '#4778CC', // ブルー・青髪
    '#459E70', // グリーン・緑髪
    '#8862B5', // パープル・紫髪
    '#734E3E'  // インナーカラー・メッシュ系ベース
  ];
  const EYE_COLORS = [
    { main: '#5A3A2C', dark: '#301C14', light: '#A87458' }, // ダークブラウン
    { main: '#9C663A', dark: '#5C3718', light: '#DDA672' }, // ライトブラウン
    { main: '#343642', dark: '#171820', light: '#7A7E94' }, // ブラック
    { main: '#6D7082', dark: '#3E404D', light: '#B4B8CC' }, // チャコールグレー
    { main: '#B0B8C8', dark: '#6E7688', light: '#E6ECF5' }, // シルバー
    { main: '#3268D4', dark: '#183780', light: '#7EB2FF' }, // ロイヤルブルー
    { main: '#42AEF0', dark: '#1C659C', light: '#9CE0FF' }, // スカイブルー
    { main: '#29427E', dark: '#132047', light: '#688AD4' }, // ネイビー
    { main: '#2EA86E', dark: '#155C38', light: '#7EE8B4' }, // エメラルド
    { main: '#2E7848', dark: '#164224', light: '#70C28C' }, // フォレスト
    { main: '#52C89E', dark: '#237558', light: '#A4F5D8' }, // ミント
    { main: '#D4384C', dark: '#7D1724', light: '#FF8A9A' }, // クリムゾン
    { main: '#E86238', dark: '#8F3114', light: '#FFA685' }, // バーミリオン
    { main: '#E4B432', dark: '#8C6810', light: '#FFE484' }, // ゴールド
    { main: '#CC7C2E', dark: '#7A4210', light: '#F5B876' }, // アンバー
    { main: '#E8CC3E', dark: '#947C14', light: '#FFF29C' }, // イエロー
    { main: '#824CC4', dark: '#462275', light: '#C499FF' }, // バイオレット
    { main: '#A682E6', dark: '#5E4299', light: '#DEC7FF' }, // ラベンダー
    { main: '#EB6696', dark: '#962E54', light: '#FFB0CC' }, // ローズピンク
    { main: '#F08880', dark: '#9E463E', light: '#FFC2BC' }  // コーラルピンク
  ];
  // 大きめのサイズを維持した6段階ランダム倍率
  const EYE_SCALES = [1.08, 1.04, 1.00, 0.96, 0.92, 0.88];
  const EYE_TYPES_COUNT = 17;
  const SPECIAL_TYPES_COUNT = 5; // 0:丸メガネ, 1:四角メガネ, 2:アンダーリム, 3:スポーツゴーグル, 4:金猫目(カラー固定)

  const imgCache = new Map();
  const composedCache = new Map();
  const renderingKeys = new Set();

  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function seededRand(seed) {
    let s = seed >>> 0;
    return () => {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  const HAIR_MAP = { ponytail: 0, twin: 1, bob: 2, short: 5, long: 6 };

  function ensureFace(p) {
    if (p && p.face && p.face.v === 5) return p.face;
    const seedKey = p ? `v5_${p.id || 0}_${p.name || 'p'}_${p.hair || ''}` : String(Math.random());
    const rnd = seededRand(hashStr(seedKey));
    const isSpecial = rnd() < 0.08;
    const isOddEye = !isSpecial && rnd() < 0.04;
    const baseEyeCol = Math.floor(rnd() * EYE_COLORS.length);
    const hairStyle = (p && p.hair && HAIR_MAP[p.hair] !== undefined && rnd() < 0.45)
      ? HAIR_MAP[p.hair]
      : Math.floor(rnd() * FACE_ASSETS.hairFront.length);
    const skinRoll = rnd();
    const skinColor = skinRoll < 0.30 ? 0 : (skinRoll < 0.72 ? 1 : (skinRoll < 0.90 ? 2 : 3));

    const hat = 0; // 帽子なし固定

    const face = {
      v: 5,
      shape: 0, // 普通の輪郭のみに固定
      skinColor,
      hairStyle,
      hairColor: Math.floor(rnd() * HAIR_COLORS.length),
      eyebrow: Math.floor(rnd() * FACE_ASSETS.brows.length),
      eyeStyle: Math.floor(rnd() * EYE_TYPES_COUNT),
      specialType: isSpecial ? Math.floor(rnd() * SPECIAL_TYPES_COUNT) : -1,
      eyeScale: EYE_SCALES[Math.floor(rnd() * EYE_SCALES.length)],
      eyeColorL: baseEyeCol,
      eyeColorR: isOddEye ? Math.floor(rnd() * EYE_COLORS.length) : baseEyeCol,
      mouth: Math.floor(rnd() * FACE_ASSETS.mouths.length),
      hat
    };
    if (p && typeof p === 'object') p.face = face;
    return face;
  }

  function faceKey(f) {
    return [
      'v5', f.skinColor, f.hairStyle, f.hairColor, f.eyebrow,
      f.eyeStyle, f.specialType, f.eyeScale,
      f.eyeColorL, f.eyeColorR, f.mouth, f.hat
    ].join('_');
  }

  function loadImg(src) {
    if (!src) return Promise.resolve(null);
    if (imgCache.has(src)) return imgCache.get(src);
    const pr = new Promise((resolve) => {
      const img = new Image();
      let done = false;
      const finish = (res, keepCache) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        img.onload = null;
        img.onerror = null;
        if (!keepCache) imgCache.delete(src);
        resolve(res);
      };
      const timer = setTimeout(() => finish(null, false), 3000);
      img.onload = () => finish(img, true);
      img.onerror = () => finish(null, false);
      img.src = src;
    });
    imgCache.set(src, pr);
    return pr;
  }

  function tintToCanvas(img, color) {
    const off = document.createElement('canvas');
    off.width = img.width; off.height = img.height;
    const octx = off.getContext('2d');
    octx.drawImage(img, 0, 0);
    if (color) {
      octx.globalCompositeOperation = 'multiply';
      octx.fillStyle = color;
      octx.fillRect(0, 0, off.width, off.height);
      octx.globalCompositeOperation = 'destination-in';
      octx.drawImage(img, 0, 0);
    }
    return off;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawFull(ctx, img, color, offsetY = 0, scale = 1.0) {
    if (!img) return;
    const src = color ? tintToCanvas(img, color) : img;
    const dw = SIZE * scale;
    const dh = SIZE * scale;
    const dx = (SIZE - dw) / 2;
    const dy = (SIZE - dh) / 2 + offsetY;
    ctx.drawImage(src, dx, dy, dw, dh);
  }

  // === 1. 首＆野球ユニフォーム襟 ===
  function drawNeckAndUniform(ctx, skinObj) {
    ctx.save();
    ctx.fillStyle = skinObj.base;
    ctx.strokeStyle = '#332420';
    ctx.lineWidth = 3.8;
    roundRectPath(ctx, 111, 196, 34, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = skinObj.shadow;
    ctx.beginPath();
    ctx.ellipse(128, 206, 17, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#243248';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(60, 256);
    ctx.quadraticCurveTo(64, 222, 104, 217);
    ctx.lineTo(128, 232);
    ctx.lineTo(152, 217);
    ctx.quadraticCurveTo(192, 222, 196, 256);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E3A6E';
    ctx.beginPath();
    ctx.moveTo(108, 217);
    ctx.lineTo(128, 233);
    ctx.lineTo(148, 217);
    ctx.lineTo(144, 237);
    ctx.lineTo(128, 244);
    ctx.lineTo(112, 237);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#1E3A6E';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(104, 219); ctx.lineTo(128, 240); ctx.lineTo(152, 219);
    ctx.moveTo(128, 240); ctx.lineTo(128, 256);
    ctx.stroke();
    ctx.restore();
  }

  // === 2. 普通の標準輪郭のみ（1パターン固定・前髪/帽子と完全一致する座標） ===
  function drawStandardFace(ctx, skinObj) {
    ctx.save();
    // 左右の耳
    ctx.fillStyle = skinObj.base;
    ctx.strokeStyle = '#332420';
    ctx.lineWidth = 4.0;
    for (const dir of [-1, 1]) {
      const ex = 128 + dir * 64;
      ctx.beginPath();
      ctx.ellipse(ex, 154, 9.5, 13.5, dir * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = skinObj.shadow;
      ctx.beginPath();
      ctx.ellipse(ex - dir * 1.5, 155, 4.2, 6.5, dir * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skinObj.base;
    }

    // 普通の可愛い標準輪郭（丸みのある自然なアニメ輪郭）
    ctx.beginPath();
    ctx.moveTo(64, 132);
    ctx.bezierCurveTo(64, 78, 90, 62, 128, 62);
    ctx.bezierCurveTo(166, 62, 192, 78, 192, 132);
    ctx.bezierCurveTo(192, 176, 164, 206, 128, 206);
    ctx.bezierCurveTo(92, 206, 64, 176, 64, 132);
    ctx.closePath();
    ctx.fillStyle = skinObj.base;
    ctx.fill();

    // 前髪落ち影
    ctx.save();
    ctx.clip();
    const grad = ctx.createLinearGradient(0, 86, 0, 138);
    grad.addColorStop(0, skinObj.shadow);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 0.40;
    ctx.fillStyle = grad;
    ctx.fillRect(60, 86, 136, 52);
    ctx.restore();

    // 輪郭線
    ctx.strokeStyle = '#332420';
    ctx.lineWidth = 4.2;
    ctx.stroke();

    // ふんわりほっぺチーク
    ctx.fillStyle = 'rgba(255, 124, 140, 0.30)';
    ctx.beginPath(); ctx.ellipse(84, 175, 12, 6.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(172, 175, 12, 6.2, 0, 0, Math.PI * 2); ctx.fill();

    // さりげない小さな鼻点
    ctx.fillStyle = skinObj.shadow;
    ctx.beginPath(); ctx.arc(128, 170, 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // === 3. 大きな目＆大きな瞳（16種＋特殊猫目） ===
  function drawBigAnimeEye(ctx, cx, cy, isRight, style, colObj, scale, isCatSpecial) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    const dir = isRight ? 1 : -1;

    // 閉じ目系（10:左ウィンク, 11:右ウィンク, 12:にっこり両目閉じ）
    const isClosed = (style === 12) || (style === 10 && !isRight) || (style === 11 && isRight);
    if (isClosed && !isCatSpecial) {
      ctx.strokeStyle = '#2B1B17';
      ctx.lineWidth = 5.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.quadraticCurveTo(0, -11, 18, 4);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 大きめの白目＆さらに大きな瞳（虹彩）
    let rx = 19.5, ry = 20.5;
    let irx = 15.2, iry = 17.8;
    let tilt = 0;
    let lidCut = 0;
    let extraShine = false;
    let lowerLash = false;
    let eyeBlack = false;

    switch (style) {
      case 0: rx = 19.5; ry = 20.8; irx = 15.2; iry = 18.0; break; // 元気丸目
      case 1: rx = 20.5; ry = 22.0; irx = 16.0; iry = 19.0; extraShine = true; break; // 大丸目パッチリ
      case 2: rx = 19.8; ry = 20.2; irx = 15.4; iry = 17.8; tilt = 3.2; break; // ふんわりタレ目
      case 3: rx = 20.0; ry = 21.2; irx = 15.6; iry = 18.4; tilt = 4.0; lowerLash = true; break; // おっとりタレ目
      case 4: rx = 19.8; ry = 19.2; irx = 15.0; iry = 17.0; tilt = -3.4; break; // キリッとツリ目
      case 5: rx = 20.2; ry = 18.2; irx = 14.8; iry = 16.2; tilt = -4.2; lidCut = 3.5; break; // クールシャープ
      case 6: rx = 20.2; ry = 17.8; irx = 15.2; iry = 16.5; lidCut = 7.5; break; // ジト目（瞳大）
      case 7: rx = 20.5; ry = 21.8; irx = 16.2; iry = 19.2; extraShine = true; lowerLash = true; break; // うるうる目
      case 8: rx = 20.0; ry = 19.8; irx = 15.4; iry = 17.5; tilt = -2.4; lowerLash = true; break; // 猫目風まつげ
      case 9: rx = 20.2; ry = 19.2; irx = 15.2; iry = 17.2; tilt = -1.2; break; // アーモンド目
      case 10: case 11: rx = 19.8; ry = 21.2; irx = 15.8; iry = 18.4; extraShine = true; break; // ウィンク片目
      case 13: rx = 20.0; ry = 21.6; irx = 15.8; iry = 18.8; lowerLash = true; break; // 下まつげパッチリ
      case 14: rx = 19.6; ry = 20.5; irx = 15.4; iry = 18.0; tilt = 1.6; break; // 優しげ丸目
      case 15: rx = 20.0; ry = 18.8; irx = 15.0; iry = 16.8; tilt = -3.8; lowerLash = true; break; // 強気ツリ目
      default: rx = 19.8; ry = 20.5; irx = 15.4; iry = 18.0; eyeBlack = true; break; // アイブラック付き
    }

    if (isCatSpecial) {
      rx = 20.2; ry = 19.2; irx = 15.6; iry = 17.2; tilt = -3.5; lidCut = 0;
      colObj = { main: '#E8B828', dark: '#8A6008', light: '#FFF08A' }; // カラー固定（金猫目）
    }

    // 白目クリップ領域
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, dir * tilt * 0.04, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();

    // 白目上部の淡い影
    ctx.fillStyle = 'rgba(180, 195, 222, 0.45)';
    ctx.fillRect(-rx - 4, -ry - 4, (rx + 4) * 2, ry * 0.55 + lidCut);

    // 大きな瞳（虹彩）本体
    const iy = 0.8 + lidCut * 0.14;
    const irisGrad = ctx.createLinearGradient(0, iy - iry, 0, iy + iry);
    irisGrad.addColorStop(0.0, colObj.dark);
    irisGrad.addColorStop(0.45, colObj.main);
    irisGrad.addColorStop(1.0, colObj.light);

    ctx.beginPath();
    ctx.ellipse(0, iy, irx, iry, 0, 0, Math.PI * 2);
    ctx.fillStyle = irisGrad;
    ctx.fill();

    // 瞳のフチ
    ctx.strokeStyle = colObj.dark;
    ctx.lineWidth = 2.8;
    ctx.stroke();

    // 瞳孔
    ctx.fillStyle = '#1B1214';
    ctx.beginPath();
    if (isCatSpecial) {
      ctx.ellipse(0, iy, 3.8, iry * 0.72, 0, 0, Math.PI * 2);
    } else {
      ctx.ellipse(0, iy + 0.4, irx * 0.46, iry * 0.45, 0, 0, Math.PI * 2);
    }
    ctx.fill();

    // 瞳下部の明るい三日月反射光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.50)';
    ctx.beginPath();
    ctx.ellipse(0, iy + iry * 0.52, irx * 0.60, iry * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // 白ハイライト（左上大＋右下小）
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-irx * 0.40, iy - iry * 0.38, 5.2, 4.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(irx * 0.40, iy + iry * 0.36, extraShine ? 3.0 : 2.3, 0, Math.PI * 2);
    ctx.fill();
    if (extraShine) {
      ctx.beginPath();
      ctx.arc(-irx * 0.10, iy - iry * 0.62, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 上まつげ（太く可愛いアニメライン）
    const topY = -ry + lidCut;
    ctx.strokeStyle = '#2B1B17';
    ctx.lineWidth = 5.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const outerX = dir * (rx + 2.5);
    const innerX = -dir * (rx - 1.5);
    const outerY = topY + 7.2 + tilt * 1.1;
    const innerY = topY + 7.2 - tilt * 0.5;
    ctx.moveTo(innerX, innerY);
    ctx.quadraticCurveTo(0, topY - 4.8, outerX, outerY);
    ctx.stroke();

    // 目尻のさりげない跳ねまつげ
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(outerX - dir * 2, outerY);
    ctx.lineTo(outerX + dir * 3.8, outerY - (tilt > 2 ? -1 : 3.2));
    ctx.stroke();

    // 二重ライン
    ctx.strokeStyle = 'rgba(70, 42, 34, 0.55)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(innerX * 0.72, topY - 4.8);
    ctx.quadraticCurveTo(0, topY - 9.8, outerX * 0.72, topY - 3.8 + tilt * 0.4);
    ctx.stroke();

    // 下ライン
    ctx.strokeStyle = 'rgba(55, 34, 28, 0.75)';
    ctx.lineWidth = lowerLash ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.55, ry - 1.2);
    ctx.quadraticCurveTo(0, ry + 2.2, rx * 0.55, ry - 1.2);
    ctx.stroke();

    // アイブラック（目の下）
    if (eyeBlack) {
      ctx.fillStyle = '#22242A';
      roundRectPath(ctx, -11, ry + 5, 22, 5.5, 2.5);
      ctx.fill();
    }

    ctx.restore();
  }

  // === 4. 特殊メガネ・ゴーグル（カラー固定・大きな目の上に自然に装着） ===
  function drawSpecialGlasses(ctx, spType) {
    if (spType < 0 || spType > 3) return;
    ctx.save();
    if (spType === 0) { // 丸メガネ
      ctx.strokeStyle = '#332C2A';
      ctx.lineWidth = 4.0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      for (const gx of [96, 160]) {
        ctx.beginPath(); ctx.arc(gx, 152, 24.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(120.5, 150); ctx.quadraticCurveTo(128, 146, 135.5, 150); ctx.stroke();
    } else if (spType === 1) { // 四角メガネ
      ctx.strokeStyle = '#282A36';
      ctx.lineWidth = 4.4;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      for (const gx of [96, 160]) {
        roundRectPath(ctx, gx - 25, 131, 50, 40, 8); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(121, 147); ctx.lineTo(135, 147); ctx.stroke();
    } else if (spType === 2) { // アンダーリム
      ctx.strokeStyle = '#C83B4A';
      ctx.lineWidth = 3.8;
      for (const gx of [96, 160]) {
        ctx.beginPath();
        ctx.moveTo(gx - 23, 152);
        ctx.quadraticCurveTo(gx - 22, 173, gx, 173);
        ctx.quadraticCurveTo(gx + 22, 173, gx + 23, 152);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(119, 152); ctx.lineTo(137, 152); ctx.stroke();
    } else if (spType === 3) { // スポーツゴーグル
      ctx.strokeStyle = '#24344C';
      ctx.lineWidth = 5.0;
      ctx.fillStyle = 'rgba(170, 220, 255, 0.26)';
      for (const gx of [96, 160]) {
        roundRectPath(ctx, gx - 26, 129, 52, 42, 14); ctx.fill(); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(122, 148); ctx.lineTo(134, 148); ctx.stroke();
    }
    ctx.restore();
  }

  async function composeFace(f) {
    const key = faceKey(f);
    if (composedCache.has(key)) return composedCache.get(key);
    if (renderingKeys.has(key)) return null;
    renderingKeys.add(key);
    try {
      const [hairB, mouth, brow, hairF, hat] = await Promise.all([
        loadImg(FACE_ASSETS.hairBack[f.hairStyle % FACE_ASSETS.hairBack.length]),
        loadImg(FACE_ASSETS.mouths[f.mouth % FACE_ASSETS.mouths.length]),
        loadImg(FACE_ASSETS.brows[f.eyebrow % FACE_ASSETS.brows.length]),
        loadImg(FACE_ASSETS.hairFront[f.hairStyle % FACE_ASSETS.hairFront.length]),
        null
      ]);

      const canvas = document.createElement('canvas');
      canvas.width = SIZE; canvas.height = SIZE;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      const skinObj = SKIN_COLORS[f.skinColor % SKIN_COLORS.length];
      const hairCol = HAIR_COLORS[f.hairColor % HAIR_COLORS.length];
      const scale = f.eyeScale || 1.0;
      const isCatSpecial = f.specialType === 4;

      // 1. 後ろ髪
      drawFull(ctx, hairB, hairCol, 4, 0.96);
      // 2. 首・ユニフォーム襟
      drawNeckAndUniform(ctx, skinObj);
      // 3. 普通の標準輪郭のみ（肌色4色）
      drawStandardFace(ctx, skinObj);
      // 4. 大きな目＆大きな瞳（20色＋オッドアイ＋6段階サイズ）
      const colL = EYE_COLORS[f.eyeColorL % EYE_COLORS.length];
      const colR = EYE_COLORS[f.eyeColorR % EYE_COLORS.length];
      drawBigAnimeEye(ctx, 96, 152, false, f.eyeStyle, colL, scale, isCatSpecial);
      drawBigAnimeEye(ctx, 160, 152, true, f.eyeStyle, colR, scale, isCatSpecial);
      // 5. 口（12種）
      drawFull(ctx, mouth, null, 2);
      // 6. 前髪（16種×13色：大きな目が隠れないようわずかに上寄せ）
      drawFull(ctx, hairF, hairCol, 2, 0.96);
      // 7. 眉毛（12種・大きな目の上に自然に配置）
      ctx.save();
      ctx.globalAlpha = 0.85;
      drawFull(ctx, brow, null, -4, 1.0);
      ctx.restore();
      // 8. 特殊メガネ・ゴーグル（カラー固定）
      drawSpecialGlasses(ctx, f.specialType);
      // 9. 帽子・ヘルメット・リボン
      // 帽子なし

      const url = canvas.toDataURL('image/png');
      if (!url || url === 'data:,') return null;
      composedCache.set(key, url);

      document.querySelectorAll(`img[data-face-key="${key}"]`).forEach((el) => {
        el.src = url;
        el.style.opacity = '1';
      });
      return url;
    } catch (err) {
      return null;
    } finally {
      renderingKeys.delete(key);
    }
  }

  function generateRandomFace() { return ensureFace({}); }
  return { ensureFace, generateRandomFace, faceKey, composeFace, composedCache };
})();

function renderAvatarSVG(p, size) {
  const s = size || 44;
  const f = FaceSystem.ensureFace(p);
  const key = FaceSystem.faceKey(f);
  const cached = FaceSystem.composedCache.get(key);
  if (!cached) {
    setTimeout(() => FaceSystem.composeFace(f), 0);
  }
  const blank = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const imgTag = `<img data-face-key="${key}" src="${cached || blank}" width="${s}" height="${s}" alt="" style="width:${s}px;height:${s}px;border-radius: var(--radius-sm);background:linear-gradient(180deg,#dce8fa 0%,#f5f8ff 100%);border:1.5px solid #cbd8ec;flex-shrink:0;object-fit:contain;display:inline-block;vertical-align:middle;transition:opacity .12s;opacity:${cached ? '1' : '0.4'};">`;
  if (p && typeof p.id === 'number' && p.id > 0) {
    return `<span class="avatar-tap tap-bounce" data-avatar-pid="${p.id}" role="button" title="タップで選手詳細">${imgTag}</span>`;
  }
  return imgTag;
}

function addLog(text, type) {
  state.logs.unshift({ text: `[${getCalendarLabel(state.weekIndex)}] ${text}`, type: type || 'normal' });
  if (state.logs.length > 25) state.logs.pop();
}

function generatePrefectureScouts(pref) {
  const lastNames = ['綾瀬', '黒木', '宮本', '五十嵐', '新井', '望月', '神崎', '結城', '櫻井', '松永', '天野', '椎名'];
  const firstNames = ['まどか', 'りんか', '沙羅', '燃', 'くるみ', '美羽', '葵', '琴葉', '菜々子', '紗希', '千尋', '結愛'];
  const hairs = ['ponytail', 'bob', 'short', 'long', 'twin'];
  const hairColors = ['#23293a', '#3b2b27', '#4a3228', '#22222c', '#5c3b2e'];
  const skins = ['#fde2cf', '#fce0cc', '#ffe7d6', '#fadcc6'];
  const personalities = ['熱血', 'クール', '真面目', 'お調子者'];
  const trendId = getPrefTrendId(pref);
  const positions = trendId === 'pitcher'
    ? ['投', '投', '投', '捕', '遊', '中']
    : ['投', '投', '捕', '遊', '三', '中'];
  const traits = {
    '投': ['好投手', '本格派', '技巧派'],
    '捕': ['強肩捕手', '頭脳派'],
    '遊': ['俊足巧打', '守備職人'],
    '三': ['強打者', '長打力◎'],
    '中': ['俊足', '広角打法']
  };
  const clamp = (v, lo) => Math.max(lo, Math.min(99, v));
  const list = [];
  for (let i = 0; i < 6; i++) {
    const pos = positions[i];
    const isPit = pos === '投';
    const ln = lastNames[(pref.charCodeAt(0) + i * 3) % lastNames.length];
    const fn = firstNames[(pref.charCodeAt(pref.length - 1) + i * 5) % firstNames.length];
    const base = 52 + Math.floor(Math.random() * 24);
    const trArr = traits[pos] || ['好素材'];
    const trait = trArr[i % trArr.length];
    const baseObj = {
      id: -(1000 + i + Math.floor(Math.random() * 90000)),
      name: `${ln} ${fn}`,
      school: `${pref}立第${i + 1}中`,
      pref,
      grade: 3,
      pos,
      role: isPit ? 'pitcher' : 'fielder',
      personality: personalities[(i + pref.length) % personalities.length],
      trait,
      rank: getRank(base + 4),
      affinity: 0,
      committed: false,
      hair: hairs[i % hairs.length],
      hairColor: hairColors[i % hairColors.length],
      skin: skins[i % skins.length]
    };
    if (isPit) {
      const bVal = (2 + Math.floor(Math.random() * 3)) * 10 + Math.floor(Math.random() * 7);
      baseObj.velocity = base + Math.floor(Math.random() * 10);
      baseObj.control = base + Math.floor(Math.random() * 8) - 2;
      baseObj.stamina = base + Math.floor(Math.random() * 8) - 2;
      baseObj.breakingVal = bVal;
      if (trendId === 'pitcher') {
        baseObj.velocity += 4;
        baseObj.control += 4;
        baseObj.stamina += 4;
        baseObj.breakingVal += 4;
      } else if (trendId === 'balance') {
        baseObj.velocity += 2;
        baseObj.control += 2;
        baseObj.stamina += 2;
        baseObj.breakingVal += 2;
      } else if (trendId === 'unique') {
        const pKeys = ['velocity', 'control', 'stamina', 'breakingVal'];
        const pickKey = pKeys[Math.floor(Math.random() * pKeys.length)];
        pKeys.forEach(k => { baseObj[k] += (k === pickKey ? 10 : -2); });
      }
      baseObj.velocity = clamp(baseObj.velocity, 1);
      baseObj.control = clamp(baseObj.control, 1);
      baseObj.stamina = clamp(baseObj.stamina, 1);
      baseObj.breakingVal = clamp(baseObj.breakingVal, 11);
      baseObj.pitches = ['st'];
      syncPitchArray(baseObj);
    } else {
      baseObj.power = base + Math.floor(Math.random() * 12) - 4;
      baseObj.meet = base + Math.floor(Math.random() * 12) - 2;
      baseObj.speed = base + Math.floor(Math.random() * 12) - 2;
      baseObj.defense = base + Math.floor(Math.random() * 10) - 3;
      if (trendId === 'batting') {
        baseObj.meet += 5;
        baseObj.power += 5;
        baseObj.defense -= 3;
      } else if (trendId === 'defense') {
        baseObj.speed += 5;
        baseObj.defense += 5;
        baseObj.meet -= 3;
        baseObj.power -= 3;
      } else if (trendId === 'balance') {
        baseObj.power += 2;
        baseObj.meet += 2;
        baseObj.speed += 2;
        baseObj.defense += 2;
      } else if (trendId === 'unique') {
        const fKeys = ['power', 'meet', 'speed', 'defense'];
        const pickKey = fKeys[Math.floor(Math.random() * fKeys.length)];
        fKeys.forEach(k => { baseObj[k] += (k === pickKey ? 10 : -2); });
      }
      baseObj.power = clamp(baseObj.power, 1);
      baseObj.meet = clamp(baseObj.meet, 1);
      baseObj.speed = clamp(baseObj.speed, 1);
      baseObj.defense = clamp(baseObj.defense, 1);
    }
    baseObj.rank = getRank(getPlayerOverall(baseObj));
    ensurePlayerSubAndHands(baseObj);
    list.push(baseObj);
  }
  return list;
}

function getPrefectureScouts(pref) {
  if (!state.prefectureScouts[pref] || !Array.isArray(state.prefectureScouts[pref]) || state.prefectureScouts[pref].length !== 6) {
    state.prefectureScouts[pref] = generatePrefectureScouts(pref);
  }
  return state.prefectureScouts[pref];
}

function advanceToNextWeek(opts) {
  const isSkip = Boolean(opts && opts.isSkip);
  const prevWeekLabel = getCalendarLabel(state.weekIndex);
  const prevYear = Math.floor(state.weekIndex / 48) + 1;
  const prevActions = Array.isArray(state.weekActions) ? [...state.weekActions] : [];
  state.weekActions = [];
  state.weekIndex += 1;
  const nextYear = Math.floor(state.weekIndex / 48) + 1;
  state.ap = 4;
  state.fixedTournamentDoneWeek = null;
  state.pendingPracticeOpp = null;
  state.subMode = null;
  if (nextYear !== prevYear) {
    state.pendingWeekReport = null;
    state.pendingNewYearReport = buildNewYearReportPlan(nextYear);
    playTone(740, 0.12);
    saveState();
    renderAll();
    return;
  }

  // 平日自動練習（内部小数に加算・調子倍率適用）
  const growths = [];
  const bonus = (getFacilityLevel(state.schoolRank) - 1) * 0.05;
  state.players.forEach(p => {
    const changes = [];
    const condMult = getConditionMult(p);
    const rollSmall = () => Math.round((0.1 + Math.random() * 0.25 + bonus) * condMult * 10) / 10;
    if (p.role === 'pitcher') {
      if (Math.random() < 0.7 && p.velocity < 99) {
        const d = rollSmall();
        addStatFloat(p, 'velocity', d);
        changes.push(`球速+${d.toFixed(1)}`);
      }
      if (Math.random() < 0.65 && p.control < 99) {
        const d = rollSmall();
        addStatFloat(p, 'control', d);
        changes.push(`制球+${d.toFixed(1)}`);
      }
      if (Math.random() < 0.55 && p.stamina < 99) {
        const d = rollSmall();
        addStatFloat(p, 'stamina', d);
        changes.push(`スタミナ+${d.toFixed(1)}`);
      }
      if (Math.random() < 0.55 && p.breakingVal < 99) {
        const d = rollSmall();
        const res = addStatFloat(p, 'breakingVal', d);
        changes.push(`変化球+${d.toFixed(1)}${res.learned.length ? `(新:${res.learned.join(',')})` : ''}`);
      }
    } else {
      if (Math.random() < 0.7 && p.meet < 99) {
        const d = rollSmall();
        addStatFloat(p, 'meet', d);
        changes.push(`ミート+${d.toFixed(1)}`);
      }
      if (Math.random() < 0.6 && p.power < 99) {
        const d = rollSmall();
        addStatFloat(p, 'power', d);
        changes.push(`パワー+${d.toFixed(1)}`);
      }
      if (Math.random() < 0.5 && p.speed < 99) {
        const d = rollSmall();
        addStatFloat(p, 'speed', d);
        changes.push(`走力+${d.toFixed(1)}`);
      }
      if (Math.random() < 0.6 && p.defense < 99) {
        const d = rollSmall();
        addStatFloat(p, 'defense', d);
        changes.push(`守備+${d.toFixed(1)}`);
      }
    }
    if (changes.length > 0) {
      growths.push({ name: p.name, changes });
    }
  });

  // 週替わりの調子変動（ランダムに1段階・中心寄り確率）
  const condChanges = [];
  state.players.forEach(p => {
    const oldC = getPlayerCondition(p);
    const newC = rollNextCondition(oldC);
    p.condition = newC;
    if (newC !== oldC) {
      const info = CONDITION_LEVELS[newC];
      condChanges.push({ name: p.name, condId: newC, label: info.label, arrow: info.arrow, color: info.color });
    }
    if ((state.weekIndex % 4) === 0 || !Array.isArray(p.growthHistory) || p.growthHistory.length === 0) {
      recordPlayerGrowthSnapshot(p, state.weekIndex);
    }
  });

  let triggerMatch = null;
  let scheduleText = '平日は自動練習が進行し、土日に4回行動できます。';
  const weekInYear = state.weekIndex % 48;
  const prefInfo = getPrefTournamentWeekInfo(state.weekIndex, state);
  if (prefInfo && prefInfo.match) {
    scheduleText = `【${prefInfo.eventName} ${prefInfo.match.roundLabel}】の週です！ホームの大会ボタンから試合に挑みましょう。`;
  } else {
    const scheduledEv = getScheduledEventForWeek(weekInYear, state);
    const seasonalEv = getSeasonalEventDefForWeek(weekInYear);
    const hasGradForCurYear = Array.isArray(state.graduates) && state.graduates.some(g => g && g.gradYear === nextYear);
    if (scheduledEv) {
      scheduleText = scheduledEv.scheduleText;
    } else if (seasonalEv) {
      scheduleText = seasonalEv.scheduleNotice;
    } else if (weekInYear === 42 && hasGradForCurYear) {
      scheduleText = '📣 今週は【プロ野球ドラフト会議】です！（OKで指名発表へ）';
    } else if (weekInYear === 44 && hasGradForCurYear) {
      scheduleText = '🌸 今週は【卒業式】です！（OKで3年生の進路を見送りましょう）';
    }
  }

  const nextWeekLabel = getCalendarLabel(state.weekIndex);
  addLog(`${nextWeekLabel}へ進行。平日練習で${growths.length}名が成長！`, 'normal');
  state.pendingWeekReport = {
    prevWeekLabel,
    nextWeekLabel,
    prevActions,
    scheduleText,
    growths,
    condChanges,
    triggerMatch
  };
  playTone(660, 0.1);
  saveState();
  renderAll();
}

function getHeroSpeech(hero, weekIdx) {
  if (!hero) return '「監督！今週も気合い入れて練習しましょう！」';
  const m = Math.floor(weekIdx / 4) % 12;
  const seasonLines = m <= 2
    ? ['「春の風を感じますね！基礎からしっかり固めましょう！」', '「新学期のスタート、いい雰囲気で練習できてます！」']
    : m <= 5
      ? ['「夏本番！一球一打に魂を込めていきます！」', '「暑さに負けず、最高の夏にしましょうね！」']
      : m <= 8
        ? ['「秋風に乗って、チームの一体感がさらに高まってます！」', '「実りの秋、練習の成果を試合で出したいです！」']
        : ['「冬場の走り込みが春に咲きます。頑張りましょう！」', '「寒い日こそ声を出して盛り上げていきます！」'];
  const roleLine = hero.role === 'pitcher'
    ? '「今日のブルペン、かなりキレてますよ。任せてください！」'
    : '「バットがしっかり振れてます！次の試合も打ちますよ！」';
  const pool = [...seasonLines, roleLine, '「監督！今週も気合い入れて練習しましょう！」'];
  return pool[(weekIdx + hero.id) % pool.length];
}

