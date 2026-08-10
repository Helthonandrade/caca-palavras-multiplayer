const socket = io();

function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '');
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const MAX_WORDS_FOR_GRID = { 10: 8, 12: 10, 14: 12, 16: 16, 18: 18, 20: 20, 24: 24, 28: 28, 32: 30, 36: 32, 40: 32 };
const WORD_STEPS = [8, 10, 12, 16, 20, 24, 28, 32];
const DURATION_OPTIONS = [60, 120, 180, 300, 480, 600, 900, 1200, 1800];

const state = {
  code: null,
  isHost: false,
  isPublic: false,
  gridSize: 0,
  words: [],
  foundWords: new Map(), // word -> { playerName, cells, color }
  selecting: false,
  selStart: null,
  selEnd: null,
  pendingTap: null,
  lastTouchTime: 0,
  timerInterval: null,
  endsAt: null,
  autoStartInterval: null
};

const $ = (id) => document.getElementById(id);

function showScreen(name) {
  ['home', 'lobby', 'game', 'result'].forEach(s => {
    $(`screen-${s}`).classList.toggle('hidden', s !== name);
  });
}

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add('hidden'), 3000);
}

function setRoomBadge(code) {
  $('roomBadge').classList.remove('hidden');
  $('roomCodeLabel').textContent = code;
}

// ---------- Configuração dinâmica (grade / palavras / tempo) ----------

function populateWordCountOptions() {
  const gridSize = Number($('createSize').value);
  const max = MAX_WORDS_FOR_GRID[gridSize] || 8;
  const select = $('createWordCount');
  const prevValue = Number(select.value) || 10;
  select.innerHTML = '';
  WORD_STEPS.filter(n => n <= max).forEach(n => {
    const opt = document.createElement('option');
    opt.value = n;
    opt.textContent = n;
    select.appendChild(opt);
  });
  const target = WORD_STEPS.filter(n => n <= max).reduce((best, n) => (Math.abs(n - prevValue) < Math.abs(best - prevValue) ? n : best), max);
  select.value = target;
}

function suggestDuration() {
  const gridSize = Number($('createSize').value);
  const wordCount = Number($('createWordCount').value);
  const recommended = 60 + wordCount * 20 + Math.max(0, gridSize - 10) * 8;
  const fit = DURATION_OPTIONS.find(d => d >= recommended) || DURATION_OPTIONS[DURATION_OPTIONS.length - 1];
  $('createDuration').value = fit;
}

$('createSize').addEventListener('change', () => {
  populateWordCountOptions();
  suggestDuration();
});
$('createWordCount').addEventListener('change', suggestDuration);

populateWordCountOptions();
suggestDuration();

// ---------- Criar / Entrar ----------

$('btnQuickJoin').addEventListener('click', () => {
  SoundFX.unlock();
  const name = $('quickName').value.trim();
  socket.emit('quick_join', { name });
});

$('btnCreateRoom').addEventListener('click', () => {
  SoundFX.unlock();
  const name = $('createName').value.trim() || 'Jogador';
  socket.emit('create_room', {
    name,
    category: $('createCategory').value,
    gridSize: Number($('createSize').value),
    wordCount: Number($('createWordCount').value),
    durationSeconds: Number($('createDuration').value)
  });
});

$('btnJoinRoom').addEventListener('click', () => {
  SoundFX.unlock();
  const name = $('joinName').value.trim() || 'Jogador';
  const code = $('joinCode').value.trim().toUpperCase();
  if (!code) { toast('Digite o código da sala.'); return; }
  socket.emit('join_room', { name, code });
});

// ---------- Dashboard de salas públicas ----------

socket.on('public_rooms_update', (rooms) => {
  const list = $('publicRoomsList');
  list.innerHTML = '';

  if (!rooms.length) {
    const li = document.createElement('li');
    li.className = 'public-rooms-empty';
    li.textContent = 'Nenhuma sala pública aberta no momento — crie a primeira.';
    list.appendChild(li);
    return;
  }

  rooms.forEach(room => {
    const full = room.playerCount >= room.maxPlayers;
    const inProgress = room.status !== 'lobby';
    const disabled = full || inProgress;

    const li = document.createElement('li');
    li.className = 'public-room-row';
    li.innerHTML = `
      <div class="public-room-info">
        <span class="public-room-code">SALA ${room.code}</span>
        <span class="public-room-meta">${room.categoryLabel} · <span class="public-room-count${full ? ' full' : ''}">${room.playerCount}/${room.maxPlayers}</span>${inProgress ? ' · em andamento' : ''}</span>
      </div>
      <button class="btn-join-room" ${disabled ? 'disabled' : ''} data-code="${room.code}">${inProgress ? 'Em jogo' : (full ? 'Lotada' : 'Entrar')}</button>
    `;
    list.appendChild(li);
  });

  list.querySelectorAll('.btn-join-room:not(:disabled)').forEach(btn => {
    btn.addEventListener('click', () => {
      SoundFX.unlock();
      const name = $('quickName').value.trim();
      socket.emit('join_room', { code: btn.dataset.code, name });
    });
  });
});

