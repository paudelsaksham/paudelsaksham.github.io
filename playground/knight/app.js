const board = document.getElementById("board");
const status = document.getElementById("gameStatus");
const moveList = document.getElementById("moveList");
const botLevel = document.getElementById("botLevel");
const undoButton = document.getElementById("undoMove");
const newGameButton = document.getElementById("newGame");
const promotionPicker = document.getElementById("promotionPicker");
const cancelPromotionButton = document.getElementById("cancelPromotion");

let Chess;
try {
  ({ Chess } = await import("https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js"));
} catch (error) {
  status.textContent = "The chess rules could not load. Check your connection, then reload the page.";
  console.error("Could not load chess.js.", error);
  throw error;
}

const game = new Chess();
const files = "abcdefgh";
const pieceValues = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
const pieceNames = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const glyphs = {
  w: { p: "♙", n: "♘", b: "♗", r: "♖", q: "♕", k: "♔" },
  b: { p: "♟", n: "♞", b: "♝", r: "♜", q: "♛", k: "♚" },
};

let selectedSquare = null;
let legalDestinations = new Set();
let focusSquare = "e2";
let lastMove = null;
let pendingPromotion = null;
let thinking = false;
let botTimer = null;

function squareName(row, col) {
  return `${files[col]}${8 - row}`;
}

function scorePosition() {
  if (game.isCheckmate()) return game.turn() === "w" ? 100000 : -100000;
  if (game.isDraw()) return 0;

  let score = 0;
  const position = game.board();
  position.forEach((rank, row) => {
    rank.forEach((piece, col) => {
      if (!piece) return;
      const side = piece.color === "b" ? 1 : -1;
      score += side * pieceValues[piece.type];

      const centerDistance = Math.abs(3.5 - row) + Math.abs(3.5 - col);
      if (piece.type === "n" || piece.type === "b") {
        score += side * (7 - centerDistance) * 3;
      } else if (piece.type === "p") {
        score += side * (piece.color === "b" ? row - 1 : 6 - row) * 2;
      }
    });
  });

  if (game.isCheck()) score += game.turn() === "w" ? 20 : -20;
  return score;
}

function movePriority(move) {
  const capture = move.captured ? pieceValues[move.captured] * 10 - pieceValues[move.piece] : 0;
  return capture + (move.promotion ? pieceValues[move.promotion] : 0);
}

function search(depth, alpha, beta) {
  if (depth === 0 || game.isGameOver()) return scorePosition();

  const maximizing = game.turn() === "b";
  const moves = game.moves({ verbose: true }).sort((a, b) => movePriority(b) - movePriority(a));
  let best = maximizing ? -Infinity : Infinity;

  for (const move of moves) {
    const played = { from: move.from, to: move.to };
    if (move.promotion) played.promotion = move.promotion;
    game.move(played);
    const score = search(depth - 1, alpha, beta);
    game.undo();

    if (maximizing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, best);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, best);
    }

    if (beta <= alpha) break;
  }

  return best;
}

function chooseBotMove(depth) {
  const moves = game.moves({ verbose: true }).sort((a, b) => movePriority(b) - movePriority(a));
  const scoredMoves = [];
  let bestScore = -Infinity;
  let alpha = -Infinity;

  for (const move of moves) {
    const played = { from: move.from, to: move.to };
    if (move.promotion) played.promotion = move.promotion;
    game.move(played);
    const score = search(depth - 1, alpha, Infinity);
    game.undo();

    scoredMoves.push({ move, score });
    bestScore = Math.max(bestScore, score);
    alpha = Math.max(alpha, bestScore);
  }

  const margin = depth === 2 ? 80 : 18;
  const choices = scoredMoves.filter(({ score }) => score >= bestScore - margin);
  return choices[Math.floor(Math.random() * choices.length)]?.move;
}

