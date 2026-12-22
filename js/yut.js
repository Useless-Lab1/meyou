// ════════════════════════════════════════════════════════════
// 윷놀이 (Yut Nori) — 1차 테스트 빌드
// 전통 29수 말판(외곽 20칸 + 중앙 지름길) 기준 규칙 엔진 + UI
// ════════════════════════════════════════════════════════════

// ── 말판 좌표 (0~100 정사각 기준) ──
// 출발(HOME, 오른쪽 아래) → 오른쪽 변을 타고 위로 → 위쪽 변 → 왼쪽 변 → 아래쪽 변 → 골인
// = 반시계 방향 (실제 윷놀이 진행 방향)
const NODE_COORDS = {
  HOME:[100,100],
  '1':[100,80], '2':[100,60], '3':[100,40], '4':[100,20],
  '5':[100,0],
  '6':[80,0], '7':[60,0], '8':[40,0], '9':[20,0],
  '10':[0,0],
  '11':[0,20], '12':[0,40], '13':[0,60], '14':[0,80],
  '15':[0,100],
  '16':[20,100], '17':[40,100], '18':[60,100], '19':[80,100],
  CENTER:[50,50],
  '5a':[83.33,16.67], '5b':[66.67,33.33],
  '15a':[16.67,83.33], '15b':[33.33,66.67],
  '10a':[16.67,16.67], '10b':[33.33,33.33],
  'Ca':[66.67,66.67], 'Cb':[83.33,83.33],
};

// 바깥 고리(직선)만 담은 정방향 지도. 코너(5·10·15)를 "지나치기만" 하는 경우는
// 그냥 이 표를 타고 직진한다 — 꺾지 않음.
const NEXT_MAP = {
  '0':'1',
  '1':'2', '2':'3', '3':'4', '4':'5',
  '5':'6', '6':'7', '7':'8', '8':'9', '9':'10',
  '10':'11', '11':'12', '12':'13', '13':'14', '14':'15',
  '15':'16', '16':'17', '17':'18', '18':'19', '19':'HOME',
};

// 코너에 "정확히 도착"하면 무조건 이 대각선 경로로 꺾어 들어간다(선택 아님).
// 5↔15 대각선은 중앙을 거쳐 서로 반대편 코너로 이어질 뿐 골인으로 직행하지 않고,
// 10↔HOME 대각선만 중앙을 거쳐 골인으로 직행하는 진짜 "최단 지름길"이다.
const SHORTCUT_ROUTE = {
  '5':  ['5a','5b','CENTER','15b','15a','15'],
  '15': ['15a','15b','CENTER','5b','5a','5'],
  '10': ['10a','10b','CENTER','Ca','Cb','HOME'],
};

// 뒷도(후진) 전용 역방향 지도 — 바깥 고리 기준. 대각선 위에 있는 드문 경우는
// 가장 가까운 코너 쪽으로 되돌아가는 것으로 단순화.
const PREV_MAP = {
  'HOME':'19', '19':'18', '18':'17', '17':'16', '16':'15',
  '15':'14', '14':'13', '13':'12', '12':'11', '11':'10',
  '10':'9', '9':'8', '8':'7', '7':'6', '6':'5',
  '5':'4', '4':'3', '3':'2', '2':'1', '1':'0',
  '5a':'5', '5b':'5a', '15a':'15', '15b':'15a', '10a':'10', '10b':'10a',
  'CENTER':'10b', 'Ca':'10b', 'Cb':'Ca',
};

const BRANCH_NODES = new Set(['5','10','15']);

const NODE_LABEL = (id) => {
  if(id === 'HOME') return '골인';
  if(id === 'CENTER') return '중앙(지름길)';
  if(/^\d+$/.test(id)) return (BRANCH_NODES.has(id) ? id + '번 모서리' : id + '칸');
  return '지름길';
};

const PLAYER_COLORS = ['#c8b89a', '#7fb3d5', '#e08a8a', '#8fd19e'];
const NAK_CHANCE = 0.08;      // 낙(무효 던지기) 확률
const FLAT_PROB  = 0.4;       // 윷가락 하나가 '앞(平)'으로 나올 확률(실제 윷가락은 뒷면이 더 잘 나옴)
const BACKDO_SHARE = 0.25;    // '도'(앞 1개) 조합 중 표시된 막대가 그 1개일 확률 → 뒷도

