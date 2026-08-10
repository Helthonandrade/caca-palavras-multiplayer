const socket = io();

const ACCENTS = ['#59BDC4', '#EFBD45', '#E66C60', '#70AF6A'];

const state = {
  code: null,
  isHost: false,
  gridSize: 0,
  words: [],
  foundWords: new Map(), // word -> { playerName, cells }
  selecting: false,
  selStart: null,
  selEnd: null,
  timerInterval: null,
  endsAt: null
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

// ---------- Criar / Entrar ----------

$('btnCreateRoom').addEventListener('click', () => {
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
  const name = $('joinName').value.trim() || 'Jogador';
  const code = $('joinCode').value.trim().toUpperCase();
  if (!code) { toast('Digite o código da sala.'); return; }
  socket.emit('join_room', { name, code });
});

socket.on('error_message', ({ message }) => toast(message));

socket.on('room_created', ({ code }) => {
  state.code = code;
  setRoomBadge(code);
});

socket.on('room_joined', ({ code }) => {
  state.code = code;
  setRoomBadge(code);
});

// ---------- Lobby ----------

socket.on('room_update', (room) => {
  state.code = room.code;
  state.isHost = room.hostId === socket.id;

  if (room.status === 'lobby') {
    showScreen('lobby');
    $('lobbyCode').textContent = room.code;
    $('lobbyPlayers').innerHTML = '';
    room.players.forEach(p => {
      const li = document.createElement('li');
      li.textContent = p.name;
      if (p.id === room.hostId) li.classList.add('host');
      $('lobbyPlayers').appendChild(li);
    });
    $('btnStartGame').classList.toggle('hidden', !state.isHost);
    $('lobbyWaitMsg').classList.toggle('hidden', state.isHost);
  }

  updateScoreboard(room.players);
});

$('btnStartGame').addEventListener('click', () => socket.emit('start_game'));

// ---------- Jogo ----------

socket.on('game_started', ({ grid, size, words, categoryLabel, durationSeconds, startedAt }) => {
  state.gridSize = size;
  state.words = words;
  state.foundWords = new Map();
  state.endsAt = startedAt + durationSeconds * 1000;

  showScreen('game');
  $('categoryLabel').textContent = categoryLabel || '--';
  renderGrid(grid, size);
  renderWordList();
  startTimer();
  $('chatLog').innerHTML = '';
});

function renderGrid(grid, size) {
  const gridEl = $('grid');
  gridEl.innerHTML = '';
  gridEl.style.gridTemplateColumns = `repeat(${size}, 1fr)`;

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

  gridEl.addEventListener('mousedown', onSelectStart);
  gridEl.addEventListener('mousemove', onSelectMove);
  document.addEventListener('mouseup', onSelectEnd);

  gridEl.addEventListener('touchstart', onSelectStart, { passive: false });
  gridEl.addEventListener('touchmove', onSelectMove, { passive: false });
  document.addEventListener('touchend', onSelectEnd);
}

function cellAt(r, c) {
  return $('grid').querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
}

function eventCell(e) {
  let target = e.target;
  if (e.touches && e.touches.length) {
    const t = e.touches[0];
    target = document.elementFromPoint(t.clientX, t.clientY);
  }
  if (!target || !target.classList.contains('cell')) return null;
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
  document.querySelectorAll('.cell.selecting').forEach(el => el.classList.remove('selecting'));
}

function onSelectStart(e) {
  const cell = eventCell(e);
  if (!cell) return;
  e.preventDefault();
  state.selecting = true;
  state.selStart = cell;
  state.selEnd = cell;
  clearSelectionHighlight();
  cellAt(cell.r, cell.c)?.classList.add('selecting');
}

function onSelectMove(e) {
  if (!state.selecting) return;
  const cell = eventCell(e);
  if (!cell) return;
  e.preventDefault();
  const path = computePath(state.selStart, cell);
  if (!path) return;
  state.selEnd = cell;
  clearSelectionHighlight();
  path.forEach(([r, c]) => cellAt(r, c)?.classList.add('selecting'));
}

function onSelectEnd() {
  if (!state.selecting) return;
  state.selecting = false;
  const path = computePath(state.selStart, state.selEnd);
  clearSelectionHighlight();
  if (!path || path.length < 2) return;

  const grid = $('grid');
  const word = path.map(([r, c]) => cellAt(r, c)?.textContent || '').join('');
  socket.emit('submit_word', { word, cells: path });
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

socket.on('word_found', ({ word, cells, playerName, scores }) => {
  const color = ACCENTS[state.foundWords.size % ACCENTS.length];
  state.foundWords.set(word, { playerName, cells, color });

  cells.forEach(([r, c]) => {
    const cell = cellAt(r, c);
    if (cell) {
      cell.classList.add('found');
      cell.style.setProperty('--found-color', color);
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
});

function updateScoreboard(players) {
  const list = $('scoreList');
  list.innerHTML = '';
  [...players].sort((a, b) => b.score - a.score).forEach(p => {
    const li = document.createElement('li');
    li.innerHTML = `<span>${p.name}</span><strong>${p.score}</strong>`;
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

socket.on('game_over', ({ scores, placements }) => {
  clearInterval(state.timerInterval);
  showScreen('result');

  const list = $('finalScores');
  list.innerHTML = '';
  scores.forEach((p, i) => {
    const li = document.createElement('li');
    const medal = ['🥇', '🥈', '🥉'][i] || `${i + 1}º`;
    li.innerHTML = `<span>${medal} ${p.name}</span><span>${p.score} pts</span>`;
    list.appendChild(li);
  });

  $('btnPlayAgain').classList.toggle('hidden', !state.isHost);
  $('resultWaitMsg').classList.toggle('hidden', state.isHost);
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
