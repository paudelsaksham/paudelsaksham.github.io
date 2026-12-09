const board = document.getElementById("board");
const knight = document.getElementById("knight");
const landing = document.getElementById("landing");
const status = document.getElementById("knightStatus");

let col = 4;
let row = 4;
const moves = [
  [1, 2], [2, 1], [-1, 2], [-2, 1],
  [1, -2], [2, -1], [-1, -2], [-2, -1],
];

function restartAnimation(element, name) {
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
}

board.addEventListener("click", () => {
  const legalMoves = moves
    .map(([dc, dr]) => [col + dc, row + dr])
    .filter(([nextCol, nextRow]) => nextCol >= 0 && nextCol < 8 && nextRow >= 0 && nextRow < 8);
  if (!legalMoves.length) return;

  [col, row] = legalMoves[Math.floor(Math.random() * legalMoves.length)];
  knight.style.setProperty("--col", col);
  knight.style.setProperty("--row", row);
  landing.style.left = `${(col + .5) * 12.5}%`;
  landing.style.top = `${(row + .5) * 12.5}%`;
  restartAnimation(knight, "hop");
  restartAnimation(landing, "show");
  status.textContent = `The knight moved to ${"abcdefgh"[col]}${8 - row}.`;
});