// ── 정방향 이동 경로 계산 ──
// pos: 현재 위치('0'=대기/출발), route: 대각선 중간에 멈췄다면 이어갈 남은 경로(없으면 null)
// 코너에 "정확히" 서 있었다면(=route 없음) 다음 이동은 무조건 지름길로 꺾인다.
function walkForward(pos, route, steps){
  const path = [];
  let left = steps;
  let r = route ? [...route] : null;
  let cur = pos;

  if(!r && SHORTCUT_ROUTE[cur]) r = [...SHORTCUT_ROUTE[cur]];

  if(r){
    while(left > 0 && r.length){
      cur = r.shift();
      path.push(cur);
      left--;
      if(cur === 'HOME') return { path, route:null, finished:true };
    }
    if(r.length === 0) r = null; // 대각선 다 소진 → 이후는 바깥 고리
  }

  while(left > 0){
    cur = NEXT_MAP[cur];
    path.push(cur);
    left--;
    if(cur === 'HOME') break;
  }
  return { path, route:r, finished: cur === 'HOME' };
}

// ── 윷 던지기 ──
function throwYut(){
  if(Math.random() < NAK_CHANCE){
    return { sticks:null, nak:true, value:0, name:'낙', bonus:false, isBack:false };
  }
  const sticks = Array.from({length:4}, () => Math.random() < FLAT_PROB ? 'flat' : 'round');
  const flatCount = sticks.filter(s => s === 'flat').length;

  if(flatCount === 1 && Math.random() < BACKDO_SHARE){
    return { sticks, nak:false, value:-1, name:'뒷도', bonus:false, isBack:true };
  }
  const TABLE = {
    0:{value:5, name:'모', bonus:true},
    1:{value:1, name:'도', bonus:false},
    2:{value:2, name:'개', bonus:false},
    3:{value:3, name:'걸', bonus:false},
    4:{value:4, name:'윷', bonus:true},
  };
  const t = TABLE[flatCount];
  return { sticks, nak:false, value:t.value, name:t.name, bonus:t.bonus, isBack:false };
}

// ════════════════════ 게임 상태 ════════════════════
let G = null;
// G = { players, turnIdx, pendingThrows, selectedPending, selectedToken, throwChainOpen, log, winner }

function buildPlayers(setupCfg){
  return Array.from({length: setupCfg.playerCount}, (_, i) => ({
    id: i,
    name: (setupCfg.names[i] || `플레이어${i+1}`).trim() || `플레이어${i+1}`,
    color: PLAYER_COLORS[i % PLAYER_COLORS.length],
    tokens: Array.from({length: setupCfg.pieceCount}, () => ({ state:'bench', pos:null, route:null })),
  }));
}

function startGame(setupCfg){
  G = {
    players: buildPlayers(setupCfg),
    pieceCount: setupCfg.pieceCount,
    turnIdx: 0,
    pendingThrows: [],
    selectedPending: new Set(),
    selectedToken: null,     // 'new' | tokenIndex | null — 클릭해서 고르는 이동 대상 말
    throwChainOpen: true,
    log: [],
    winner: null,
  };
  document.getElementById('yut-setup-screen').style.display = 'none';
  document.getElementById('yut-game-screen').style.display = 'block';
  pushLog(`🎉 게임 시작! (${G.players.length}인 / 말 ${G.pieceCount}개)`);
  renderGame();
}

function backToSetup(){
  G = null;
  document.getElementById('yut-game-screen').style.display = 'none';
  document.getElementById('yut-setup-screen').style.display = 'block';
}

function pushLog(text){
  G.log.unshift(text);
  if(G.log.length > 30) G.log.length = 30;
}

function currentPlayer(){ return G.players[G.turnIdx]; }

function getPlayerGroups(player){
  const map = new Map();
  player.tokens.forEach((t, i) => {
    if(t.state !== 'board') return;
    if(!map.has(t.pos)) map.set(t.pos, { tokenIndex:i, count:1, pos:t.pos });
    else map.get(t.pos).count++;
  });
  return [...map.values()];
}

function benchCount(player){ return player.tokens.filter(t => t.state === 'bench').length; }
function homeCount(player){ return player.tokens.filter(t => t.state === 'home').length; }

