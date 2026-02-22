const COLS = 10;
const ROWS = 20;
const BLOCK = 30;

const boardCanvas = document.getElementById("board");
const boardCtx = boardCanvas.getContext("2d");
const nextCanvas = document.getElementById("next");
const nextCtx = nextCanvas.getContext("2d");

const scoreEl = document.getElementById("score");
const levelEl = document.getElementById("level");
const linesEl = document.getElementById("lines");
const statusEl = document.getElementById("status");
const restartBtn = document.getElementById("restart");

boardCtx.scale(BLOCK, BLOCK);
nextCtx.scale(24, 24);

const COLORS = {
  I: "#00d9ff",
  O: "#ffe45e",
  T: "#b779ff",
  S: "#65ff89",
  Z: "#ff5f7a",
  J: "#5f9dff",
  L: "#ffb24d",
};

const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

let board = createBoard();
let current = null;
let next = randomPiece();
let score = 0;
let lines = 0;
let level = 1;
let dropCounter = 0;
let lastTime = 0;
let gameOver = false;
let paused = false;

function createBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function randomPiece() {
  const types = Object.keys(SHAPES);
  const type = types[Math.floor(Math.random() * types.length)];
  return {
    type,
    color: COLORS[type],
    shape: SHAPES[type].map((row) => [...row]),
    pos: { x: 0, y: 0 },
  };
}

function spawnPiece() {
  current = next;
  next = randomPiece();
  current.pos.y = 0;
  current.pos.x = Math.floor((COLS - current.shape[0].length) / 2);

  if (collide(board, current)) {
    gameOver = true;
    statusEl.textContent = "게임 오버! 새 게임 버튼을 눌러 다시 시작하세요.";
  }
}

function collide(grid, piece) {
  return piece.shape.some((row, y) =>
    row.some((value, x) => {
      if (value === 0) return false;
      const ny = y + piece.pos.y;
      const nx = x + piece.pos.x;
      return ny < 0 || ny >= ROWS || nx < 0 || nx >= COLS || grid[ny][nx] !== 0;
    })
  );
}

function merge(grid, piece) {
  piece.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) {
        grid[y + piece.pos.y][x + piece.pos.x] = piece.color;
      }
    });
  });
}

function rotate(matrix) {
  return matrix[0].map((_, i) => matrix.map((row) => row[i]).reverse());
}

function playerRotate() {
  const rotated = rotate(current.shape);
  const originalX = current.pos.x;
  const kicks = [0, -1, 1, -2, 2];

  for (const offset of kicks) {
    current.shape = rotated;
    current.pos.x = originalX + offset;
    if (!collide(board, current)) {
      return;
    }
  }

  current.shape = rotate(rotate(rotate(rotated)));
  current.pos.x = originalX;
}

function playerMove(dir) {
  current.pos.x += dir;
  if (collide(board, current)) current.pos.x -= dir;
}

function playerDrop() {
  current.pos.y += 1;
  if (collide(board, current)) {
    current.pos.y -= 1;
    merge(board, current);
    clearLines();
    spawnPiece();
    updateHud();
  }
  dropCounter = 0;
}

function hardDrop() {
  while (!collide(board, current)) {
    current.pos.y += 1;
  }
  current.pos.y -= 1;
  merge(board, current);
  clearLines();
  spawnPiece();
  updateHud();
  dropCounter = 0;
}

function clearLines() {
  let cleared = 0;

  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every((cell) => cell !== 0)) {
      board.splice(y, 1);
      board.unshift(Array(COLS).fill(0));
      cleared += 1;
      y += 1;
    }
  }

  if (cleared > 0) {
    const scoreTable = [0, 100, 300, 500, 800];
    score += scoreTable[cleared] * level;
    lines += cleared;
    level = Math.floor(lines / 10) + 1;
    statusEl.textContent = `${cleared}줄 제거!`;
  }
}

function drawCell(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, 1, 1);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.25)";
  ctx.strokeRect(x, y, 1, 1);
}

function drawBoard() {
  boardCtx.fillStyle = "#0a1127";
  boardCtx.fillRect(0, 0, COLS, ROWS);

  board.forEach((row, y) => {
    row.forEach((cell, x) => {
      if (cell !== 0) drawCell(boardCtx, x, y, cell);
    });
  });

  if (current && !gameOver) {
    current.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value !== 0) drawCell(boardCtx, x + current.pos.x, y + current.pos.y, current.color);
      });
    });
  }
}

function drawNext() {
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  if (!next) return;

  const offsetX = (4 - next.shape[0].length) / 2;
  const offsetY = (4 - next.shape.length) / 2;

  next.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value !== 0) drawCell(nextCtx, x + offsetX, y + offsetY, next.color);
    });
  });
}

function updateHud() {
  scoreEl.textContent = score;
  linesEl.textContent = lines;
  levelEl.textContent = level;
}

function dropInterval() {
  return Math.max(100, 800 - (level - 1) * 70);
}

function update(time = 0) {
  if (paused || gameOver) {
    drawBoard();
    drawNext();
    requestAnimationFrame(update);
    return;
  }

  const delta = time - lastTime;
  lastTime = time;
  dropCounter += delta;

  if (dropCounter > dropInterval()) {
    playerDrop();
  }

  drawBoard();
  drawNext();
  requestAnimationFrame(update);
}

function startGame() {
  board = createBoard();
  score = 0;
  lines = 0;
  level = 1;
  gameOver = false;
  paused = false;
  next = randomPiece();
  statusEl.textContent = "게임 시작!";
  updateHud();
  spawnPiece();
}

window.addEventListener("keydown", (event) => {
  if (!current) return;

  if (event.key.toLowerCase() === "p") {
    paused = !paused;
    statusEl.textContent = paused ? "일시정지" : "게임 재개";
    return;
  }

  if (gameOver || paused) return;

  switch (event.key) {
    case "ArrowLeft":
      playerMove(-1);
      break;
    case "ArrowRight":
      playerMove(1);
      break;
    case "ArrowDown":
      playerDrop();
      break;
    case "ArrowUp":
      playerRotate();
      break;
    case " ":
      hardDrop();
      break;
    default:
      return;
  }

  event.preventDefault();
});

restartBtn.addEventListener("click", startGame);

startGame();
update();
