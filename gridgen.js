const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const DIRECTIONS = [
  { dr: 0, dc: 1 },   // direita
  { dr: 0, dc: -1 },  // esquerda
  { dr: 1, dc: 0 },   // baixo
  { dr: -1, dc: 0 },  // cima
  { dr: 1, dc: 1 },   // diagonal baixo-direita
  { dr: -1, dc: -1 }, // diagonal cima-esquerda
  { dr: 1, dc: -1 },  // diagonal baixo-esquerda
  { dr: -1, dc: 1 }   // diagonal cima-direita
];

function fits(grid, size, word, row, col, dr, dc) {
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    if (r < 0 || r >= size || c < 0 || c >= size) return false;
    const cell = grid[r][c];
    if (cell !== null && cell !== word[i]) return false;
  }
  return true;
}

function place(grid, word, row, col, dr, dc) {
  const cells = [];
  for (let i = 0; i < word.length; i++) {
    const r = row + dr * i;
    const c = col + dc * i;
    grid[r][c] = word[i];
    cells.push([r, c]);
  }
  return cells;
}

// Gera uma grade `size`x`size` posicionando `words`; retorna a grade e as coordenadas de cada palavra
function generateGrid(words, size) {
  const grid = Array.from({ length: size }, () => Array(size).fill(null));
  const placements = {};

  const sorted = [...words].sort((a, b) => b.length - a.length);

  for (const word of sorted) {
    const attempts = [];
    for (let a = 0; a < 200; a++) {
      const dir = DIRECTIONS[Math.floor(Math.random() * DIRECTIONS.length)];
      const row = Math.floor(Math.random() * size);
      const col = Math.floor(Math.random() * size);
      if (fits(grid, size, word, row, col, dir.dr, dir.dc)) {
        attempts.push({ row, col, dir });
        break;
      }
    }
    if (attempts.length === 0) continue; // não coube, pula a palavra
    const { row, col, dir } = attempts[0];
    placements[word] = place(grid, word, row, col, dir.dr, dir.dc);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === null) {
        grid[r][c] = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      }
    }
  }

  const placedWords = Object.keys(placements);
  return { grid, placements, placedWords };
}

module.exports = { generateGrid };
