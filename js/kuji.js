// ═══════════════════════ 미유쿠지 (크리스마스 에디션 · 지류 전용) ═══════════════════════
const KUJI_STORAGE_KEY = "meyouKujiState_v3";

// 숫자는 금박 레터링 이미지(assets/kuji/numbers/number-0~9.png)로 표시
const USE_DIGIT_IMAGES = true;
function renderTicketNumber(n) {
  const num = String(n).padStart(2, "0");
  if (!USE_DIGIT_IMAGES) return num;
  return num
    .split("")
    .map((d) => '<img src="assets/kuji/numbers/number-' + d + '.png" alt="' + d + '">')
    .join("");
}

// ── 효과음 프리셋 (Web Audio API로 직접 합성, 외부 파일/라이선스 불필요) ──
let kujiAudioCtx = null;
function getAudioCtx() {
  if (!kujiAudioCtx) kujiAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return kujiAudioCtx;
}
function tone(ctx, { freq, start, dur, type = "sine", gain = 0.25, freqEnd = null }) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, start + dur);
  g.gain.setValueAtTime(0, start);
  g.gain.linearRampToValueAtTime(gain, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}
function noiseBurst(ctx, { start, dur, gain = 0.2 }) {
  const bufferSize = ctx.sampleRate * dur;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, start);
  src.connect(g).connect(ctx.destination);
  src.start(start);
}

const KUJI_SOUNDS = [
  { id: 1, name: "통통 (팝)", play: (ctx, t) => tone(ctx, { freq: 440, freqEnd: 660, start: t, dur: 0.15, type: "sine" }) },
  { id: 2, name: "반짝 차임", play: (ctx, t) => { [523, 659, 784].forEach((f, i) => tone(ctx, { freq: f, start: t + i * 0.09, dur: 0.25, type: "triangle", gain: 0.2 })); } },
  { id: 3, name: "두근 북소리", play: (ctx, t) => { for (let i = 0; i < 6; i++) tone(ctx, { freq: 90, start: t + i * 0.1, dur: 0.07, type: "square", gain: 0.18 }); } },
  { id: 4, name: "짜잔 팡파레", play: (ctx, t) => { [392, 494, 587, 784].forEach((f, i) => tone(ctx, { freq: f, start: t + i * 0.08, dur: 0.35, type: "sawtooth", gain: 0.15 })); } },
  { id: 5, name: "띠링 벨", play: (ctx, t) => tone(ctx, { freq: 1046, start: t, dur: 0.6, type: "sine", gain: 0.22 }) },
  { id: 6, name: "통통통", play: (ctx, t) => { [440, 523, 659].forEach((f, i) => tone(ctx, { freq: f, start: t + i * 0.12, dur: 0.12, type: "sine", gain: 0.22 })); } },
  { id: 7, name: "휘리릭", play: (ctx, t) => tone(ctx, { freq: 200, freqEnd: 1200, start: t, dur: 0.35, type: "sine", gain: 0.2 }) },
  { id: 8, name: "두구두구", play: (ctx, t) => { for (let i = 0; i < 8; i++) tone(ctx, { freq: 110, start: t + i * 0.07, dur: 0.06, type: "triangle", gain: 0.12 }); } },
  { id: 9, name: "축포 빵", play: (ctx, t) => { noiseBurst(ctx, { start: t, dur: 0.25, gain: 0.18 }); tone(ctx, { freq: 660, start: t, dur: 0.2, type: "sine", gain: 0.2 }); } },
  { id: 10, name: "무음(없음)", play: () => {} },
];

function playKujiSound(id) {
  const preset = KUJI_SOUNDS.find((s) => s.id === id);
  if (!preset) return;
  const ctx = getAudioCtx();
  if (ctx.state === "suspended") ctx.resume();
  preset.play(ctx, ctx.currentTime);
}

