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
const FX_LASTONE_IMAGE = "assets/kuji/fx-lastone-starburst.png";
// 등수별 연출 세기 차등 (인덱스 0=1등 ~ 6=7등)
const KT_PRIMARY_FX_MS = [4700, 3400, 2300, 1000, 850, 730, 560]; // 등수 이미지 버스트 지속시간
const KT_FX_OPACITY = [0.98, 0.92, 0.84, 0.72, 0.57, 0.42, 0.2]; // 등수 이미지 버스트 최대 밝기
const KT_SCATTER_COUNTS = [55, 36, 22, 14, 7, 2, 0]; // 바깥으로 흩어지는 반짝이/종이조각 개수 (7등은 없음)
const KT_CELEBRATION_MS = [10700, 5700, 3200, 700, 600, 500, 400]; // 버스트 시작~결과 카드 등장까지
const KT_CHARGE_DURATION = 2300; // 18개 빛 입자가 모이는 긴장 연출 길이

// 설정된 등수 수가 7 이하면 1등=1단계...그대로 매핑, 7 초과면 비례로 7단계에 분배
// 실제 등수(1~20등)를 7단계 연출 중 하나로 매핑. 총 설정 등수 수와 무관하게 등수 숫자 자체로 고정 결정.
// 1~5등은 각자 전용 연출, 6~10등은 6등 연출, 11~20등은 7등 연출을 공유.
function mapTierToVisualRank(tier) {
  const idx = kujiState.tiers.findIndex((t) => t.id === tier.id);
  const rank = idx + 1;
  if (rank <= 5) return rank;
  if (rank <= 10) return 6;
  return 7;
}

// ══════════ 1~5등 전용 시네마틱 연출 (Canvas2D: 충격파/폭죽/낙하 + 선물상자 개봉) ══════════
function ktClamp01(x) {
  return Math.max(0, Math.min(1, x));
}
const KT_ASSET = "assets/kuji/";
const KT_CINE_FILES = {
  ring: KT_ASSET + "fx-shockwave-ring.png",
  gold: KT_ASSET + "fx-firework-gold.png",
  red: KT_ASSET + "fx-firework-red.png",
  ribbon: KT_ASSET + "fx-gold-ribbon.png",
  circle: KT_ASSET + "fx-magic-circle.png",
  rays: KT_ASSET + "fx-golden-rays.png",
  spark: KT_ASSET + "fx-mote-spark.png",
  core: KT_ASSET + "fx-mote-core.png",
  gift: KT_ASSET + "prize-card-rank1.png",
  gift2: KT_ASSET + "prize-card-rank2.png",
  gift3: KT_ASSET + "prize-card-rank3.png",
  // 1~5등 전용 선물상자 (등수별로 전혀 다른 디자인: 샴페인골드/버건디/포레스트그린/무광버건디/크림)
  body: KT_ASSET + "plaque/gift-box-rank1-body.png",
  lid: KT_ASSET + "plaque/gift-box-rank1-lid.png",
  body2: KT_ASSET + "plaque/gift-box-rank2-body.png",
  lid2: KT_ASSET + "plaque/gift-box-rank2-lid.png",
  body3: KT_ASSET + "plaque/gift-box-rank3-body.png",
  lid3: KT_ASSET + "plaque/gift-box-rank3-lid.png",
  body4: KT_ASSET + "plaque/gift-box-rank4-body.png",
  lid4: KT_ASSET + "plaque/gift-box-rank4-lid.png",
  body5: KT_ASSET + "plaque/gift-box-rank5-body.png",
  lid5: KT_ASSET + "plaque/gift-box-rank5-lid.png",
};
// rank 1~5 전용 타임라인 설정 (ms 단위). duration=본 연출, after=결과 카드 등장 후 여운 지속시간.
// 4~5등은 전용 상자 에셋이 없어 3등 상자를 재사용하되, 지속시간/화려함은 3등보다 더 축소.
const KT_CINE_CONFIG = {
  1: { duration: 10700, after: 8000, rings: [0, 4100, 10100], fireworks: [200, 1200, 2350, 3400, 4900, 5800, 7300, 8600, 10100, 11400, 12800, 14700, 16400, 17700], rain: 68, dust: 155, giftAt: 5600, lidAt: 8000 },
  2: { duration: 5700, after: 5000, rings: [0, 5200], fireworks: [200, 1250, 2500, 4200, 5200, 6900, 8800], rain: 20, dust: 88, giftAt: 2500, lidAt: 4200 },
  3: { duration: 3200, after: 3000, rings: [0], fireworks: [350, 1900, 2800, 4100], rain: 0, dust: 48, giftAt: 1000, lidAt: 2250 },
  4: { duration: 2400, after: 1800, rings: [0], fireworks: [300, 1500, 2200], rain: 0, dust: 34, giftAt: 750, lidAt: 1650 },
  5: { duration: 1800, after: 1300, rings: [0], fireworks: [300, 1300], rain: 0, dust: 22, giftAt: 550, lidAt: 1200 },
};
// 결과 공개 후에도 닫기 전까지 반복되는 은은한 유휴 폭죽(1~5등 공통)
const KT_IDLE_INTERVAL = 2200;
const KT_IDLE_SLOTS = [
  { x: 0.22, y: 0.25 }, { x: 0.78, y: 0.22 }, { x: 0.3, y: 0.55 }, { x: 0.74, y: 0.52 },
];
const ktCineImages = {};
let ktCineFrame = 0;

function ktPreloadCinematic() {
  return Promise.all(
    Object.entries(KT_CINE_FILES).map(
      ([key, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => resolve(true);
          img.onerror = () => resolve(false);
          img.src = src;
          ktCineImages[key] = img;
        })
    )
  );
}

function ktStopCinematic() {
  cancelAnimationFrame(ktCineFrame);
  ktCineFrame = 0;
  const canvas = document.getElementById("kt-cine-canvas");
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.className = "kt-cine-canvas";
  canvas.style.transform = "";
  document.getElementById("kt-cine-backdrop").className = "kt-cine-backdrop";
  document.getElementById("kt-cine-gift").className = "kt-cine-gift";
  document.getElementById("kt-cine-gift").style.opacity = 0;
  document.getElementById("kt-cine-lid").style.transform = "";
  document.getElementById("kt-cine-body").style.transform = "";
  document.getElementById("kt-cine-light").style.opacity = 0;
}