function renderBoard(restoreFocus = false) {
  board.replaceChildren();
  const position = game.board();
  let checkedKing = null;

  if (game.isCheck()) {
    for (let row = 0; row < 8 && !checkedKing; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const piece = position[row][col];
        if (piece?.type === "k" && piece.color === game.turn()) {
          checkedKing = squareName(row, col);
          break;
        }
      }
    }
  }

  position.forEach((rank, row) => {
    rank.forEach((piece, col) => {
      const square = squareName(row, col);
      const button = document.createElement("button");
      button.type = "button";
      button.className = `square ${(row + col) % 2 === 0 ? "square--light" : "square--dark"}`;
      button.dataset.square = square;
      button.tabIndex = focusSquare === square ? 0 : -1;
      button.setAttribute("aria-label", `${square}, ${piece ? `${piece.color === "w" ? "white" : "black"} ${pieceNames[piece.type]}` : "empty"}`);
      button.setAttribute("aria-pressed", String(selectedSquare === square));
      button.disabled = thinking || game.turn() !== "w" || game.isGameOver();

      if (selectedSquare === square) button.classList.add("is-selected");
      if (legalDestinations.has(square)) {
        button.classList.add(piece ? "is-capture" : "is-legal");
      }
      if (lastMove?.from === square || lastMove?.to === square) button.classList.add("is-last-move");
      if (checkedKing === square) button.classList.add("is-in-check");

      if (col === 0) {
        const rankLabel = document.createElement("span");
        rankLabel.className = "square-coordinate square-coordinate--rank";
        rankLabel.textContent = String(8 - row);
        rankLabel.setAttribute("aria-hidden", "true");
        button.append(rankLabel);
      }

      if (row === 7) {
        const fileLabel = document.createElement("span");
        fileLabel.className = "square-coordinate square-coordinate--file";
        fileLabel.textContent = files[col];
        fileLabel.setAttribute("aria-hidden", "true");
        button.append(fileLabel);
      }

      if (piece) {
        const glyph = document.createElement("span");
        glyph.className = `chess-piece ${piece.color === "w" ? "chess-piece--white" : "chess-piece--black"}`;
        glyph.textContent = glyphs[piece.color][piece.type];
        glyph.setAttribute("aria-hidden", "true");
        button.append(glyph);
      }

      board.append(button);
    });
  });

  if (restoreFocus) board.querySelector(`[data-square="${focusSquare}"]`)?.focus({ preventScroll: true });
}

function renderMoves() {
  const history = game.history();
  moveList.replaceChildren();

  if (!history.length) {
    const empty = document.createElement("li");
    empty.className = "move-list-empty";
    empty.textContent = "Your first move will appear here.";
    moveList.append(empty);
    return;
  }

  for (let index = 0; index < history.length; index += 2) {
    const row = document.createElement("li");
    row.className = "move-pair";

    const number = document.createElement("span");
    number.className = "move-number";
    number.textContent = `${index / 2 + 1}.`;

    const whiteMove = document.createElement("span");
    whiteMove.textContent = history[index];

    const blackMove = document.createElement("span");
    blackMove.textContent = history[index + 1] ?? "";

    row.append(number, whiteMove, blackMove);
    moveList.append(row);
  }

  moveList.scrollTop = moveList.scrollHeight;
}

function updateStatus() {
  if (game.isCheckmate()) {
    status.textContent = game.turn() === "w" ? "Checkmate. The bot wins this game." : "Checkmate. You win!";
  } else if (game.isStalemate()) {
    status.textContent = "Draw by stalemate.";
  } else if (game.isDraw()) {
    status.textContent = "The game is a draw.";
  } else if (thinking) {
    status.textContent = "The bot is thinking…";
  } else if (game.isCheck()) {
    status.textContent = game.turn() === "w" ? "Your king is in check. Make a move." : "The bot is in check.";
  } else {
    status.textContent = game.turn() === "w" ? "Your move — White." : "Bot to move — Black.";
  }
}

function renderGame(restoreFocus = false) {
  renderBoard(restoreFocus);
  renderMoves();
  updateStatus();
  undoButton.disabled = thinking || game.history().length === 0;
  botLevel.disabled = thinking;
}

function scheduleBotMove() {
  thinking = true;
  renderGame(true);
  botTimer = window.setTimeout(() => {
    botTimer = null;
    const move = chooseBotMove(Number(botLevel.value));

    if (move) {
      const played = { from: move.from, to: move.to };
      if (move.promotion) played.promotion = move.promotion;
      const result = game.move(played);
      lastMove = { from: result.from, to: result.to };
      focusSquare = result.to;
    }

    thinking = false;
    renderGame(true);
  }, 80);
}

