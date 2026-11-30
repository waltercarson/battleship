// ─── SHIP ───────────────────────────────────────────────────────────────────

function ship(length) {
  return {
    length,
    hits: 0,
    isSunk: false,
    hit() {
      this.hits++;
      if (this.hits === this.length) {
        this.isSunk = true;
        console.log("You sunk a ship!");
      }
    },
  };
}

// ─── GAMEBOARD ───────────────────────────────────────────────────────────────

function gameboard() {
  const boardSize = 10;
  const board = Array.from({ length: boardSize }, () =>
    Array(boardSize).fill(null)
  );
  const fleet = [];
  const misses = [];
  const hits = [];

  function isGameOver() {
    return fleet.length > 0 && fleet.every((s) => s.isSunk);
  }

  function canPlaceShip(x, y, length, isHorizontal) {
    for (let i = 0; i < length; i++) {
      const row = isHorizontal ? x : x + i;
      const col = isHorizontal ? y + i : y;
      if (row < 0 || row >= boardSize || col < 0 || col >= boardSize)
        return false;
      if (board[row][col] !== null) return false;
    }
    return true;
  }

  function placeShip(x, y, length, isHorizontal) {
    if (!canPlaceShip(x, y, length, isHorizontal)) return null;

    const newShip = ship(length);
    const coordinates = [];

    for (let i = 0; i < length; i++) {
      const row = isHorizontal ? x : x + i;
      const col = isHorizontal ? y + i : y;
      board[row][col] = newShip;
      coordinates.push([row, col]);
    }

    fleet.push(newShip);
    return coordinates;
  }

  function attack(x, y) {
    const cell = board[x][y];

    if (cell === "hit" || cell === "miss") return "repeat";

    if (cell !== null) {
      cell.hit();
      board[x][y] = "hit";
      hits.push([x, y]);
      if (isGameOver()) return "gameover";
      return "hit";
    }

    board[x][y] = "miss";
    misses.push([x, y]);
    return "miss";
  }

  return { board, fleet, placeShip, attack, isGameOver };
}

// ─── PLAYER ──────────────────────────────────────────────────────────────────

function createPlayer(name, type) {
  const board = gameboard();
  const computerShots = new Set();

  function randInt(max) {
    return Math.floor(Math.random() * max);
  }

  function randomOrientation() {
    return Math.random() < 0.5;
  }

  function placeFleetRandomly(lengths = [4, 3, 2]) {
    for (const length of lengths) {
      let placed = false;
      while (!placed) {
        const x = randInt(10);
        const y = randInt(10);
        const isHorizontal = randomOrientation();
        if (board.placeShip(x, y, length, isHorizontal)) placed = true;
      }
    }
  }

  function randomUnusedCoord() {
    while (true) {
      const x = randInt(10);
      const y = randInt(10);
      const key = `${x},${y}`;
      if (!computerShots.has(key)) {
        computerShots.add(key);
        return [x, y];
      }
    }
  }

  function attack(enemyBoard, x, y) {
    if (type === "computer") {
      [x, y] = randomUnusedCoord();
    }
    return { result: enemyBoard.attack(x, y), x, y };
  }

  return {
    name,
    type,
    board,
    placeShip(x, y, length, isHorizontal) {
      return board.placeShip(x, y, length, isHorizontal);
    },
    placeFleetRandomly: type === "computer" ? placeFleetRandomly : undefined,
    attack,
  };
}

export { ship, gameboard, createPlayer };