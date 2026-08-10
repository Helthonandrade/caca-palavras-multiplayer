const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const { pickWords, CATEGORY_LABELS } = require('./wordbank');
const { generateGrid } = require('./gridgen');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sem letras/números ambíguos

function generateRoomCode() {
  let code;
  do {
    code = Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  } while (rooms.has(code));
  return code;
}

/**
 * rooms: Map<code, {
 *   code, hostId, status, category, gridSize, wordCount, durationSeconds,
 *   players: Map<socketId, {id, name, score}>,
 *   grid, placements, foundWords: Map<word, {playerId, playerName, cells}>,
 *   startedAt, timer
 * }>
 */
const rooms = new Map();

function publicPlayers(room) {
  return Array.from(room.players.values()).map(p => ({ id: p.id, name: p.name, score: p.score }));
}

function roomSnapshot(room) {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    category: room.category,
    gridSize: room.gridSize,
    wordCount: room.wordCount,
    durationSeconds: room.durationSeconds,
    players: publicPlayers(room)
  };
}

function broadcastRoom(room) {
  io.to(room.code).emit('room_update', roomSnapshot(room));
}

function sameCells(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const forward = a.every((cell, i) => cell[0] === b[i][0] && cell[1] === b[i][1]);
  if (forward) return true;
  const rev = [...b].reverse();
  return a.every((cell, i) => cell[0] === rev[i][0] && cell[1] === rev[i][1]);
}

function endGame(room) {
  if (room.status !== 'playing') return;
  room.status = 'finished';
  clearTimeout(room.timer);
  io.to(room.code).emit('game_over', {
    scores: publicPlayers(room).sort((a, b) => b.score - a.score),
    placements: room.placements
  });
}

io.on('connection', (socket) => {
  socket.on('create_room', ({ name, category, gridSize, wordCount, durationSeconds }) => {
    const code = generateRoomCode();
    const room = {
      code,
      hostId: socket.id,
      status: 'lobby',
      category: category || 'animais',
      gridSize: Math.min(Math.max(Number(gridSize) || 12, 8), 18),
      wordCount: Math.min(Math.max(Number(wordCount) || 10, 5), 20),
      durationSeconds: Math.min(Math.max(Number(durationSeconds) || 180, 30), 900),
      players: new Map(),
      grid: null,
      placements: null,
      foundWords: new Map(),
      startedAt: null,
      timer: null
    };
    room.players.set(socket.id, { id: socket.id, name: (name || 'Jogador').slice(0, 20), score: 0 });
    rooms.set(code, room);

    socket.join(code);
    socket.data.roomCode = code;
    socket.emit('room_created', { code });
    broadcastRoom(room);
  });

  socket.on('join_room', ({ code, name }) => {
    const room = rooms.get((code || '').toUpperCase());
    if (!room) {
      socket.emit('error_message', { message: 'Sala não encontrada.' });
      return;
    }
    if (room.status === 'playing') {
      socket.emit('error_message', { message: 'O jogo já começou nessa sala.' });
      return;
    }
    room.players.set(socket.id, { id: socket.id, name: (name || 'Jogador').slice(0, 20), score: 0 });
    socket.join(room.code);
    socket.data.roomCode = room.code;
    socket.emit('room_joined', { code: room.code });
    broadcastRoom(room);
  });

  socket.on('start_game', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.status !== 'lobby') return;
    if (room.players.size < 1) return;

    const words = pickWords(room.category, room.wordCount);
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
    if (!room || room.hostId !== socket.id) return;
    room.status = 'lobby';
    room.grid = null;
    room.placements = null;
    room.foundWords = new Map();
    for (const p of room.players.values()) p.score = 0;
    broadcastRoom(room);
  });

  socket.on('disconnect', () => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    room.players.delete(socket.id);

    if (room.players.size === 0) {
      clearTimeout(room.timer);
      rooms.delete(code);
      return;
    }

    if (room.hostId === socket.id) {
      room.hostId = room.players.keys().next().value;
    }
    broadcastRoom(room);
  });
});

server.listen(PORT, () => {
  console.log(`Caça-palavras multiplayer rodando em http://localhost:${PORT}`);
});