function commitPlayerMove(from, to, promotion) {
  const played = { from, to };
  if (promotion) played.promotion = promotion;
  const result = game.move(played);
  lastMove = { from: result.from, to: result.to };
  selectedSquare = null;
  legalDestinations = new Set();
  pendingPromotion = null;
  promotionPicker.hidden = true;
  focusSquare = result.to;

  if (!game.isGameOver() && game.turn() === "b") {
    scheduleBotMove();
  } else {
    renderGame(true);
  }
}

function selectSquare(square) {
  selectedSquare = square;
  legalDestinations = new Set(game.moves({ square, verbose: true }).map((move) => move.to));
  renderBoard(true);
}

function handleSquareClick(square) {
  if (thinking || game.turn() !== "w" || game.isGameOver()) return;

  if (selectedSquare === square) {
    selectedSquare = null;
    legalDestinations = new Set();
    renderBoard(true);
    return;
  }

  if (selectedSquare) {
    const candidates = game.moves({ square: selectedSquare, verbose: true }).filter((move) => move.to === square);
    if (candidates.length) {
      if (candidates[0].promotion) {
        pendingPromotion = { from: selectedSquare, to: square };
        promotionPicker.hidden = false;
        status.textContent = "Choose a piece for your pawn.";
        promotionPicker.querySelector("[data-promotion='q']").focus();
        return;
      }

      commitPlayerMove(selectedSquare, square);
      return;
    }
  }

  if (game.get(square)?.color === "w") {
    selectSquare(square);
  } else {
    selectedSquare = null;
    legalDestinations = new Set();
    renderBoard(true);
  }
}

board.addEventListener("click", (event) => {
  const squareButton = event.target.closest(".square");
  if (!squareButton) return;
  focusSquare = squareButton.dataset.square;
  handleSquareClick(focusSquare);
});

board.addEventListener("keydown", (event) => {
  const squareButton = event.target.closest(".square");
  if (!squareButton) return;

  const row = 8 - Number(squareButton.dataset.square[1]);
  const col = files.indexOf(squareButton.dataset.square[0]);
  const directions = {
    ArrowUp: [-1, 0],
    ArrowDown: [1, 0],
    ArrowLeft: [0, -1],
    ArrowRight: [0, 1],
  };
  const direction = directions[event.key];
  if (!direction) return;

  event.preventDefault();
  const nextRow = Math.max(0, Math.min(7, row + direction[0]));
  const nextCol = Math.max(0, Math.min(7, col + direction[1]));
  focusSquare = squareName(nextRow, nextCol);
  board.querySelector(`[data-square="${focusSquare}"]`)?.focus();
});

promotionPicker.addEventListener("click", (event) => {
  const option = event.target.closest("[data-promotion]");
  if (!option || !pendingPromotion) return;
  commitPlayerMove(pendingPromotion.from, pendingPromotion.to, option.dataset.promotion);
});

cancelPromotionButton.addEventListener("click", () => {
  if (!pendingPromotion) return;
  focusSquare = pendingPromotion.from;
  pendingPromotion = null;
  promotionPicker.hidden = true;
  selectedSquare = null;
  legalDestinations = new Set();
  renderGame(true);
});

undoButton.addEventListener("click", () => {
  if (thinking || !game.history().length) return;

  game.undo();
  if (game.turn() === "b" && game.history().length) game.undo();

  const history = game.history({ verbose: true });
  lastMove = history.length ? history[history.length - 1] : null;
  selectedSquare = null;
  legalDestinations = new Set();
  promotionPicker.hidden = true;
  renderGame();
});

newGameButton.addEventListener("click", () => {
  if (botTimer) window.clearTimeout(botTimer);
  botTimer = null;
  game.reset();
  selectedSquare = null;
  legalDestinations = new Set();
  focusSquare = "e2";
  lastMove = null;
  pendingPromotion = null;
  thinking = false;
  promotionPicker.hidden = true;
  renderGame();
});

renderGame();