// 1~7등 전용 연출 이미지 (인덱스 0=1등 제일 화려함 ~ 6=7등 가장 수수함)
const FX_BY_RANK = [
  "assets/kuji/fx-rank1-grand.png",
  "assets/kuji/fx-rank2-radiant.png",
  "assets/kuji/fx-rank3-burst.png",
  "assets/kuji/fx-rank4-shimmer.png",
  "assets/kuji/fx-rank5-soft.png",
  "assets/kuji/fx-rank6-basic.png",
  "assets/kuji/fx-rank7-plain.png",
];
// 등수와 무관하게 다 뜯긴 직후 공통으로 2초간 재생되는 "뭐가 나올지" 긴장감 연출
const FX_ANTICIPATION_IMAGE = "assets/kuji/fx-anticipation-charge.png";
const FX_LASTONE_IMAGE = "assets/kuji/fx-lastone-starburst.png";
// 결과 카드에 보여줄 등수별 상품 비주얼 (추상적인 구슬 대신 선물/트로피 느낌)
const PRIZE_CARD_IMAGES = [
  "assets/kuji/prize-card-rank1.png",
  "assets/kuji/prize-card-rank2.png",
  "assets/kuji/prize-card-rank3.png",
  "assets/kuji/prize-card-rank4.png",
  "assets/kuji/prize-card-rank5.png",
  "assets/kuji/prize-card-rank6.png",
  "assets/kuji/prize-card-rank7.png",
];
const KT_ANTICIPATION_DURATION = 2000;

// 설정된 등수 수가 7 이하면 1등=1단계...그대로 매핑, 7 초과면 비례로 7단계에 분배
function mapTierToVisualRank(tier) {
  const idx = kujiState.tiers.findIndex((t) => t.id === tier.id);
  const total = kujiState.tiers.length;
  if (total <= 7) return Math.min(7, idx + 1);
  const ratio = idx / (total - 1);
  return Math.max(1, Math.min(7, Math.round(1 + ratio * 6)));
}

// ── 상태 관리 ──
let kujiState = null;