// ── 던지기 애니메이션 + 결과 ──
function doThrow(){
  if(!G || G.winner || !G.throwChainOpen) return;
  const btn = document.getElementById('yut-throw-btn');
  btn.disabled = true;

  const sticksEls = document.querySelectorAll('.yut-stick');
  sticksEls.forEach(el => { el.classList.remove('face-flat','face-round'); el.classList.add('tossing'); });
  const badge = document.getElementById('yut-result-badge');
  badge.textContent = '';
  badge.className = 'yut-result-badge';

  const result = throwYut();

  setTimeout(() => {
    sticksEls.forEach((el, i) => {
      el.classList.remove('tossing');
      if(result.sticks) el.classList.add(result.sticks[i] === 'flat' ? 'face-flat' : 'face-round');
    });
    applyThrowResult(result);
  }, 650);
}

function applyThrowResult(result){
  const badge = document.getElementById('yut-result-badge');
  badge.textContent = result.nak ? '낙!' : `${result.name}${result.isBack ? '' : ` (${result.value})`}`;
  badge.className = 'yut-result-badge ' + (result.nak ? 'is-nak' : 'is-ok') + (result.bonus ? ' is-bonus' : '') + (result.isBack ? ' is-back' : '');

  if(result.nak){
    pushLog(`💥 ${currentPlayer().name} — 낙(무효)! 이번 턴에 쌓아둔 이동도 전부 취소되고 턴이 넘어갑니다.`);
    G.pendingThrows = [];
    G.selectedPending = new Set();
    G.selectedToken = null;
    G.throwChainOpen = true;
    setTimeout(() => { advanceTurn(); renderGame(); }, 900);
    return;
  }

  pushLog(`🎲 ${currentPlayer().name} — ${result.name}${result.isBack ? '' : `(${result.value})`}${result.bonus ? ' 🎁추가로 한 번 더 던질 수 있어요!' : ''}`);
  G.pendingThrows.push(result);
  // 기본: 새로 쌓인 게 뒷도면 단독 선택, 아니면 쌓인 걸(뒷도 제외) 전부 합쳐서 이동
  const idx = G.pendingThrows.length - 1;
  if(result.isBack){
    G.selectedPending = new Set([idx]);
  } else {
    G.selectedPending = new Set(G.pendingThrows.map((r,i) => (!r.isBack ? i : null)).filter(i => i !== null));
  }
  G.selectedToken = null;
  G.throwChainOpen = result.bonus;
  renderGame();
}

// ── 쌓인 던지기 결과 선택 (합쳐서 이동) ──
function togglePendingSelect(idx){
  const isBack = G.pendingThrows[idx].isBack;
  if(G.selectedPending.has(idx)){
    G.selectedPending.delete(idx);
  } else if(isBack){
    G.selectedPending = new Set([idx]); // 뒷도는 항상 단독으로만 적용
  } else {
    [...G.selectedPending].forEach(i => { if(G.pendingThrows[i].isBack) G.selectedPending.delete(i); });
    G.selectedPending.add(idx);
  }
  G.selectedToken = null;
  renderGame();
}

function selectedSteps(){
  return [...G.selectedPending].reduce((sum, i) => sum + (G.pendingThrows[i] ? G.pendingThrows[i].value : 0), 0);
}
function selectedIsBack(){
  return [...G.selectedPending].some(i => G.pendingThrows[i] && G.pendingThrows[i].isBack);
}

// ── 말 선택(클릭해서 고르고, 다시 클릭하면 취소) ──
function selectPieceTarget(tokenKey){
  G.selectedToken = (G.selectedToken === tokenKey) ? null : tokenKey;
  renderGame();
}

function confirmMove(){
  if(G.selectedPending.size === 0 || G.selectedToken === null) return;
  const consume = [...G.selectedPending];
  const tokenKey = G.selectedToken;
  G.selectedToken = null;
  if(selectedIsBack()) finalizeBackDo(tokenKey, consume);
  else finalizeMove(tokenKey, selectedSteps(), consume);
}

function resolveTokenIndex(player, tokenKey){
  if(tokenKey === 'new') return player.tokens.findIndex(t => t.state === 'bench');
  return tokenKey;
}

function groupAt(player, idx){
  const token = player.tokens[idx];
  if(token.state !== 'board') return [idx];
  return player.tokens.map((t,i) => (t.state==='board' && t.pos===token.pos) ? i : -1).filter(i => i>=0);
}

function consumePending(consumeIndices){
  [...consumeIndices].sort((a,b)=>b-a).forEach(i => G.pendingThrows.splice(i,1));
  G.selectedPending = new Set(G.pendingThrows.map((_,i)=>i));
}