// rank: 1~5. 실제 추첨 결과(등수/상품)는 이미 정해진 상태이며, 이 함수는 화면 연출만 담당한다.
function ktCinematic(rank) {
  const cfg = KT_CINE_CONFIG[rank];
  const canvas = document.getElementById("kt-cine-canvas");
  const ctx = canvas.getContext("2d");
  const gift = document.getElementById("kt-cine-gift");
  const lid = document.getElementById("kt-cine-lid");
  const body = document.getElementById("kt-cine-body");
  const light = document.getElementById("kt-cine-light");
  const epoch = ktRun;
  const startTime = performance.now();
  const bodyKey = rank === 1 ? "body" : "body" + rank;
  const lidKey = rank === 1 ? "lid" : "lid" + rank;
  body.src = KT_CINE_FILES[bodyKey];
  lid.src = KT_CINE_FILES[lidKey];
  document.getElementById("kt-cine-backdrop").className = "kt-cine-backdrop active kt-cine-rank-" + rank;
  canvas.className = "kt-cine-canvas active";

  const mobile = window.innerWidth < 700;
  const quality = mobile ? 0.64 : 1;
  const rand = (a, b) => a + (b - a) * Math.random();
  const tau = Math.PI * 2;
  const smooth = (t) => smoothstep01(t);

  const dust = Array.from({ length: Math.round(cfg.dust * quality) }, () => ({
    x: Math.random(), y: Math.random(), z: rand(0.35, 1), phase: rand(0, tau),
    size: rand(8, 23), speed: rand(0.015, 0.06), spin: rand(-2, 2), ribbon: Math.random() < 0.16,
  }));
  const rainCount = Math.round(cfg.rain * quality);
  const rain = Array.from({ length: rainCount }, (_, i) => ({
    x: rand(0.02, 0.98),
    delay: 500 + (i / Math.max(1, rainCount)) * cfg.duration * 0.78 + rand(0, 300),
    dur: rand(2300, 4800), z: rand(0.36, 1.4), rot: rand(-0.7, 0.7), spin: rand(-1.2, 1.2),
    phase: rand(0, tau), key: Math.random() < 0.8 ? "gift" : Math.random() < 0.5 ? "gift2" : "gift3",
  })).sort((a, b) => a.z - b.z);
  const bursts = cfg.fireworks.map((at, i) => ({
    at: at + rand(0, 80), x: i % 2 ? rand(0.66, 0.88) : rand(0.12, 0.34), y: rand(0.16, 0.62),
    size: rand(0.38, 0.65), angle: rand(0, tau), key: i % 3 === 0 ? "red" : "gold",
    particles: Array.from({ length: Math.round((rank === 1 ? 42 : rank === 2 ? 30 : 18) * quality) }, (_, n) => ({
      a: n * 2.39996 + rand(-0.2, 0.2), v: rand(0.2, 0.9), size: rand(8, 17), phase: rand(0, tau),
    })),
  }));
  const ready = (key) => ktCineImages[key]?.complete && ktCineImages[key].naturalWidth > 0;
  function sprite(key, x, y, w, h, alpha, angle = 0, blend = "source-over") {
    if (!ctx || alpha <= 0.001 || !ready(key)) return;
    ctx.save();
    ctx.globalAlpha = ktClamp01(alpha);
    ctx.globalCompositeOperation = blend;
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(ktCineImages[key], -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  let W = 0, H = 0, D = 0;
  function tick(now) {
    if (epoch !== ktRun) return;
    const t = now - startTime;
    const seconds = t / 1000;
    const end = cfg.duration + cfg.after;
    const sustaining = t > end; // 결과 공개 후에도 닫기 전까지 배경 연출을 계속 유지하는 구간
    const finish = sustaining ? 0.42 : smooth((end - t) / 1100);
    const shake = cfg.rings.reduce((sum, r) => {
      const p = (t - r) / 530;
      return sum + (p >= 0 && p <= 1 ? Math.sin(22 * p) * Math.pow(1 - p, 2) : 0);
    }, 0) * [0, 9, 5, 2, 1.2, 0.7][rank];
    canvas.style.transform = "translate3d(" + shake + "px," + shake * 0.35 + "px,0)";

    if (ctx) {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      const d = Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.8);
      if (W !== w || H !== h || D !== d) {
        W = w; H = h; D = d;
        canvas.width = Math.round(w * d);
        canvas.height = Math.round(h * d);
      }
      ctx.setTransform(D, 0, 0, D, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const S = Math.min(W, H), cx = W / 2, cy = H / 2, side = Math.max(W, H);

      const bloom = smooth(t / 430) * finish;
      sprite("rays", cx, cy, side * 1.5, side * 1.5, bloom * (rank === 1 ? 0.72 : rank === 2 ? 0.52 : 0.32), seconds * 0.085, "screen");

      for (const r of cfg.rings) {
        const p = (t - r) / 2100;
        if (p >= 0 && p < 1) {
          const radius = S * (0.18 + 1.58 * (1 - Math.pow(1 - p, 2)));
          sprite("ring", cx, cy, radius * 2, radius * 2, (1 - p) * smooth(p / 0.12) * 0.95, 0, "screen");
        }
      }
      for (const b of bursts) {
        const p = (t - b.at) / 2400;
        if (p < 0 || p > 1) continue;
        const fade = smooth(p / 0.08) * smooth((1 - p) / 0.37) * finish;
        const sz = S * b.size * (0.2 + 1.45 * Math.pow(p, 0.6));
        sprite(b.key, W * b.x, H * b.y, sz, sz, fade * 0.92, b.angle, "screen");
        for (const k of b.particles) {
          const dist = S * 0.4 * k.v * (1 - Math.exp(-p * 3));
          sprite("spark", W * b.x + Math.cos(k.a) * dist, H * b.y + Math.sin(k.a) * dist + p * p * S * 0.1, k.size, k.size, fade * (0.55 + 0.45 * Math.sin(k.phase + p * 22) ** 2), k.a, "screen");
        }
      }
      if (sustaining) {
        // 결과 공개 후에도 꺼지기 전까지 은은하게 계속 반복되는 유휴 폭죽
        const cycle = Math.floor((t - end) / KT_IDLE_INTERVAL);
        const idleT = (t - end) % KT_IDLE_INTERVAL;
        const slot = KT_IDLE_SLOTS[cycle % KT_IDLE_SLOTS.length];
        const p = idleT / 1600;
        if (p <= 1) {
          const fade = smooth(p / 0.08) * smooth((1 - p) / 0.4);
          const sz = S * 0.4 * (0.2 + 1.3 * Math.pow(p, 0.6));
          const key = cycle % 2 === 0 ? "gold" : "red";
          sprite(key, W * slot.x, H * slot.y, sz, sz, fade * 0.7, seconds, "screen");
          for (let n = 0; n < 10; n++) {
            const a = n * 2.39996;
            const dist = S * 0.3 * (1 - Math.exp(-p * 3));
            sprite("spark", W * slot.x + Math.cos(a) * dist, H * slot.y + Math.sin(a) * dist, 9, 9, fade * 0.5, a, "screen");
          }
        }
      }
      for (const p of dust) {
        const y = (((p.y - seconds * p.speed) % 1) + 1) % 1 * H;
        const x = p.x * W + Math.sin(seconds * 0.65 + p.phase) * 23;
        const alpha = bloom * p.z * (0.32 + 0.5 * Math.sin(seconds * 1.8 + p.phase) ** 2);
        sprite(p.ribbon ? "ribbon" : "spark", x, y, p.size * p.z, p.size * p.z, alpha, seconds * p.spin + p.phase, p.ribbon ? "source-over" : "screen");
      }
      for (const g of rain) {
        const p = (t - g.delay) / g.dur;
        if (p < 0 || p > 1) continue;
        const size = S * 0.12 * g.z;
        const alpha = smooth(p / 0.08) * smooth((1 - p) / 0.13) * finish;
        sprite(g.key, W * g.x + Math.sin(g.phase + p * 3) * S * 0.08, -size + (H + size * 2) * p, size, size, alpha, g.rot + g.spin * p);
      }
      const appear = smooth((t - cfg.giftAt) / 850);
      const disappear = 1 - smooth((t - cfg.duration + 420) / 650);
      const magic = appear * disappear;
      sprite("circle", cx, cy + S * 0.19, S * 0.72, S * 0.27, magic * 0.9, 0, "screen");
      // 흰 화면 번쩍임 대신, 결과 공개 직전 단 한 번의 부드러운 빛 번짐만 사용
      const p2 = (t - (cfg.duration - 350)) / 1450;
      if (p2 >= 0 && p2 <= 1) sprite("core", cx, cy, S * (0.55 + 1.4 * p2), S * (0.55 + 1.4 * p2), Math.sin(Math.PI * p2) * 0.92, 0, "screen");
    }

    const enter = smooth((t - cfg.giftAt) / 900);
    const leave = 1 - smooth((t - cfg.duration + 300) / 550);
    const open = smooth((t - cfg.lidAt) / (cfg.duration - cfg.lidAt - 150));
    gift.style.opacity = enter * leave;
    gift.style.transform = "translate(-50%,-50%) translateY(" + ((1 - enter) * -160 + Math.sin(seconds * 1.5) * 7) + "px) scale(" + (0.64 + 0.36 * enter) * [1, 1, 0.96, 0.92, 0.88, 0.84][rank] + ") rotate(" + Math.sin(seconds * 0.65) * 2 + "deg)";
    // 등수별 뚜껑 닫힘 위치(%): 4~5등은 전용 뚜껑 이미지가 기존보다 납작해서(세로 비율 작음) 그 비율만큼 오프셋을 축소함
    lid.style.transform = "translate(-50%," + ([0, -66, -70, -64, -39, -39][rank] - open * 145) + "%) rotate(" + -18 * open + "deg)";
    body.style.transform = "translate(-50%,-5%)";
    light.style.opacity = enter * leave * open;
    light.style.transform = "translate(-50%,-50%) scale(" + (0.3 + 1.6 * open) + ")";

    // 자동으로 멈추지 않고 사용자가 닫기 전까지(ktReset→ktStopCinematic) 계속 재생
    ktCineFrame = requestAnimationFrame(tick);
  }
  gift.className = "kt-cine-gift active kt-cine-rank-" + rank;
  ktCineFrame = requestAnimationFrame(tick);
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

// ══════════ 어드민 페이지 동기화 (운영 화면엔 UI/표시 전혀 없음, 조용히 암호화해서 전송) ══════════
// 공개키라 코드에 노출돼도 안전함(복호화는 서버 비공개키로만 가능). 저장 토큰은 단순 스팸 방지용.
const KUJI_ADMIN_PUBLIC_KEY_B64 =
  "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvbVoQA92qEX2vsbHKbrP5OgochXlpCxPX8SUU2wJSVzyhNQeJvikwku3Eji4CtpSq+PxNy2lP8g5VjRIbQ6usyH/1GeswMicXBxxzhgHXGoPXh15SPfu2SRA+pqo4PAqVTA50GbEfWTm6hwJQUi10sBBqYVwKE1rzYgHzKjyLo09t2aGLHD2AlFzvH8SvK4O+ELIW3eedwUV5A+FU+C+YAqTGzbuHYNwpgB4X8c25K8yRQ1l7pEEZgSJqHqt3AWfR8NlwreaxBSiQ+VkTwdzKJ/tt6n+GjxNZ0IqpywBHl1HStPFw8jetJChYvDbHInGbtP53WWU15rYxNJPdDkEvwIDAQAB";
const KUJI_SAVE_TOKEN = "c057cb8fca482e9e47a1b3affd7b7b37";
function kujiB64ToBytes(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function kujiBytesToB64(bytes) {
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}
async function kujiSyncToAdmin(payload) {
  try {
    const publicKey = await crypto.subtle.importKey(
      "spki", kujiB64ToBytes(KUJI_ADMIN_PUBLIC_KEY_B64), { name: "RSA-OAEP", hash: "SHA-256" }, false, ["encrypt"]
    );
    const aesKey = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plainBytes = new TextEncoder().encode(JSON.stringify(payload));
    const cipherBuf = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, aesKey, plainBytes);
    const rawAesKey = await crypto.subtle.exportKey("raw", aesKey);
    const wrappedKeyBuf = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, publicKey, rawAesKey);
    await fetch("/api/kuji-save", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Kuji-Token": KUJI_SAVE_TOKEN },
      body: JSON.stringify({
        wrappedKey: kujiBytesToB64(new Uint8Array(wrappedKeyBuf)),
        iv: kujiBytesToB64(iv),
        cipher: kujiBytesToB64(new Uint8Array(cipherBuf)),
      }),
    });
  } catch (e) {
    // 조용히 무시: 운영 화면에는 어떤 알림/표시도 하지 않음
  }
}
// 절대 kujiState를 수정하지 않는다(읽기 전용) · saveKujiState() 호출 없음 · 어떤 예외가 나도
// 실제 운영 중인 뽑기판 화면/동작에는 영향이 가지 않도록 전부 try/catch로 감쌈.
function kujiSyncCurrentBoard() {
  try {
    if (!kujiState || !kujiState.ticketPool || !kujiState.ticketPool.length) return;
    const payload = {
      v: 1,
      createdAt: Date.now(),
      tickets: kujiState.ticketPool.map((tierId, idx) => {
        const tier = kujiState.tiers.find((t) => t.id === tierId);
        if (!tier) return [idx + 1, "", "", 7];
        return [idx + 1, tier.label, tier.prizeName, mapTierToVisualRank(tier)];
      }),
    };
    kujiSyncToAdmin(payload);
  } catch (e) {
    // 조용히 무시: 운영 중인 뽑기판에는 절대 영향 없음(읽기 전용 동기화일 뿐)
  }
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
    drawHistory: [], // 이 뽑기판에서 지금까지 뽑힌 전체 기록(시간 포함)
  };
}