socket.on('error_message', ({ message }) => toast(message));

socket.on('room_created', ({ code }) => {
  state.code = code;
  setRoomBadge(code);
});

socket.on('room_joined', ({ code }) => {
  state.code = code;
  setRoomBadge(code);
  SoundFX.join();
});

// ---------- Lobby ----------

socket.on('room_update', (room) => {
  state.code = room.code;
  state.isHost = room.hostId === socket.id;
  state.isPublic = room.isPublic;

  if (room.status === 'lobby') {
    showScreen('lobby');

    if (room.isPublic) {
      $('lobbyEyebrow').textContent = 'SALA PÚBLICA';
      $('lobbyTitle').textContent = 'Partida anônima';
      $('lobbyCodeLine').textContent = `Tema sorteado: ${room.categoryLabel}. Qualquer pessoa pode entrar.`;
      $('btnStartGame').classList.add('hidden');
      $('lobbyWaitMsg').classList.add('hidden');
      $('lobbyAutoStartMsg').classList.remove('hidden');
      startAutoStartCountdown(room.autoStartAt);
    } else {
      $('lobbyEyebrow').textContent = 'SALA DE ESPERA';
      $('lobbyTitle').textContent = 'Aguardando jogadores';
      $('lobbyCodeLine').innerHTML = `Compartilhe o código <strong>${room.code}</strong> com seus amigos.`;
      $('btnStartGame').classList.toggle('hidden', !state.isHost);
      $('lobbyWaitMsg').classList.toggle('hidden', state.isHost);
      $('lobbyAutoStartMsg').classList.add('hidden');
      clearInterval(state.autoStartInterval);
    }

    $('lobbyPlayers').innerHTML = '';
    room.players.forEach(p => {
      const li = document.createElement('li');
      li.innerHTML = `<span class="player-name"><span class="player-dot" style="--dot-color:${p.color}"></span>${p.name}</span>`;
      if (!room.isPublic && p.id === room.hostId) li.classList.add('host');
      $('lobbyPlayers').appendChild(li);
    });
  }

  updateScoreboard(room.players);
});

function startAutoStartCountdown(autoStartAt) {
  clearInterval(state.autoStartInterval);
  if (!autoStartAt) return;
  const tick = () => {
    const remaining = Math.max(0, Math.round((autoStartAt - Date.now()) / 1000));
    $('autoStartCountdown').textContent = remaining;
    if (remaining <= 0) clearInterval(state.autoStartInterval);
  };
  tick();
  state.autoStartInterval = setInterval(tick, 500);
}

$('btnStartGame').addEventListener('click', () => socket.emit('start_game'));

// ---------- Jogo ----------

socket.on('game_started', ({ grid, size, words, categoryLabel, durationSeconds, startedAt }) => {
  clearInterval(state.autoStartInterval);
  state.gridSize = size;
  state.words = words;
  state.foundWords = new Map();
  state.endsAt = startedAt + durationSeconds * 1000;
  state.pendingTap = null;

  showScreen('game');
  $('categoryLabel').textContent = categoryLabel || '--';
  renderGrid(grid, size);
  renderWordList();
  startTimer();
  $('chatLog').innerHTML = '';
  SoundFX.start();
});

function renderGrid(grid, size) {
  const gridEl = $('grid');
  gridEl.innerHTML = '';
  gridEl.style.gridTemplateColumns = `repeat(${size}, 30px)`;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.textContent = grid[r][c];
      cell.dataset.r = r;
      cell.dataset.c = c;
      gridEl.appendChild(cell);
    }
  }

  gridEl.addEventListener('mousedown', onMouseSelectStart);
  gridEl.addEventListener('mousemove', onMouseSelectMove);
  document.addEventListener('mouseup', onMouseSelectEnd);

  gridEl.addEventListener('touchstart', onTouchStart, { passive: true });
  gridEl.addEventListener('touchend', onTouchEnd, { passive: true });
}