function loadKujiState() {
  try {
    const raw = localStorage.getItem(KUJI_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}
function saveKujiState() {
  localStorage.setItem(KUJI_STORAGE_KEY, JSON.stringify(kujiState));
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildPoolFromTiers(tiers) {
  const pool = [];
  tiers.forEach((tier) => {
    for (let i = 0; i < tier.qtyTotal; i++) pool.push(tier.id);
  });
  return shuffle(pool);
}

function freshRunState(config) {
  const pool = buildPoolFromTiers(config.tiers);
  const tiers = config.tiers.map((t) => ({ ...t, qtyRemaining: t.qtyTotal }));
  return {
    tiers,
    soundId: config.soundId,
    ticketPool: pool, // 각 슬롯의 비밀 등수. 배열 인덱스 = 화면상 티켓 위치.
    ticketDrawn: pool.map(() => false),
    drawnCount: 0,
    totalCount: pool.length,
    lastOneTierIds: [],
  };
}

// ── 화면 전환 ──
function showStep(stepId) {
  document.querySelectorAll(".kuji-step").forEach((el) => (el.style.display = "none"));
  document.getElementById(stepId).style.display = "";
}

// ══════════ 세팅 화면 ══════════
let pendingTierCount = 3;
let pendingSoundId = 1;

function renderTierCountButtons() {
  const wrap = document.getElementById("kuji-tier-count-btns");
  wrap.innerHTML = "";
  for (let n = 1; n <= 10; n++) {
    const btn = document.createElement("button");
    btn.className = "kuji-count-btn" + (n === pendingTierCount ? " active" : "");
    btn.textContent = n;
    btn.addEventListener("click", () => {
      pendingTierCount = n;
      renderTierCountButtons();
      renderTierRows(n);
    });
    wrap.appendChild(btn);
  }
}

function renderTierRows(count) {
  const wrap = document.getElementById("kuji-tier-rows");
  const prevValues = Array.from(wrap.querySelectorAll(".kuji-tier-row")).map((row) => ({
    qty: row.querySelector(".kuji-qty-input").value,
    name: row.querySelector(".kuji-name-input").value,
  }));
  wrap.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const row = document.createElement("div");
    row.className = "kuji-tier-row";
    const rankLabel = i === 0 ? "1등" : i + 1 + "등";
    row.innerHTML =
      '<div class="kuji-tier-rank">' + rankLabel + "</div>" +
      '<input class="kuji-qty-input" type="number" min="1" value="' + (prevValues[i]?.qty || 1) + '" placeholder="수량">' +
      '<input class="kuji-name-input" type="text" value="' + (prevValues[i]?.name || "") + '" placeholder="상품명을 적어주세요">';
    wrap.appendChild(row);
  }
}

function renderSoundGrid() {
  const wrap = document.getElementById("kuji-sound-grid");
  wrap.innerHTML = "";
  KUJI_SOUNDS.forEach((s) => {
    const chip = document.createElement("div");
    chip.className = "kuji-sound-chip" + (s.id === pendingSoundId ? " active" : "");
    chip.innerHTML =
      '<span class="kuji-sound-num">' + s.id + "</span>" +
      '<span class="kuji-sound-play">▶</span>' +
      '<span class="kuji-sound-name">' + s.name + "</span>";
    chip.addEventListener("click", () => {
      pendingSoundId = s.id;
      renderSoundGrid();
      playKujiSound(s.id);
    });
    wrap.appendChild(chip);
  });
}

document.getElementById("kuji-start-btn").addEventListener("click", () => {
  const rows = document.querySelectorAll(".kuji-tier-row");
  const tiers = Array.from(rows).map((row, idx) => ({
    id: "t" + idx,
    label: idx === 0 ? "1등" : idx + 1 + "등",
    qtyTotal: Math.max(1, parseInt(row.querySelector(".kuji-qty-input").value, 10) || 1),
    prizeName: row.querySelector(".kuji-name-input").value.trim() || "미정 상품",
  }));
  kujiState = freshRunState({ tiers, soundId: pendingSoundId });
  saveKujiState();
  enterPlayScreen();
});

// ══════════ 뽑기 화면 ══════════
function tierById(id) {
  return kujiState.tiers.find((t) => t.id === id);
}

function enterPlayScreen() {
  showStep("kuji-step-play");
  document.querySelector(".kuji-nav").style.display = "none";
  document.querySelector(".kuji-page-wrap").classList.add("kuji-play-mode");
  renderStockLabel();
  renderTierFilter();
  renderTicketBoard();
}

function renderStockLabel() {
  const remaining = kujiState.totalCount - kujiState.drawnCount;
  document.getElementById("kuji-stock-remaining").textContent = remaining;
  document.getElementById("kuji-stock-total").textContent = kujiState.totalCount;
}

// 등수별 남은 수량은 참가자에게 스포일러가 될 수 있어 기본적으로 블러 처리,
// 클릭하면 보이고 다시 클릭하면 다시 블러(사다리 페이지의 상품 블러와 동일한 패턴)
let kujiTierBlurOn = true;
function kujiToggleTierBlur() {
  kujiTierBlurOn = !kujiTierBlurOn;
  const wrap = document.getElementById("kuji-tier-filter");
  wrap.classList.toggle("blur-on", kujiTierBlurOn);
  const hint = document.getElementById("kuji-tier-blur-hint");
  if (hint) hint.classList.toggle("hidden", !kujiTierBlurOn);
}

function renderTierFilter() {
  const wrap = document.getElementById("kuji-tier-filter");
  wrap.innerHTML = '<div class="kuji-tier-filter-row" id="kuji-tier-filter-row"></div><div class="kuji-tier-blur-hint" id="kuji-tier-blur-hint">👆 클릭해서 등수 현황 보기</div>';
  const row = document.getElementById("kuji-tier-filter-row");
  kujiState.tiers.forEach((t) => {
    const chip = document.createElement("div");
    chip.className = "kuji-tier-chip" + (t.qtyRemaining === 0 ? " sold-out" : "");
    chip.innerHTML =
      '<img class="kuji-tier-chip-badge" src="assets/kuji/badge-rank-small.png" alt="">' +
      "<span>" + t.label + " " + t.qtyRemaining + "/" + t.qtyTotal + "</span>";
    row.appendChild(chip);
  });
  wrap.classList.toggle("blur-on", kujiTierBlurOn);
  document.getElementById("kuji-tier-blur-hint").classList.toggle("hidden", !kujiTierBlurOn);
}

// 티켓 수량에 맞춰 가로 폭을 최대한 채우면서도 세로로 넘치지 않는 최적 열 개수 계산
// 한 줄 개수는 5개 단위(5, 10, 15, 20...)로만 선택해서 보기 좋게 정렬.
// 티켓이 최소 가독 너비(minItemW) 밑으로 작아져야 할 상황이면 더 줄이지 않고
// 대신 티켓 보드만 세로 스크롤되게 넘긴다({ scroll:true }).
const KT_MIN_ITEM_WIDTH = 130;
function computeOptimalCols(total, availW, availH, gap, aspect, minItemW) {
  if (total <= 0) return { cols: 1, scroll: false };
  if (total <= 5) return { cols: total, scroll: false };
  const unit = 5;
  let maxCols = Math.floor((availW + gap) / (minItemW + gap));
  maxCols = Math.floor(maxCols / unit) * unit;
  if (maxCols < unit) maxCols = unit;

  let lastTried = unit;
  for (let cols = unit; cols <= maxCols; cols += unit) {
    lastTried = cols;
    const rows = Math.ceil(total / cols);
    const itemW = (availW - gap * (cols - 1)) / cols;
    const itemH = itemW / aspect;
    const totalH = rows * itemH + gap * (rows - 1);
    if (totalH <= availH) return { cols, scroll: false };
  }
  return { cols: lastTried, scroll: true };
}

function renderTicketBoard() {
  const board = document.getElementById("kuji-ticket-board");
  const total = kujiState.ticketPool.length;
  const gap = 10;
  const availW = board.clientWidth || window.innerWidth * 0.94;
  const availH = board.clientHeight || window.innerHeight * 0.4;
  const { cols, scroll } = computeOptimalCols(total, availW, availH, gap, 2, KT_MIN_ITEM_WIDTH);
  board.style.gridTemplateColumns = "repeat(" + cols + ", 1fr)";
  board.classList.toggle("scrollable", scroll);
  // 번호 이미지가 티켓 위쪽 바깥으로 튀어나오므로(-24%), 첫 줄이 보드 상단에서 잘리지 않도록 여유 패딩 확보
  const itemW = (availW - gap * (cols - 1)) / cols;
  board.style.paddingTop = Math.ceil(itemW / 2 * 0.3) + "px";
  board.innerHTML = "";
  kujiState.ticketPool.forEach((tierId, idx) => {
    const drawn = kujiState.ticketDrawn[idx];
    const el = document.createElement("button");
    el.type = "button";
    el.className = "kt-deck" + (drawn ? " drawn" : "");
    el.setAttribute("aria-label", (idx + 1) + "번 티켓" + (drawn ? " (이미 개봉)" : " 선택"));
    el.innerHTML =
      '<img src="assets/kuji/ticket-base.png" alt="">' +
      '<img src="assets/kuji/ticket-cover-v2.png" alt="">' +
      '<span class="kt-number-strip">' + renderTicketNumber(idx + 1) + "</span>";
    if (!drawn) el.addEventListener("click", () => drawTicketAt(idx));
    board.appendChild(el);
  });
}

function drawTicketAt(idx) {
  if (kujiState.ticketDrawn[idx]) return;
  const tierId = kujiState.ticketPool[idx];
  kujiState.ticketDrawn[idx] = true;
  commitDraw(tierId, idx);
  renderTicketBoard();
}

function drawRandom() {
  const availableIdx = kujiState.ticketDrawn.map((d, i) => (d ? -1 : i)).filter((i) => i !== -1);
  if (availableIdx.length === 0) return;
  const idx = availableIdx[Math.floor(Math.random() * availableIdx.length)];
  drawTicketAt(idx);
}
document.getElementById("kuji-random-btn").addEventListener("click", drawRandom);

function commitDraw(tierId, idx) {
  const tier = tierById(tierId);
  tier.qtyRemaining -= 1;
  kujiState.drawnCount += 1;
  const isLastOne = tier.qtyRemaining === 0 && !kujiState.lastOneTierIds.includes(tierId);
  if (isLastOne) kujiState.lastOneTierIds.push(tierId);
  saveKujiState();
  renderStockLabel();
  renderTierFilter();
  playKujiSound(kujiState.soundId);
  openTearReveal(tier, idx, isLastOne);
}

// ══════════ 티켓 개봉 연출: 확대 → 40조각 롤링 커브 찢기 → 반짝 → 결과 ══════════
let ktFrame = 0;
let ktRun = 0;
const KT_COVER = "assets/kuji/ticket-cover-v2.png";
const ktStrips = Array.from({ length: 40 }, () => {
  const el = document.createElement("div");
  el.className = "kt-fold-strip";
  document.getElementById("kt-fold").appendChild(el);
  return el;
});

function ktLater(fn, t) {
  const r = ktRun;
  setTimeout(() => {
    if (r === ktRun) fn();
  }, t);
}

function ktReset() {
  ktRun++;
  cancelAnimationFrame(ktFrame);
  document.getElementById("kt-overlay").querySelectorAll(".kt-spark,.kt-paper").forEach((n) => n.remove());
  document.getElementById("kt-stage").className = "kt-stage";
  document.getElementById("kt-fx").className = "kt-fx";
  document.getElementById("kt-flash").className = "kt-flash";
  document.getElementById("kt-result").className = "kt-result";
  const cover = document.getElementById("kt-cover");
  cover.style.clipPath = "inset(0)";
  cover.style.opacity = 1;
  document.getElementById("kt-fold").style.opacity = 0;
  document.getElementById("kt-edge").style.opacity = 0;
  document.getElementById("kt-rank").style.opacity = 0;
  document.getElementById("kt-prize-text").style.opacity = 0;
}

function ktScatter() {
  const overlay = document.getElementById("kt-overlay");
  for (let i = 0; i < 44; i++) {
    const n = document.createElement("i");
    n.className = i % 3 === 0 ? "kt-paper" : "kt-spark";
    if (n.className === "kt-paper") {
      n.style.setProperty("--sx", (i % 6) * 20 + "%");
      n.style.setProperty("--sy", (Math.floor(i / 6) % 3) * 50 + "%");
    }
    const a = i * 2.39996;
    const radius = (0.18 + Math.random() * 0.37) * Math.min(window.innerWidth, window.innerHeight);
    n.style.setProperty("--dx", Math.cos(a) * radius + "px");
    n.style.setProperty("--dy", Math.sin(a) * radius + "px");
    n.style.setProperty("--r", (Math.random() * 440 - 220) + "deg");
    n.style.animationDelay = Math.random() * 0.15 + "s";
    overlay.appendChild(n);
    ktLater(() => n.remove(), 1600);
  }
}

// 시간 경과(t, 0~1 선형)에 따른 찢김 진행도(e, 0~1). 초반엔 빠르게, 50~80% 구간에서
// 점점 느려지며 조이는 긴장감을 주고, 막판에 확 터지듯 마무리.
function smoothstep01(x) {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
}
function kujiTearCurve(t) {
  if (t < 0.55) return 0.8 * smoothstep01(t / 0.55);
  if (t < 0.93) return 0.8 + 0.15 * smoothstep01((t - 0.55) / 0.38);
  return 0.95 + 0.05 * smoothstep01((t - 0.93) / 0.07);
}
const KT_TEAR_DURATION = 2600;

function ktTear() {
  const startTime = performance.now();
  const id = ktRun;
  const fold = document.getElementById("kt-fold");
  const cover = document.getElementById("kt-cover");
  const edge = document.getElementById("kt-edge");
  const rank = document.getElementById("kt-rank");
  const prizeText = document.getElementById("kt-prize-text");
  const W = cover.clientWidth;
  const H = cover.clientHeight;
  const N = ktStrips.length;
  if (!W || !H) return;

  function tick(now) {
    if (id !== ktRun) return;
    const t = Math.min(1, (now - startTime) / KT_TEAR_DURATION);
    const e = kujiTearCurve(t);
    const hinge = W * (1 - e);
    const peeled = W - hinge;
    const wobble = [0, 1.3, -0.8, 1.6, -0.7, 1.3, -0.4, 1.1, 0];
    const line = wobble
      .map((v, i) => Math.max(0, Math.min(100, (hinge / W) * 100 + v * Math.sin(Math.PI * e))) + "% " + i * 12.5 + "%")
      .join(",");
    cover.style.clipPath = "polygon(0 0," + line + ",0 100%)";
    fold.style.opacity = e < 0.9 ? 1 : Math.max(0, (1 - e) / 0.1);
    edge.style.left = (hinge / W) * 100 + "%";
    edge.style.opacity = Math.sin(Math.PI * e);
    // 상품 내용은 완전히 다 뜯기기 전까지 숨겨두고, 끝나는 순간에만 드러남 (아래 t>=1 분기)

    let projectedX = hinge;
    let depth = 0;
    const step = peeled / N;
    for (let i = 0; i < N; i++) {
      const el = ktStrips[i];
      const sourceX = hinge + i * step;
      const dist = (i + 0.5) * step;
      const angle = 0.08 + 2.25 * (1 - Math.exp(-dist / Math.max(8, W * 0.15)));
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const projectedWidth = step * cosine;
      depth += step * sine;
      const verticalScale = 1 + depth / (W * 2.6);
      el.style.left = projectedX + "px";
      el.style.top = (H * (1 - verticalScale)) / 2 - depth * 0.12 + "px";
      el.style.height = H + "px";
      el.style.width = Math.max(0.01, step + 0.42) + "px";
      el.style.transform = "scale(" + cosine + "," + verticalScale + ")";
      el.style.zIndex = String(Math.round(depth * 10) + i);
      el.style.backgroundImage = cosine >= 0 ? 'url("' + KT_COVER + '")' : "linear-gradient(90deg,#9b7746,#ebd7ae 45%,#fff4d8)";
      el.style.backgroundSize = cosine >= 0 ? W + "px " + H + "px" : "100% 100%";
      el.style.backgroundPosition = cosine >= 0 ? -sourceX + "px 0" : "0 0";
      el.style.maskImage = 'url("' + KT_COVER + '")';
      el.style.webkitMaskImage = 'url("' + KT_COVER + '")';
      el.style.maskSize = W + "px " + H + "px";
      el.style.webkitMaskSize = W + "px " + H + "px";
      el.style.maskPosition = -sourceX + "px 0";
      el.style.webkitMaskPosition = -sourceX + "px 0";
      el.style.filter = "brightness(" + (0.83 + 0.17 * Math.abs(cosine)) + ")";
      projectedX += projectedWidth;
    }
    if (t < 1) {
      ktFrame = requestAnimationFrame(tick);
    } else {
      cover.style.opacity = 0;
      fold.style.opacity = 0;
      edge.style.opacity = 0;
      // 등수 공개는 이후 공통 긴장 연출이 끝난 뒤(burst 타이밍)에 이뤄진다
    }
  }
  ktFrame = requestAnimationFrame(tick);
}

function openTearReveal(tier, ticketIndex, isLastOne) {
  const rankVisual = mapTierToVisualRank(tier);
  document.getElementById("kt-rank").textContent = tier.label;
  document.getElementById("kt-prize-text").textContent = tier.prizeName;
  document.getElementById("kt-result-rank").textContent = tier.label;
  document.getElementById("kt-result-prize").textContent = tier.prizeName;
  document.getElementById("kt-result-prize-img").src = PRIZE_CARD_IMAGES[rankVisual - 1];
  document.getElementById("kt-selected-number").innerHTML = renderTicketNumber(ticketIndex + 1);
  document.getElementById("kt-fx").src = FX_ANTICIPATION_IMAGE;

  ktReset();
  const overlay = document.getElementById("kt-overlay");
  overlay.classList.add("active");
  overlay.setAttribute("aria-hidden", "false");
  const stage = document.getElementById("kt-stage");
  void stage.offsetWidth;
  stage.classList.add("enter");

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.getElementById("kt-cover").style.opacity = 0;
    document.getElementById("kt-rank").style.opacity = 1;
    document.getElementById("kt-prize-text").style.opacity = 1;
    document.getElementById("kt-fx").src = isLastOne ? FX_LASTONE_IMAGE : FX_BY_RANK[rankVisual - 1];
    stage.classList.add("done");
    document.getElementById("kt-result").classList.add("show");
    return;
  }
  const tearEnd = 700 + KT_TEAR_DURATION;
  const burstAt = tearEnd + KT_ANTICIPATION_DURATION;
  ktLater(ktTear, 700);
  // 다 뜯긴 직후: 등수와 무관한 공통 "뭐가 나올지" 긴장 연출 (약 2초)
  ktLater(() => {
    const fx = document.getElementById("kt-fx");
    fx.src = FX_ANTICIPATION_IMAGE;
    fx.style.animationDuration = KT_ANTICIPATION_DURATION + "ms";
    fx.classList.add("charge");
  }, tearEnd);
  // 긴장 연출이 끝나는 순간: 등수별로 다른 연출이 터지며 상품 공개
  ktLater(() => {
    const fx = document.getElementById("kt-fx");
    fx.classList.remove("charge");
    fx.style.animationDuration = "";
    fx.src = isLastOne ? FX_LASTONE_IMAGE : FX_BY_RANK[rankVisual - 1];
    document.getElementById("kt-rank").style.opacity = 1;
    document.getElementById("kt-prize-text").style.opacity = 1;
    document.getElementById("kt-flash").classList.add("go");
    fx.classList.add("burst");
    ktScatter();
  }, burstAt);
  ktLater(() => {
    stage.classList.add("done");
    document.getElementById("kt-result").classList.add("show");
  }, burstAt + 900);
}

document.getElementById("kt-close").addEventListener("click", () => {
  ktReset();
  document.getElementById("kt-overlay").classList.remove("active");
  document.getElementById("kt-overlay").setAttribute("aria-hidden", "true");
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.getElementById("kt-overlay").classList.contains("active")) {
    document.getElementById("kt-close").click();
  }
});