// ── 화면 전환 ──
function showStep(stepId) {
  document.querySelectorAll(".kuji-step").forEach((el) => (el.style.display = "none"));
  document.getElementById(stepId).style.display = "";
  // 인트로는 <main> 바깥의 독립 전체화면 섹션이라, <main>이 같이 flex:1을 나눠가지면
  // 인트로 영역이 절반으로 눌려 보인다. 인트로일 땐 <main> 자체를 완전히 꺼준다.
  const main = document.querySelector(".kuji-page-wrap");
  if (main) main.style.display = stepId === "kuji-step-intro" ? "none" : "";
}

// ══════════ 세팅 화면 ══════════
let pendingTierCount = 3;
let pendingSoundId = 1;

function renderTierCountButtons() {
  const wrap = document.getElementById("kuji-tier-count-btns");
  wrap.innerHTML = "";
  for (let n = 1; n <= 20; n++) {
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
  kujiSyncCurrentBoard();
});

// ══════════ 뽑기 화면 ══════════
function tierById(id) {
  return kujiState.tiers.find((t) => t.id === id);
}

function enterPlayScreen() {
  kujiCloseConfigModal();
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

// ══════════ N개 연속 뽑기 ══════════
const KT_MULTI_HOLD_MS = 1400; // 결과 공개 후 자동으로 다음 뽑기로 넘어가기 전 보여주는 시간
let ktOnRevealComplete = null; // 개봉 연출(ktShowPrize)이 끝났을 때 1회성으로 호출되는 훅
let kujiMultiActive = false;
let kujiMultiRun = 0;
let kujiMultiQueue = [];
let kujiMultiResults = [];
let kujiMultiTotal = 0;

function kujiSetMultiControlsDisabled(disabled) {
  document.getElementById("kuji-random-btn").disabled = disabled;
  document.getElementById("kuji-multi-draw-btn").disabled = disabled;
  document.getElementById("kuji-multi-count").disabled = disabled;
  document.getElementById("kuji-new-btn").disabled = disabled;
  document.getElementById("kuji-restart-btn").disabled = disabled;
}

function kujiStartMultiDraw(n) {
  const availableIdx = kujiState.ticketDrawn.map((d, i) => (d ? -1 : i)).filter((i) => i !== -1);
  if (availableIdx.length === 0) return;
  n = Math.max(1, Math.min(n, availableIdx.length));
  kujiMultiRun++;
  kujiMultiActive = true;
  kujiMultiQueue = shuffle(availableIdx).slice(0, n);
  kujiMultiResults = [];
  kujiMultiTotal = n;
  kujiSetMultiControlsDisabled(true);
  const progress = document.getElementById("kt-multi-progress");
  progress.classList.add("show");
  kujiStepMultiDraw();
}

function kujiStepMultiDraw() {
  const myRun = kujiMultiRun;
  if (kujiMultiQueue.length === 0) {
    kujiFinishMultiDraw();
    return;
  }
  const idx = kujiMultiQueue.shift();
  const tierId = kujiState.ticketPool[idx];
  const tier = tierById(tierId);
  document.getElementById("kt-multi-progress").textContent =
    (kujiMultiTotal - kujiMultiQueue.length) + " / " + kujiMultiTotal + " 뽑는 중";
  kujiMultiResults.push({
    number: idx + 1,
    label: tier.label,
    prizeName: tier.prizeName,
    rankVisual: mapTierToVisualRank(tier),
  });
  kujiState.ticketDrawn[idx] = true;
  commitDraw(tierId, idx);
  renderTicketBoard();
  ktOnRevealComplete = () => {
    if (myRun !== kujiMultiRun) return;
    ktCloseOverlay();
    kujiStepMultiDraw();
  };
}

function kujiFinishMultiDraw() {
  kujiMultiActive = false;
  kujiSetMultiControlsDisabled(false);
  document.getElementById("kt-multi-progress").classList.remove("show");
  kujiRenderMultiResultTable();
  document.getElementById("kuji-multi-result-modal").classList.add("active");
}

function kujiCancelMultiDraw() {
  kujiMultiRun++;
  kujiMultiActive = false;
  kujiMultiQueue = [];
  ktOnRevealComplete = null;
  kujiSetMultiControlsDisabled(false);
  document.getElementById("kt-multi-progress").classList.remove("show");
}

function kujiMakeBatchBadge(rank) {
  const span = document.createElement("span");
  span.className = "kuji-batch-badge";
  span.dataset.rank = String(rank);
  span.textContent = rank + "등";
  return span;
}

function kujiRenderMultiResultTable() {
  document.getElementById("kuji-multi-result-count").textContent = kujiMultiResults.length;

  const counts = Array(7).fill(0);
  kujiMultiResults.forEach((r) => { counts[r.rankVisual - 1]++; });

  const summary = document.getElementById("kuji-multi-result-summary");
  summary.replaceChildren(
    ...[1, 2, 3].map((rank) => {
      const box = document.createElement("div");
      box.className = "kuji-batch-highlight";
      box.dataset.rank = String(rank);
      const strong = document.createElement("strong");
      strong.textContent = counts[rank - 1] + "개";
      box.append(kujiMakeBatchBadge(rank), strong);
      return box;
    })
  );

  const others = document.getElementById("kuji-multi-result-others");
  others.replaceChildren(
    ...[4, 5, 6, 7].map((rank) => {
      const span = document.createElement("span");
      span.textContent = rank + "등 " + counts[rank - 1] + "개";
      return span;
    })
  );

  const tbody = document.getElementById("kuji-multi-result-tbody");
  tbody.replaceChildren(
    ...kujiMultiResults.map((r, i) => {
      const tr = document.createElement("tr");
      if (r.rankVisual <= 3) tr.dataset.rank = String(r.rankVisual);
      const seqTd = document.createElement("td");
      seqTd.textContent = String(i + 1);
      const numTd = document.createElement("td");
      numTd.textContent = "No. " + String(r.number).padStart(2, "0");
      const rankTd = document.createElement("td");
      if (r.rankVisual <= 3) rankTd.append(kujiMakeBatchBadge(r.rankVisual));
      else rankTd.textContent = r.label;
      const prizeTd = document.createElement("td");
      prizeTd.textContent = r.prizeName;
      tr.append(seqTd, numTd, rankTd, prizeTd);
      return tr;
    })
  );
}

document.getElementById("kuji-multi-draw-btn").addEventListener("click", () => {
  const remaining = kujiState.totalCount - kujiState.drawnCount;
  if (remaining <= 0) return;
  const input = document.getElementById("kuji-multi-count");
  let n = parseInt(input.value, 10) || 1;
  n = Math.max(1, Math.min(n, remaining));
  input.value = n;
  kujiStartMultiDraw(n);
});

function kujiCloseMultiResultModal() {
  document.getElementById("kuji-multi-result-modal").classList.remove("active");
}
document.getElementById("kuji-multi-result-close").addEventListener("click", kujiCloseMultiResultModal);
document.getElementById("kuji-multi-result-confirm").addEventListener("click", kujiCloseMultiResultModal);
document.getElementById("kuji-multi-result-backdrop").addEventListener("click", kujiCloseMultiResultModal);

// ══════════ 결과 확인 모달 (현재 뽑기판에서 지금까지 뽑힌 전체 기록, 최신이 위) ══════════
function kujiRenderHistory() {
  const history = (kujiState && kujiState.drawHistory) || [];
  document.getElementById("kuji-history-count").textContent = history.length;
  const tbody = document.getElementById("kuji-history-tbody");
  tbody.replaceChildren(
    ...history
      .slice()
      .reverse()
      .map((entry) => {
        const tr = document.createElement("tr");
        if (entry.rankVisual <= 3) tr.dataset.rank = String(entry.rankVisual);
        const timeTd = document.createElement("td");
        timeTd.textContent = new Date(entry.time).toLocaleTimeString("ko-KR", { hour12: true, hour: "2-digit", minute: "2-digit", second: "2-digit" });
        const numTd = document.createElement("td");
        numTd.textContent = "No. " + String(entry.number).padStart(2, "0");
        const rankTd = document.createElement("td");
        if (entry.rankVisual <= 3) rankTd.append(kujiMakeBatchBadge(entry.rankVisual));
        else rankTd.textContent = entry.label;
        const prizeTd = document.createElement("td");
        prizeTd.textContent = entry.prizeName;
        tr.append(timeTd, numTd, rankTd, prizeTd);
        return tr;
      })
  );
  document.getElementById("kuji-history-empty").classList.toggle("show", history.length === 0);
}
function kujiOpenHistoryModal() {
  kujiRenderHistory();
  document.getElementById("kuji-history-modal").classList.add("active");
}
function kujiCloseHistoryModal() {
  document.getElementById("kuji-history-modal").classList.remove("active");
}
document.getElementById("kuji-history-open").addEventListener("click", kujiOpenHistoryModal);
document.getElementById("kuji-history-close").addEventListener("click", kujiCloseHistoryModal);
document.getElementById("kuji-history-backdrop").addEventListener("click", kujiCloseHistoryModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.getElementById("kuji-history-modal").classList.contains("active")) {
    kujiCloseHistoryModal();
  }
});