function afterMoveTurnCheck(player){
  if(player.tokens.every(t => t.state === 'home')){
    G.winner = player;
    pushLog(`👑 ${player.name} 승리!`);
    renderGame();
    return true;
  }
  if(G.pendingThrows.length === 0 && !G.throwChainOpen) advanceTurn();
  renderGame();
  return false;
}

function finalizeMove(tokenKey, steps, consumeIndices){
  const player = currentPlayer();
  const idx = resolveTokenIndex(player, tokenKey);
  if(idx === -1) return;
  const token = player.tokens[idx];
  const fromPos = token.state === 'bench' ? '0' : token.pos;
  const fromRoute = token.state === 'bench' ? null : token.route;
  const groupIdx = token.state === 'bench' ? [idx] : groupAt(player, idx);

  const { path, route, finished } = walkForward(fromPos, fromRoute, steps);
  const dest = path[path.length - 1];

  groupIdx.forEach(i => {
    player.tokens[i].state = finished ? 'home' : 'board';
    player.tokens[i].pos = finished ? null : dest;
    player.tokens[i].route = finished ? null : route;
  });

  let captured = false;
  if(!finished){
    G.players.forEach(op => {
      if(op === player) return;
      op.tokens.forEach(t => {
        if(t.state === 'board' && t.pos === dest){ t.state='bench'; t.pos=null; t.route=null; captured=true; }
      });
    });
  }

  if(finished) pushLog(`🏁 ${player.name}의 말 ${groupIdx.length>1?groupIdx.length+'개':''} 골인! (${steps}칸 이동)`);
  else pushLog(`➡️ ${player.name} — ${steps}칸 이동 → ${NODE_LABEL(dest)}${groupIdx.length>1?` (업은 말 ${groupIdx.length}개 동반)`:''}`);
  if(captured){ pushLog(`💢 상대 말을 잡았습니다! 추가로 한 번 더 던질 수 있어요`); G.throwChainOpen = true; }

  consumePending(consumeIndices);
  afterMoveTurnCheck(player);
}

// ── 뒷도(후진) 전용 처리 ──
function finalizeBackDo(tokenKey, consumeIndices){
  const player = currentPlayer();
  const idx = resolveTokenIndex(player, tokenKey);
  if(idx === -1 || tokenKey === 'new') return; // 뒷도로 새 말은 낼 수 없음
  const token = player.tokens[idx];
  if(token.state !== 'board') return;
  const groupIdx = groupAt(player, idx);

  if(token.pos === '1'){
    // 첫 칸에서 뒷도 → 출발지 밖으로 밀려나 대기 상태로
    groupIdx.forEach(i => { player.tokens[i].state='bench'; player.tokens[i].pos=null; player.tokens[i].route=null; });
    pushLog(`↩️ ${player.name}의 말이 뒷도로 출발지 밖으로 밀려났습니다`);
  } else {
    const prev = PREV_MAP[token.pos] || '0';
    if(prev === '0'){
      groupIdx.forEach(i => { player.tokens[i].state='bench'; player.tokens[i].pos=null; player.tokens[i].route=null; });
      pushLog(`↩️ ${player.name}의 말이 뒷도로 출발지 밖으로 밀려났습니다`);
    } else {
      groupIdx.forEach(i => { player.tokens[i].pos = prev; player.tokens[i].route = null; });
      pushLog(`↩️ ${player.name} — 뒷도로 ${NODE_LABEL(prev)}(으)로 후진`);
      let captured = false;
      G.players.forEach(op => {
        if(op === player) return;
        op.tokens.forEach(t => {
          if(t.state === 'board' && t.pos === prev){ t.state='bench'; t.pos=null; t.route=null; captured=true; }
        });
      });
      if(captured){ pushLog(`💢 후진하다 상대 말을 잡았습니다! 추가로 한 번 더 던질 수 있어요`); G.throwChainOpen = true; }
    }
  }

  consumePending(consumeIndices);
  afterMoveTurnCheck(player);
}

// 뒷도인데 판 위에 움직일 말이 아예 없는 경우 — 턴만 소비
function passTurnNoTarget(){
  const player = currentPlayer();
  pushLog(`↩️ ${player.name} — 뒷도이지만 후진시킬 말이 없어 턴이 넘어갑니다`);
  G.pendingThrows = [];
  G.selectedPending = new Set();
  G.selectedToken = null;
  G.throwChainOpen = false;
  advanceTurn();
  renderGame();
}

