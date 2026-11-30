import { createPlayer } from './index.js';

// ─── GAME STATE ──────────────────────────────────────────────────────────────

const walter = createPlayer('walter', 'human');
const comp = createPlayer('comp', 'computer');
comp.placeFleetRandomly();

let isHorizontal = true;
let draggedLength = null;
let shipsToPlace = 3; // destroyer(2), cruiser(3), battleship(4)
let gamePhase = 'placement'; // 'placement' | 'attack'

// ─── DOM REFERENCES ──────────────────────────────────────────────────────────

const playerContainer = document.querySelector('.container');
const enemyContainer = document.querySelector('.container2');
const rotateBtn = document.getElementById('rotate-btn');
const statusMsg = document.getElementById('status-msg');

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function setStatus(msg) {
  statusMsg.textContent = msg;
}

function getCellEl(container, row, col) {
  return container.querySelector(`[data-row="${row}"][data-col="${col}"]`);
}

// ─── BUILD GRIDS ─────────────────────────────────────────────────────────────

function buildGrid(container, isEnemy) {
  container.innerHTML = '';

  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.row = r;
      cell.dataset.col = c;

      if (!isEnemy) {
        // Player board — drag & drop placement
        cell.addEventListener('dragover', (e) => e.preventDefault());
        cell.addEventListener('drop', handleDrop);
      } else {
        // Enemy board — click to attack (disabled until attack phase)
        cell.addEventListener('click', handleAttack);
      }

      container.appendChild(cell);
    }
  }
}

// ─── SHIP PLACEMENT ──────────────────────────────────────────────────────────

document.querySelectorAll('.ship').forEach((ship) => {
  ship.addEventListener('dragstart', (e) => {
    draggedLength = parseInt(e.target.dataset.length);
    e.target.classList.add('dragging');
  });
  ship.addEventListener('dragend', (e) => {
    e.target.classList.remove('dragging');
  });
});

rotateBtn.addEventListener('click', () => {
  isHorizontal = !isHorizontal;
  rotateBtn.textContent = `Rotate: ${isHorizontal ? 'Horizontal' : 'Vertical'}`;
});

function handleDrop(e) {
  e.preventDefault();
  if (gamePhase !== 'placement' || draggedLength === null) return;

  const row = parseInt(e.currentTarget.dataset.row);
  const col = parseInt(e.currentTarget.dataset.col);

  const result = walter.placeShip(row, col, draggedLength, isHorizontal);

  if (!result) {
    setStatus('❌ Cannot place ship there — try again.');
    return;
  }

  // Highlight placed ship cells on player board
  result.forEach(([r, c]) => {
    const cell = getCellEl(playerContainer, r, c);
    if (cell) cell.classList.add('ship-placed');
  });

  // Remove ship from tray
  const shipEl = document.querySelector(`.ship[data-length="${draggedLength}"]`);
  if (shipEl) shipEl.remove();
  draggedLength = null;

  shipsToPlace--;

  if (shipsToPlace === 0) {
    startAttackPhase();
  } else {
    setStatus(`Place your remaining ${shipsToPlace} ship${shipsToPlace > 1 ? 's' : ''}.`);
  }
}

// ─── ATTACK PHASE ────────────────────────────────────────────────────────────

function startAttackPhase() {
  gamePhase = 'attack';
  rotateBtn.style.display = 'none';
  document.querySelector('.ship-tray').style.display = 'none';
  enemyContainer.classList.add('active');
  setStatus("⚔️ All ships placed! Click the enemy board to attack.");
}

function handleAttack(e) {
  if (gamePhase !== 'attack') return;

  const row = parseInt(e.currentTarget.dataset.row);
  const col = parseInt(e.currentTarget.dataset.col);

  // Player attacks enemy
  const { result, x, y } = walter.attack(comp.board, row, col);

  if (result === 'repeat') {
    setStatus('Already attacked that cell — pick another!');
    return;
  }

  // Update enemy board cell
  const attackedCell = getCellEl(enemyContainer, row, col);
  if (result === 'hit' || result === 'gameover') {
    attackedCell.classList.add('hit');
    if (result === 'gameover') {
      endGame('🎉 You win! All enemy ships sunk!');
      return;
    }
    setStatus('💥 Hit! Keep going.');
  } else {
    attackedCell.classList.add('miss');
    setStatus('🌊 Miss. Enemy fires back...');
  }

  // Computer fires back
  setTimeout(() => {
    const { result: compResult, x: cx, y: cy } = comp.attack(walter.board);
    const playerCell = getCellEl(playerContainer, cx, cy);

    if (compResult === 'hit' || compResult === 'gameover') {
      playerCell.classList.add('hit');
      if (compResult === 'gameover') {
        endGame('💀 You lose! All your ships were sunk.');
        return;
      }
      setStatus('💥 Enemy hit one of your ships! Your turn.');
    } else {
      playerCell.classList.add('miss');
      setStatus('Enemy missed. Your turn!');
    }
  }, 500);
}

// ─── GAME OVER ───────────────────────────────────────────────────────────────

function endGame(message) {
  gamePhase = 'over';
  setStatus(message);

  // Show restart button
  const restartBtn = document.getElementById('restart-btn');
  restartBtn.style.display = 'inline-block';
  restartBtn.addEventListener('click', () => location.reload());

  // Disable all enemy cells
  enemyContainer.querySelectorAll('.cell').forEach((cell) => {
    cell.style.pointerEvents = 'none';
  });
}

// ─── INIT ────────────────────────────────────────────────────────────────────

buildGrid(playerContainer, false);
buildGrid(enemyContainer, true);
setStatus('🚢 Drag your ships onto your board to begin.');