function commitDraw(tierId, idx) {
  const tier = tierById(tierId);
  tier.qtyRemaining -= 1;
  kujiState.drawnCount += 1;
  const isLastOne = tier.qtyRemaining === 0 && !kujiState.lastOneTierIds.includes(tierId);
  if (isLastOne) kujiState.lastOneTierIds.push(tierId);
  if (!kujiState.drawHistory) kujiState.drawHistory = []; // 예전 저장본 호환
  kujiState.drawHistory.push({
    number: idx + 1,
    label: tier.label,
    prizeName: tier.prizeName,
    rankVisual: mapTierToVisualRank(tier),
    time: Date.now(),
  });
  saveKujiState();
  renderStockLabel();
  renderTierFilter();
  playKujiSound(kujiState.soundId);
  openTearReveal(tier, idx, isLastOne);
}

// ══════════ 티켓 개봉 연출: 확대 → 40조각 롤링 커브 찢기 → 반짝 → 결과 ══════════
let ktFrame = 0;
let ktChargeFrame = 0;
let ktRun = 0;
const KT_COVER = "assets/kuji/ticket-cover-v2.png";
// 실제 티켓 확대(pick) / 절취(tear) 음원. tear는 운영 사이트의 KT_TEAR_DURATION(2600ms)에 맞춘 전용 파일.
const ktTicketPickAudio = new Audio("assets/kuji/audio/sfx-ticket-pick.wav");
ktTicketPickAudio.preload = "auto";
const ktTicketTearAudio = new Audio("assets/kuji/audio/sfx-ticket-tear-2600.wav");
ktTicketTearAudio.preload = "auto";