function advanceTurn(){
  G.turnIdx = (G.turnIdx + 1) % G.players.length;
  G.pendingThrows = [];
  G.selectedPending = new Set();
  G.selectedToken = null;
  G.throwChainOpen = true;
}

// ════════════════════ 렌더링 ════════════════════
function renderBoardStatic(){
  const svgLines = `
    <svg class="yut-board-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <line x1="100" y1="100" x2="0" y2="100"/>
      <line x1="0" y1="100" x2="0" y2="0"/>
      <line x1="0" y1="0" x2="100" y2="0"/>
      <line x1="100" y1="0" x2="100" y2="100"/>
      <line x1="0" y1="100" x2="100" y2="0"/>
      <line x1="0" y1="0" x2="100" y2="100"/>
    </svg>`;
  const dots = Object.entries(NODE_COORDS).map(([id, [x,y]]) => {
    const cls = ['yut-node'];
    if(id === 'HOME') cls.push('is-home');
    else if(BRANCH_NODES.has(id)) cls.push('is-corner');
    else if(id === 'CENTER') cls.push('is-center');
    else if(/[ab]$/.test(id)) cls.push('is-diag');
    return `<div class="${cls.join(' ')}" style="left:${x}%;top:${y}%" data-node="${id}" title="${NODE_LABEL(id)}"></div>`;
  }).join('');
  document.getElementById('yut-board').innerHTML =
    `<div class="yut-board-inner">${svgLines}${dots}<div class="yut-token-layer" id="yut-token-layer"></div></div>`;
}

function renderTokens(){
  const layer = document.getElementById('yut-token-layer');
  const groupsAtNode = new Map();
  G.players.forEach(p => {
    getPlayerGroups(p).forEach(g => {
      if(!groupsAtNode.has(g.pos)) groupsAtNode.set(g.pos, []);
      groupsAtNode.get(g.pos).push({ color:p.color, count:g.count, name:p.name });
    });
  });

  let html = '';
  groupsAtNode.forEach((entries, node) => {
    const [x,y] = NODE_COORDS[node];
    entries.forEach((e, i) => {
      const n = entries.length;
      const offset = n > 1 ? (i - (n-1)/2) * 13 : 0;
      html += `<div class="yut-token" style="left:calc(${x}% + ${offset}px);top:${y}%;background:${e.color}" title="${e.name} · ${NODE_LABEL(node)}">${e.count > 1 ? '×'+e.count : ''}</div>`;
    });
  });
  layer.innerHTML = html;
}

function renderPlayerPanels(){
  const wrap = document.getElementById('yut-players-panel');
  wrap.innerHTML = G.players.map((p, i) => {
    const groups = getPlayerGroups(p);
    return `
      <div class="yut-player-card${i === G.turnIdx && !G.winner ? ' is-turn' : ''}${G.winner === p ? ' is-winner' : ''}">
        <div class="yut-player-head">
          <span class="yut-player-dot" style="background:${p.color}"></span>
          <span class="yut-player-name">${p.name}</span>
          ${i === G.turnIdx && !G.winner ? '<span class="yut-turn-tag">진행중</span>' : ''}
        </div>
        <div class="yut-player-stats">
          <span>대기 ${benchCount(p)}</span>
          <span>골인 ${homeCount(p)}/${G.pieceCount}</span>
        </div>
        ${groups.length ? `<div class="yut-player-groups">${groups.map(g => `<span class="yut-group-chip">${NODE_LABEL(g.pos)}${g.count>1?` ×${g.count}`:''}</span>`).join('')}</div>` : ''}
      </div>`;
  }).join('');
}