function cellAt(r, c) {
  return $('grid').querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

function eventCell(target) {
  if (!target || !target.classList || !target.classList.contains('cell')) return null;
  return { r: Number(target.dataset.r), c: Number(target.dataset.c) };
}

function computePath(start, end) {
  const dr = end.r - start.r;
  const dc = end.c - start.c;
  if (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc)) return null;
  const steps = Math.max(Math.abs(dr), Math.abs(dc));
  const stepR = Math.sign(dr);
  const stepC = Math.sign(dc);
  const path = [];
  for (let i = 0; i <= steps; i++) {
    path.push([start.r + stepR * i, start.c + stepC * i]);
  }
  return path;
}

function clearSelectionHighlight() {
  document.querySelectorAll('.cell.selecting, .cell.pending').forEach(el => el.classList.remove('selecting', 'pending'));
}

function submitPath(path) {
  clearSelectionHighlight();
  if (!path || path.length < 2) return;
  const word = path.map(([r, c]) => cellAt(r, c)?.textContent || '').join('');
  socket.emit('submit_word', { word, cells: path });
}

// ---------- Seleção com mouse (arrastar) — desktop ----------

function onMouseSelectStart(e) {
  if (Date.now() - state.lastTouchTime < 600) return;
  const cell = eventCell(e.target);
  if (!cell) return;
  state.selecting = true;
  state.selStart = cell;
  state.selEnd = cell;
  clearSelectionHighlight();
  cellAt(cell.r, cell.c)?.classList.add('selecting');
}

function onMouseSelectMove(e) {
  if (!state.selecting) return;
  const cell = eventCell(e.target);
  if (!cell) return;
  const path = computePath(state.selStart, cell);
  if (!path) return;
  state.selEnd = cell;
  clearSelectionHighlight();
  path.forEach(([r, c]) => cellAt(r, c)?.classList.add('selecting'));
}

function onMouseSelectEnd() {
  if (!state.selecting) return;
  state.selecting = false;
  submitPath(computePath(state.selStart, state.selEnd));
}

// ---------- Seleção por toque (toque no início, depois no fim) — celular ----------
// Usa apenas touchstart/touchend (sem preventDefault) para não bloquear o gesto
// nativo de rolagem, necessário quando a grade é maior que a tela.

function onTouchStart(e) {
  state.lastTouchTime = Date.now();
  const touch = e.changedTouches[0];
  state._touchOrigin = { x: touch.clientX, y: touch.clientY, target: touch.target };
}

function onTouchEnd(e) {
  state.lastTouchTime = Date.now();
  const touch = e.changedTouches[0];
  const origin = state._touchOrigin;
  if (!origin) return;
  const dist = Math.hypot(touch.clientX - origin.x, touch.clientY - origin.y);
  if (dist > 14) return; // gesto de rolagem, não é toque

  const cell = eventCell(origin.target);
  if (!cell) return;

  if (!state.pendingTap) {
    state.pendingTap = cell;
    clearSelectionHighlight();
    cellAt(cell.r, cell.c)?.classList.add('pending');
    return;
  }

  if (state.pendingTap.r === cell.r && state.pendingTap.c === cell.c) {
    clearSelectionHighlight();
    state.pendingTap = null;
    return;
  }

  const path = computePath(state.pendingTap, cell);
  state.pendingTap = null;
  if (!path) {
    clearSelectionHighlight();
    state.pendingTap = cell;
    cellAt(cell.r, cell.c)?.classList.add('pending');
    return;
  }
  submitPath(path);
}

// ---------- Palavras / placar ----------

function renderWordList() {
  const list = $('wordList');
  list.innerHTML = '';
  state.words.forEach(word => {
    const li = document.createElement('li');
    li.id = `word-${word}`;
    li.innerHTML = `<span class="word-main"><span class="word-text">${word}</span></span><span class="word-dot" aria-hidden="true"></span>`;
    list.appendChild(li);
  });
  $('progressLabel').textContent = `0/${state.words.length}`;
}

socket.on('word_found', ({ word, cells, playerName, playerColor, scores }) => {
  const color = playerColor || '#EFBD45';
  const bg = hexToRgba(color, 0.45);
  state.foundWords.set(word, { playerName, cells, color });

  cells.forEach(([r, c]) => {
    const cell = cellAt(r, c);
    if (cell) {
      cell.classList.add('found');
      cell.style.setProperty('--found-color', color);
      cell.style.setProperty('--found-bg', bg);
    }
  });

  const li = $(`word-${word}`);
  if (li) {
    li.classList.add('done');
    li.style.setProperty('--found-color', color);
    const main = li.querySelector('.word-main');
    const span = document.createElement('span');
    span.className = 'finder';
    span.textContent = `(${playerName})`;
    main.appendChild(span);
  }

  $('progressLabel').textContent = `${state.foundWords.size}/${state.words.length}`;
  updateScoreboard(scores);
  SoundFX.found();
});