// ══════════ 배경음악(인트로~뽑기판 브라우징 구간, 은은하게 계속 루프) ══════════
const kujiBgmAudio = new Audio("assets/kuji/music/bgm-christmas-carol-pop-mix.mp3");
kujiBgmAudio.preload = "auto";
kujiBgmAudio.loop = true;
let kujiBgmDucked = false; // 뽑기 연출 중(선택~결과 닫힐 때까지) 임시 음소거

// ══════════ 등수별 당첨 음악(티켓이 완전히 뜯어진 순간부터 재생, 1~5등 개별 + 6~7등 공통) ══════════
const KUJI_RANK_SONG_FILES = {
  1: "assets/kuji/rank-music/rank1.mp3",
  2: "assets/kuji/rank-music/rank2.mp3",
  3: "assets/kuji/rank-music/rank3.mp3",
  4: "assets/kuji/rank-music/rank4.mp3",
  5: "assets/kuji/rank-music/rank5.mp3",
  6: "assets/kuji/rank-music/rank-other.mp3",
  7: "assets/kuji/rank-music/rank-other.mp3",
};
const kujiRankSongAudio = new Audio();
kujiRankSongAudio.preload = "auto";
function kujiRankSongPlay(rankVisual) {
  kujiRankSongAudio.pause();
  kujiRankSongAudio.src = KUJI_RANK_SONG_FILES[rankVisual] || KUJI_RANK_SONG_FILES[7];
  kujiRankSongAudio.currentTime = 0;
  kujiRankSongAudio.play().catch(() => {});
}
function kujiRankSongStop() {
  kujiRankSongAudio.pause();
  kujiRankSongAudio.currentTime = 0;
}

