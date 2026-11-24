// Hivly Game Engine - Client-Side Interactive Logic for Hivly Game Suite
// Covers: Tic-Tac-Toe, Snake, Minesweeper, Connect Four, Memory Match, Sudoku, Hangman, 2048, Word Guess
(function () {
  'use strict';
  if (window.__hivly_game_engine_loaded) return;
  window.__hivly_game_engine_loaded = true;


  function init() {
    try {
      const path = window.location.pathname.toLowerCase();

      if (path.includes('tic-tac-toe') && !path.includes('/guides/')) {
        initTicTacToe();
      }
      if (path.includes('snake') && !path.includes('/guides/')) {
        initSnake();
      }
      if (path.includes('minesweeper') && !path.includes('/guides/')) {
        initMinesweeper();
      }
      if (path.includes('connect-four') && !path.includes('/guides/')) {
        initConnectFour();
      }
      if (path.includes('memory-match') && path.includes('/game/')) {
        initMemoryMatch();
      }
      if (path.includes('sudoku') && !path.includes('/guides/') && !path.includes('minesweeper')) {
        initSudoku();
      }
      if (path.includes('hangman') && !path.includes('/guides/')) {
        initHangman();
      }
      if (path.includes('2048') && !path.includes('/guides/')) {
        init2048();
      }
      if ((path.includes('word-guess') || path.includes('wordle')) && !path.includes('/guides/')) {
        initWordGuess();
      }
      if (path.includes('flappy-bird') && !path.includes('/guides/')) {
        initFlappyBird();
      }
      if ((path.includes('brick-breaker') || path.includes('breakout')) && !path.includes('/guides/')) {
        initBrickBreaker();
      }
    } catch (err) {
      console.error('[Hivly Game Engine] Init error:', err);
    }
  }

  // ==========================================
  // 1. TIC-TAC-TOE ENGINE
  // ==========================================
  function initTicTacToe() {
    const boardEl = document.querySelector('[aria-label="Tic-tac-toe board"]') || document.querySelector('.grid.grid-cols-3');
    if (!boardEl) return;

    let cells = Array.from(boardEl.querySelectorAll('button'));
    if (cells.length !== 9) return;

    let board = Array(9).fill(null);
    let isVsComputer = true;
    let turn = 'X';
    let gameOver = false;
    let scores = { x: 0, draws: 0, o: 0 };

    try {
      const saved = JSON.parse(localStorage.getItem('hivly_ttt_scores') || '{}');
      if (typeof saved.x === 'number') scores = saved;
    } catch (_) {}

    // Mode Buttons
    const modeButtons = Array.from(document.querySelectorAll('button')).filter(b => 
      b.textContent.includes('vs Computer') || b.textContent.includes('2 Players')
    );
    const vsCompBtn = modeButtons.find(b => b.textContent.includes('vs Computer'));
    const twoPlayersBtn = modeButtons.find(b => b.textContent.includes('2 Players'));

    // Reset Button
    const resetBtn = Array.from(document.querySelectorAll('button')).find(b =>
      b.textContent.includes('New game') || b.textContent.includes('New Game') || b.textContent.includes('Restart')
    );

    // Status Banner
    const statusEl = document.querySelector('.px-4.py-3.text-center.font-semibold') ||
      Array.from(document.querySelectorAll('div')).find(d => d.textContent.includes('Your move') || d.textContent.includes('turn'));

    // Score Elements
    const scoreCards = Array.from(document.querySelectorAll('.rounded-xl.border.border-\\[var\\(--rule\\)\\].bg-\\[var\\(--bg\\)\\].p-3, .p-3.text-center'));
    const xScoreCard = scoreCards[0];
    const drawScoreCard = scoreCards[1];
    const oScoreCard = scoreCards[2];

    const xLabelEl = xScoreCard ? xScoreCard.querySelector('p:first-child') : null;
    const xScoreEl = xScoreCard ? xScoreCard.querySelector('p:last-child') : null;
    const drawScoreEl = drawScoreCard ? drawScoreCard.querySelector('p:last-child') : null;
    const oLabelEl = oScoreCard ? oScoreCard.querySelector('p:first-child') : null;
    const oScoreEl = oScoreCard ? oScoreCard.querySelector('p:last-child') : null;

    const WINNING_LINES = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    function checkWinner(state) {
      for (const [a, b, c] of WINNING_LINES) {
        if (state[a] && state[a] === state[b] && state[a] === state[c]) {
          return { winner: state[a], line: [a, b, c] };
        }
      }
      if (state.every(Boolean)) return { winner: 'Draw', line: [] };
      return null;
    }

    // Minimax Unbeatable AI
    function minimax(state, depth, isMaximizing) {
      const res = checkWinner(state);
      if (res) {
        if (res.winner === 'O') return 10 - depth;
        if (res.winner === 'X') return depth - 10;
        return 0;
      }
      if (isMaximizing) {
        let best = -Infinity;
        for (let i = 0; i < 9; i++) {
          if (!state[i]) {
            state[i] = 'O';
            best = Math.max(best, minimax(state, depth + 1, false));
            state[i] = null;
          }
        }
        return best;
      } else {
        let best = Infinity;
        for (let i = 0; i < 9; i++) {
          if (!state[i]) {
            state[i] = 'X';
            best = Math.min(best, minimax(state, depth + 1, true));
            state[i] = null;
          }
        }
        return best;
      }
    }

    function getBestMove() {
      const emptyCount = board.filter(c => !c).length;
      if (emptyCount === 9) return 4;
      if (emptyCount === 8 && !board[4]) return 4;

      let bestVal = -Infinity;
      let move = -1;
      for (let i = 0; i < 9; i++) {
        if (!board[i]) {
          board[i] = 'O';
          const moveVal = minimax(board, 0, false);
          board[i] = null;
          if (moveVal > bestVal) {
            bestVal = moveVal;
            move = i;
          }
        }
      }
      return move;
    }

    function updateScoreDisplay() {
      if (xScoreEl) xScoreEl.textContent = scores.x;
      if (drawScoreEl) drawScoreEl.textContent = scores.draws;
      if (oScoreEl) oScoreEl.textContent = scores.o;
      try {
        localStorage.setItem('hivly_ttt_scores', JSON.stringify(scores));
      } catch (_) {}
    }

    function updateModeDisplay() {
      if (vsCompBtn && twoPlayersBtn) {
        vsCompBtn.setAttribute('aria-pressed', isVsComputer ? 'true' : 'false');
        twoPlayersBtn.setAttribute('aria-pressed', !isVsComputer ? 'true' : 'false');
        if (isVsComputer) {
          vsCompBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          twoPlayersBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          if (xLabelEl) xLabelEl.textContent = 'You (X)';
          if (oLabelEl) oLabelEl.textContent = 'CPU (O)';
        } else {
          twoPlayersBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          vsCompBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          if (xLabelEl) xLabelEl.textContent = 'Player 1 (X)';
          if (oLabelEl) oLabelEl.textContent = 'Player 2 (O)';
        }
      }
    }

    function renderBoard(winningLine = []) {
      cells.forEach((cell, idx) => {
        const val = board[idx];
        cell.textContent = val || '';
        const isWinCell = winningLine.includes(idx);

        cell.className = 'grid h-20 w-20 sm:h-24 sm:w-24 place-items-center rounded-xl border-2 text-4xl font-extrabold transition-colors border-[var(--rule)] bg-[var(--card)]';
        if (isWinCell) {
          cell.style.borderColor = '#10b981';
          cell.style.backgroundColor = 'rgba(16, 185, 129, 0.2)';
          cell.style.color = '#10b981';
        } else if (val === 'X') {
          cell.style.borderColor = '';
          cell.style.backgroundColor = '';
          cell.style.color = '#2563eb';
        } else if (val === 'O') {
          cell.style.borderColor = '';
          cell.style.backgroundColor = '';
          cell.style.color = '#e11d48';
        } else {
          cell.style.borderColor = '';
          cell.style.backgroundColor = '';
          cell.style.color = '';
          cell.classList.add('cursor-pointer', 'enabled:hover:border-[var(--accent)]');
        }
      });
    }

    function updateStatus(text) {
      if (statusEl) statusEl.textContent = text;
    }

    function triggerCpu() {
      if (gameOver) return;
      updateStatus('CPU is thinking...');
      setTimeout(() => {
        if (gameOver) return;
        const best = getBestMove();
        if (best >= 0) {
          makeMove(best);
        }
      }, 200);
    }

    function makeMove(idx) {
      if (board[idx] || gameOver) return;
      board[idx] = turn;

      const res = checkWinner(board);
      if (res) {
        gameOver = true;
        renderBoard(res.line);
        if (res.winner === 'X') {
          scores.x++;
          updateStatus(isVsComputer ? 'You win!' : 'Player 1 (X) wins!');
        } else if (res.winner === 'O') {
          scores.o++;
          updateStatus(isVsComputer ? 'CPU wins!' : 'Player 2 (O) wins!');
        } else {
          scores.draws++;
          updateStatus("It's a draw!");
        }
        updateScoreDisplay();
        return;
      }

      turn = turn === 'X' ? 'O' : 'X';
      renderBoard();

      if (isVsComputer && turn === 'O') {
        triggerCpu();
      } else {
        if (isVsComputer) {
          updateStatus('Your move (X)');
        } else {
          updateStatus(`Player ${turn === 'X' ? '1 (X)' : '2 (O)'}'s turn`);
        }
      }
    }

    cells.forEach((cell, idx) => {
      cell.onclick = (e) => {
        e.preventDefault();
        if (isVsComputer && turn === 'O') return;
        makeMove(idx);
      };
    });

    if (vsCompBtn) {
      vsCompBtn.onclick = (e) => {
        e.preventDefault();
        if (!isVsComputer) {
          isVsComputer = true;
          updateModeDisplay();
          resetGame();
        }
      };
    }

    if (twoPlayersBtn) {
      twoPlayersBtn.onclick = (e) => {
        e.preventDefault();
        if (isVsComputer) {
          isVsComputer = false;
          updateModeDisplay();
          resetGame();
        }
      };
    }

    function resetGame() {
      board = Array(9).fill(null);
      turn = 'X';
      gameOver = false;
      renderBoard();
      updateStatus(isVsComputer ? 'Your move (X)' : "Player 1's turn (X)");
    }

    if (resetBtn) {
      resetBtn.onclick = (e) => {
        e.preventDefault();
        resetGame();
      };
    }

    updateModeDisplay();
    updateScoreDisplay();
    resetGame();
  }

  // ==========================================
  // 2. SNAKE ENGINE
  // ==========================================
  function initSnake() {
    const container = document.querySelector('.relative.mx-auto.w-full.max-w-\\[460px\\]');
    if (!container) return;

    const scoreEls = Array.from(document.querySelectorAll('.font-bold.tabular-nums'));
    const scoreValEl = scoreEls[0];
    const bestValEl = scoreEls[1];

    let score = 0;
    let best = parseInt(localStorage.getItem('hivly_snake_best') || '0', 10);
    if (bestValEl) bestValEl.textContent = best;

    // Control buttons in header
    const playBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Play') || b.textContent.includes('Pause') || b.textContent.includes('Resume'));
    const newGameBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New game') || b.textContent.includes('New Game'));

    // On-screen direction buttons
    const upBtn = document.querySelector('button[aria-label="Up"]');
    const downBtn = document.querySelector('button[aria-label="Down"]');
    const leftBtn = document.querySelector('button[aria-label="Left"]');
    const rightBtn = document.querySelector('button[aria-label="Right"]');

    // Overlay
    let overlay = container.querySelector('.absolute.inset-0');
    let overlayTitle = overlay ? overlay.querySelector('p.font-extrabold') : null;
    let overlaySub = overlay ? overlay.querySelector('p.mt-1') : null;
    let overlayStartBtn = overlay ? overlay.querySelector('button') : null;

    // Check or create canvas
    let canvas = container.querySelector('canvas');
    if (!canvas) {
      // Hide the static div grid if present
      const staticGrid = container.querySelector('.grid.aspect-square');
      if (staticGrid) staticGrid.style.display = 'none';

      canvas = document.createElement('canvas');
      canvas.className = 'w-full aspect-square rounded-2xl block';
      canvas.width = 440;
      canvas.height = 440;
      container.insertBefore(canvas, overlay);
    }

    const ctx = canvas.getContext('2d');
    const GRID_SIZE = 17;
    const TILE = canvas.width / GRID_SIZE;

    let snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
    let dir = { x: 1, y: 0 };
    let nextDir = { x: 1, y: 0 };
    let food = { x: 12, y: 8 };
    let isRunning = false;
    let isPaused = false;
    let loopId = null;
    let speed = 120;

    function spawnFood() {
      let empty = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        for (let y = 0; y < GRID_SIZE; y++) {
          if (!snake.some(s => s.x === x && s.y === y)) {
            empty.push({ x, y });
          }
        }
      }
      if (empty.length > 0) {
        food = empty[Math.floor(Math.random() * empty.length)];
      }
    }

    function setScore(val) {
      score = val;
      if (scoreValEl) scoreValEl.textContent = score;
      if (score > best) {
        best = score;
        localStorage.setItem('hivly_snake_best', best);
        if (bestValEl) bestValEl.textContent = best;
      }
    }

    function draw() {
      // Background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Faint grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * TILE, 0);
        ctx.lineTo(i * TILE, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * TILE);
        ctx.lineTo(canvas.width, i * TILE);
        ctx.stroke();
      }

      // Food with glowing pulse
      const pulse = Math.sin(Date.now() / 150) * 1.5;
      const fx = food.x * TILE + TILE / 2;
      const fy = food.y * TILE + TILE / 2;
      const fr = TILE * 0.38 + pulse;

      ctx.save();
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(fx, fy, Math.max(3, fr), 0, Math.PI * 2);
      ctx.fill();
      // Little highlight
      ctx.fillStyle = '#fca5a5';
      ctx.beginPath();
      ctx.arc(fx - fr * 0.3, fy - fr * 0.3, fr * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Snake Body
      snake.forEach((part, idx) => {
        const px = part.x * TILE + 2;
        const py = part.y * TILE + 2;
        const size = TILE - 4;

        if (idx === 0) {
          // Head
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.roundRect(px, py, size, size, 8);
          ctx.fill();

          // Eyes
          ctx.fillStyle = '#ffffff';
          const eyeR = size * 0.16;
          let e1x = px + size * 0.3, e1y = py + size * 0.3;
          let e2x = px + size * 0.7, e2y = py + size * 0.3;

          if (dir.x === 1) {
            e1x = px + size * 0.7; e1y = py + size * 0.3;
            e2x = px + size * 0.7; e2y = py + size * 0.7;
          } else if (dir.x === -1) {
            e1x = px + size * 0.3; e1y = py + size * 0.3;
            e2x = px + size * 0.3; e2y = py + size * 0.7;
          } else if (dir.y === 1) {
            e1x = px + size * 0.3; e1y = py + size * 0.7;
            e2x = px + size * 0.7; e2y = py + size * 0.7;
          }

          ctx.beginPath();
          ctx.arc(e1x, e1y, eyeR, 0, Math.PI * 2);
          ctx.arc(e2x, e2y, eyeR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#0f172a';
          ctx.beginPath();
          ctx.arc(e1x + dir.x * 1, e1y + dir.y * 1, eyeR * 0.6, 0, Math.PI * 2);
          ctx.arc(e2x + dir.x * 1, e2y + dir.y * 1, eyeR * 0.6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Body segments
          ctx.fillStyle = idx % 2 === 0 ? '#059669' : '#10b981';
          ctx.beginPath();
          ctx.roundRect(px, py, size, size, 5);
          ctx.fill();
        }
      });
    }

    function step() {
      if (!isRunning || isPaused) return;

      dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

      // Wall collision
      if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
        gameOver();
        return;
      }

      // Self collision
      if (snake.some(p => p.x === head.x && p.y === head.y)) {
        gameOver();
        return;
      }

      snake.unshift(head);

      // Food collision
      if (head.x === food.x && head.y === food.y) {
        setScore(score + 1);
        speed = Math.max(70, 120 - Math.floor(score / 3) * 5);
        spawnFood();
      } else {
        snake.pop();
      }

      draw();
      loopId = setTimeout(step, speed);
    }

    function startGame() {
      snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
      dir = { x: 1, y: 0 };
      nextDir = { x: 1, y: 0 };
      setScore(0);
      speed = 120;
      spawnFood();
      isRunning = true;
      isPaused = false;
      if (overlay) overlay.style.display = 'none';
      if (playBtn) playBtn.textContent = 'Pause';
      if (loopId) clearTimeout(loopId);
      step();
    }

    function gameOver() {
      isRunning = false;
      if (loopId) clearTimeout(loopId);
      if (overlay) {
        overlay.style.display = 'grid';
        if (overlayTitle) overlayTitle.textContent = 'Game Over!';
        if (overlaySub) overlaySub.textContent = `Score: ${score} · High Score: ${best}`;
        if (overlayStartBtn) overlayStartBtn.textContent = 'Play Again';
      }
      if (playBtn) playBtn.textContent = 'Play';
    }

    function togglePause() {
      if (!isRunning) {
        startGame();
        return;
      }
      isPaused = !isPaused;
      if (isPaused) {
        if (playBtn) playBtn.textContent = 'Resume';
        if (loopId) clearTimeout(loopId);
      } else {
        if (playBtn) playBtn.textContent = 'Pause';
        step();
      }
    }

    function changeDir(dx, dy) {
      if (!isRunning) {
        startGame();
      }
      if (dx === -dir.x && dy === -dir.y) return; // avoid 180 flip
      nextDir = { x: dx, y: dy };
    }

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'w', 'W'].includes(e.key)) { e.preventDefault(); changeDir(0, -1); }
      else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); changeDir(0, 1); }
      else if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); changeDir(-1, 0); }
      else if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); changeDir(1, 0); }
      else if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); togglePause(); }
    });

    if (upBtn) upBtn.onclick = (e) => { e.preventDefault(); changeDir(0, -1); };
    if (downBtn) downBtn.onclick = (e) => { e.preventDefault(); changeDir(0, 1); };
    if (leftBtn) leftBtn.onclick = (e) => { e.preventDefault(); changeDir(-1, 0); };
    if (rightBtn) rightBtn.onclick = (e) => { e.preventDefault(); changeDir(1, 0); };

    if (playBtn) playBtn.onclick = (e) => { e.preventDefault(); togglePause(); };
    if (newGameBtn) newGameBtn.onclick = (e) => { e.preventDefault(); startGame(); };
    if (overlayStartBtn) overlayStartBtn.onclick = (e) => { e.preventDefault(); startGame(); };

    draw();
  }

  // ==========================================
  // 3. MINESWEEPER ENGINE
  // ==========================================
  function initMinesweeper() {
    const boardEl = document.querySelector('[aria-label="Minesweeper board"]') || document.querySelector('[role="grid"]');
    if (!boardEl) return;

    const selectEl = document.querySelector('select');
    const headerSpans = Array.from(document.querySelectorAll('.font-bold.tabular-nums'));
    const bombCountEl = headerSpans[0];
    const timerEl = headerSpans[1];
    const newGameBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New game') || b.textContent.includes('New Game'));

    let rows = 9, cols = 9, totalMines = 10;
    let grid = [];
    let state = []; // 0: hidden, 1: revealed, 2: flagged
    let timer = 0;
    let timerId = null;
    let isGameOver = false;
    let isGameStarted = false;
    let flagsLeft = 10;

    const LEVEL_CONFIGS = {
      beginner: { rows: 9, cols: 9, mines: 10 },
      intermediate: { rows: 16, cols: 16, mines: 40 },
      expert: { rows: 16, cols: 30, mines: 99 }
    };

    const NUMBER_COLORS = {
      1: '#2563eb', // blue
      2: '#16a34a', // green
      3: '#dc2626', // red
      4: '#7c3aed', // purple
      5: '#b91c1c', // maroon
      6: '#0891b2', // cyan
      7: '#111827', // dark
      8: '#6b7280'  // gray
    };

    function updateBombCount(n) {
      flagsLeft = n;
      if (bombCountEl) {
        bombCountEl.lastChild.textContent = ' ' + String(Math.max(-99, Math.min(999, n))).padStart(3, '0');
      }
    }

    function updateTimerDisplay(s) {
      if (timerEl) {
        timerEl.lastChild.textContent = ' ' + String(Math.min(999, s)).padStart(3, '0');
      }
    }

    function startTimer() {
      if (timerId) clearInterval(timerId);
      timer = 0;
      updateTimerDisplay(0);
      timerId = setInterval(() => {
        timer++;
        updateTimerDisplay(timer);
        if (timer >= 999) clearInterval(timerId);
      }, 1000);
    }

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function createBoard() {
      const level = (selectEl && selectEl.value) || 'beginner';
      const cfg = LEVEL_CONFIGS[level] || LEVEL_CONFIGS.beginner;
      rows = cfg.rows;
      cols = cfg.cols;
      totalMines = cfg.mines;
      flagsLeft = totalMines;

      isGameOver = false;
      isGameStarted = false;
      stopTimer();
      updateTimerDisplay(0);
      updateBombCount(totalMines);

      grid = Array.from({ length: rows }, () => Array(cols).fill(0));
      state = Array.from({ length: rows }, () => Array(cols).fill(0));

      boardEl.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      boardEl.innerHTML = '';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.setAttribute('aria-label', `Row ${r + 1} column ${c + 1}`);
          btn.className = 'grid place-items-center font-bold tabular-nums select-none transition-colors h-7 w-7 text-xs sm:h-8 sm:w-8 sm:text-sm bg-[var(--card)] hover:bg-[var(--tint-amber)] active:bg-[var(--tint-amber)] border border-[var(--rule)]';
          btn.dataset.r = r;
          btn.dataset.c = c;

          btn.addEventListener('click', (e) => {
            e.preventDefault();
            handleCellClick(r, c);
          });

          btn.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            handleCellRightClick(r, c);
          });

          boardEl.appendChild(btn);
        }
      }
    }

    function placeMines(firstR, firstC) {
      let placed = 0;
      while (placed < totalMines) {
        const r = Math.floor(Math.random() * rows);
        const c = Math.floor(Math.random() * cols);
        // Ensure first click & neighbors are safe
        if (Math.abs(r - firstR) <= 1 && Math.abs(c - firstC) <= 1) continue;
        if (grid[r][c] === -1) continue;
        grid[r][c] = -1;
        placed++;
      }

      // Calculate numbers
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] === -1) continue;
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === -1) {
                count++;
              }
            }
          }
          grid[r][c] = count;
        }
      }
    }

    function getCellButton(r, c) {
      return boardEl.children[r * cols + c];
    }

    function reveal(r, c) {
      if (r < 0 || r >= rows || c < 0 || c >= cols) return;
      if (state[r][c] !== 0) return; // already revealed or flagged

      state[r][c] = 1;
      const btn = getCellButton(r, c);
      if (!btn) return;

      const val = grid[r][c];
      btn.className = 'grid place-items-center font-extrabold tabular-nums select-none h-7 w-7 text-xs sm:h-8 sm:w-8 sm:text-sm bg-[var(--bg)] border border-[var(--rule)]';

      if (val === -1) {
        btn.textContent = '💣';
        btn.classList.add('bg-rose-600', 'text-white');
        return;
      }

      if (val > 0) {
        btn.textContent = val;
        btn.style.color = NUMBER_COLORS[val] || 'var(--ink)';
      } else {
        btn.textContent = '';
        // Flood fill empty neighbors
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr !== 0 || dc !== 0) reveal(r + dr, c + dc);
          }
        }
      }
    }

    function checkWin() {
      let unrevealedNonMines = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] !== -1 && state[r][c] !== 1) {
            unrevealedNonMines++;
          }
        }
      }
      if (unrevealedNonMines === 0) {
        isGameOver = true;
        stopTimer();
        updateBombCount(0);
        // Flag remaining mines
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (grid[r][c] === -1 && state[r][c] !== 1) {
              state[r][c] = 2;
              const btn = getCellButton(r, c);
              if (btn) {
                btn.textContent = '🚩';
                btn.className = 'grid place-items-center font-bold h-7 w-7 text-xs sm:h-8 sm:w-8 bg-emerald-500/20 text-emerald-500 border border-emerald-500';
              }
            }
          }
        }
      }
    }

    function handleCellClick(r, c) {
      if (isGameOver || state[r][c] === 2) return;

      if (!isGameStarted) {
        isGameStarted = true;
        placeMines(r, c);
        startTimer();
      }

      if (state[r][c] === 1) {
        // Chord click if flags match number
        const val = grid[r][c];
        if (val > 0) {
          let flagCount = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr, nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && state[nr][nc] === 2) {
                flagCount++;
              }
            }
          }
          if (flagCount === val) {
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && state[nr][nc] === 0) {
                  if (grid[nr][nc] === -1) {
                    gameOverLoss(nr, nc);
                    return;
                  }
                  reveal(nr, nc);
                }
              }
            }
            checkWin();
          }
        }
        return;
      }

      if (grid[r][c] === -1) {
        gameOverLoss(r, c);
        return;
      }

      reveal(r, c);
      checkWin();
    }

    function gameOverLoss(hitR, hitC) {
      isGameOver = true;
      stopTimer();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const btn = getCellButton(r, c);
          if (grid[r][c] === -1) {
            btn.textContent = '💣';
            if (r === hitR && c === hitC) {
              btn.className = 'grid place-items-center font-bold h-7 w-7 text-xs sm:h-8 sm:w-8 bg-rose-600 text-white border border-rose-700 animate-pulse';
            } else if (state[r][c] !== 2) {
              btn.className = 'grid place-items-center font-bold h-7 w-7 text-xs sm:h-8 sm:w-8 bg-slate-800 text-rose-400 border border-[var(--rule)]';
            }
          } else if (state[r][c] === 2) {
            // Misplaced flag
            btn.textContent = '❌';
            btn.className = 'grid place-items-center font-bold h-7 w-7 text-xs sm:h-8 sm:w-8 bg-amber-500/20 text-amber-500 border border-amber-500';
          }
        }
      }
    }

    function handleCellRightClick(r, c) {
      if (isGameOver || state[r][c] === 1) return;

      const btn = getCellButton(r, c);
      if (state[r][c] === 0) {
        state[r][c] = 2;
        btn.textContent = '🚩';
        btn.className = 'grid place-items-center font-bold h-7 w-7 text-xs sm:h-8 sm:w-8 bg-[var(--card)] text-rose-500 border border-rose-500/50';
        updateBombCount(flagsLeft - 1);
      } else if (state[r][c] === 2) {
        state[r][c] = 0;
        btn.textContent = '';
        btn.className = 'grid place-items-center font-bold h-7 w-7 text-xs sm:h-8 sm:w-8 bg-[var(--card)] hover:bg-[var(--tint-amber)] border border-[var(--rule)]';
        updateBombCount(flagsLeft + 1);
      }
    }

    if (selectEl) {
      selectEl.addEventListener('change', () => createBoard());
    }
    if (newGameBtn) {
      newGameBtn.addEventListener('click', (e) => {
        e.preventDefault();
        createBoard();
      });
    }

    createBoard();
  }

  // ==========================================
  // 4. CONNECT FOUR ENGINE
  // ==========================================
  function initConnectFour() {
    const dropBtns = Array.from(document.querySelectorAll('button[aria-label^="Drop in column"]'));
    const gridContainer = document.querySelector('.rounded-2xl.bg-\\[var\\(--tile-navy\\)\\] .grid') ||
      document.querySelector('.rounded-2xl .grid') ||
      (dropBtns[0] ? dropBtns[0].closest('.mx-auto')?.querySelector('.rounded-2xl .grid') : null);
    const slotBtns = gridContainer ? Array.from(gridContainer.querySelectorAll('button')) : Array.from(document.querySelectorAll('button[aria-label*="slot"], button[aria-label*="disc"]'));
    if (dropBtns.length !== 7 || slotBtns.length !== 42) return;

    let board = Array.from({ length: 6 }, () => Array(7).fill(null));
    let isVsComputer = true;
    let turn = 'R'; // 'R' = Red, 'Y' = Yellow
    let gameOver = false;
    let scores = { red: 0, yellow: 0 };

    // Modes
    const modeBtns = Array.from(document.querySelectorAll('button')).filter(b =>
      b.textContent.includes('vs Computer') || b.textContent.includes('2 Players')
    );
    const vsCompBtn = modeBtns.find(b => b.textContent.includes('vs Computer'));
    const twoPlayersBtn = modeBtns.find(b => b.textContent.includes('2 Players'));

    // Status Banner
    const statusEl = document.querySelector('.px-4.py-3.text-center.font-semibold') ||
      Array.from(document.querySelectorAll('div')).find(d => d.textContent.includes('Your move') || d.textContent.includes('Red') || d.textContent.includes('Yellow'));

    // Scores
    const scoreCards = Array.from(document.querySelectorAll('.rounded-xl.border.border-\\[var\\(--rule\\)\\].bg-\\[var\\(--bg\\)\\].p-3, .p-3.text-center'));
    const redScoreEl = scoreCards[0] ? scoreCards[0].querySelector('p:last-child') : null;
    const yellowScoreEl = scoreCards[1] ? scoreCards[1].querySelector('p:last-child') : null;
    const redLabelEl = scoreCards[0] ? scoreCards[0].querySelector('p:first-child') : null;
    const yellowLabelEl = scoreCards[1] ? scoreCards[1].querySelector('p:first-child') : null;

    const resetBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New game') || b.textContent.includes('New Game'));

    function updateScores() {
      if (redScoreEl) redScoreEl.textContent = scores.red;
      if (yellowScoreEl) yellowScoreEl.textContent = scores.yellow;
    }

    function updateModeDisplay() {
      if (vsCompBtn && twoPlayersBtn) {
        vsCompBtn.setAttribute('aria-pressed', isVsComputer ? 'true' : 'false');
        twoPlayersBtn.setAttribute('aria-pressed', !isVsComputer ? 'true' : 'false');
        if (isVsComputer) {
          vsCompBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          twoPlayersBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          if (redLabelEl) redLabelEl.textContent = 'You (Red)';
          if (yellowLabelEl) yellowLabelEl.textContent = 'CPU (Yellow)';
        } else {
          twoPlayersBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]';
          vsCompBtn.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          if (redLabelEl) redLabelEl.textContent = 'Player 1 (Red)';
          if (yellowLabelEl) yellowLabelEl.textContent = 'Player 2 (Yellow)';
        }
      }
    }

    function checkWin(state) {
      // Horizontal
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 4; c++) {
          const p = state[r][c];
          if (p && p === state[r][c+1] && p === state[r][c+2] && p === state[r][c+3]) {
            return { winner: p, slots: [[r, c], [r, c+1], [r, c+2], [r, c+3]] };
          }
        }
      }
      // Vertical
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 7; c++) {
          const p = state[r][c];
          if (p && p === state[r+1][c] && p === state[r+2][c] && p === state[r+3][c]) {
            return { winner: p, slots: [[r, c], [r+1, c], [r+2, c], [r+3, c]] };
          }
        }
      }
      // Diagonal Down-Right
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4; c++) {
          const p = state[r][c];
          if (p && p === state[r+1][c+1] && p === state[r+2][c+2] && p === state[r+3][c+3]) {
            return { winner: p, slots: [[r, c], [r+1, c+1], [r+2, c+2], [r+3, c+3]] };
          }
        }
      }
      // Diagonal Up-Right
      for (let r = 3; r < 6; r++) {
        for (let c = 0; c < 4; c++) {
          const p = state[r][c];
          if (p && p === state[r-1][c+1] && p === state[r-2][c+2] && p === state[r-3][c+3]) {
            return { winner: p, slots: [[r, c], [r-1, c+1], [r-2, c+2], [r-3, c+3]] };
          }
        }
      }
      // Draw check
      if (state.every(row => row.every(Boolean))) {
        return { winner: 'Draw', slots: [] };
      }
      return null;
    }

    function renderSlots(winningSlots = []) {
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 7; c++) {
          const idx = r * 7 + c;
          const slot = slotBtns[idx];
          if (!slot) continue;
          const val = board[r][c];
          const isWin = winningSlots.some(([wr, wc]) => wr === r && wc === c);

          slot.className = 'aspect-square w-9 sm:w-11 rounded-full border-2 transition-transform';
          if (val === 'R') {
            slot.style.backgroundColor = '#ef4444';
            slot.style.borderColor = '#dc2626';
            slot.setAttribute('aria-label', `Red disc row ${r + 1} column ${c + 1}`);
            if (isWin) slot.classList.add('ring-4', 'ring-white', 'shadow-lg', 'animate-pulse');
          } else if (val === 'Y') {
            slot.style.backgroundColor = '#f59e0b';
            slot.style.borderColor = '#d97706';
            slot.setAttribute('aria-label', `Yellow disc row ${r + 1} column ${c + 1}`);
            if (isWin) slot.classList.add('ring-4', 'ring-white', 'shadow-lg', 'animate-pulse');
          } else {
            slot.style.backgroundColor = '';
            slot.style.borderColor = '';
            slot.className = 'aspect-square w-9 sm:w-11 rounded-full border-2 transition-transform border-[var(--rule-navy)] bg-[var(--bg)]';
            slot.setAttribute('aria-label', 'Empty slot');
          }
        }
      }
    }

    function highlightColumn(col, isHover) {
      if (col < 0 || col >= 7) return;
      const btn = dropBtns[col];
      if (btn) {
        if (isHover) btn.classList.add('border-[var(--accent)]', 'bg-[var(--tint-amber)]');
        else btn.classList.remove('border-[var(--accent)]', 'bg-[var(--tint-amber)]');
      }
    }

    function getLowestRow(col) {
      for (let r = 5; r >= 0; r--) {
        if (!board[r][col]) return r;
      }
      return -1;
    }

    function dropDisc(col) {
      if (gameOver || col < 0 || col >= 7) return false;
      const row = getLowestRow(col);
      if (row === -1) return false;

      board[row][col] = turn;
      const res = checkWin(board);

      if (res) {
        gameOver = true;
        renderSlots(res.slots);
        if (res.winner === 'R') {
          scores.red++;
          if (statusEl) statusEl.textContent = isVsComputer ? 'You (Red) win!' : 'Player 1 (Red) wins!';
        } else if (res.winner === 'Y') {
          scores.yellow++;
          if (statusEl) statusEl.textContent = isVsComputer ? 'CPU (Yellow) wins!' : 'Player 2 (Yellow) wins!';
        } else {
          if (statusEl) statusEl.textContent = "It's a draw!";
        }
        updateScores();
        return true;
      }

      turn = turn === 'R' ? 'Y' : 'R';
      renderSlots();

      if (isVsComputer && turn === 'Y') {
        if (statusEl) statusEl.textContent = 'CPU is thinking...';
        setTimeout(cpuMove, 500);
      } else {
        if (statusEl) {
          statusEl.textContent = isVsComputer
            ? 'Your move (Red)'
            : `Player ${turn === 'R' ? '1 (Red)' : '2 (Yellow)'}'s turn`;
        }
      }
      return true;
    }

    // Heuristic AI for Connect Four
    function cpuMove() {
      if (gameOver) return;

      // 1. Can CPU win immediately?
      for (let c = 0; c < 7; c++) {
        const r = getLowestRow(c);
        if (r !== -1) {
          board[r][c] = 'Y';
          const win = checkWin(board);
          board[r][c] = null;
          if (win && win.winner === 'Y') {
            dropDisc(c);
            return;
          }
        }
      }

      // 2. Can player win immediately? Block them!
      for (let c = 0; c < 7; c++) {
        const r = getLowestRow(c);
        if (r !== -1) {
          board[r][c] = 'R';
          const win = checkWin(board);
          board[r][c] = null;
          if (win && win.winner === 'R') {
            dropDisc(c);
            return;
          }
        }
      }

      // 3. Prefer center column, then near-center, avoiding setting up opponent win
      const colOrder = [3, 2, 4, 1, 5, 0, 6];
      let bestCol = -1;

      for (const c of colOrder) {
        const r = getLowestRow(c);
        if (r !== -1) {
          // Check if dropping here lets Red win right above us
          if (r > 0) {
            board[r][c] = 'Y';
            board[r - 1][c] = 'R';
            const redWin = checkWin(board);
            board[r - 1][c] = null;
            board[r][c] = null;
            if (redWin && redWin.winner === 'R') {
              continue; // Avoid this move!
            }
          }
          bestCol = c;
          break;
        }
      }

      if (bestCol === -1) {
        for (const c of colOrder) {
          if (getLowestRow(c) !== -1) {
            bestCol = c;
            break;
          }
        }
      }

      if (bestCol !== -1) {
        dropDisc(bestCol);
      }
    }

    // Event listeners for drop buttons with column hover
    dropBtns.forEach((btn, colIdx) => {
      btn.onmouseenter = () => highlightColumn(colIdx, true);
      btn.onmouseleave = () => highlightColumn(colIdx, false);
      btn.onclick = (e) => {
        e.preventDefault();
        if (isVsComputer && turn === 'Y') return;
        dropDisc(colIdx);
      };
    });

    // Event listeners for slots with column hover
    slotBtns.forEach((slot, idx) => {
      const col = idx % 7;
      slot.onmouseenter = () => highlightColumn(col, true);
      slot.onmouseleave = () => highlightColumn(col, false);
      slot.onclick = (e) => {
        e.preventDefault();
        if (isVsComputer && turn === 'Y') return;
        dropDisc(col);
      };
    });

    if (vsCompBtn) {
      vsCompBtn.onclick = (e) => {
        e.preventDefault();
        isVsComputer = true;
        updateModeDisplay();
        resetGame();
      };
    }

    if (twoPlayersBtn) {
      twoPlayersBtn.onclick = (e) => {
        e.preventDefault();
        isVsComputer = false;
        updateModeDisplay();
        resetGame();
      };
    }

    function resetGame() {
      board = Array.from({ length: 6 }, () => Array(7).fill(null));
      turn = 'R';
      gameOver = false;
      renderSlots();
      if (statusEl) statusEl.textContent = isVsComputer ? 'Your move (Red)' : 'Player 1 (Red) to move';
    }

    if (resetBtn) {
      resetBtn.onclick = (e) => {
        e.preventDefault();
        resetGame();
      };
    }

    updateModeDisplay();
    updateScores();
    resetGame();
  }

  // ==========================================
  // 5. MEMORY MATCH ENGINE
  // ==========================================
  function initMemoryMatch() {
    const selectEl = document.querySelector('select');
    const headerSpans = Array.from(document.querySelectorAll('.tabular-nums'));
    const movesEl = headerSpans.find(s => s.textContent.includes('Moves') || s.parentElement.textContent.includes('Moves'));
    const timerEl = headerSpans.find(s => s.textContent.includes(':'));
    const shuffleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Shuffle') || b.textContent.includes('Restart') || b.textContent.includes('Reset'));
    const gridContainer = document.querySelector('.mx-auto.grid.gap-2\\.5, .mx-auto.grid[style*="grid-template-columns"]');
    if (!gridContainer) return;

    const EMOJIS = ['🍋', '🍒', '🥝', '🍇', '🎯', '🚀', '⚽', '🍓', '🥑', '🍉', '🍎', '🍍', '🦁', '🐯', '🐼', '🦊', '🐶', '🦄', '🌟', '🪐', '🎨', '🎸', '🏀', '🎲'];

    let cards = [];
    let flipped = [];
    let matchedPairs = 0;
    let totalPairs = 8;
    let moves = 0;
    let timer = 0;
    let timerId = null;
    let isLocked = false;
    let isStarted = false;

    function formatTime(s) {
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    function updateMoves(n) {
      moves = n;
      if (movesEl) movesEl.innerHTML = `Moves <strong>${moves}</strong>`;
    }

    function updateTimer(s) {
      if (timerEl) timerEl.textContent = formatTime(s);
    }

    function startTimer() {
      if (timerId) clearInterval(timerId);
      timer = 0;
      updateTimer(0);
      timerId = setInterval(() => {
        timer++;
        updateTimer(timer);
      }, 1000);
    }

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function setupGame() {
      const mode = (selectEl && selectEl.value) || '4x4';
      let cols = 4, rows = 4;
      if (mode === '4x5') { cols = 5; rows = 4; }
      else if (mode === '6x6') { cols = 6; rows = 6; }

      const count = cols * rows;
      totalPairs = count / 2;
      matchedPairs = 0;
      flipped = [];
      isLocked = false;
      isStarted = false;
      stopTimer();
      updateMoves(0);
      updateTimer(0);

      // Select and shuffle emojis
      const pool = [...EMOJIS].sort(() => Math.random() - 0.5).slice(0, totalPairs);
      cards = [...pool, ...pool].sort(() => Math.random() - 0.5);

      gridContainer.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
      gridContainer.style.maxWidth = cols === 6 ? '520px' : (cols === 5 ? '480px' : '420px');
      gridContainer.innerHTML = '';

      cards.forEach((emoji, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Hidden card');
        btn.className = 'grid aspect-square place-items-center rounded-xl border-2 text-2xl transition-all duration-200 sm:text-3xl border-[var(--rule-navy)] bg-[var(--tile-navy)] hover:border-[var(--accent)]';
        btn.dataset.idx = idx;

        const span = document.createElement('span');
        span.className = 'opacity-0 select-none transition-opacity duration-200';
        span.textContent = emoji;
        btn.appendChild(span);

        btn.onclick = (e) => {
          e.preventDefault();
          onCardClick(btn, idx, emoji);
        };

        gridContainer.appendChild(btn);
      });
    }

    function onCardClick(btn, idx, emoji) {
      if (isLocked || btn.dataset.matched === 'true' || flipped.some(f => f.btn === btn)) return;

      if (!isStarted) {
        isStarted = true;
        startTimer();
      }

      // Flip card face up
      btn.querySelector('span').className = 'opacity-100 select-none transition-opacity duration-200 scale-100';
      btn.className = 'grid aspect-square place-items-center rounded-xl border-2 text-2xl transition-all duration-200 sm:text-3xl border-[var(--accent)] bg-[var(--card)] shadow-md';
      flipped.push({ btn, idx, emoji });

      if (flipped.length === 2) {
        updateMoves(moves + 1);
        const [card1, card2] = flipped;

        if (card1.emoji === card2.emoji) {
          // Match!
          matchedPairs++;
          card1.btn.dataset.matched = 'true';
          card2.btn.dataset.matched = 'true';
          card1.btn.className = 'grid aspect-square place-items-center rounded-xl border-2 text-2xl sm:text-3xl border-emerald-500 bg-emerald-500/15 text-emerald-400';
          card2.btn.className = 'grid aspect-square place-items-center rounded-xl border-2 text-2xl sm:text-3xl border-emerald-500 bg-emerald-500/15 text-emerald-400';
          flipped = [];

          if (matchedPairs === totalPairs) {
            stopTimer();
            setTimeout(() => {
              alert(`Congratulations! You matched all pairs in ${moves} moves and ${formatTime(timer)}!`);
            }, 300);
          }
        } else {
          // Mismatch
          isLocked = true;
          setTimeout(() => {
            card1.btn.querySelector('span').className = 'opacity-0 select-none transition-opacity duration-200';
            card2.btn.querySelector('span').className = 'opacity-0 select-none transition-opacity duration-200';
            card1.btn.className = 'grid aspect-square place-items-center rounded-xl border-2 text-2xl sm:text-3xl border-[var(--rule-navy)] bg-[var(--tile-navy)] hover:border-[var(--accent)]';
            card2.btn.className = 'grid aspect-square place-items-center rounded-xl border-2 text-2xl sm:text-3xl border-[var(--rule-navy)] bg-[var(--tile-navy)] hover:border-[var(--accent)]';
            flipped = [];
            isLocked = false;
          }, 700);
        }
      }
    }

    if (selectEl) {
      selectEl.addEventListener('change', () => setupGame());
    }
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', (e) => {
        e.preventDefault();
        setupGame();
      });
    }

    setupGame();
  }

  // ==========================================
  // 6. SUDOKU ENGINE
  // ==========================================
  function initSudoku() {
    const selectEl = document.querySelector('select');
    const timerEl = document.querySelector('.tabular-nums');
    const newGameBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New game') || b.textContent.includes('New Game'));
    const actionButtons = Array.from(document.querySelectorAll('button'));
    const notesBtn = actionButtons.find(b => b.textContent.includes('Notes'));
    const eraseBtn = actionButtons.find(b => b.textContent.includes('Erase'));
    const checkBtn = actionButtons.find(b => b.textContent.includes('Check'));
    const hintBtn = actionButtons.find(b => b.textContent.includes('Hint'));
    const revealBtn = actionButtons.find(b => b.textContent.includes('Reveal'));
    const numBtns = actionButtons.filter(b => /^[1-9]$/.test(b.textContent.trim()));

    const cellBtns = Array.from(document.querySelectorAll('button[aria-label^="Row "]'));
    if (cellBtns.length !== 81) return;

    let solution = [];
    let initialBoard = [];
    let currentBoard = [];
    let selectedCell = null; // { r, c }
    let isNotesMode = false;
    let timer = 0;
    let timerId = null;

    // Classic valid puzzle generator / solver
    function solveSudoku(b) {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (b[r][c] === 0) {
            const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
            for (const n of nums) {
              if (isValid(b, r, c, n)) {
                b[r][c] = n;
                if (solveSudoku(b)) return true;
                b[r][c] = 0;
              }
            }
            return false;
          }
        }
      }
      return true;
    }

    function isValid(b, r, c, n) {
      for (let i = 0; i < 9; i++) {
        if (b[r][i] === n || b[i][c] === n) return false;
      }
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          if (b[br + dr][bc + dc] === n) return false;
        }
      }
      return true;
    }

    function generatePuzzle() {
      // Create empty 9x9 board
      const b = Array.from({ length: 9 }, () => Array(9).fill(0));
      // Randomize diagonal 3x3 blocks
      for (let i = 0; i < 9; i += 3) {
        const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5);
        let idx = 0;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            b[i + r][i + c] = nums[idx++];
          }
        }
      }
      solveSudoku(b);
      solution = b.map(row => [...row]);

      // Remove cells according to difficulty
      const level = (selectEl && selectEl.value) || 'easy';
      let removeCount = 42;
      if (level === 'medium') removeCount = 49;
      else if (level === 'hard') removeCount = 54;
      else if (level === 'expert') removeCount = 58;

      initialBoard = b.map(row => [...row]);
      let removed = 0;
      while (removed < removeCount) {
        const r = Math.floor(Math.random() * 9);
        const c = Math.floor(Math.random() * 9);
        if (initialBoard[r][c] !== 0) {
          initialBoard[r][c] = 0;
          removed++;
        }
      }
      currentBoard = initialBoard.map(row => [...row]);
    }

    function formatTime(s) {
      const mins = Math.floor(s / 60);
      const secs = s % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    function startTimer() {
      if (timerId) clearInterval(timerId);
      timer = 0;
      if (timerEl) timerEl.textContent = '0:00';
      timerId = setInterval(() => {
        timer++;
        if (timerEl) timerEl.textContent = formatTime(timer);
      }, 1000);
    }

    function render() {
      const selectedVal = selectedCell ? currentBoard[selectedCell.r][selectedCell.c] : null;

      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          const idx = r * 9 + c;
          const btn = cellBtns[idx];
          if (!btn) continue;

          const isClue = initialBoard[r][c] !== 0;
          const val = currentBoard[r][c];
          btn.textContent = val > 0 ? val : '';

          const isSelected = selectedCell && selectedCell.r === r && selectedCell.c === c;
          const isRelated = selectedCell && (selectedCell.r === r || selectedCell.c === c || (Math.floor(r/3) === Math.floor(selectedCell.r/3) && Math.floor(c/3) === Math.floor(selectedCell.c/3)));
          const isMatchingNum = selectedVal && val > 0 && val === selectedVal;

          let baseClass = 'relative grid h-9 w-9 sm:h-11 sm:w-11 place-items-center text-lg sm:text-xl font-bold tabular-nums transition-colors ';

          if (isSelected) {
            baseClass += 'ring-2 ring-[var(--accent)] z-10 bg-[var(--tint-amber)] text-[var(--accent-ink,#000)]';
          } else if (isMatchingNum) {
            baseClass += 'bg-[var(--tint-teal,#14b8a6)]/25 text-[var(--ink)] font-extrabold';
          } else if (isRelated) {
            baseClass += 'bg-[var(--tint-amber)]/10 text-[var(--ink)]';
          } else {
            baseClass += isClue ? 'bg-[var(--bg)] text-[var(--ink)]' : 'bg-[var(--bg)] text-[var(--accent-deep,#f59e0b)]';
          }

          btn.className = baseClass;
        }
      }

      // Enable/disable erase button
      if (eraseBtn) {
        if (selectedCell && initialBoard[selectedCell.r][selectedCell.c] === 0 && currentBoard[selectedCell.r][selectedCell.c] !== 0) {
          eraseBtn.removeAttribute('disabled');
        } else {
          eraseBtn.setAttribute('disabled', '');
        }
      }
    }

    function selectCell(r, c) {
      selectedCell = { r, c };
      numBtns.forEach(b => b.removeAttribute('disabled'));
      render();
    }

    function inputNumber(num) {
      if (!selectedCell) return;
      const { r, c } = selectedCell;
      if (initialBoard[r][c] !== 0) return; // cannot edit clues

      currentBoard[r][c] = num;
      render();

      // Check win
      if (checkWinCondition()) {
        if (timerId) clearInterval(timerId);
        setTimeout(() => alert('Congratulations! You solved the Sudoku puzzle!'), 150);
      }
    }

    function eraseCell() {
      if (!selectedCell) return;
      const { r, c } = selectedCell;
      if (initialBoard[r][c] !== 0) return;
      currentBoard[r][c] = 0;
      render();
    }

    function checkWinCondition() {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (currentBoard[r][c] !== solution[r][c]) return false;
        }
      }
      return true;
    }

    function checkConflicts() {
      let errors = 0;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          const val = currentBoard[r][c];
          if (val > 0 && initialBoard[r][c] === 0) {
            if (val !== solution[r][c]) {
              errors++;
              const idx = r * 9 + c;
              cellBtns[idx].classList.add('bg-rose-500/25', 'text-rose-500', 'border-rose-500');
            }
          }
        }
      }
      if (errors === 0) {
        alert('All entered numbers so far are correct!');
      }
    }

    function giveHint() {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (currentBoard[r][c] !== solution[r][c]) {
            currentBoard[r][c] = solution[r][c];
            selectedCell = { r, c };
            render();
            return;
          }
        }
      }
    }

    function revealAll() {
      currentBoard = solution.map(row => [...row]);
      render();
      if (timerId) clearInterval(timerId);
    }

    // Attach click handlers to cells
    cellBtns.forEach((btn, idx) => {
      const r = Math.floor(idx / 9);
      const c = idx % 9;
      btn.onclick = (e) => {
        e.preventDefault();
        selectCell(r, c);
      };
    });

    numBtns.forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        const n = parseInt(btn.textContent.trim(), 10);
        if (n >= 1 && n <= 9) inputNumber(n);
      };
    });

    if (eraseBtn) eraseBtn.onclick = (e) => { e.preventDefault(); eraseCell(); };
    if (checkBtn) checkBtn.onclick = (e) => { e.preventDefault(); checkConflicts(); };
    if (hintBtn) hintBtn.onclick = (e) => { e.preventDefault(); giveHint(); };
    if (revealBtn) revealBtn.onclick = (e) => { e.preventDefault(); revealAll(); };

    if (notesBtn) {
      notesBtn.onclick = (e) => {
        e.preventDefault();
        isNotesMode = !isNotesMode;
        notesBtn.innerHTML = isNotesMode ? 'Notes <strong>on</strong>' : 'Notes <strong>off</strong>';
      };
    }

    if (newGameBtn) {
      newGameBtn.onclick = (e) => {
        e.preventDefault();
        generatePuzzle();
        startTimer();
        selectedCell = null;
        render();
      };
    }

    if (selectEl) {
      selectEl.addEventListener('change', () => {
        generatePuzzle();
        startTimer();
        selectedCell = null;
        render();
      });
    }

    // Keyboard support
    window.addEventListener('keydown', (e) => {
      if (!selectedCell) return;
      if (/^[1-9]$/.test(e.key)) {
        e.preventDefault();
        inputNumber(parseInt(e.key, 10));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        eraseCell();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectCell(Math.max(0, selectedCell.r - 1), selectedCell.c);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectCell(Math.min(8, selectedCell.r + 1), selectedCell.c);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectCell(selectedCell.r, Math.max(0, selectedCell.c - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectCell(selectedCell.r, Math.min(8, selectedCell.c + 1));
      }
    });

    generatePuzzle();
    startTimer();
    render();
  }

  // ==========================================
  // 7. HANGMAN ENGINE
  // ==========================================
  function initHangman() {
    const selectEl = document.querySelector('select');
    const headerNums = Array.from(document.querySelectorAll('.font-bold.tabular-nums'));
    const streakEl = headerNums[0];
    const bestEl = headerNums[1];
    const newWordBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New word') || b.textContent.includes('New Word'));
    const gallowsSvg = document.querySelector('svg[aria-label*="wrong guesses"]');
    const guessesTextEl = document.querySelector('p.text-center.text-sm.text-\\[var\\(--muted\\)\\]');
    const categoryLabelEl = document.querySelector('p.text-xs.font-semibold.uppercase.tracking-wider');
    const wordSlotsContainer = document.querySelector('.flex.flex-wrap.justify-center.gap-2, .gap-2.sm\\:justify-start');
    const letterBtns = Array.from(document.querySelectorAll('button[aria-label]')).filter(b => /^[A-Z]$/.test(b.getAttribute('aria-label') || ''));

    const WORDS = {
      animals: ['ELEPHANT', 'GIRAFFE', 'KANGAROO', 'DOLPHIN', 'PENGUIN', 'CHEETAH', 'OCTOPUS', 'SQUIRREL', 'FLAMINGO', 'CHAMELEON', 'HEDGEHOG', 'LEOPARD', 'KOALA', 'PLATYPUS', 'ZEBRA'],
      food: ['PIZZA', 'PANCAKE', 'SPAGHETTI', 'BURGER', 'CHOCOLATE', 'SUSHI', 'SANDWICH', 'CROISSANT', 'BURRITO', 'AVOCADO', 'LASAGNA', 'WAFFLE', 'CHEESECAKE', 'SMOOTHIE', 'POPCORN'],
      places: ['PARIS', 'TOKYO', 'LONDON', 'SYDNEY', 'VENICE', 'CAIRO', 'ROME', 'BARCELONA', 'AMSTERDAM', 'SINGAPORE', 'DUBAI', 'ISTANBUL', 'TORONTO', 'HAVANA', 'REYKJAVIK'],
      things: ['LAPTOP', 'HEADPHONES', 'BACKPACK', 'UMBRELLA', 'WATCH', 'NOTEBOOK', 'GUITAR', 'COMPASS', 'TELESCOPE', 'CAMERA', 'FLASHLIGHT', 'WALLET', 'BICYCLE', 'KEYBOARD', 'SUNGLASSES'],
      nature: ['MOUNTAIN', 'WATERFALL', 'VOLCANO', 'GLACIER', 'RAINBOW', 'DESERT', 'CANYON', 'ISLAND', 'FOREST', 'HORIZON', 'TROPICAL', 'SUNRISE', 'TUNDRA', 'OCEAN', 'BLOSSOM']
    };

    let word = 'PARIS';
    let guessed = new Set();
    let wrongGuesses = 0;
    let streak = 0;
    let best = parseInt(localStorage.getItem('hivly_hangman_best') || '0', 10);
    let isGameOver = false;

    if (bestEl) bestEl.textContent = best;

    // Gallows SVG body parts: head, body, left arm, right arm, left leg, right leg
    const bodyParts = gallowsSvg ? Array.from(gallowsSvg.querySelectorAll('g:last-child > *')) : [];

    function updateStreakDisplay() {
      if (streakEl) streakEl.textContent = streak;
      if (streak > best) {
        best = streak;
        localStorage.setItem('hivly_hangman_best', best);
        if (bestEl) bestEl.textContent = best;
      }
    }

    function newRound() {
      const cat = (selectEl && selectEl.value) || 'all';
      let pool = [];
      if (cat === 'all') {
        Object.values(WORDS).forEach(arr => pool.push(...arr));
      } else {
        pool = WORDS[cat] || WORDS.places;
      }
      word = pool[Math.floor(Math.random() * pool.length)].toUpperCase();
      guessed.clear();
      wrongGuesses = 0;
      isGameOver = false;

      if (categoryLabelEl) {
        const opt = selectEl && selectEl.options && selectEl.options[selectEl.selectedIndex];
        const catName = opt ? opt.text : 'Word';
        categoryLabelEl.textContent = catName.toUpperCase();
      }

      // Reset gallows SVG
      bodyParts.forEach(part => part.setAttribute('opacity', '0'));
      if (gallowsSvg) gallowsSvg.setAttribute('aria-label', '0 of 6 wrong guesses');
      if (guessesTextEl) guessesTextEl.textContent = '6 guesses left';

      // Reset letter buttons
      letterBtns.forEach(btn => {
        btn.removeAttribute('disabled');
        btn.className = 'grid h-11 w-8 place-items-center rounded-md border text-sm font-bold uppercase transition-colors disabled:opacity-100 sm:w-9 border-[var(--rule)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--tint-amber)]';
      });

      renderSlots();
    }

    function renderSlots() {
      if (!wordSlotsContainer) return;
      wordSlotsContainer.innerHTML = '';
      for (const char of word) {
        const span = document.createElement('span');
        span.className = 'grid h-11 w-9 place-items-center border-b-4 text-2xl font-extrabold uppercase border-[var(--rule)] text-[var(--ink)]';
        if (guessed.has(char)) {
          span.textContent = char;
        } else if (isGameOver && wrongGuesses >= 6) {
          span.textContent = char;
          span.className = 'grid h-11 w-9 place-items-center border-b-4 text-2xl font-extrabold uppercase border-rose-500 text-rose-500';
        } else {
          span.textContent = '';
        }
        wordSlotsContainer.appendChild(span);
      }
    }

    function guessLetter(char) {
      if (isGameOver || guessed.has(char)) return;
      guessed.add(char);

      const btn = letterBtns.find(b => b.getAttribute('aria-label') === char);

      if (word.includes(char)) {
        if (btn) {
          btn.setAttribute('disabled', '');
          btn.className = 'grid h-11 w-8 sm:w-9 place-items-center rounded-md border text-sm font-bold uppercase bg-[var(--accent)] text-[var(--accent-ink)] opacity-75 cursor-not-allowed';
        }
        renderSlots();

        // Check win
        const allRevealed = [...word].every(c => guessed.has(c));
        if (allRevealed) {
          isGameOver = true;
          streak++;
          updateStreakDisplay();
          if (guessesTextEl) guessesTextEl.textContent = 'You won! 🎉';
        }
      } else {
        wrongGuesses++;
        if (btn) {
          btn.setAttribute('disabled', '');
          btn.className = 'grid h-11 w-8 sm:w-9 place-items-center rounded-md border text-sm font-bold uppercase opacity-35 line-through bg-transparent cursor-not-allowed';
        }

        // Show next gallows part
        if (wrongGuesses <= bodyParts.length) {
          bodyParts[wrongGuesses - 1].setAttribute('opacity', '1');
        }
        if (gallowsSvg) gallowsSvg.setAttribute('aria-label', `${wrongGuesses} of 6 wrong guesses`);
        if (guessesTextEl) guessesTextEl.textContent = `${6 - wrongGuesses} guesses left`;

        if (wrongGuesses >= 6) {
          isGameOver = true;
          streak = 0;
          updateStreakDisplay();
          renderSlots();
          if (guessesTextEl) guessesTextEl.textContent = `Game Over! The word was ${word}`;
        }
      }
    }

    letterBtns.forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        const char = btn.getAttribute('aria-label');
        if (char) guessLetter(char);
      };
    });

    window.addEventListener('keydown', (e) => {
      const char = e.key.toUpperCase();
      if (/^[A-Z]$/.test(char) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        guessLetter(char);
      }
    });

    if (newWordBtn) {
      newWordBtn.onclick = (e) => {
        e.preventDefault();
        newRound();
      };
    }
    if (selectEl) {
      selectEl.addEventListener('change', () => newRound());
    }

    updateStreakDisplay();
    newRound();
  }

  // ==========================================
  // 8. 2048 GAME ENGINE
  // ==========================================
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

    const TILE_HEX_MAP = {
      0: { bg: '', color: '' },
      2: { bg: '#efe9dc', color: '#1e293b' },
      4: { bg: '#ece2c8', color: '#1e293b' },
      8: { bg: '#f4b17a', color: '#ffffff' },
      16: { bg: '#f69664', color: '#ffffff' },
      32: { bg: '#f67c5f', color: '#ffffff' },
      64: { bg: '#f65e3b', color: '#ffffff' },
      128: { bg: '#edcf72', color: '#ffffff' },
      256: { bg: '#edcc61', color: '#ffffff' },
      512: { bg: '#edc850', color: '#ffffff' },
      1024: { bg: '#edc53f', color: '#ffffff' },
      2048: { bg: '#edc22e', color: '#ffffff' }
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
          const s = TILE_HEX_MAP[val] || (val > 0 ? { bg: '#3c3a32', color: '#ffffff' } : { bg: '', color: '' });
          cell.className = 'grid aspect-square place-items-center rounded-lg font-extrabold tabular-nums transition-colors text-2xl sm:text-3xl ' + (val > 0 ? 'shadow-sm' : 'bg-[var(--card)]');
          cell.style.backgroundColor = s.bg;
          cell.style.color = s.color;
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
      const newBoard = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          newBoard[c][3 - r] = board[r][c];
        }
      }
      board = newBoard;
    }

    function moveUp() {
      rotate(); rotate(); rotate();
      const changed = moveLeft();
      rotate();
      return changed;
    }

    function moveDown() {
      rotate();
      const changed = moveLeft();
      rotate(); rotate(); rotate();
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

    window.addEventListener('keydown', handleKey);

    const resetBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('New game') || b.textContent.includes('New Game') || b.textContent.includes('Restart'));
    if (resetBtn) {
      resetBtn.onclick = () => {
        board = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
        score = 0;
        if (scoreValEl) scoreValEl.textContent = 0;
        addRandomTile();
        addRandomTile();
        render();
      };
    }

    addRandomTile();
    addRandomTile();
    render();
  }

  // ==========================================
  // 9. WORD GUESS ENGINE
  // ==========================================
    // ==========================================
  // 9. WORDLE & WORD GUESS ENGINE
  // ==========================================
  function initWordGuess() {
    const rows = Array.from(document.querySelectorAll('.grid.grid-cols-5'));
    if (!rows.length) return;

    const WORDS = [
    'ABACK',
    'ABBEY',
    'ABIDE',
    'ABODE',
    'ABOUT',
    'ABOVE',
    'ABUSE',
    'ABYSS',
    'ACORN',
    'ACRID',
    'ACTOR',
    'ACUTE',
    'ADAGE',
    'ADAPT',
    'ADEPT',
    'ADMIT',
    'ADOPT',
    'ADORN',
    'ADULT',
    'AFFIX',
    'AFIRE',
    'AFOOT',
    'AFTER',
    'AGAIN',
    'AGATE',
    'AGENT',
    'AGILE',
    'AGING',
    'AGLOW',
    'AGONY',
    'AGREE',
    'AHEAD',
    'AISLE',
    'ALARM',
    'ALBUM',
    'ALERT',
    'ALIKE',
    'ALIVE',
    'ALLEY',
    'ALLOW',
    'ALLOY',
    'ALOFT',
    'ALONE',
    'ALONG',
    'ALOOF',
    'ALOUD',
    'ALPHA',
    'ALTAR',
    'ALTER',
    'AMASS',
    'AMAZE',
    'AMBER',
    'AMBLE',
    'AMEND',
    'AMISS',
    'AMITY',
    'AMONG',
    'AMPLE',
    'AMPLY',
    'AMUSE',
    'ANGEL',
    'ANGER',
    'ANGLE',
    'ANGRY',
    'ANIME',
    'ANKLE',
    'ANNEX',
    'ANNOY',
    'ANNUL',
    'ANTIC',
    'ANVIL',
    'AORTA',
    'APART',
    'APPLE',
    'APPLY',
    'APRON',
    'APTLY',
    'ARBOR',
    'ARDOR',
    'ARENA',
    'ARGOT',
    'ARGUE',
    'ARISE',
    'ARMOR',
    'AROMA',
    'AROSE',
    'ARRAY',
    'ARROW',
    'ARSON',
    'ASCOT',
    'ASHEN',
    'ASIDE',
    'ASKEW',
    'ASSET',
    'ATLAS',
    'ATOLL',
    'ATONE',
    'ATTIC',
    'AUDIO',
    'AUDIT',
    'AUGUR',
    'AUNTY',
    'AVAIL',
    'AVERT',
    'AVOID',
    'AWAIT',
    'AWAKE',
    'AWARD',
    'AWARE',
    'AWASH',
    'AWFUL',
    'AXIAL',
    'AXIOM',
    'AXION',
    'AZURE',
    'BACON',
    'BADGE',
    'BADLY',
    'BAGEL',
    'BAKER',
    'BALMY',
    'BANJO',
    'BARGE',
    'BARON',
    'BASAL',
    'BASES',
    'BASIC',
    'BASIS',
    'BATHE',
    'BATON',
    'BAYOU',
    'BEACH',
    'BEADY',
    'BEAST',
    'BEECH',
    'BEEFY',
    'BEFIT',
    'BEGAN',
    'BEGAT',
    'BEGET',
    'BEGIN',
    'BEGUN',
    'BEIGE',
    'BEING',
    'BELIE',
    'BELLY',
    'BELOW',
    'BENCH',
    'BERET',
    'BERRY',
    'BERTH',
    'BESET',
    'BETEL',
    'BEVEL',
    'BEZEL',
    'BIBLE',
    'BICEP',
    'BIDDY',
    'BIGOT',
    'BILGE',
    'BILLY',
    'BINGE',
    'BINGO',
    'BIOME',
    'BIRCH',
    'BIRTH',
    'BISON',
    'BITTY',
    'BLACK',
    'BLAME',
    'BLAND',
    'BLANK',
    'BLARE',
    'BLAST',
    'BLAZE',
    'BLEAK',
    'BLEAT',
    'BLEED',
    'BLEEP',
    'BLEND',
    'BLESS',
    'BLIMP',
    'BLIND',
    'BLISS',
    'BLITZ',
    'BLOAT',
    'BLOCK',
    'BLOKE',
    'BLOND',
    'BLOOD',
    'BLOOM',
    'BLOWN',
    'BLUFF',
    'BLUNT',
    'BLURB',
    'BLURT',
    'BLUSH',
    'BOARD',
    'BOAST',
    'BOBBY',
    'BODED',
    'BOGEY',
    'BOGGY',
    'BOGUS',
    'BOILS',
    'BOLUS',
    'BONEY',
    'BONGO',
    'BONUS',
    'BOOBY',
    'BOOST',
    'BOOTH',
    'BOOTY',
    'BOOZE',
    'BOOZY',
    'BORAX',
    'BORED',
    'BOSOM',
    'BOSSY',
    'BOTCH',
    'BOUGH',
    'BOUND',
    'BOWEL',
    'BOXER',
    'BRACE',
    'BRAID',
    'BRAIN',
    'BRAND',
    'BRAVO',
    'BRAWL',
    'BRAWN',
    'BREAD',
    'BREAK',
    'BREED',
    'BRIEF',
    'BRING',
    'BROAD',
    'BROKE',
    'BROWN',
    'BUILD',
    'BUILT',
    'BUYER',
    'CABLE',
    'CARRY',
    'CATCH',
    'CAUSE',
    'CHAIN',
    'CHAIR',
    'CHART',
    'CHASE',
    'CHEAP',
    'CHECK',
    'CHEST',
    'CHIEF',
    'CHILD',
    'CHINA',
    'CHOSE',
    'CIVIL',
    'CLAIM',
    'CLASS',
    'CLEAN',
    'CLEAR',
    'CLICK',
    'CLOCK',
    'CLOSE',
    'COACH',
    'COAST',
    'COULD',
    'COUNT',
    'COURT',
    'COVER',
    'CRAFT',
    'CRANE',
    'CRASH',
    'CRAZY',
    'CREAM',
    'CRIME',
    'CROSS',
    'CROWD',
    'CROWN',
    'CURVE',
    'CYCLE',
    'DAILY',
    'DANCE',
    'DATED',
    'DEALT',
    'DEATH',
    'DEBUT',
    'DELAY',
    'DEPTH',
    'DOING',
    'DOUBT',
    'DOZEN',
    'DRAFT',
    'DRAMA',
    'DRAWN',
    'DREAM',
    'DRESS',
    'DRILL',
    'DRINK',
    'DRIVE',
    'DROVE',
    'DYING',
    'EAGER',
    'EARLY',
    'EARTH',
    'EIGHT',
    'ELITE',
    'EMPTY',
    'ENEMY',
    'ENJOY',
    'ENTER',
    'ENTRY',
    'EQUAL',
    'ERROR',
    'EVENT',
    'EVERY',
    'EXACT',
    'EXIST',
    'EXTRA',
    'FAITH',
    'FALSE',
    'FAULT',
    'FIBER',
    'FIELD',
    'FIFTH',
    'FIFTY',
    'FIGHT',
    'FINAL',
    'FIRST',
    'FIXED',
    'FLASH',
    'FLEET',
    'FLOOR',
    'FLUID',
    'FOCUS',
    'FORCE',
    'FORTH',
    'FORTY',
    'FORUM',
    'FOUND',
    'FRAME',
    'FRANK',
    'FRAUD',
    'FRESH',
    'FRONT',
    'FRUIT',
    'FULLY',
    'FUNNY',
    'GIANT',
    'GIVEN',
    'GLASS',
    'GLOBE',
    'GOING',
    'GRACE',
    'GRADE',
    'GRAND',
    'GRANT',
    'GRASS',
    'GREAT',
    'GREEN',
    'GROSS',
    'GROUP',
    'GROWN',
    'GUARD',
    'GUESS',
    'GUEST',
    'GUIDE',
    'HAPPY',
    'HEART',
    'HEAVY',
    'HENCE',
    'HORSE',
    'HOTEL',
    'HOUSE',
    'HUMAN',
    'IDEAL',
    'IMAGE',
    'INDEX',
    'INNER',
    'INPUT',
    'ISSUE',
    'JAPAN',
    'JOINT',
    'JUDGE',
    'KNOWN',
    'LABEL',
    'LARGE',
    'LASER',
    'LATER',
    'LAUGH',
    'LAYER',
    'LEARN',
    'LEASE',
    'LEAST',
    'LEAVE',
    'LEGAL',
    'LEVEL',
    'LIGHT',
    'LIMIT',
    'LINKS',
    'LIVES',
    'LOCAL',
    'LOGIC',
    'LOOSE',
    'LOWER',
    'LUCKY',
    'LUNCH',
    'LYING',
    'MAGIC',
    'MAJOR',
    'MAKER',
    'MARCH',
    'MATCH',
    'MAYBE',
    'MAYOR',
    'MEANT',
    'MEDIA',
    'METAL',
    'MIGHT',
    'MINOR',
    'MINUS',
    'MIXED',
    'MODEL',
    'MONEY',
    'MONTH',
    'MORAL',
    'MOTOR',
    'MOUNT',
    'MOUSE',
    'MOUTH',
    'MOVIE',
    'MUSIC',
    'NEEDS',
    'NEVER',
    'NEWLY',
    'NIGHT',
    'NOISE',
    'NORTH',
    'NOTED',
    'NOVEL',
    'NURSE',
    'OCCUR',
    'OCEAN',
    'OFFER',
    'OFTEN',
    'ORDER',
    'OTHER',
    'OUGHT',
    'PAINT',
    'PANEL',
    'PAPER',
    'PARTY',
    'PEACE',
    'PHASE',
    'PHONE',
    'PHOTO',
    'PIECE',
    'PILOT',
    'PITCH',
    'PLACE',
    'PLAIN',
    'PLANE',
    'PLANT',
    'PLATE',
    'POINT',
    'POUND',
    'POWER',
    'PRESS',
    'PRICE',
    'PRIDE',
    'PRIME',
    'PRINT',
    'PRIOR',
    'PRIZE',
    'PROOF',
    'PROUD',
    'PROVE',
    'QUEEN',
    'QUICK',
    'QUIET',
    'QUITE',
    'RADIO',
    'RAISE',
    'RANGE',
    'RAPID',
    'RATIO',
    'REACH',
    'READY',
    'REFER',
    'RIGHT',
    'RIVAL',
    'RIVER',
    'ROBIN',
    'ROGER',
    'ROMAN',
    'ROUGH',
    'ROUND',
    'ROUTE',
    'ROYAL',
    'RURAL',
    'SCALE',
    'SCENE',
    'SCOPE',
    'SCORE',
    'SENSE',
    'SERVE',
    'SEVEN',
    'SHALL',
    'SHAPE',
    'SHARE',
    'SHARP',
    'SHEET',
    'SHELF',
    'SHELL',
    'SHIFT',
    'SHIRT',
    'SHOCK',
    'SHOOT',
    'SHORT',
    'SHOWN',
    'SIGHT',
    'SINCE',
    'SIXTH',
    'SIXTY',
    'SIZED',
    'SKILL',
    'SLEEP',
    'SLIDE',
    'SMALL',
    'SMART',
    'SMILE',
    'SMITH',
    'SMOKE',
    'SOLID',
    'SOLVE',
    'SORRY',
    'SOUND',
    'SOUTH',
    'SPACE',
    'SPARE',
    'SPEAK',
    'SPEED',
    'SPEND',
    'SPENT',
    'SPLIT',
    'SPOKE',
    'SPORT',
    'STAFF',
    'STAGE',
    'STAKE',
    'STAND',
    'START',
    'STATE',
    'STEAM',
    'STEEL',
    'STICK',
    'STILL',
    'STOCK',
    'STONE',
    'STOOD',
    'STORE',
    'STORM',
    'STORY',
    'STRIP',
    'STUCK',
    'STUDY',
    'STUFF',
    'STYLE',
    'SUGAR',
    'SUITE',
    'SUPER',
    'SWEET',
    'TABLE',
    'TAKEN',
    'TASTE',
    'TAXES',
    'TEACH',
    'TEETH',
    'THANK',
    'THEFT',
    'THEIR',
    'THEME',
    'THERE',
    'THESE',
    'THICK',
    'THING',
    'THINK',
    'THIRD',
    'THOSE',
    'THREE',
    'THREW',
    'THROW',
    'TIGHT',
    'TIMES',
    'TIRED',
    'TITLE',
    'TODAY',
    'TOPIC',
    'TOTAL',
    'TOUCH',
    'TOUGH',
    'TOWER',
    'TRACK',
    'TRADE',
    'TRAIN',
    'TREAT',
    'TREND',
    'TRIAL',
    'TRIED',
    'TRIES',
    'TRUCK',
    'TRULY',
    'TRUST',
    'TRUTH',
    'TWICE',
    'UNDER',
    'UNDUE',
    'UNION',
    'UNITY',
    'UNTIL',
    'UPPER',
    'UPSET',
    'URBAN',
    'USAGE',
    'USUAL',
    'VALID',
    'VALUE',
    'VIDEO',
    'VIRUS',
    'VISIT',
    'VITAL',
    'VOICE',
    'WASTE',
    'WATCH',
    'WATER',
    'WHEEL',
    'WHERE',
    'WHICH',
    'WHILE',
    'WHITE',
    'WHOLE',
    'WHOSE',
    'WOMAN',
    'WOMEN',
    'WORLD',
    'WORRY',
    'WORSE',
    'WORST',
    'WORTH',
    'WOULD',
    'WOUND',
    'WRITE',
    'WRONG',
    'WROTE',
    'YIELD',
    'YOUNG',
    'YOUTH',
    'ZEBRA'
    ];

    const isWordlePage = window.location.pathname.includes('wordle');
    let isDaily = isWordlePage;

    const STATS_KEY = 'hivly_wordle_stats';
    function getStats() {
      try {
        const raw = localStorage.getItem(STATS_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) {}
      return { played: 0, wins: 0, currentStreak: 0, maxStreak: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 } };
    }

    function saveStats(won, tries) {
      const s = getStats();
      s.played++;
      if (won) {
        s.wins++;
        s.currentStreak++;
        if (s.currentStreak > s.maxStreak) s.maxStreak = s.currentStreak;
        s.distribution[tries] = (s.distribution[tries] || 0) + 1;
      } else {
        s.currentStreak = 0;
      }
      try { localStorage.setItem(STATS_KEY, JSON.stringify(s)); } catch (e) {}
      updateHeaderBest();
    }

    function getDailySeedWord() {
      const d = new Date();
      const dateStr = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      let hash = 5381;
      for (let i = 0; i < dateStr.length; i++) {
        hash = ((hash << 5) + hash) + dateStr.charCodeAt(i);
        hash |= 0;
      }
      const idx = Math.abs(hash) % WORDS.length;
      return { word: WORDS[idx], dateStr: dateStr };
    }

    let secret = '';
    let currentRow = 0;
    let selectedCol = 0;
    let currentGuess = ['', '', '', '', ''];
    let isGameOver = false;
    let guessHistory = [];

    function updateHeaderBest() {
      const bestEl = document.querySelector('.tabular-nums, #wordle-stat-best');
      const stats = getStats();
      if (bestEl) {
        const pct = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
        bestEl.textContent = stats.wins + '/' + stats.played + ' (' + pct + '%) · Streak: ' + stats.currentStreak;
      }
    }
    updateHeaderBest();

    function updateSelectionVisuals() {
      if (currentRow >= rows.length || isGameOver) return;
      const activeCells = rows[currentRow].children;
      for (let c = 0; c < 5; c++) {
        const cell = activeCells[c];
        if (c === selectedCol) {
          cell.classList.add('ring-2', 'ring-[var(--accent)]', 'border-[var(--accent)]', 'scale-[1.03]');
        } else {
          cell.classList.remove('ring-2', 'ring-[var(--accent)]', 'scale-[1.03]');
          if (!currentGuess[c]) {
            cell.classList.remove('border-[var(--accent)]');
          }
        }
      }
    }

    function setupCellClickListeners() {
      rows.forEach((row, r) => {
        Array.from(row.children).forEach((cell, c) => {
          cell.style.cursor = 'pointer';
          cell.onclick = (e) => {
            e.preventDefault();
            if (isGameOver) return;
            if (r === currentRow) {
              selectedCol = c;
              updateSelectionVisuals();
            } else if (r < currentRow) {
              showToast('Row already submitted');
            } else {
              showToast('Complete row ' + (currentRow + 1) + ' first');
            }
          };
        });
      });
    }

    function startNewGame(forceDaily) {
      if (typeof forceDaily === 'boolean') isDaily = forceDaily;
      if (isDaily) {
        const daily = getDailySeedWord();
        secret = daily.word;
      } else {
        secret = WORDS[Math.floor(Math.random() * WORDS.length)];
      }

      currentRow = 0;
      selectedCol = 0;
      currentGuess = ['', '', '', '', ''];
      isGameOver = false;
      guessHistory = [];

      rows.forEach(row => {
        Array.from(row.children).forEach(cell => {
          cell.textContent = '';
          cell.className = 'grid aspect-square place-items-center rounded-lg border-2 text-2xl font-extrabold uppercase bg-[var(--bg)] text-[var(--ink)] border-[var(--rule)] transition-all';
          cell.style.backgroundColor = '';
          cell.style.borderColor = '';
          cell.style.color = '';
          cell.style.transform = '';
          cell.classList.remove('ring-2', 'ring-[var(--accent)]', 'scale-[1.03]');
        });
      });

      document.querySelectorAll('button').forEach(btn => {
        const label = (btn.getAttribute('aria-label') || btn.textContent.trim()).toUpperCase();
        if (/^[A-Z]$/.test(label)) {
          btn.style.backgroundColor = '';
          btn.style.borderColor = '';
          btn.style.color = '';
        }
      });

      removeModal();
      setupCellClickListeners();
      updateSelectionVisuals();
    }

    function renderCurrent() {
      if (currentRow >= rows.length) return;
      const cells = rows[currentRow].children;
      for (let i = 0; i < 5; i++) {
        cells[i].textContent = currentGuess[i] || '';
        if (currentGuess[i]) {
          cells[i].classList.add('border-[var(--accent)]');
        } else if (i !== selectedCol) {
          cells[i].classList.remove('border-[var(--accent)]');
        }
      }
    }

    function showToast(msg) {
      let toast = document.getElementById('wordle-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'wordle-toast';
        toast.className = 'fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-gray-900 text-white font-bold text-sm shadow-xl transition-all duration-300 pointer-events-none opacity-0';
        document.body.appendChild(toast);
      }
      toast.textContent = msg;
      toast.style.opacity = '1';
      setTimeout(() => { if (toast) toast.style.opacity = '0'; }, 1800);
    }

    function shakeRow(rowIdx) {
      const row = rows[rowIdx];
      if (!row) return;
      row.style.transform = 'translateX(6px)';
      setTimeout(() => { row.style.transform = 'translateX(-6px)'; }, 80);
      setTimeout(() => { row.style.transform = 'translateX(4px)'; }, 160);
      setTimeout(() => { row.style.transform = 'translateX(0)'; }, 240);
    }

    function inputLetter(char) {
      if (isGameOver || currentRow >= rows.length) return;
      const upper = char.toUpperCase();
      if (!/^[A-Z]$/.test(upper)) return;

      currentGuess[selectedCol] = upper;
      renderCurrent();

      if (selectedCol < 4) {
        selectedCol++;
      }
      updateSelectionVisuals();
    }

    function handleBackspace() {
      if (isGameOver || currentRow >= rows.length) return;

      if (currentGuess[selectedCol]) {
        currentGuess[selectedCol] = '';
      } else if (selectedCol > 0) {
        selectedCol--;
        currentGuess[selectedCol] = '';
      }
      renderCurrent();
      updateSelectionVisuals();
    }

    function moveCursor(dir) {
      if (isGameOver || currentRow >= rows.length) return;
      if (dir === 'left') {
        selectedCol = Math.max(0, selectedCol - 1);
      } else if (dir === 'right') {
        selectedCol = Math.min(4, selectedCol + 1);
      }
      updateSelectionVisuals();
    }

    function submitGuess() {
      if (isGameOver || currentRow >= rows.length) return;
      const guessStr = currentGuess.join('');
      if (guessStr.length < 5 || currentGuess.some(c => !c)) {
        shakeRow(currentRow);
        showToast('Must be 5 letters');
        return;
      }

      const guess = guessStr;
      const cells = rows[currentRow].children;

      for (let i = 0; i < 5; i++) {
        cells[i].classList.remove('ring-2', 'ring-[var(--accent)]', 'scale-[1.03]');
        cells[i].style.cursor = 'default';
      }

      const secretArr = secret.split('');
      const guessArr = guess.split('');
      const statuses = Array(5).fill('absent');
      const letterCounts = {};

      for (const ch of secretArr) {
        letterCounts[ch] = (letterCounts[ch] || 0) + 1;
      }

      // Pass 1: Exact matches (Green)
      for (let i = 0; i < 5; i++) {
        if (guessArr[i] === secretArr[i]) {
          statuses[i] = 'correct';
          letterCounts[guessArr[i]]--;
        }
      }

      // Pass 2: Partial matches (Yellow)
      for (let i = 0; i < 5; i++) {
        if (statuses[i] !== 'correct') {
          const ch = guessArr[i];
          if (letterCounts[ch] && letterCounts[ch] > 0) {
            statuses[i] = 'present';
            letterCounts[ch]--;
          }
        }
      }

      guessHistory.push({ guess: guess, statuses: statuses });

      for (let i = 0; i < 5; i++) {
        const cell = cells[i];
        const char = guess[i];
        const status = statuses[i];

        setTimeout(() => {
          cell.style.transform = 'rotateX(90deg)';
          setTimeout(() => {
            cell.className = 'grid aspect-square place-items-center rounded-lg border-2 text-2xl font-extrabold uppercase text-white shadow-sm transition-transform';
            if (status === 'correct') {
              cell.style.backgroundColor = '#059669';
              cell.style.borderColor = '#047857';
            } else if (status === 'present') {
              cell.style.backgroundColor = '#d97706';
              cell.style.borderColor = '#b45309';
            } else {
              cell.style.backgroundColor = '#4b5563';
              cell.style.borderColor = '#374151';
            }
            cell.style.transform = 'rotateX(0deg)';
          }, 120);
        }, i * 100);

        const keyBtn = Array.from(document.querySelectorAll('button')).find(b => (b.getAttribute('aria-label') || b.textContent.trim()).toUpperCase() === char);
        if (keyBtn) {
          setTimeout(() => {
            if (status === 'correct') {
              keyBtn.style.backgroundColor = '#059669';
              keyBtn.style.color = '#ffffff';
              keyBtn.style.borderColor = '#047857';
            } else if (status === 'present' && keyBtn.style.backgroundColor !== 'rgb(5, 150, 105)') {
              keyBtn.style.backgroundColor = '#d97706';
              keyBtn.style.color = '#ffffff';
              keyBtn.style.borderColor = '#b45309';
            } else if (!keyBtn.style.backgroundColor) {
              keyBtn.style.backgroundColor = '#374151';
              keyBtn.style.color = '#9ca3af';
              keyBtn.style.borderColor = '#1f2937';
            }
          }, 5 * 100);
        }
      }

      const won = (guess === secret);
      currentRow++;
      currentGuess = ['', '', '', '', ''];
      selectedCol = 0;

      if (currentRow < rows.length && !won) {
        updateSelectionVisuals();
      }

      setTimeout(() => {
        if (won) {
          isGameOver = true;
          saveStats(true, currentRow);
          showGameOverModal(true, currentRow, secret);
        } else if (currentRow >= rows.length) {
          isGameOver = true;
          saveStats(false, currentRow);
          showGameOverModal(false, currentRow, secret);
        }
      }, 5 * 100 + 200);
    }

    function removeModal() {
      const m = document.getElementById('wordle-modal-overlay');
      if (m) m.remove();
    }

    function showGameOverModal(won, tries, solution) {
      removeModal();
      const stats = getStats();
      const emojis = guessHistory.map(g => {
        return g.statuses.map(st => st === 'correct' ? '🟩' : (st === 'present' ? '🟨' : '⬛')).join('');
      }).join('\n');

      const modal = document.createElement('div');
      modal.id = 'wordle-modal-overlay';
      modal.className = 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm';
      modal.innerHTML = `
        <div class="w-full max-w-sm rounded-2xl border border-[var(--rule)] bg-[var(--card)] p-6 shadow-2xl text-center space-y-4 font-sans text-[var(--ink)]">
          <div class="text-3xl">${won ? '🏆' : '💔'}</div>
          <h3 class="text-xl font-bold">${won ? (tries === 1 ? 'Genius!' : tries === 2 ? 'Magnificent!' : tries <= 4 ? 'Great Job!' : 'Phew!') : 'Word Not Found!'}</h3>
          <p class="text-xs text-[var(--muted)]">${won ? `Solved in <strong class="text-[var(--ink)]">${tries}/6</strong> tries!` : `The word was: <strong class="text-xl font-black text-rose-500 block mt-1">${solution}</strong>`}</p>

          <div class="grid grid-cols-4 gap-2 py-3 border-y border-[var(--rule)]">
            <div>
              <div class="text-2xl font-black">${stats.played}</div>
              <div class="text-[10px] uppercase font-semibold text-[var(--muted)]">Played</div>
            </div>
            <div>
              <div class="text-2xl font-black">${stats.played ? Math.round((stats.wins / stats.played) * 100) : 0}%</div>
              <div class="text-[10px] uppercase font-semibold text-[var(--muted)]">Win %</div>
            </div>
            <div>
              <div class="text-2xl font-black">${stats.currentStreak}</div>
              <div class="text-[10px] uppercase font-semibold text-[var(--muted)]">Streak</div>
            </div>
            <div>
              <div class="text-2xl font-black">${stats.maxStreak}</div>
              <div class="text-[10px] uppercase font-semibold text-[var(--muted)]">Max</div>
            </div>
          </div>

          <div class="flex items-center gap-3 pt-2">
            <button id="wordle-share-btn" type="button" class="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer">
              <span>📋</span> Share Score
            </button>
            <button id="wordle-again-btn" type="button" class="flex-1 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm hover:opacity-90 shadow-sm transition-all active:scale-95 cursor-pointer">
              Play Again
            </button>
          </div>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelector('#wordle-again-btn').onclick = () => {
        startNewGame(false);
      };

      modal.querySelector('#wordle-share-btn').onclick = (e) => {
        const shareText = `Hivly Wordle ${won ? tries : 'X'}/6\n\n${emojis}\n\nhttps://hivly.live/game/wordle/`;
        navigator.clipboard.writeText(shareText).then(() => {
          e.currentTarget.textContent = 'Copied! ✓';
          setTimeout(() => { e.currentTarget.innerHTML = '<span>📋</span> Share Score'; }, 2000);
        });
      };
    }

    // Attach Click Listeners to On-Screen Buttons
    document.querySelectorAll('button').forEach(btn => {
      const label = (btn.getAttribute('aria-label') || btn.textContent.trim()).toUpperCase();
      if (/^[A-Z]$/.test(label)) {
        btn.onclick = (e) => {
          e.preventDefault();
          inputLetter(label);
        };
      } else if (label === 'ENTER' || btn.querySelector('svg.lucide-corner-down-left')) {
        btn.onclick = (e) => {
          e.preventDefault();
          submitGuess();
        };
      } else if (label === 'BACKSPACE' || btn.querySelector('svg.lucide-delete')) {
        btn.onclick = (e) => {
          e.preventDefault();
          handleBackspace();
        };
      } else if (label.includes('NEW') || btn.querySelector('svg.lucide-rotate-ccw')) {
        btn.onclick = (e) => {
          e.preventDefault();
          startNewGame(false);
        };
      }
    });

    // Physical Keyboard Listener
    window.addEventListener('keydown', (e) => {
      if (isGameOver) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        inputLetter(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter') {
        submitGuess();
      } else if (e.key === 'ArrowLeft') {
        moveCursor('left');
      } else if (e.key === 'ArrowRight') {
        moveCursor('right');
      }
    });

    startNewGame();
  }



  // ==========================================
  // 10. FLAPPY BIRD ENGINE
  // ==========================================
  function initFlappyBird() {
    const canvas = document.getElementById('flappy-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const startOverlay = document.getElementById('flappy-start-overlay');
    const overOverlay = document.getElementById('flappy-gameover-overlay');
    const scoreValEl = document.getElementById('flappy-score-val');
    const bestValEl = document.getElementById('flappy-best-val');
    const finalScoreEl = document.getElementById('flappy-final-score');
    const finalBestEl = document.getElementById('flappy-final-best');
    const medalEl = document.getElementById('flappy-medal');
    const restartBtn = document.getElementById('flappy-restart-btn');
    const startBtn = document.getElementById('flappy-start-btn');

    let W = canvas.width = 360;
    let H = canvas.height = 540;

    const BEST_KEY = 'hivly_flappy_bird_best';
    let bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
    if (bestValEl) bestValEl.textContent = bestScore;

    function playSfx(type) {
      try {
        const actx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.connect(gain);
        gain.connect(actx.destination);
        const t = actx.currentTime;
        if (type === 'flap') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(350, t);
          osc.frequency.exponentialRampToValueAtTime(700, t + 0.12);
          gain.gain.setValueAtTime(0.18, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);
          osc.start(t);
          osc.stop(t + 0.12);
        } else if (type === 'score') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(587.33, t);
          osc.frequency.setValueAtTime(880, t + 0.08);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
          osc.start(t);
          osc.stop(t + 0.2);
        } else if (type === 'hit') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(180, t);
          osc.frequency.exponentialRampToValueAtTime(50, t + 0.25);
          gain.gain.setValueAtTime(0.3, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
          osc.start(t);
          osc.stop(t + 0.25);
        }
      } catch (e) {}
    }

    const GRAVITY = 0.38;
    const FLAP_FORCE = -7.2;
    let bird = { x: 80, y: 220, radius: 14, vy: 0, rotation: 0 };
    let pipes = [];
    const PIPE_WIDTH = 56;
    const PIPE_GAP = 135;
    const PIPE_SPEED = 2.4;
    let score = 0;
    let state = 'IDLE';
    let animId = null;
    let frameCount = 0;

    function resetGame() {
      bird.x = 80;
      bird.y = 220;
      bird.vy = 0;
      bird.rotation = 0;
      pipes = [];
      score = 0;
      frameCount = 0;
      if (scoreValEl) scoreValEl.textContent = '0';
      if (overOverlay) overOverlay.style.display = 'none';
      if (startOverlay) startOverlay.style.display = 'flex';
      state = 'IDLE';
    }

    function startGame() {
      bird.x = 80;
      bird.y = 220;
      bird.vy = 0;
      bird.rotation = 0;
      pipes = [];
      score = 0;
      frameCount = 0;
      if (scoreValEl) scoreValEl.textContent = '0';
      if (startOverlay) startOverlay.style.display = 'none';
      if (overOverlay) overOverlay.style.display = 'none';
      state = 'PLAYING';
      flap();
    }

    function flap() {
      if (state === 'IDLE') {
        startGame();
        return;
      }
      if (state !== 'PLAYING') return;
      bird.vy = FLAP_FORCE;
      playSfx('flap');
    }

    function gameOver() {
      state = 'GAMEOVER';
      playSfx('hit');
      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(BEST_KEY, bestScore);
        if (bestValEl) bestValEl.textContent = bestScore;
      }
      if (finalScoreEl) finalScoreEl.textContent = score;
      if (finalBestEl) finalBestEl.textContent = bestScore;
      if (medalEl) {
        if (score >= 40) medalEl.textContent = '🏆 Platinum';
        else if (score >= 25) medalEl.textContent = '🥇 Gold';
        else if (score >= 10) medalEl.textContent = '🥈 Silver';
        else if (score >= 5) medalEl.textContent = '🥉 Bronze';
        else medalEl.textContent = 'None';
      }
      if (overOverlay) overOverlay.style.display = 'flex';
    }

    function spawnPipe() {
      const minTop = 60;
      const maxTop = H - PIPE_GAP - 90;
      const topHeight = Math.floor(minTop + Math.random() * (maxTop - minTop));
      pipes.push({
        x: W + 10,
        topHeight: topHeight,
        bottomY: topHeight + PIPE_GAP,
        passed: false
      });
    }

    function update() {
      frameCount++;
      if (state === 'IDLE') {
        bird.y = 220 + Math.sin(frameCount * 0.08) * 8;
        bird.rotation = 0;
        return;
      }
      if (state !== 'PLAYING') return;

      bird.vy += GRAVITY;
      bird.y += bird.vy;
      bird.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, bird.vy * 0.09));

      if (bird.y + bird.radius >= H - 24) {
        bird.y = H - 24 - bird.radius;
        gameOver();
        return;
      }
      if (bird.y - bird.radius <= 0) {
        bird.y = bird.radius;
        bird.vy = 0;
      }

      if (frameCount % 100 === 0) spawnPipe();

      for (let i = pipes.length - 1; i >= 0; i--) {
        const p = pipes[i];
        p.x -= PIPE_SPEED;

        if (!p.passed && p.x + PIPE_WIDTH < bird.x) {
          p.passed = true;
          score++;
          if (scoreValEl) scoreValEl.textContent = score;
          playSfx('score');
        }

        const birdLeft = bird.x - bird.radius + 3;
        const birdRight = bird.x + bird.radius - 3;
        const birdTop = bird.y - bird.radius + 3;
        const birdBottom = bird.y + bird.radius - 3;

        if (birdRight > p.x && birdLeft < p.x + PIPE_WIDTH) {
          if (birdTop < p.topHeight || birdBottom > p.bottomY) {
            gameOver();
            return;
          }
        }

        if (p.x + PIPE_WIDTH < -20) pipes.splice(i, 1);
      }
    }

    function draw() {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
      skyGrad.addColorStop(0, '#0c1a2d');
      skyGrad.addColorStop(0.7, '#1b314b');
      skyGrad.addColorStop(1, '#2b4766');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(251, 187, 31, 0.25)';
      for (let i = 0; i < 20; i++) {
        const sx = ((i * 47 + frameCount * 0.2) % W);
        const sy = (i * 29) % (H * 0.7);
        ctx.fillRect(sx, sy, 2, 2);
      }

      pipes.forEach(p => {
        const pipeGrad = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
        pipeGrad.addColorStop(0, '#f59e0b');
        pipeGrad.addColorStop(0.3, '#fbbf24');
        pipeGrad.addColorStop(0.8, '#d97706');
        pipeGrad.addColorStop(1, '#b45309');

        ctx.fillStyle = pipeGrad;
        ctx.fillRect(p.x, 0, PIPE_WIDTH, p.topHeight);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(p.x + 4, 0, 4, p.topHeight);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(p.x - 3, p.topHeight - 18, PIPE_WIDTH + 6, 18);
        ctx.fillStyle = pipeGrad;
        ctx.fillRect(p.x - 2, p.topHeight - 17, PIPE_WIDTH + 4, 16);

        ctx.fillStyle = pipeGrad;
        ctx.fillRect(p.x, p.bottomY, PIPE_WIDTH, H - p.bottomY);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(p.x + 4, p.bottomY, 4, H - p.bottomY);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(p.x - 3, p.bottomY, PIPE_WIDTH + 6, 18);
        ctx.fillStyle = pipeGrad;
        ctx.fillRect(p.x - 2, p.bottomY + 1, PIPE_WIDTH + 4, 16);
      });

      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, H - 24, W, 24);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, H - 24, W, 4);

      ctx.save();
      ctx.translate(bird.x, bird.y);
      ctx.rotate(bird.rotation);

      ctx.fillStyle = '#fbbb1f';
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#1b1608';
      ctx.stroke();

      ctx.fillStyle = '#1b1608';
      ctx.fillRect(-2, -12, 4, 24);
      ctx.fillRect(5, -10, 4, 20);

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, -4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b1608';
      ctx.beginPath();
      ctx.arc(9, -4, 2, 0, Math.PI * 2);
      ctx.fill();

      const wingY = Math.sin(frameCount * 0.4) * 5;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-6, -6 + wingY, 9, 6, -Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      if (state === 'PLAYING') {
        ctx.font = '900 38px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillText(score, W / 2 + 2, 72);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(score, W / 2, 70);
      }
    }

    function loop() {
      update();
      draw();
      animId = requestAnimationFrame(loop);
    }

    canvas.addEventListener('click', (e) => { e.preventDefault(); flap(); });
    canvas.addEventListener('touchstart', (e) => { e.preventDefault(); flap(); }, { passive: false });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' || e.key === ' ' || e.key === 'ArrowUp') {
        if (document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
          e.preventDefault();
          flap();
        }
      }
    });

    if (startBtn) startBtn.onclick = () => startGame();
    if (restartBtn) restartBtn.onclick = () => startGame();

    resetGame();
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(loop);
  }

  // ==========================================
  // 11. BRICK BREAKER ENGINE
  // ==========================================
  function initBrickBreaker() {
    const canvas = document.getElementById('brick-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const startOverlay = document.getElementById('brick-start-overlay');
    const overOverlay = document.getElementById('brick-gameover-overlay');
    const scoreValEl = document.getElementById('brick-score-val');
    const bestValEl = document.getElementById('brick-best-val');
    const livesValEl = document.getElementById('brick-lives-val');
    const finalScoreEl = document.getElementById('brick-final-score');
    const titleStatusEl = document.getElementById('brick-status-title');
    const restartBtn = document.getElementById('brick-restart-btn');
    const startBtn = document.getElementById('brick-start-btn');

    let W = canvas.width = 460;
    let H = canvas.height = 460;

    const BEST_KEY = 'hivly_brick_breaker_best';
    let bestScore = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
    if (bestValEl) bestValEl.textContent = bestScore;

    function playSfx(type) {
      try {
        const actx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = actx.createOscillator();
        const gain = actx.createGain();
        osc.connect(gain);
        gain.connect(actx.destination);
        const t = actx.currentTime;
        if (type === 'paddle') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(320, t);
          osc.frequency.exponentialRampToValueAtTime(440, t + 0.08);
          gain.gain.setValueAtTime(0.2, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
          osc.start(t);
          osc.stop(t + 0.08);
        } else if (type === 'brick') {
          osc.type = 'square';
          osc.frequency.setValueAtTime(520, t);
          osc.frequency.exponentialRampToValueAtTime(800, t + 0.09);
          gain.gain.setValueAtTime(0.15, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.09);
          osc.start(t);
          osc.stop(t + 0.09);
        } else if (type === 'lose') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(250, t);
          osc.frequency.exponentialRampToValueAtTime(100, t + 0.3);
          gain.gain.setValueAtTime(0.25, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
          osc.start(t);
          osc.stop(t + 0.3);
        } else if (type === 'win') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(523.25, t);
          osc.frequency.setValueAtTime(659.25, t + 0.1);
          osc.frequency.setValueAtTime(783.99, t + 0.2);
          osc.frequency.setValueAtTime(1046.50, t + 0.3);
          gain.gain.setValueAtTime(0.25, t);
          gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
          osc.start(t);
          osc.stop(t + 0.5);
        }
      } catch (e) {}
    }

    const PADDLE_WIDTH = 90;
    const PADDLE_HEIGHT = 12;
    let paddle = {
      x: (W - PADDLE_WIDTH) / 2,
      y: H - 32,
      width: PADDLE_WIDTH,
      height: PADDLE_HEIGHT,
      speed: 7,
      movingLeft: false,
      movingRight: false
    };

    let ball = {
      x: W / 2,
      y: H - 44,
      radius: 6,
      vx: 3.5,
      vy: -4.5,
      speed: 5.5
    };

    const BRICK_ROWS = 5;
    const BRICK_COLS = 8;
    const BRICK_HEIGHT = 18;
    const BRICK_GAP = 5;
    const BRICK_TOP = 40;
    const BRICK_WIDTH = Math.floor((W - (BRICK_COLS + 1) * BRICK_GAP) / BRICK_COLS);

    const ROW_COLORS = [
      { fill: '#ef4444', pts: 50 },
      { fill: '#f59e0b', pts: 40 },
      { fill: '#10b981', pts: 30 },
      { fill: '#06b6d4', pts: 20 },
      { fill: '#8b5cf6', pts: 10 }
    ];

    let bricks = [];
    let score = 0;
    let lives = 3;
    let state = 'IDLE';
    let animId = null;
    let particles = [];

    function initBricks() {
      bricks = [];
      for (let r = 0; r < BRICK_ROWS; r++) {
        for (let c = 0; c < BRICK_COLS; c++) {
          const bx = BRICK_GAP + c * (BRICK_WIDTH + BRICK_GAP);
          const by = BRICK_TOP + r * (BRICK_HEIGHT + BRICK_GAP);
          bricks.push({
            x: bx,
            y: by,
            width: BRICK_WIDTH,
            height: BRICK_HEIGHT,
            color: ROW_COLORS[r].fill,
            pts: ROW_COLORS[r].pts,
            alive: true
          });
        }
      }
    }

    function resetBall() {
      ball.x = paddle.x + paddle.width / 2;
      ball.y = paddle.y - ball.radius - 1;
      const angle = (-Math.PI / 3) + Math.random() * (-Math.PI / 3);
      ball.vx = ball.speed * Math.cos(angle);
      ball.vy = -Math.abs(ball.speed * Math.sin(angle));
    }

    function resetGame() {
      score = 0;
      lives = 3;
      paddle.x = (W - PADDLE_WIDTH) / 2;
      initBricks();
      resetBall();
      particles = [];
      if (scoreValEl) scoreValEl.textContent = '0';
      if (livesValEl) livesValEl.textContent = '❤️ 3';
      if (overOverlay) overOverlay.style.display = 'none';
      if (startOverlay) startOverlay.style.display = 'flex';
      state = 'IDLE';
    }

    function startGame() {
      if (state === 'PLAYING') return;
      score = 0;
      lives = 3;
      paddle.x = (W - PADDLE_WIDTH) / 2;
      initBricks();
      resetBall();
      particles = [];
      if (scoreValEl) scoreValEl.textContent = '0';
      if (livesValEl) livesValEl.textContent = '❤️ 3';
      if (startOverlay) startOverlay.style.display = 'none';
      if (overOverlay) overOverlay.style.display = 'none';
      state = 'PLAYING';
    }

    function gameOver(won) {
      state = won ? 'WIN' : 'GAMEOVER';
      if (won) playSfx('win');
      else playSfx('lose');

      if (score > bestScore) {
        bestScore = score;
        localStorage.setItem(BEST_KEY, bestScore);
        if (bestValEl) bestValEl.textContent = bestScore;
      }
      if (finalScoreEl) finalScoreEl.textContent = score;
      if (titleStatusEl) titleStatusEl.textContent = won ? '🎉 You Win! Stage Cleared' : 'Game Over';
      if (overOverlay) overOverlay.style.display = 'flex';
    }

    function spawnParticles(x, y, color) {
      for (let i = 0; i < 8; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1 + Math.random() * 3;
        particles.push({
          x: x,
          y: y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color: color,
          alpha: 1,
          size: 2 + Math.random() * 3
        });
      }
    }

    function update() {
      if (paddle.movingLeft) paddle.x = Math.max(0, paddle.x - paddle.speed);
      if (paddle.movingRight) paddle.x = Math.min(W - paddle.width, paddle.x + paddle.speed);

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.alpha -= 0.035;
        if (pt.alpha <= 0) particles.splice(i, 1);
      }

      if (state === 'IDLE') {
        ball.x = paddle.x + paddle.width / 2;
        ball.y = paddle.y - ball.radius - 1;
        return;
      }
      if (state !== 'PLAYING') return;

      ball.x += ball.vx;
      ball.y += ball.vy;

      if (ball.x - ball.radius <= 0) {
        ball.x = ball.radius;
        ball.vx = -ball.vx;
        playSfx('paddle');
      } else if (ball.x + ball.radius >= W) {
        ball.x = W - ball.radius;
        ball.vx = -ball.vx;
        playSfx('paddle');
      }
      if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius;
        ball.vy = -ball.vy;
        playSfx('paddle');
      }

      if (ball.y - ball.radius > H) {
        lives--;
        playSfx('lose');
        if (livesValEl) livesValEl.textContent = '❤️ ' + lives;
        if (lives <= 0) {
          gameOver(false);
          return;
        } else {
          resetBall();
        }
      }

      if (
        ball.y + ball.radius >= paddle.y &&
        ball.y - ball.radius <= paddle.y + paddle.height &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.width &&
        ball.vy > 0
      ) {
        const hitOffset = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
        const maxBounceAngle = (5 * Math.PI) / 12;
        const bounceAngle = hitOffset * maxBounceAngle;
        const currentSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
        ball.vx = currentSpeed * Math.sin(bounceAngle);
        ball.vy = -currentSpeed * Math.cos(bounceAngle);
        playSfx('paddle');
      }

      let allCleared = true;
      for (const b of bricks) {
        if (!b.alive) continue;
        allCleared = false;

        if (
          ball.x + ball.radius > b.x &&
          ball.x - ball.radius < b.x + b.width &&
          ball.y + ball.radius > b.y &&
          ball.y - ball.radius < b.y + b.height
        ) {
          b.alive = false;
          score += b.pts;
          if (scoreValEl) scoreValEl.textContent = score;
          playSfx('brick');
          spawnParticles(ball.x, ball.y, b.color);

          const prevX = ball.x - ball.vx;
          const prevY = ball.y - ball.vy;
          if (prevX <= b.x || prevX >= b.x + b.width) {
            ball.vx = -ball.vx;
          } else {
            ball.vy = -ball.vy;
          }
          break;
        }
      }

      if (allCleared) {
        gameOver(true);
      }
    }

    function draw() {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, H);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 30) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
      }
      for (let y = 0; y < H; y += 30) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }

      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.width, b.height, 3);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.fillRect(b.x + 2, b.y + 2, b.width - 4, 3);
      }

      for (const pt of particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.alpha);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const padGrad = ctx.createLinearGradient(paddle.x, paddle.y, paddle.x, paddle.y + paddle.height);
      padGrad.addColorStop(0, '#fef08a');
      padGrad.addColorStop(0.4, '#fbbb1f');
      padGrad.addColorStop(1, '#d97706');
      ctx.fillStyle = padGrad;
      ctx.beginPath();
      ctx.roundRect(paddle.x, paddle.y, paddle.width, paddle.height, 6);
      ctx.fill();

      ctx.save();
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#fbbf24';
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function loop() {
      update();
      draw();
      animId = requestAnimationFrame(loop);
    }

    function handlePointerMove(clientX) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const mouseX = (clientX - rect.left) * scaleX;
      paddle.x = Math.max(0, Math.min(W - paddle.width, mouseX - paddle.width / 2));
    }

    canvas.addEventListener('mousemove', (e) => handlePointerMove(e.clientX));
    canvas.addEventListener('touchmove', (e) => {
      if (e.touches.length > 0) {
        e.preventDefault();
        handlePointerMove(e.touches[0].clientX);
      }
    }, { passive: false });

    canvas.addEventListener('click', () => {
      if (state === 'IDLE') startGame();
    });

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) paddle.movingLeft = true;
      if (['ArrowRight', 'd', 'D'].includes(e.key)) paddle.movingRight = true;
      if (e.code === 'Space' || e.key === ' ') {
        if (state === 'IDLE') {
          e.preventDefault();
          startGame();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) paddle.movingLeft = false;
      if (['ArrowRight', 'd', 'D'].includes(e.key)) paddle.movingRight = false;
    });

    if (startBtn) startBtn.onclick = () => startGame();
    if (restartBtn) restartBtn.onclick = () => startGame();

    resetGame();
    if (animId) cancelAnimationFrame(animId);
    animId = requestAnimationFrame(loop);
  }


  // Auto-init on DOMContentLoaded or immediate
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
