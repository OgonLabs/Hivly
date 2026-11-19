// Lightweight Client-Side Game Engine for Hivly Games (2048, Tic-Tac-Toe, Snake, Minesweeper)
(function () {
  function init() {
    const isGame = window.location.hostname.startsWith('game.') || window.location.pathname.includes('/game/');
    const path = window.location.pathname;
    if (path.includes('2048')) init2048();
    else if (path.includes('tic-tac-toe')) initTicTacToe();
    else if (path.includes('snake')) initSnake();
  }

  // --- 2048 Game Engine ---
  function init2048() {
    const gridEl = document.querySelector('.grid.grid-cols-4');
    if (!gridEl) return;

    let score = 0;
    let best = parseInt(localStorage.getItem('hivly_2048_best') || '0', 10);
    let board = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ];

    const scoreEls = document.querySelectorAll('.font-bold.tabular-nums');
    const scoreValEl = scoreEls[0];
    const bestValEl = scoreEls[1];
    if (bestValEl) bestValEl.textContent = best;

    function updateScore(pts) {
      score += pts;
      if (scoreValEl) scoreValEl.textContent = score;
      if (score > best) {
        best = score;
        localStorage.setItem('hivly_2048_best', best);
        if (bestValEl) bestValEl.textContent = best;
      }
    }

    function addRandomTile() {
      const empty = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          if (board[r][c] === 0) empty.push({ r, c });
        }
      }
      if (!empty.length) return false;
      const { r, c } = empty[Math.floor(Math.random() * empty.length)];
      board[r][c] = Math.random() < 0.9 ? 2 : 4;
      return true;
    }

    const tileColors = {
      0: 'bg-[var(--card)]',
      2: 'bg-[#efe9dc] text-[var(--ink)]',
      4: 'bg-[#ece2c8] text-[var(--ink)]',
      8: 'bg-[#f4b17a] text-white',
      16: 'bg-[#f69664] text-white',
      32: 'bg-[#f67c5f] text-white',
      64: 'bg-[#f65e3b] text-white',
      128: 'bg-[#edcf72] text-white',
      256: 'bg-[#edcc61] text-white',
      512: 'bg-[#edc850] text-white',
      1024: 'bg-[#edc53f] text-white',
      2048: 'bg-[#edc22e] text-white shadow-lg'
    };

    function render() {
      const cells = gridEl.querySelectorAll('div');
      let idx = 0;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const cell = cells[idx++];
          if (!cell) continue;
          const val = board[r][c];
          cell.textContent = val > 0 ? val : '';
          cell.className = 'grid aspect-square place-items-center rounded-lg font-extrabold tabular-nums transition-colors text-2xl sm:text-3xl ' +
            (tileColors[val] || 'bg-[#3c3a32] text-white');
        }
      }
    }

    function slide(row) {
      let arr = row.filter(val => val);
      for (let i = 0; i < arr.length - 1; i++) {
        if (arr[i] === arr[i + 1]) {
          arr[i] *= 2;
          updateScore(arr[i]);
          arr[i + 1] = 0;
        }
      }
      arr = arr.filter(val => val);
      while (arr.length < 4) arr.push(0);
      return arr;
    }

    function moveLeft() {
      let changed = false;
      for (let r = 0; r < 4; r++) {
        const oldRow = [...board[r]];
        board[r] = slide(board[r]);
        if (oldRow.some((v, i) => v !== board[r][i])) changed = true;
      }
      return changed;
    }

    function moveRight() {
      let changed = false;
      for (let r = 0; r < 4; r++) {
        const oldRow = [...board[r]];
        const reversed = [...board[r]].reverse();
        board[r] = slide(reversed).reverse();
        if (oldRow.some((v, i) => v !== board[r][i])) changed = true;
      }
      return changed;
    }

    function rotate() {
      const newBoard = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
      ];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          newBoard[c][3 - r] = board[r][c];
        }
      }
      board = newBoard;
    }

    function moveUp() {
      rotate();
      rotate();
      rotate();
      const changed = moveLeft();
      rotate();
      return changed;
    }

    function moveDown() {
      rotate();
      const changed = moveLeft();
      rotate();
      rotate();
      rotate();
      return changed;
    }

    function handleKey(e) {
      let moved = false;
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); moved = moveLeft(); }
      else if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); moved = moveRight(); }
      else if (['ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); moved = moveUp(); }
      else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); moved = moveDown(); }

      if (moved) {
        addRandomTile();
        render();
      }
    }

    // Touch swipe support
    let touchStartX = 0, touchStartY = 0;
    gridEl.addEventListener('touchstart', e => {
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    gridEl.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return;
      let moved = false;
      if (Math.abs(dx) > Math.abs(dy)) {
        moved = dx > 0 ? moveRight() : moveLeft();
      } else {
        moved = dy > 0 ? moveDown() : moveUp();
      }
      if (moved) {
        addRandomTile();
        render();
      }
    }, { passive: true });

    window.addEventListener('keydown', handleKey);

    // New Game button
    const newBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New game') || b.textContent.includes('Restart'));
    function startNewGame() {
      score = 0;
      updateScore(0);
      board = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0]
      ];
      addRandomTile();
      addRandomTile();
      render();
    }
    if (newBtn) newBtn.onclick = startNewGame;

    startNewGame();
  }

  // --- Tic-Tac-Toe Game Engine ---
  function initTicTacToe() {
    const gridEl = document.querySelector('.grid.aspect-square.grid-cols-3');
    if (!gridEl) return;

    let board = Array(9).fill(null);
    let isXNext = true;
    let gameOver = false;

    const cells = gridEl.querySelectorAll('button, div');

    function checkWinner() {
      const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
      ];
      for (const [a, b, c] of lines) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
          return board[a];
        }
      }
      return board.every(Boolean) ? 'Tie' : null;
    }

    function render() {
      cells.forEach((cell, idx) => {
        cell.textContent = board[idx] || '';
        if (board[idx] === 'X') {
          cell.className = 'grid aspect-square place-items-center rounded-xl font-black text-4xl text-[var(--accent, #f59e0b)] border border-[var(--rule)] bg-[var(--card)] cursor-pointer';
        } else if (board[idx] === 'O') {
          cell.className = 'grid aspect-square place-items-center rounded-xl font-black text-4xl text-teal-500 border border-[var(--rule)] bg-[var(--card)] cursor-pointer';
        } else {
          cell.className = 'grid aspect-square place-items-center rounded-xl font-black text-4xl border border-[var(--rule)] bg-[var(--card)] hover:bg-[var(--tint-amber, rgba(245, 158, 11, 0.1))] cursor-pointer';
        }
      });
    }

    cells.forEach((cell, idx) => {
      cell.onclick = () => {
        if (board[idx] || gameOver) return;
        board[idx] = isXNext ? 'X' : 'O';
        isXNext = !isXNext;
        render();

        const winner = checkWinner();
        if (winner) {
          gameOver = true;
          setTimeout(() => {
            alert(winner === 'Tie' ? "It's a draw!" : `Player ${winner} wins!`);
          }, 50);
        }
      };
    });

    const resetBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New') || b.textContent.includes('Restart') || b.textContent.includes('Reset'));
    if (resetBtn) {
      resetBtn.onclick = () => {
        board = Array(9).fill(null);
        isXNext = true;
        gameOver = false;
        render();
      };
    }

    render();
  }

  // --- Snake Game Engine ---
  function initSnake() {
    let canvas = document.querySelector('canvas');
    if (!canvas) {
      const container = document.querySelector('.overflow-hidden.rounded-2xl');
      if (container) {
        canvas = document.createElement('canvas');
        canvas.width = 400;
        canvas.height = 400;
        canvas.className = 'mx-auto block aspect-square rounded-xl bg-[var(--card)] border border-[var(--rule)]';
        container.appendChild(canvas);
      }
    }
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const gridSize = 20;
    const tileCount = canvas.width / gridSize;

    let snake = [{ x: 10, y: 10 }];
    let food = { x: 15, y: 15 };
    let dx = 0, dy = 0;
    let score = 0;
    let gameLoop = null;

    function draw() {
      // Background
      ctx.fillStyle = '#1e1e1e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Snake
      ctx.fillStyle = '#10b981';
      snake.forEach((part, i) => {
        ctx.fillStyle = i === 0 ? '#34d399' : '#10b981';
        ctx.fillRect(part.x * gridSize + 1, part.y * gridSize + 1, gridSize - 2, gridSize - 2);
      });

      // Food
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(food.x * gridSize + 1, food.y * gridSize + 1, gridSize - 2, gridSize - 2);
    }

    function update() {
      if (dx === 0 && dy === 0) {
        draw();
        return;
      }
      const head = { x: snake[0].x + dx, y: snake[0].y + dy };

      // Wrap around walls
      if (head.x < 0) head.x = tileCount - 1;
      if (head.x >= tileCount) head.x = 0;
      if (head.y < 0) head.y = tileCount - 1;
      if (head.y >= tileCount) head.y = 0;

      // Self collision
      if (snake.some(p => p.x === head.x && p.y === head.y)) {
        dx = 0; dy = 0;
        snake = [{ x: 10, y: 10 }];
        score = 0;
        draw();
        return;
      }

      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score++;
        food = {
          x: Math.floor(Math.random() * tileCount),
          y: Math.floor(Math.random() * tileCount)
        };
      } else {
        snake.pop();
      }
      draw();
    }

    window.addEventListener('keydown', e => {
      if (e.key === 'ArrowUp' && dy !== 1) { dx = 0; dy = -1; }
      else if (e.key === 'ArrowDown' && dy !== -1) { dx = 0; dy = 1; }
      else if (e.key === 'ArrowLeft' && dx !== 1) { dx = -1; dy = 0; }
      else if (e.key === 'ArrowRight' && dx !== -1) { dx = 1; dy = 0; }
    });

    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(update, 100);
    draw();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