// ══════════ 통합 사운드 설정 (⚙️ 설정창: 전체 + 카테고리별 볼륨/음소거, localStorage에 저장) ══════════
const KUJI_AUDIO_SETTINGS_KEY = "meyouKujiAudioSettings_v1";
function kujiLoadAudioSettings() {
  try {
    const raw = localStorage.getItem(KUJI_AUDIO_SETTINGS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}
const kujiAudioSettings = Object.assign(
  {
    master: { volume: 1, muted: false },
    bgm: { volume: 0.35, muted: false },
    tear: { volume: 0.85, muted: false },
    rankSongs: { volume: 0.7, muted: false }, // 등수별 당첨 음악(1~5등 개별 + 6~7등 공통)
  },
  kujiLoadAudioSettings()
);
function kujiSaveAudioSettings() {
  localStorage.setItem(KUJI_AUDIO_SETTINGS_KEY, JSON.stringify(kujiAudioSettings));
}
function kujiEffectiveMuted(key) {
  return key === "master" ? kujiAudioSettings.master.muted : kujiAudioSettings[key].muted || kujiAudioSettings.master.muted;
}
function kujiApplyBgmAudioState() {
  kujiBgmAudio.volume = ktClamp01(kujiAudioSettings.bgm.volume * kujiAudioSettings.master.volume);
  kujiBgmAudio.muted = kujiEffectiveMuted("bgm") || kujiBgmDucked;
}
function kujiApplyTearAudioState() {
  const v = ktClamp01(kujiAudioSettings.tear.volume * kujiAudioSettings.master.volume);
  const m = kujiEffectiveMuted("tear");
  ktTicketPickAudio.volume = v;
  ktTicketPickAudio.muted = m;
  ktTicketTearAudio.volume = v;
  ktTicketTearAudio.muted = m;
}
function kujiApplyRankSongAudioState() {
  kujiRankSongAudio.volume = ktClamp01(kujiAudioSettings.rankSongs.volume * kujiAudioSettings.master.volume);
  kujiRankSongAudio.muted = kujiEffectiveMuted("rankSongs");
}
function kujiApplyAllAudioState() {
  kujiApplyBgmAudioState();
  kujiApplyTearAudioState();
  kujiApplyRankSongAudioState();
}
kujiApplyAllAudioState();

function kujiBgmDuck() {
  kujiBgmDucked = true;
  kujiApplyBgmAudioState();
}
function kujiBgmUnduck() {
  kujiBgmDucked = false;
  kujiApplyBgmAudioState();
}
let kujiBgmStarted = false;
function kujiBgmStart() {
  if (kujiBgmStarted) return; // 이미 재생 시작됨
  kujiBgmStarted = true;
  kujiBgmAudio.play().catch(() => {});
}
// 브라우저 자동재생 정책 대응: 페이지 첫 사용자 동작에서 재생 시작(인트로 화면부터 자연스럽게 흐르도록)
["pointerdown", "keydown"].forEach((evt) => document.addEventListener(evt, kujiBgmStart, { once: true }));

// 인트로/뽑기 화면 소형 BGM 버튼 (⚙️ 설정창의 BGM 슬라이더와 값 공유, 양방향 동기화)
document.querySelectorAll(".kuji-bgm-vol-down").forEach((btn) =>
  btn.addEventListener("click", () => {
    kujiAudioSettings.bgm.volume = ktClamp01(kujiAudioSettings.bgm.volume - 0.1);
    kujiApplyBgmAudioState();
    kujiSaveAudioSettings();
    kujiSyncSettingsUI();
  })
);
document.querySelectorAll(".kuji-bgm-vol-up").forEach((btn) =>
  btn.addEventListener("click", () => {
    kujiAudioSettings.bgm.volume = ktClamp01(kujiAudioSettings.bgm.volume + 0.1);
    kujiApplyBgmAudioState();
    kujiSaveAudioSettings();
    kujiSyncSettingsUI();
  })
);
document.querySelectorAll(".kuji-bgm-mute").forEach((btn) =>
  btn.addEventListener("click", () => {
    kujiAudioSettings.bgm.muted = !kujiAudioSettings.bgm.muted;
    kujiApplyBgmAudioState();
    kujiSaveAudioSettings();
    kujiSyncSettingsUI();
  })
);

// ══════════ ⚙️ 사운드 설정 모달 ══════════
function kujiSyncSettingsUI() {
  [
    ["master", "kuji-settings-master-volume", "kuji-settings-master-mute"],
    ["bgm", "kuji-settings-bgm-volume", "kuji-settings-bgm-mute"],
    ["tear", "kuji-settings-tear-volume", "kuji-settings-tear-mute"],
    ["rankSongs", "kuji-settings-ranksongs-volume", "kuji-settings-ranksongs-mute"],
  ].forEach(([key, sliderId, muteId]) => {
    const slider = document.getElementById(sliderId);
    const muteBtn = document.getElementById(muteId);
    if (slider) slider.value = Math.round(kujiAudioSettings[key].volume * 100);
    if (muteBtn) {
      const muted = kujiEffectiveMuted(key);
      muteBtn.textContent = muted ? "🔇" : "🔊";
      muteBtn.classList.toggle("muted", muted);
    }
  });
  document.querySelectorAll(".kuji-bgm-mute").forEach((b) => {
    const muted = kujiEffectiveMuted("bgm");
    b.textContent = muted ? "🔇" : "🔊";
    b.classList.toggle("muted", muted);
  });
}
function kujiWireSettingsRow(key, sliderId, muteId, applyFn) {
  const slider = document.getElementById(sliderId);
  const muteBtn = document.getElementById(muteId);
  if (slider) {
    slider.addEventListener("input", () => {
      kujiAudioSettings[key].volume = ktClamp01(slider.value / 100);
      applyFn();
      kujiSaveAudioSettings();
      kujiSyncSettingsUI();
    });
  }
  if (muteBtn) {
    muteBtn.addEventListener("click", () => {
      kujiAudioSettings[key].muted = !kujiAudioSettings[key].muted;
      applyFn();
      kujiSaveAudioSettings();
      kujiSyncSettingsUI();
    });
  }
}
kujiWireSettingsRow("master", "kuji-settings-master-volume", "kuji-settings-master-mute", kujiApplyAllAudioState);
kujiWireSettingsRow("bgm", "kuji-settings-bgm-volume", "kuji-settings-bgm-mute", kujiApplyBgmAudioState);
kujiWireSettingsRow("tear", "kuji-settings-tear-volume", "kuji-settings-tear-mute", kujiApplyTearAudioState);
kujiWireSettingsRow("rankSongs", "kuji-settings-ranksongs-volume", "kuji-settings-ranksongs-mute", kujiApplyRankSongAudioState);

function kujiOpenSettingsModal() {
  kujiSyncSettingsUI();
  document.getElementById("kuji-settings-modal").classList.add("active");
}
function kujiCloseSettingsModal() {
  document.getElementById("kuji-settings-modal").classList.remove("active");
}
document.querySelectorAll(".kuji-settings-open").forEach((btn) => btn.addEventListener("click", kujiOpenSettingsModal));
document.getElementById("kuji-settings-close").addEventListener("click", kujiCloseSettingsModal);
document.getElementById("kuji-settings-backdrop").addEventListener("click", kujiCloseSettingsModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.getElementById("kuji-settings-modal").classList.contains("active")) {
    kujiCloseSettingsModal();
  }
});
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
  cancelAnimationFrame(ktChargeFrame);
  ktStopCinematic();
  ktTicketPickAudio.pause();
  ktTicketPickAudio.currentTime = 0;
  ktTicketTearAudio.pause();
  ktTicketTearAudio.currentTime = 0;
  kujiRankSongStop();
  document.getElementById("kt-overlay").querySelectorAll(".kt-spark,.kt-paper").forEach((n) => n.remove());
  document.getElementById("kt-stage").className = "kt-stage";
  document.getElementById("kt-fx").className = "kt-fx";
  document.getElementById("kt-flash").className = "kt-flash";
  document.getElementById("kt-result").className = "kt-result kt-plaque-result";
  document.getElementById("kt-charge").className = "kt-charge";
  document.getElementById("kt-motes").replaceChildren();
  document.getElementById("kt-mote-core").style.opacity = 0;
  const cover = document.getElementById("kt-cover");
  cover.style.clipPath = "inset(0)";
  cover.style.opacity = 1;
  document.getElementById("kt-fold").style.opacity = 0;
  document.getElementById("kt-edge").style.opacity = 0;
  document.getElementById("kt-rank").style.opacity = 0;
  document.getElementById("kt-prize-text").style.opacity = 0;
}

function ktScatter(count = 44) {
  const overlay = document.getElementById("kt-overlay");
  for (let i = 0; i < count; i++) {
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

function ktTear(onDone) {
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
      onDone();
    }
  }
  ktFrame = requestAnimationFrame(tick);
}