// ══════════ 새로 만들기 / 동일조건 재시작 ══════════
document.getElementById("kuji-new-btn").addEventListener("click", () => {
  if (!confirm("정말 새로 만드시겠어요? 지금까지 설정과 진행 상황이 모두 사라져요.")) return;
  localStorage.removeItem(KUJI_STORAGE_KEY);
  kujiState = null;
  pendingTierCount = 3;
  pendingSoundId = 1;
  renderTierCountButtons();
  renderTierRows(pendingTierCount);
  renderSoundGrid();
  document.querySelector(".kuji-nav").style.display = "";
  document.querySelector(".kuji-page-wrap").classList.remove("kuji-play-mode");
  showStep("kuji-step-config");
});

document.getElementById("kuji-restart-btn").addEventListener("click", () => {
  if (!confirm("같은 등수/수량/상품으로 재고를 가득 채워서 다시 시작할까요?")) return;
  const config = {
    tiers: kujiState.tiers.map((t) => ({ id: t.id, label: t.label, qtyTotal: t.qtyTotal, prizeName: t.prizeName })),
    soundId: kujiState.soundId,
  };
  kujiState = freshRunState(config);
  saveKujiState();
  enterPlayScreen();
});

// ══════════ 눈 내리는 모션 ══════════
function initSnow() {
  const layer = document.getElementById("kuji-snow-layer");
  if (!layer) return;
  const count = window.innerWidth < 600 ? 22 : 40;
  for (let i = 0; i < count; i++) {
    const flake = document.createElement("div");
    flake.className = "kuji-snowflake";
    const size = 3 + Math.random() * 7;
    flake.style.width = size + "px";
    flake.style.height = size + "px";
    flake.style.left = Math.random() * 100 + "vw";
    flake.style.setProperty("--drift", Math.random() * 80 - 40 + "px");
    const duration = 8 + Math.random() * 10;
    flake.style.animationDuration = duration + "s";
    flake.style.animationDelay = "-" + Math.random() * duration + "s";
    flake.style.opacity = 0.4 + Math.random() * 0.5;
    layer.appendChild(flake);
  }
}

window.addEventListener("resize", () => {
  if (kujiState && document.getElementById("kuji-step-play").style.display !== "none") {
    renderTicketBoard();
  }
});

// ══════════ 초기 진입 ══════════
(function init() {
  renderTierCountButtons();
  renderTierRows(pendingTierCount);
  renderSoundGrid();
  initSnow();

  const saved = loadKujiState();
  if (saved && saved.tiers && saved.tiers.length) {
    kujiState = saved;
    enterPlayScreen();
  } else {
    showStep("kuji-step-config");
  }
})();