function updateScoreboard(players) {
  const list = $('scoreList');
  list.innerHTML = '';
  [...players].sort((a, b) => b.score - a.score).forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="player-name"><span class="player-dot" style="--dot-color:${p.color}"></span>${p.name}</span><strong>${p.score}</strong>`;
    list.appendChild(li);
  });
}

// ---------- Timer ----------

function startTimer() {
  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    const remaining = Math.max(0, state.endsAt - Date.now());
    const mins = Math.floor(remaining / 60000);
    const secs = Math.floor((remaining % 60000) / 1000);
    $('timerLabel').textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    if (remaining <= 0) clearInterval(state.timerInterval);
  }, 250);
}

// ---------- Fim de jogo ----------

function computeWinnerHeadline(scores) {
  const max = scores.length ? scores[0].score : 0;
  if (max === 0) return 'NINGUÉM PONTUOU';
  const winners = scores.filter(p => p.score === max);
  if (winners.length === 1) return `${winners[0].name.toUpperCase()} GANHOU`;
  return `${winners.map(w => w.name.toUpperCase()).join(' E ')} EMPATARAM`;
}

socket.on('game_over', ({ scores, foundBy, isPublic }) => {
  clearInterval(state.timerInterval);
  showScreen('result');

  $('winnerHeadline').textContent = computeWinnerHeadline(scores);

  const list = $('finalScores');
  list.innerHTML = '';
  scores.forEach((p, i) => {
    const li = document.createElement('li');
    const medal = ['🥇', '🥈', '🥉'][i] || `${i + 1}º`;
    li.innerHTML = `<span>${medal} ${p.name}</span><span>${p.score} pts</span>`;
    list.appendChild(li);
  });

  const breakdown = $('foundBreakdown');
  breakdown.innerHTML = '';
  (foundBy || []).forEach(({ word, playerName }) => {
    const li = document.createElement('li');
    if (!playerName) li.classList.add('unfound');
    li.innerHTML = `<span class="word-name">${word}</span><span class="word-finder">${playerName || 'ninguém encontrou'}</span>`;
    breakdown.appendChild(li);
  });

  const canRestart = state.isHost || isPublic;
  $('btnPlayAgain').classList.toggle('hidden', !canRestart);
  $('resultWaitMsg').classList.toggle('hidden', canRestart);

  SoundFX.win();
});

$('btnPlayAgain').addEventListener('click', () => socket.emit('play_again'));

// ---------- Chat ----------

$('btnChatSend').addEventListener('click', sendChat);
$('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });

function sendChat() {
  const input = $('chatInput');
  const text = input.value.trim();
  if (!text) return;
  socket.emit('chat_message', { text });
  input.value = '';
}

socket.on('chat_message', ({ playerName, text }) => {
  const log = $('chatLog');
  const li = document.createElement('li');
  li.innerHTML = `<strong>${playerName}:</strong> ${escapeHtml(text)}`;
  log.appendChild(li);
  log.scrollTop = log.scrollHeight;
});

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Som ----------

function updateSoundIcon() {
  $('btnSound').textContent = SoundFX.isEnabled() ? '🔊' : '🔇';
}

$('btnSound').addEventListener('click', () => {
  SoundFX.unlock();
  SoundFX.setEnabled(!SoundFX.isEnabled());
  updateSoundIcon();
});

updateSoundIcon();

// ---------- Abas do celular (Palavras / Placar / Chat) ----------

document.querySelectorAll('.mobile-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mobile-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('.sidebar .panel').forEach(p => p.classList.remove('mobile-active'));
    $(`panel-${btn.dataset.panel}`).classList.add('mobile-active');
  });
});

// ---------- Ajuda ----------

function toggleHelp(show) {
  $('helpModal').classList.toggle('hidden', !show);
}

$('btnHelp').addEventListener('click', () => toggleHelp(true));
$('btnCloseHelp').addEventListener('click', () => toggleHelp(false));
$('helpModal').addEventListener('click', (e) => {
  if (e.target.id === 'helpModal') toggleHelp(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleHelp(false);
});

showScreen('home');