// 다 뜯긴 직후: 주변에서 중앙으로 18개 빛 입자가 모여드는 긴장 연출 (연속 rAF, 계단식 밝기 없음)
function ktChargeThenReveal(rankVisual, isLastOne) {
  kujiRankSongPlay(rankVisual); // 티켓이 완전히 뜯어진 순간부터 등수별 당첨 음악 재생
  const id = ktRun;
  const startTime = performance.now();
  const N = 18;
  const radiusX = Math.min(window.innerWidth * 0.58, 630);
  const radiusY = Math.min(window.innerHeight * 0.64, 530);
  const charge = document.getElementById("kt-charge");
  const core = document.getElementById("kt-mote-core");
  const motesWrap = document.getElementById("kt-motes");
  charge.className = "kt-charge active";
  const items = Array.from({ length: N }, (_, i) => {
    const el = document.createElement("div");
    el.className = "kt-mote";
    const tail = document.createElement("img");
    tail.className = "kt-mote-trail";
    tail.src = KT_ASSET + "fx-mote-trail.png";
    tail.alt = "";
    const head = document.createElement("img");
    head.className = "kt-mote-head";
    head.src = KT_ASSET + "fx-mote-spark.png";
    head.alt = "";
    el.append(tail, head);
    motesWrap.append(el);
    const a = (i * 2 * Math.PI) / N + (Math.random() - 0.5) * 0.25;
    const dist = 0.75 + Math.random() * 0.28;
    return {
      el,
      x: Math.cos(a) * radiusX * dist,
      y: Math.sin(a) * radiusY * dist,
      delay: i * 48 + Math.random() * 115,
      duration: 1150 + Math.random() * 240,
      curve: (i % 2 ? 1 : -1) * (0.14 + Math.random() * 0.14),
    };
  });
  function tick(now) {
    if (id !== ktRun) return;
    const elapsed = now - startTime;
    const t = ktClamp01(elapsed / KT_CHARGE_DURATION);
    let gathered = 0;
    for (const m of items) {
      const p = ktClamp01((elapsed - m.delay) / m.duration);
      const move = Math.pow(p, 1.75);
      const curve = Math.sin(Math.PI * p) * m.curve;
      const x = m.x * (1 - move) - m.y * curve;
      const y = m.y * (1 - move) + m.x * curve;
      const next = ktClamp01(p + 0.008);
      const nextMove = Math.pow(next, 1.75);
      const nextCurve = Math.sin(Math.PI * next) * m.curve;
      const nx = m.x * (1 - nextMove) - m.y * nextCurve;
      const ny = m.y * (1 - nextMove) + m.x * nextCurve;
      const angle = (Math.atan2(ny - y, nx - x) * 180) / Math.PI;
      const alpha = ktClamp01(p / 0.12) * ktClamp01((1 - p) / 0.11);
      m.el.style.opacity = alpha;
      m.el.style.transform = "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%) rotate(" + angle + "deg) scale(" + (0.63 + 0.37 * move) + ")";
      gathered += smoothstep01(p);
    }
    const accumulation = ktClamp01(gathered / N);
    core.style.opacity = 0.025 + 0.94 * smoothstep01(accumulation);
    core.style.transform = "translate(-50%,-50%) scale(" + (0.47 + 0.57 * smoothstep01(accumulation)) + ")";
    if (t < 1) {
      ktChargeFrame = requestAnimationFrame(tick);
    } else {
      motesWrap.replaceChildren();
      ktRevealBurst(rankVisual, isLastOne);
    }
  }
  ktChargeFrame = requestAnimationFrame(tick);
}

// 긴장 연출이 끝나는 순간: 등수별로 다른 연출이 터지며 상품 공개 (1~5등은 캔버스 시네마틱 추가)
function ktRevealBurst(rankVisual, isLastOne) {
  document.getElementById("kt-stage").classList.add("done");

  const fx = document.getElementById("kt-fx");
  fx.src = isLastOne ? FX_LASTONE_IMAGE : FX_BY_RANK[rankVisual - 1];
  fx.style.setProperty("--fx-ms", KT_PRIMARY_FX_MS[rankVisual - 1] + "ms");
  fx.style.setProperty("--fx-opacity", KT_FX_OPACITY[rankVisual - 1]);
  fx.className = "kt-fx";
  void fx.offsetWidth;
  fx.classList.add("burst");
  document.getElementById("kt-flash").classList.add("go");

  ktLater(() => {
    const charge = document.getElementById("kt-charge");
    if (charge.classList.contains("active")) charge.className = "kt-charge fade";
  }, 120);

  if (rankVisual <= 6) ktScatter(KT_SCATTER_COUNTS[rankVisual - 1]);

  if (rankVisual <= 5) {
    // 1~5등은 선물상자가 실제로 다 열린 순간에만 등수를 확인할 수 있게 함 (쪼이는 맛 유지)
    ktCinematic(rankVisual);
    const boxOpenDoneAt = KT_CINE_CONFIG[rankVisual].duration;
    ktLater(() => {
      document.getElementById("kt-rank").style.opacity = 1;
      document.getElementById("kt-prize-text").style.opacity = 1;
    }, boxOpenDoneAt);
    ktLater(ktShowPrize, boxOpenDoneAt);
  } else {
    document.getElementById("kt-rank").style.opacity = 1;
    document.getElementById("kt-prize-text").style.opacity = 1;
    ktLater(ktShowPrize, KT_CELEBRATION_MS[rankVisual - 1]);
  }
}

function ktShowPrize() {
  document.getElementById("kt-stage").classList.add("done");
  document.getElementById("kt-result").classList.add("show");
  if (typeof ktOnRevealComplete === "function") {
    const cb = ktOnRevealComplete;
    ktOnRevealComplete = null;
    ktLater(cb, KT_MULTI_HOLD_MS); // 결과를 잠깐 보여준 뒤(N개 뽑기 중이면) 자동으로 다음 단계로
  }
}

// 실제 상품명을 금박 명판에 한 글자(grapheme)씩 새기듯 표시 (이미지/하드코딩 문구 없이 실제 DB 텍스트 그대로)
function ktPrepareTextPlaque(rankVisual, rankLabel, prizeName) {
  const result = document.getElementById("kt-result");
  const name = document.getElementById("kt-prize-name");
  const rankEl = document.getElementById("kt-result-rank");
  const text = String(prizeName ?? "크리스마스 선물");
  const glyphs =
    typeof Intl.Segmenter === "function"
      ? Array.from(new Intl.Segmenter("ko", { granularity: "grapheme" }).segment(text), (x) => x.segment)
      : Array.from(text);
  result.setAttribute("data-rank", String(rankVisual));
  rankEl.textContent = rankLabel;
  name.setAttribute("aria-label", text);
  const high = rankVisual <= 3;
  const lead = high ? { 1: 520, 2: 400, 3: 280 }[rankVisual] : 90;
  const stagger = high ? Math.min(65, 850 / Math.max(1, glyphs.length - 1)) : 0;
  // 긴 이름은 글자 크기를 줄여서라도 잘리지 않게(줄바꿈/스크롤은 CSS가 처리)
  name.style.setProperty("--name-size", glyphs.length > 42 ? "3.9vw" : glyphs.length > 23 ? "5.6vw" : glyphs.length > 12 ? "7.4vw" : "10vw");
  result.style.setProperty("--sweep-delay", Math.round(lead + stagger * Math.max(0, glyphs.length - 1) + 300) + "ms");
  const parts = glyphs.map((char, i) => {
    const span = document.createElement("span");
    span.className = "kt-glyph";
    span.textContent = char;
    span.setAttribute("aria-hidden", "true"); // 스크린리더는 name의 aria-label로 전체 상품명을 한 번만 읽음
    span.style.setProperty("--glyph-delay", Math.round(lead + i * stagger) + "ms");
    return span;
  });
  name.replaceChildren(...parts);
}

