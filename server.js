const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const { pickWords, CATEGORY_LABELS, randomCategory } = require('./wordbank');
const { generateGrid } = require('./gridgen');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem letras/números ambíguos

const GRID_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 40];
const MAX_WORDS_FOR_GRID = { 10: 8, 12: 10, 14: 12, 16: 16, 18: 18, 20: 20, 24: 24, 28: 28, 32: 30, 36: 32, 40: 32 };

const PUBLIC_LOBBY_SECONDS = 15;
const PUBLIC_MAX_PLAYERS = 8;

// Paleta de cores por jogador — usada em transparência na grade para não tapar as letras.
const PLAYER_COLORS = [
  '#59BDC4', '#EFBD45', '#E66C60', '#70AF6A',
  '#8E7CC3', '#4C86C6', '#E88AAE', '#D98A3D',
  '#5FB89C', '#B5C24A'
];

function generateRoomCode() {
  let code;
  do {
    code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function clampGridSize(size) {
  const n = Number(size) || 12;
  return GRID_SIZES.reduce((best, opt) => (Math.abs(opt - n) < Math.abs(best - n) ? opt : best), GRID_SIZES[0]);
}

function maxWordsForGrid(gridSize) {
  return MAX_WORDS_FOR_GRID[gridSize] || 8;
}

function clampWordCount(count, gridSize) {
  const max = maxWordsForGrid(gridSize);
  const n = Number(count) || 8;
  return Math.min(Math.max(n, 8), max);
}

function anonymousName() {
  return `Visitante-${Math.floor(1000 + Math.random() * 9000)}`;
}

/**
 * rooms: Map<code, {
 *   code, hostId, isPublic, status, category, gridSize, wordCount, durationSeconds,
 *   players: Map<socketId, {id, name, score, color}>,
 *   grid, placements, foundWords: Map<word, {playerId, playerName, cells}>,
 *   startedAt, timer, autoStartAt, autoStartTimer
 * }>
 */
const rooms = new Map();

function addPlayer(room, socketId, name) {
  const color = PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];
  const player = { id: socketId, name: name.slice(0, 20), score: 0, color };
  room.players.set(socketId, player);
  return player;
}

function publicPlayers(room) {
  return Array.from(room.players.values()).map(p => ({ id: p.id, name: p.name, score: p.score, color: p.color }));
}

function roomSnapshot(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    isPublic: room.isPublic,
    status: room.status,
    category: room.category,
    categoryLabel: CATEGORY_LABELS[room.category] || room.category,
    gridSize: room.gridSize,
    wordCount: room.wordCount,
    durationSeconds: room.durationSeconds,
    autoStartAt: room.autoStartAt || null,
    players: publicPlayers(room)
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit('room_update', roomSnapshot(room));
}

function publicRoomsSnapshot() {
  return Array.from(rooms.values())
    .filter(r => r.isPublic)
    .sort((a, b) => a.code.localeCompare(b.code))
    .map(r => ({
      code: r.code,
      categoryLabel: CATEGORY_LABELS[r.category] || r.category,
      status: r.status,
      playerCount: r.players.size,
      maxPlayers: PUBLIC_MAX_PLAYERS
    }));
}

function broadcastPublicRooms() {
  io.emit('public_rooms_update', publicRoomsSnapshot());
}

function sameCells(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const forward = a.every((cell, i) => cell[0] === b[i][0] && cell[1] === b[i][1]);
  if (forward) return true;
  const rev = [...b].reverse();
  return a.every((cell, i) => cell[0] === rev[i][0] && cell[1] === rev[i][1]);
}

function findOpenPublicRoom() {
  for (const room of rooms.values()) {
    if (room.isPublic && room.status === 'lobby' && room.players.size < PUBLIC_MAX_PLAYERS) return room;
  }
  return null;
}

function createRoom({ isPublic, category, gridSize, wordCount, durationSeconds, hostId }) {
  const code = generateRoomCode();
  const size = clampGridSize(gridSize);
  const room = {
    code,
    hostId: hostId || null,
    isPublic: !!isPublic,
    status: 'lobby',
    category: category || 'animais',
    gridSize: size,
    wordCount: clampWordCount(wordCount, size),
    durationSeconds: Math.min(Math.max(Number(durationSeconds) || 180, 60), 1800),
    players: new Map(),
    grid: null,
    placements: null,
    foundWords: new Map(),
    startedAt: null,
    timer: null,
    autoStartAt: null,
    autoStartTimer: null
  };
  rooms.set(code, room);
  return room;
}

function startRoomGame(room) {
  if (!room || room.status !== 'lobby' || room.players.size < 1) return;
  clearTimeout(room.autoStartTimer);
  room.autoStartAt = null;

  const words = pickWords(room.category, room.wordCount, room.gridSize);
  const { grid, placements, placedWords } = generateGrid(words, room.gridSize);

  room.grid = grid;
  room.placements = placements;
  room.foundWords = new Map();
  room.status = 'playing';
  room.startedAt = Date.now();

  io.to(room.code).emit('game_started', {
    grid,
    size: room.gridSize,
    words: placedWords,
    category: room.category,
    categoryLabel: CATEGORY_LABELS[room.category] || room.category,
    durationSeconds: room.durationSeconds,
    startedAt: room.startedAt
  });

  clearTimeout(room.timer);
  room.timer = setTimeout(() => endGame(room), room.durationSeconds * 1000);

  broadcastRoom(room);
  if (room.isPublic) broadcastPublicRooms();
}

function endGame(room) {
  if (room.status !== 'playing') return;
  room.status = 'finished';
  clearTimeout(room.timer);

  const foundBy = Object.keys(room.placements).map(word => {
    const info = room.foundWords.get(word);
    return { word, playerName: info ? info.playerName : null };
  });

  io.to(room.code).emit('game_over', {
    scores: publicPlayers(room).sort((a, b) => b.score - a.score),
    placements: room.placements,
    foundBy,
    isPublic: room.isPublic
  });

  if (room.isPublic) broadcastPublicRooms();
}

function scheduleOrStartPublicRoom(room) {
  if (room.players.size >= PUBLIC_MAX_PLAYERS) {
    startRoomGame(room);
    return;
  }
  if (!room.autoStartAt) {
    room.autoStartAt = Date.now() + PUBLIC_LOBBY_SECONDS * 1000;
    room.autoStartTimer = setTimeout(() => startRoomGame(room), PUBLIC_LOBBY_SECONDS * 1000);
  }
}

io.on('connection', (socket) => {
  socket.emit('public_rooms_update', publicRoomsSnapshot());

  socket.on('list_public_rooms', () => {
    socket.emit('public_rooms_update', publicRoomsSnapshot());
  });

  socket.on('create_room', ({ name, category, gridSize, wordCount, durationSeconds }) => {
    const room = createRoom({ isPublic: false, category, gridSize, wordCount, durationSeconds, hostId: socket.id });
    addPlayer(room, socket.id, name || 'Jogador');

    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.emit('room_created', { code: room.code });
    broadcastRoom(room);
  });

  socket.on('join_room', ({ code, name }) => {
    const room = rooms.get((code || '').toUpperCase());
    if (!room) {
      socket.emit('error_message', { message: 'Sala não encontrada.' });
      return;
    }
    if (room.status !== 'lobby') {
      socket.emit('error_message', { message: 'O jogo já começou nessa sala.' });
      return;
    }
    if (room.isPublic && room.players.size >= PUBLIC_MAX_PLAYERS) {
      socket.emit('error_message', { message: 'Essa sala pública já está cheia.' });
      return;
    }
    const playerName = (name && name.trim()) ? name.trim() : (room.isPublic ? anonymousName() : 'Jogador');
    addPlayer(room, socket.id, playerName);
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.emit('room_joined', { code: room.code });
    if (room.isPublic) scheduleOrStartPublicRoom(room);
    broadcastRoom(room);
    if (room.isPublic) broadcastPublicRooms();
  });

  socket.on('quick_join', ({ name }) => {
    let room = findOpenPublicRoom();
    if (!room) {
      room = createRoom({
        isPublic: true,
        category: randomCategory(),
        gridSize: 12,
        wordCount: 10,
        durationSeconds: 180
      });
    }
    const playerName = (name && name.trim()) ? name.trim() : anonymousName();
    addPlayer(room, socket.id, playerName);
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.emit('room_joined', { code: room.code });
    scheduleOrStartPublicRoom(room);
    broadcastRoom(room);
    broadcastPublicRooms();
  });

  socket.on('start_game', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.isPublic || room.hostId !== socket.id) return;
    startRoomGame(room);
  });

  socket.on('submit_word', ({ word, cells }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.status !== 'playing') return;
    const player = room.players.get(socket.id);
    if (!player) return;

    const normalized = (word || '').toUpperCase();
    if (room.foundWords.has(normalized)) return;
    const correctCells = room.placements[normalized];
    if (!correctCells || !sameCells(correctCells, cells)) return;

    room.foundWords.set(normalized, { playerId: player.id, playerName: player.name, cells: correctCells });
    player.score += normalized.length;

    io.to(room.code).emit('word_found', {
      word: normalized,
      cells: correctCells,
      playerId: player.id,
      playerName: player.name,
      playerColor: player.color,
      scores: publicPlayers(room).sort((a, b) => b.score - a.score)
    });

    const totalWords = Object.keys(room.placements).length;
    if (room.foundWords.size >= totalWords) {
      endGame(room);
    }
  });

  socket.on('chat_message', ({ text }) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player || !text) return;
    io.to(room.code).emit('chat_message', { playerName: player.name, text: String(text).slice(0, 200) });
  });

  socket.on('play_again', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    if (!room.isPublic && room.hostId !== socket.id) return;
    room.status = 'lobby';
    room.grid = null;
    room.placements = null;
    room.foundWords = new Map();
    room.autoStartAt = null;
    for (const p of room.players.values()) p.score = 0;

    if (room.isPublic) {
      room.category = randomCategory();
      scheduleOrStartPublicRoom(room);
    }
    broadcastRoom(room);
    if (room.isPublic) broadcastPublicRooms();
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    room.players.delete(socket.id);

    if (room.players.size === 0) {
      clearTimeout(room.timer);
      clearTimeout(room.autoStartTimer);
      rooms.delete(code);
      if (room.isPublic) broadcastPublicRooms();
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = room.isPublic ? null : room.players.keys().next().value;
    }
    broadcastRoom(room);
    if (room.isPublic) broadcastPublicRooms();
  });
});

server.listen(PORT, () => {
  console.log(`Caça-palavras multiplayer rodando em http://localhost:${PORT}`);
});