function renderPiecePicker(){
  const box = document.getElementById('yut-action-box');
  if(G.winner || G.pendingThrows.length === 0){ box.innerHTML = ''; return; }

  const player = currentPlayer();
  const isBackSel = selectedIsBack();
  const steps = selectedSteps();

  const pendingChips = G.pendingThrows.map((r, i) => `
    <button class="yut-pending-chip${G.selectedPending.has(i) ? ' selected' : ''}${r.isBack ? ' is-back' : ''}" onclick="togglePendingSelect(${i})">${r.name}${r.isBack ? '' : `(${r.value})`}</button>
  `).join('');

  const groups = getPlayerGroups(player);
  const hasAnyBoardPiece = groups.length > 0;

  // 뒷도인데 판 위에 말이 하나도 없으면 이동 불가 — 턴 패스 안내
  if(isBackSel && !hasAnyBoardPiece){
    box.innerHTML = `
      <div class="yut-pick-hint">뒷도가 나왔지만 후진시킬 말이 판 위에 없어요</div>
      ${G.pendingThrows.length > 1 ? `<div class="yut-pending-grid">${pendingChips}</div>` : ''}
      <div class="cta-row" style="justify-content:center;">
        <button class="btn-ghost" onclick="passTurnNoTarget()">턴 넘기기</button>
      </div>`;
    return;
  }

  const pieceChips = [];
  if(!isBackSel && benchCount(player) > 0){
    pieceChips.push(`<button class="yut-piece-chip${G.selectedToken==='new'?' selected':''}" onclick="selectPieceTarget('new')">🆕 새 말 출전</button>`);
  }
  groups.forEach(g => {
    pieceChips.push(`<button class="yut-piece-chip${G.selectedToken===g.tokenIndex?' selected':''}" onclick="selectPieceTarget(${g.tokenIndex})">${NODE_LABEL(g.pos)}${g.count>1?` (${g.count}개 업음)`:''}</button>`);
  });

  const canConfirm = steps !== 0 ? (G.selectedPending.size>0 && G.selectedToken!==null) : (isBackSel && G.selectedPending.size>0 && G.selectedToken!==null);

  box.innerHTML = `
    <div class="yut-pick-hint">${isBackSel ? '뒷도 — 후진시킬 말을 선택하세요' : (G.pendingThrows.length > 1 ? '쌓인 결과 중 합칠 항목과, 이동할 말을 선택하세요' : '이동할 말을 선택하세요')}</div>
    ${G.pendingThrows.length > 1 ? `<div class="yut-pending-grid">${pendingChips}</div><div class="yut-selected-sum">선택 합계: <b>${isBackSel ? '뒤로 1칸' : steps+'칸'}</b></div>` : ''}
    <div class="yut-piece-grid">${pieceChips.join('')}</div>
    <div class="cta-row" style="justify-content:center;margin-top:10px;">
      <button class="btn-primary" ${canConfirm?'':'disabled'} onclick="confirmMove()">이동하기</button>
    </div>`;
}

function renderLog(){
  document.getElementById('yut-log').innerHTML = G.log.map(l => `<div class="yut-log-row">${l}</div>`).join('');
}

function renderWinOverlay(){
  const ov = document.getElementById('yut-win-overlay');
  if(!G.winner){ ov.classList.remove('open'); return; }
  document.getElementById('yut-win-name').textContent = `${G.winner.name} 승리!`;
  ov.classList.add('open');
}

function renderGame(){
  const player = currentPlayer();
  document.getElementById('yut-turn-banner').innerHTML =
    `<span class="yut-turn-dot" style="background:${player.color}"></span> ${player.name}의 차례`;
  document.getElementById('yut-throw-btn').disabled = !!(G.winner || !G.throwChainOpen);
  renderTokens();
  renderPlayerPanels();
  renderPiecePicker();
  renderLog();
  renderWinOverlay();
}

// ════════════════════ 설정 화면 ════════════════════
let setupCfg = { playerCount:2, pieceCount:2, names:['플레이어1','플레이어2','플레이어3','플레이어4'] };

function setPlayerCount(n){
  setupCfg.playerCount = n;
  renderSetup();
}
function setPieceCount(n){
  setupCfg.pieceCount = n;
  renderSetup();
}
function updateName(i, val){
  setupCfg.names[i] = val;
}

function renderSetup(){
  document.getElementById('yut-player-count-btns').innerHTML = [2,3,4].map(n => `
    <button class="yut-count-btn${setupCfg.playerCount===n?' active':''}" onclick="setPlayerCount(${n})">${n}인</button>
  `).join('');
  document.getElementById('yut-piece-count-btns').innerHTML = [1,2,3,4].map(n => `
    <button class="yut-count-btn${setupCfg.pieceCount===n?' active':''}" onclick="setPieceCount(${n})">${n}개</button>
  `).join('');
  document.getElementById('yut-name-grid').innerHTML = Array.from({length:setupCfg.playerCount}, (_,i) => `
    <div class="yut-name-field">
      <span class="yut-player-dot" style="background:${PLAYER_COLORS[i]}"></span>
      <input type="text" class="yut-name-input" placeholder="플레이어${i+1}" value="${setupCfg.names[i]||''}" oninput="updateName(${i}, this.value)">
    </div>
  `).join('');
}

document.addEventListener('DOMContentLoaded', () => {
  renderBoardStatic();
  renderSetup();
});