function openTearReveal(tier, ticketIndex, isLastOne) {
  const rankVisual = mapTierToVisualRank(tier);
  document.getElementById("kt-rank").textContent = tier.label;
  document.getElementById("kt-prize-text").textContent = tier.prizeName;
  ktPrepareTextPlaque(rankVisual, tier.label, tier.prizeName);
  document.getElementById("kt-selected-number").innerHTML = renderTicketNumber(ticketIndex + 1);

  ktReset();
  kujiBgmDuck(); // 뽑기 선택 순간부터 결과 닫힐 때까지 배경음악 임시 음소거
  const overlay = document.getElementById("kt-overlay");
  overlay.classList.add("active");
  overlay.setAttribute("aria-hidden", "false");
  const stage = document.getElementById("kt-stage");
  void stage.offsetWidth;
  stage.classList.add("enter");
  ktTicketPickAudio.currentTime = 0;
  ktTicketPickAudio.play().catch(() => {});

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.getElementById("kt-cover").style.opacity = 0;
    document.getElementById("kt-rank").style.opacity = 1;
    document.getElementById("kt-prize-text").style.opacity = 1;
    document.getElementById("kt-fx").src = isLastOne ? FX_LASTONE_IMAGE : FX_BY_RANK[rankVisual - 1];
    kujiRankSongPlay(rankVisual);
    ktShowPrize();
    return;
  }
  ktLater(() => {
    ktTicketTearAudio.currentTime = 0;
    ktTicketTearAudio.play().catch(() => {});
    ktTear(() => ktChargeThenReveal(rankVisual, isLastOne));
  }, 700);
}

function ktCloseOverlay() {
  ktReset();
  kujiBgmUnduck(); // 상품 칸이 닫히는 시점에 배경음악 복귀
  document.getElementById("kt-overlay").classList.remove("active");
  document.getElementById("kt-overlay").setAttribute("aria-hidden", "true");
}
document.getElementById("kt-close").addEventListener("click", () => {
  ktCloseOverlay();
  if (kujiMultiActive) kujiCancelMultiDraw();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.getElementById("kt-overlay").classList.contains("active")) {
    document.getElementById("kt-close").click();
  }
});

// ══════════ 상단 배너 클릭 → 인트로로 돌아가기 (진행 중인 뽑기판은 그대로 보존) ══════════
function kujiGoToIntro() {
  document.querySelector(".kuji-nav").style.display = "";
  document.querySelector(".kuji-page-wrap").classList.remove("kuji-play-mode");
  showStep("kuji-step-intro");
}
document.getElementById("kuji-home-banner").addEventListener("click", kujiGoToIntro);
document.getElementById("kuji-home-banner").addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    kujiGoToIntro();
  }
});

// ══════════ 새로 만들기 / 동일조건 재시작 ══════════
document.getElementById("kuji-new-btn").addEventListener("click", () => {
  if (!confirm("정말 새로 만드시겠어요? 지금까지 설정과 진행 상황이 모두 사라져요.")) return;
  localStorage.removeItem(KUJI_STORAGE_KEY);
  kujiState = null;
  kujiCloseHistoryModal();
  pendingTierCount = 3;
  pendingSoundId = 1;
  renderTierCountButtons();
  renderTierRows(pendingTierCount);
  renderSoundGrid();
  document.querySelector(".kuji-nav").style.display = "";
  document.querySelector(".kuji-page-wrap").classList.remove("kuji-play-mode");
  showStep("kuji-step-intro");
  kujiOpenConfigModal();
});

document.getElementById("kuji-restart-btn").addEventListener("click", () => {
  if (!confirm("같은 등수/수량/상품으로 재고를 가득 채워서 다시 시작할까요?")) return;
  const config = {
    tiers: kujiState.tiers.map((t) => ({ id: t.id, label: t.label, qtyTotal: t.qtyTotal, prizeName: t.prizeName })),
    soundId: kujiState.soundId,
  };
  kujiState = freshRunState(config);
  saveKujiState();
  kujiCloseHistoryModal();
  enterPlayScreen();
  kujiSyncCurrentBoard();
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

// 인트로 화면 전용 눈 (8종 PNG 눈 결정, 크기/투명도/회전/속도 다양화). 모션 줄이기 시 자동 중지.
function ktMountIntroSnow(container, assetBase) {
  if (!container) return () => {};
  assetBase = assetBase || "assets/kuji/intro/";
  const root = container.querySelector(".kuji-intro-snow") || document.createElement("div");
  root.className = "kuji-intro-snow";
  root.setAttribute("aria-hidden", "true");
  if (!root.parentNode) container.append(root);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  function render() {
    root.replaceChildren();
    if (motion.matches) return;
    const mobile = container.clientWidth < 700;
    const count = mobile ? 25 : 48;
    const rand = (a, b) => a + Math.random() * (b - a);
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const image = document.createElement("img");
      image.src = assetBase + "snowflake-" + String(1 + (i % 8)).padStart(2, "0") + ".png";
      image.alt = "";
      image.decoding = "async";
      image.draggable = false;
      const near = i % 5 === 0;
      const size = near ? rand(16, 27) : rand(8, 17);
      const duration = near ? rand(8, 13) : rand(15, 26);
      const vars = {
        "--x": rand(-3, 100) + "%",
        "--size": size + "px",
        "--alpha": near ? rand(0.55, 0.85) : rand(0.24, 0.63),
        "--duration": duration + "s",
        "--delay": -rand(0, duration) + "s",
        "--drift": rand(-42, 42) + "px",
        "--r0": rand(0, 360) + "deg",
        "--r1": rand(-380, 380) + "deg",
      };
      for (const k in vars) image.style.setProperty(k, vars[k]);
      fragment.append(image);
    }
    root.append(fragment);
  }
  render();
  motion.addEventListener?.("change", render);
  return () => {
    motion.removeEventListener?.("change", render);
    root.replaceChildren();
  };
}

window.addEventListener("resize", () => {
  if (kujiState && document.getElementById("kuji-step-play").style.display !== "none") {
    renderTicketBoard();
  }
});

// ══════════ 세팅 모달 (입장하기 클릭 시 열림: X/바깥 클릭/ESC로 인트로 화면으로 복귀) ══════════
function kujiOpenConfigModal() {
  document.getElementById("kuji-config-modal").classList.add("active");
}
function kujiCloseConfigModal() {
  document.getElementById("kuji-config-modal").classList.remove("active");
}
document.getElementById("kuji-intro-enter-btn").addEventListener("click", () => {
  const saved = loadKujiState();
  if (saved && saved.tiers && saved.tiers.length) {
    kujiState = saved;
    enterPlayScreen();
    kujiSyncCurrentBoard(); // 화면이 정상적으로 뜬 뒤에만, 기존 판을 그대로(수정 없이) 백엔드로 읽기전용 동기화
  } else {
    kujiOpenConfigModal();
  }
});
document.getElementById("kuji-config-close").addEventListener("click", kujiCloseConfigModal);
document.getElementById("kuji-config-backdrop").addEventListener("click", kujiCloseConfigModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && document.getElementById("kuji-config-modal").classList.contains("active")) {
    kujiCloseConfigModal();
  }
});

// ══════════ 초기 진입 ══════════
(function init() {
  renderTierCountButtons();
  renderTierRows(pendingTierCount);
  renderSoundGrid();
  initSnow();
  ktMountIntroSnow(document.getElementById("kuji-step-intro"));
  ktPreloadCinematic();
  showStep("kuji-step-intro");
})();
