/**
 * Hivly Category Suite Module (loaded lazily by /js/hivly-core-engine.js)
 */
(function (core) {
  'use strict';
  if (!core) return;
  const {
    getToolContext,
    copyText,
    ensureExtension,
    downloadBlob,
    escapeHtml,
    downloadFile,
    printStyledDocument,
    formatUrl,
    ensureHtml2Canvas,
    ensurePdfLib,
    exportExactElementPdf,
    setSafeText,
    safeNum,
    safeInt,
    formatMoney,
    formatMoneyRound,
    formatPct,
    phase4bHelpers,
    registerSuite,
    runSuite,
    init
  } = core;

  function setupGamesSuite(ctx) {
    const isGame = ctx.category === 'game' || ctx.path.includes('/game/') || ctx.host.startsWith('game.');
    if (!isGame) return;

    const island = document.querySelector('astro-island') || document;

    // 1. Minesweeper (handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('minesweeper')) {
      return;
      const buttons = Array.from(island.querySelectorAll('button')).filter(b => !b.textContent.includes('New') && !b.textContent.includes('Reset'));
      const resetBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || b.querySelector('svg.lucide-rotate-ccw'));
      const bombSpan = island.querySelector('span:has(svg.lucide-bomb)');
      const timerSpan = island.querySelector('span:has(svg.lucide-timer)');

      let width = 9, height = 9, numMines = 10;
      let grid = [];
      let revealed = [];
      let flagged = [];
      let gameOver = false;
      let timer = null;
      let seconds = 0;
      let firstClick = true;

      function initMinesweeper() {
        grid = Array(height).fill(null).map(() => Array(width).fill(0));
        revealed = Array(height).fill(null).map(() => Array(width).fill(false));
        flagged = Array(height).fill(null).map(() => Array(width).fill(false));
        gameOver = false;
        firstClick = true;
        seconds = 0;
        if (timer) clearInterval(timer);
        timer = null;
        if (timerSpan) timerSpan.innerHTML = '<svg class="lucide lucide-timer w-3.5 h-3.5 mr-1" ...></svg>000';
        if (bombSpan) bombSpan.innerHTML = `<svg class="lucide lucide-bomb w-3.5 h-3.5 mr-1" ...></svg>${numMines.toString().padStart(3, '0')}`;

        buttons.forEach((btn, idx) => {
          btn.textContent = '';
          btn.className = 'w-8 h-8 sm:w-9 sm:h-9 text-xs font-bold rounded border border-[var(--rule)] bg-[var(--card)] hover:bg-[var(--tint-amber)] flex items-center justify-center transition-colors';
          btn.oncontextmenu = (e) => {
            e.preventDefault();
            if (gameOver || revealed[Math.floor(idx / width)][idx % width]) return;
            const r = Math.floor(idx / width), c = idx % width;
            flagged[r][c] = !flagged[r][c];
            btn.textContent = flagged[r][c] ? '🚩' : '';
          };
          btn.onclick = () => handleClick(Math.floor(idx / width), idx % width, btn);
        });
      }

      function placeMines(skipR, skipC) {
        let placed = 0;
        while (placed < numMines) {
          const r = Math.floor(Math.random() * height);
          const c = Math.floor(Math.random() * width);
          if ((r !== skipR || c !== skipC) && grid[r][c] !== -1) {
            grid[r][c] = -1;
            placed++;
          }
        }
        for (let r = 0; r < height; r++) {
          for (let c = 0; c < width; c++) {
            if (grid[r][c] === -1) continue;
            let cnt = 0;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < height && nc >= 0 && nc < width && grid[nr][nc] === -1) cnt++;
              }
            }
            grid[r][c] = cnt;
          }
        }
      }

      function handleClick(r, c) {
        if (gameOver || flagged[r][c] || revealed[r][c]) return;
        if (firstClick) {
          firstClick = false;
          placeMines(r, c);
          timer = setInterval(() => {
            seconds++;
            if (timerSpan) timerSpan.innerHTML = `<svg class="lucide lucide-timer w-3.5 h-3.5 mr-1" ...></svg>${seconds.toString().padStart(3, '0')}`;
          }, 1000);
        }

        const idx = r * width + c;
        const btn = buttons[idx];

        if (grid[r][c] === -1) {
          // Hit mine
          gameOver = true;
          if (timer) clearInterval(timer);
          btn.textContent = '💣';
          btn.className = 'w-8 h-8 sm:w-9 sm:h-9 text-xs font-bold rounded border border-rose-500 bg-rose-500/20 text-rose-600 flex items-center justify-center';
          return;
        }

        revealCell(r, c);
      }

      function revealCell(r, c) {
        if (r < 0 || r >= height || c < 0 || c >= width || revealed[r][c]) return;
        revealed[r][c] = true;
        const idx = r * width + c;
        const btn = buttons[idx];
        if (!btn) return;

        btn.className = 'w-8 h-8 sm:w-9 sm:h-9 text-xs font-bold rounded border border-[var(--rule)] bg-[var(--bg)] flex items-center justify-center';
        if (grid[r][c] > 0) {
          const numHex = ['', '#2563eb', '#16a34a', '#dc2626', '#7c3aed', '#b91c1c', '#0891b2', '#111827', '#6b7280'];
          btn.innerHTML = `<span style="color: ${numHex[grid[r][c]] || '#111827'}; font-weight: 800;">${grid[r][c]}</span>`;
        } else {
          btn.textContent = '';
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              revealCell(r + dr, c + dc);
            }
          }
        }
      }

      if (resetBtn) resetBtn.onclick = initMinesweeper;
      initMinesweeper();
      return;
    }

    // 2. 2048 Game (handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('2048')) {
      return;
      const tileSlots = island.querySelectorAll('.grid-cols-4 > div');
      const scoreEl = island.querySelectorAll('.tabular-nums')[0];
      const bestEl = island.querySelectorAll('.tabular-nums')[1];
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || b.querySelector('svg.lucide-rotate-ccw'));

      let board = [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0];
      let score = 0;
      let best = parseInt(localStorage.getItem('hivly_2048_best') || '0', 10);
      if (bestEl) bestEl.textContent = best.toLocaleString();

      const TILE_STYLES_MAP = {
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

      function renderBoard() {
        tileSlots.forEach((slot, i) => {
          const val = board[i];
          slot.textContent = val > 0 ? val : '';
          const s = TILE_STYLES_MAP[val] || (val > 0 ? { bg: '#0d9488', color: '#ffffff' } : { bg: '', color: '' });
          slot.className = 'grid aspect-square place-items-center rounded-lg font-extrabold tabular-nums transition-all duration-100 text-2xl sm:text-3xl ' + (val > 0 ? 'shadow-sm' : 'bg-[var(--card)]');
          slot.style.backgroundColor = s.bg;
          slot.style.color = s.color;
        });
        if (scoreEl) scoreEl.textContent = score.toLocaleString();
        if (score > best) {
          best = score;
          localStorage.setItem('hivly_2048_best', best.toString());
          if (bestEl) bestEl.textContent = best.toLocaleString();
        }
      }

      function addRandomTile() {
        const emptyIndices = board.map((v, i) => v === 0 ? i : -1).filter(i => i !== -1);
        if (emptyIndices.length === 0) return;
        const idx = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
        board[idx] = Math.random() < 0.9 ? 2 : 4;
      }

      function slideRow(row) {
        let arr = row.filter(x => x > 0);
        for (let i = 0; i < arr.length - 1; i++) {
          if (arr[i] === arr[i + 1]) {
            arr[i] *= 2;
            score += arr[i];
            arr[i + 1] = 0;
          }
        }
        arr = arr.filter(x => x > 0);
        while (arr.length < 4) arr.push(0);
        return arr;
      }

      function move(dir) {
        const prev = [...board];
        if (dir === 'left') {
          for (let r = 0; r < 4; r++) {
            const row = [board[r*4], board[r*4+1], board[r*4+2], board[r*4+3]];
            const s = slideRow(row);
            for (let c = 0; c < 4; c++) board[r*4+c] = s[c];
          }
        } else if (dir === 'right') {
          for (let r = 0; r < 4; r++) {
            const row = [board[r*4+3], board[r*4+2], board[r*4+1], board[r*4]];
            const s = slideRow(row);
            board[r*4+3] = s[0]; board[r*4+2] = s[1]; board[r*4+1] = s[2]; board[r*4] = s[3];
          }
        } else if (dir === 'up') {
          for (let c = 0; c < 4; c++) {
            const col = [board[c], board[c+4], board[c+8], board[c+12]];
            const s = slideRow(col);
            board[c] = s[0]; board[c+4] = s[1]; board[c+8] = s[2]; board[c+12] = s[3];
          }
        } else if (dir === 'down') {
          for (let c = 0; c < 4; c++) {
            const col = [board[c+12], board[c+8], board[c+4], board[c]];
            const s = slideRow(col);
            board[c+12] = s[0]; board[c+8] = s[1]; board[c+4] = s[2]; board[c] = s[3];
          }
        }

        if (board.some((v, i) => v !== prev[i])) {
          addRandomTile();
          renderBoard();
        }
      }

      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); move('up'); }
        else if (['ArrowDown', 'KeyS'].includes(e.code)) { e.preventDefault(); move('down'); }
        else if (['ArrowLeft', 'KeyA'].includes(e.code)) { e.preventDefault(); move('left'); }
        else if (['ArrowRight', 'KeyD'].includes(e.code)) { e.preventDefault(); move('right'); }
      });

      function startNewGame() {
        board = [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0];
        score = 0;
        addRandomTile();
        addRandomTile();
        renderBoard();
      }

      if (newGameBtn) newGameBtn.onclick = startNewGame;
      startNewGame();
      return;
    }

    // 3. Tic-Tac-Toe (handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('tic-tac-toe')) {
      return;
      const modeBtns = Array.from(island.querySelectorAll('button')).filter(b => (b.textContent || '').includes('Computer') || (b.textContent || '').includes('Players'));
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || b.querySelector('svg.lucide-rotate-ccw'));
      const gridBtns = Array.from(island.querySelectorAll('.grid-cols-3 > button'));
      const statusP = island.querySelector('.text-center p.font-bold, .space-y-4 p.font-bold, p.text-xl') || island.querySelector('p:has(span)');

      let board = Array(9).fill(null);
      let vsAi = true;
      let turn = 'X';
      let gameOver = false;

      function checkWinner(b) {
        const wins = [
          [0,1,2],[3,4,5],[6,7,8],
          [0,3,6],[1,4,7],[2,5,8],
          [0,4,8],[2,4,6]
        ];
        for (const [x,y,z] of wins) {
          if (b[x] && b[x] === b[y] && b[x] === b[z]) return b[x];
        }
        return b.every(Boolean) ? 'T' : null;
      }

      function renderTicTacToe() {
        gridBtns.forEach((btn, i) => {
          const val = board[i];
          btn.textContent = val || '';
          btn.disabled = !!val || gameOver;
          if (val === 'X') {
            btn.className = 'grid h-20 w-20 place-items-center rounded-xl border-2 text-4xl font-extrabold sm:h-24 sm:w-24 border-[var(--accent)] bg-[var(--tint-teal)] text-[var(--accent-deep)]';
          } else if (val === 'O') {
            btn.className = 'grid h-20 w-20 place-items-center rounded-xl border-2 text-4xl font-extrabold sm:h-24 sm:w-24 border-amber-400 bg-amber-500/10 text-amber-600';
          } else {
            btn.className = 'grid h-20 w-20 place-items-center rounded-xl border-2 text-4xl font-extrabold sm:h-24 sm:w-24 border-[var(--rule)] bg-[var(--card)] enabled:hover:border-[var(--accent)]';
          }
        });

        const winner = checkWinner(board);
        if (winner) {
          gameOver = true;
          if (statusP) statusP.textContent = winner === 'T' ? "It's a draw!" : `${winner} wins!`;
        } else {
          if (statusP) statusP.textContent = `${turn}'s turn`;
        }
      }

      function aiMove() {
        if (gameOver) return;
        const emptyIndices = board.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
        if (emptyIndices.length === 0) return;
        // Simple smart AI: win or block or random
        let chosen = emptyIndices[0];
        for (const i of emptyIndices) {
          const test = [...board]; test[i] = 'O';
          if (checkWinner(test) === 'O') { chosen = i; break; }
        }
        if (chosen === emptyIndices[0]) {
          for (const i of emptyIndices) {
            const test = [...board]; test[i] = 'X';
            if (checkWinner(test) === 'X') { chosen = i; break; }
          }
        }
        board[chosen] = 'O';
        turn = 'X';
        renderTicTacToe();
      }

      gridBtns.forEach((btn, i) => {
        btn.onclick = () => {
          if (gameOver || board[i]) return;
          board[i] = turn;
          turn = turn === 'X' ? 'O' : 'X';
          renderTicTacToe();
          if (vsAi && turn === 'O' && !gameOver) {
            setTimeout(aiMove, 250);
          }
        };
      });

      modeBtns.forEach((btn, idx) => {
        btn.onclick = () => {
          vsAi = idx === 0;
          modeBtns.forEach((b, i) => {
            b.className = 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors ' + (i === idx ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]');
          });
          resetTicTacToe();
        };
      });

      function resetTicTacToe() {
        board = Array(9).fill(null);
        turn = 'X';
        gameOver = false;
        renderTicTacToe();
      }

      if (newGameBtn) newGameBtn.onclick = resetTicTacToe;
      resetTicTacToe();
      return;
    }

    // 4. Snake Game (handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('snake')) {
      return;
      const container = island.querySelector('.grid.aspect-square') || island.querySelector('.touch-none');
      const cells = island.querySelectorAll('.grid.aspect-square > div');
      const scoreEl = island.querySelectorAll('.tabular-nums')[0];
      const bestEl = island.querySelectorAll('.tabular-nums')[1];
      const playBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Play') || (b.textContent || '').includes('Pause'));
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || b.querySelector('svg.lucide-rotate-ccw'));

      const size = 17;
      let snake = [{x: 8, y: 8}, {x: 8, y: 9}, {x: 8, y: 10}];
      let dir = {x: 0, y: -1};
      let nextDir = {x: 0, y: -1};
      let food = {x: 8, y: 4};
      let isPlaying = false;
      let gameInterval = null;
      let score = 0;
      let best = parseInt(localStorage.getItem('hivly_snake_best') || '0', 10);
      if (bestEl) bestEl.textContent = best.toString();

      function placeFood() {
        while (true) {
          const fx = Math.floor(Math.random() * size);
          const fy = Math.floor(Math.random() * size);
          if (!snake.some(s => s.x === fx && s.y === fy)) {
            food = {x: fx, y: fy};
            break;
          }
        }
      }

      function drawSnake() {
        cells.forEach((c, idx) => {
          c.className = 'h-full w-full rounded-sm transition-colors duration-75';
          c.style.backgroundColor = '';
        });

        // Food
        const foodIdx = food.y * size + food.x;
        if (cells[foodIdx]) {
          cells[foodIdx].style.backgroundColor = '#ef4444';
        }

        // Snake
        snake.forEach((s, i) => {
          const sIdx = s.y * size + s.x;
          if (cells[sIdx]) {
            cells[sIdx].style.backgroundColor = i === 0 ? '#10b981' : '#34d399';
          }
        });

        if (scoreEl) scoreEl.textContent = score.toString();
        if (score > best) {
          best = score;
          localStorage.setItem('hivly_snake_best', best.toString());
          if (bestEl) bestEl.textContent = best.toString();
        }
      }

      function stepSnake() {
        dir = nextDir;
        const head = {x: snake[0].x + dir.x, y: snake[0].y + dir.y};

        // Wall collision
        if (head.x < 0 || head.x >= size || head.y < 0 || head.y >= size) {
          gameOverSnake();
          return;
        }

        // Self collision
        if (snake.some(s => s.x === head.x && s.y === head.y)) {
          gameOverSnake();
          return;
        }

        snake.unshift(head);
        if (head.x === food.x && head.y === food.y) {
          score += 10;
          placeFood();
        } else {
          snake.pop();
        }
        drawSnake();
      }

      function gameOverSnake() {
        isPlaying = false;
        clearInterval(gameInterval);
        gameInterval = null;
        if (playBtn) playBtn.innerHTML = '<svg class="lucide lucide-play w-4 h-4 mr-1.5" ...></svg>Play';
      }

      function togglePlay() {
        isPlaying = !isPlaying;
        if (isPlaying) {
          if (playBtn) playBtn.innerHTML = '<svg class="lucide lucide-pause w-4 h-4 mr-1.5" ...></svg>Pause';
          gameInterval = setInterval(stepSnake, 130);
        } else {
          if (playBtn) playBtn.innerHTML = '<svg class="lucide lucide-play w-4 h-4 mr-1.5" ...></svg>Play';
          clearInterval(gameInterval);
          gameInterval = null;
        }
      }

      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'KeyW'].includes(e.code) && dir.y === 0) { e.preventDefault(); nextDir = {x: 0, y: -1}; if (!isPlaying) togglePlay(); }
        else if (['ArrowDown', 'KeyS'].includes(e.code) && dir.y === 0) { e.preventDefault(); nextDir = {x: 0, y: 1}; if (!isPlaying) togglePlay(); }
        else if (['ArrowLeft', 'KeyA'].includes(e.code) && dir.x === 0) { e.preventDefault(); nextDir = {x: -1, y: 0}; if (!isPlaying) togglePlay(); }
        else if (['ArrowRight', 'KeyD'].includes(e.code) && dir.x === 0) { e.preventDefault(); nextDir = {x: 1, y: 0}; if (!isPlaying) togglePlay(); }
      });

      if (playBtn) playBtn.onclick = togglePlay;
      if (newGameBtn) newGameBtn.onclick = () => {
        gameOverSnake();
        snake = [{x: 8, y: 8}, {x: 8, y: 9}, {x: 8, y: 10}];
        dir = nextDir = {x: 0, y: -1};
        score = 0;
        placeFood();
        drawSnake();
      };

      drawSnake();
      return;
    }

    // 5. Connect Four (handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('connect-four')) {
      return;
      const modeBtns = Array.from(island.querySelectorAll('button')).filter(b => (b.textContent || '').includes('Computer') || (b.textContent || '').includes('Players'));
      const dropBtns = Array.from(island.querySelectorAll('[class*="mb-1.5"] button'));
      const slotBtns = Array.from(island.querySelectorAll('.rounded-2xl .grid-cols-7 button'));
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || b.querySelector('svg.lucide-rotate-ccw'));
      const statusP = island.querySelector('.text-center p.font-bold, p.font-bold') || island.querySelector('p:has(span)');
      const scorePs = Array.from(island.querySelectorAll('.text-2xl.font-extrabold'));

      const R = 6, C = 7;
      let grid = Array(R).fill(null).map(() => Array(C).fill(null));
      let turn = 'R';
      let vsAi = true;
      let gameOver = false;
      let rWins = 0, yWins = 0;

      function checkC4Win() {
        for (let r = 0; r < R; r++) {
          for (let c = 0; c < C; c++) {
            const p = grid[r][c];
            if (!p) continue;
            // Horiz
            if (c + 3 < C && p === grid[r][c+1] && p === grid[r][c+2] && p === grid[r][c+3]) return p;
            // Vert
            if (r + 3 < R && p === grid[r+1][c] && p === grid[r+2][c] && p === grid[r+3][c]) return p;
            // Diag down-right
            if (r + 3 < R && c + 3 < C && p === grid[r+1][c+1] && p === grid[r+2][c+2] && p === grid[r+3][c+3]) return p;
            // Diag up-right
            if (r - 3 >= 0 && c + 3 < C && p === grid[r-1][c+1] && p === grid[r-2][c+2] && p === grid[r-3][c+3]) return p;
          }
        }
        return grid.every(row => row.every(Boolean)) ? 'T' : null;
      }

      function renderC4() {
        if (slotBtns.length >= 42) {
          for (let r = 0; r < R; r++) {
            for (let c = 0; c < C; c++) {
              const idx = r * C + c;
              const val = grid[r][c];
              slotBtns[idx].className = `aspect-square w-9 sm:w-11 rounded-full border-2 transition-transform ${val === 'R' ? 'bg-[#e74c3c] border-[#c0392b] shadow-inner scale-95' : val === 'Y' ? 'bg-[#f1c40f] border-[#d4ac0d] shadow-inner scale-95' : 'border-[var(--rule-navy)] bg-[var(--bg)]'}`;
            }
          }
        }

        const win = checkC4Win();
        if (win) {
          gameOver = true;
          if (win === 'R') rWins++;
          else if (win === 'Y') yWins++;
          if (scorePs.length >= 2) {
            scorePs[0].textContent = rWins.toString();
            scorePs[1].textContent = yWins.toString();
          }
          if (statusP) statusP.textContent = win === 'T' ? "It's a draw!" : `${win === 'R' ? 'Red' : 'Yellow'} wins!`;
        } else {
          if (statusP) statusP.textContent = `${turn === 'R' ? 'Red' : 'Yellow'}'s turn`;
          if (vsAi && turn === 'Y' && !gameOver) {
            setTimeout(makeC4AiMove, 300);
          }
        }
      }

      function makeC4AiMove() {
        if (gameOver || turn !== 'Y') return;
        // 1. Try win
        for (let c = 0; c < C; c++) {
          if (!grid[0][c]) {
            for (let r = R - 1; r >= 0; r--) {
              if (!grid[r][c]) {
                grid[r][c] = 'Y';
                if (checkC4Win() === 'Y') {
                  turn = 'R';
                  renderC4();
                  return;
                }
                grid[r][c] = null;
                break;
              }
            }
          }
        }
        // 2. Block user win
        for (let c = 0; c < C; c++) {
          if (!grid[0][c]) {
            for (let r = R - 1; r >= 0; r--) {
              if (!grid[r][c]) {
                grid[r][c] = 'R';
                if (checkC4Win() === 'R') {
                  grid[r][c] = 'Y';
                  turn = 'R';
                  renderC4();
                  return;
                }
                grid[r][c] = null;
                break;
              }
            }
          }
        }
        // 3. Fallback center
        const prefs = [3, 2, 4, 1, 5, 0, 6];
        for (const c of prefs) {
          if (!grid[0][c]) {
            dropDisc(c);
            return;
          }
        }
      }

      function dropDisc(c) {
        if (gameOver) return;
        if (grid[0][c]) return;
        for (let r = R - 1; r >= 0; r--) {
          if (!grid[r][c]) {
            grid[r][c] = turn;
            turn = turn === 'R' ? 'Y' : 'R';
            renderC4();
            break;
          }
        }
      }

      dropBtns.forEach((btn, c) => {
        btn.onclick = () => dropDisc(c);
      });
      slotBtns.forEach((btn, idx) => {
        btn.onclick = () => dropDisc(idx % C);
      });

      modeBtns.forEach((btn, i) => {
        btn.onclick = () => {
          vsAi = i === 0;
          modeBtns.forEach((b, bi) => {
            b.setAttribute('aria-pressed', bi === i ? 'true' : 'false');
            b.className = bi === i ? 'rounded-lg px-3 py-1.5 text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)]' : 'rounded-lg px-3 py-1.5 text-xs font-semibold border border-[var(--rule)] bg-[var(--bg)] text-[var(--muted)]';
          });
          resetC4();
        };
      });

      function resetC4() {
        grid = Array(R).fill(null).map(() => Array(C).fill(null));
        turn = 'R';
        gameOver = false;
        renderC4();
      }

      if (newGameBtn) newGameBtn.onclick = resetC4;

      renderC4();
      return;
    }

    // 6. Hangman (handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('hangman')) {
      return;
      const catSelect = island.querySelector('select');
      const newWordBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || b.querySelector('svg.lucide-rotate-ccw'));
      const slotsContainer = island.querySelector('.flex.flex-wrap.gap-2.justify-center, .gap-2:has(span)');
      const keyBtns = Array.from(island.querySelectorAll('.grid.gap-1 button, .flex-wrap.gap-1 button'));
      const gallowsParts = island.querySelectorAll('svg line, svg circle');

      const wordList = ['JAVASCRIPT', 'BROWSER', 'PRIVACY', 'SECURITY', 'CLIENT', 'WORKER', 'ALGORITHM', 'DATABASE', 'KEYBOARD', 'COMPILER'];
      let word = 'JAVASCRIPT';
      let guessed = new Set();
      let mistakes = 0;
      let gameOver = false;

      function renderHangman() {
        const letters = word.split('');
        const slots = island.querySelectorAll('.min-w-\\[2rem\\], .w-8.h-10');
        if (slots.length >= letters.length) {
          letters.forEach((l, i) => {
            slots[i].textContent = (guessed.has(l) || gameOver) ? l : '';
            if (gameOver && !guessed.has(l)) slots[i].className += ' text-rose-500';
          });
        }

        keyBtns.forEach(btn => {
          const l = btn.textContent.trim().toUpperCase();
          if (guessed.has(l)) {
            btn.disabled = true;
            btn.className = 'px-2.5 py-1.5 rounded text-xs font-bold bg-[var(--rule)] opacity-40 text-[var(--muted)]';
          } else {
            btn.disabled = gameOver;
            btn.className = 'px-2.5 py-1.5 rounded text-xs font-bold border border-[var(--rule)] bg-[var(--card)] hover:bg-[var(--tint-amber)]';
          }
        });
      }

      function guess(letter) {
        if (gameOver || guessed.has(letter)) return;
        guessed.add(letter);
        if (!word.includes(letter)) {
          mistakes++;
          if (mistakes >= 6) gameOver = true;
        } else {
          if (word.split('').every(l => guessed.has(l))) {
            gameOver = true;
          }
        }
        renderHangman();
      }

      keyBtns.forEach(b => {
        b.onclick = () => guess(b.textContent.trim().toUpperCase());
      });

      function newHangman() {
        word = wordList[Math.floor(Math.random() * wordList.length)];
        guessed = new Set();
        mistakes = 0;
        gameOver = false;
        renderHangman();
      }

      if (newWordBtn) newWordBtn.onclick = newHangman;
      newHangman();
      return;
    }

    // 7. Word Guess (Wordle - handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('word-guess')) {
      return;
    }

    // 8. Sudoku (powered by dedicated hivly-game-engine.js)
    if (ctx.path.includes('sudoku')) {
      return;
    }

    // 9. Checkers
    if (ctx.path.includes('checkers')) {
      const modeBtns = Array.from(island.querySelectorAll('button')).filter(b => (b.textContent || '').includes('Computer') || (b.textContent || '').includes('players'));
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || b.querySelector('svg.lucide-rotate-ccw'));
      const statusP = island.querySelector('.text-center p.font-semibold, p.font-semibold');
      const squares = Array.from(island.querySelectorAll('.grid-cols-8 > button, .grid-cols-8 > div'));
      squares.forEach(sq => { if (sq.disabled) { sq.disabled = false; sq.removeAttribute('disabled'); } });
      const diffSelect = island.querySelector('select');
      let aiDifficulty = diffSelect ? diffSelect.value.toLowerCase() : 'medium';

      if (diffSelect) {
        diffSelect.onchange = () => {
          aiDifficulty = diffSelect.value.toLowerCase();
        };
      }

      modeBtns.forEach((btn, idx) => {
        btn.onclick = () => {
          vsAi = idx === 0;
          modeBtns.forEach((b, bi) => {
            b.className = bi === idx ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]' : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
          initCheckers();
        };
      });

      // 8x8 checkers
      // 0: empty, 1: red, 2: red-king, -1: black, -2: black-king
      let board = Array(64).fill(0);
      let turn = -1; // -1: black (human), 1: red (computer/player 2)
      let vsAi = true;
      let selectedSquare = null;

      function initCheckers() {
        board = Array(64).fill(0);
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 8; c++) {
            if ((r + c) % 2 === 1) board[r * 8 + c] = 1; // Red pieces top
          }
        }
        for (let r = 5; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if ((r + c) % 2 === 1) board[r * 8 + c] = -1; // Black pieces bottom
          }
        }
        turn = -1;
        selectedSquare = null;
        renderCheckers();
      }

      function renderCheckers() {
        squares.forEach((sq, idx) => {
          const r = Math.floor(idx / 8);
          const c = idx % 8;
          const isDark = (r + c) % 2 === 1;
          const piece = board[idx];

          sq.innerHTML = '';
          let bgClass = isDark ? 'bg-[#3a5c44]' : 'bg-[#e9e2cf]';
          if (idx === selectedSquare) bgClass = 'bg-[#4a7c59] ring-2 ring-amber-400';
          sq.className = `relative grid aspect-square place-items-center ${bgClass} transition-colors cursor-pointer`;

          if (piece !== 0) {
            const disc = document.createElement('div');
            const isRed = piece > 0;
            const isKing = Math.abs(piece) === 2;
            disc.className = 'rounded-full border-2 flex items-center justify-center font-bold text-sm shadow-md transition-transform';
            disc.style.width = '80%';
            disc.style.height = '80%';
            disc.style.borderRadius = '9999px';
            disc.style.backgroundColor = isRed ? '#dc2626' : '#18181b';
            disc.style.borderColor = isRed ? '#991b1b' : '#09090b';
            disc.style.color = isRed ? '#ffffff' : '#fbbf24';
            if (isKing) disc.textContent = '👑';
            sq.appendChild(disc);
          }
        });

        if (statusP) {
          statusP.textContent = turn === -1 ? "Your turn (Black)" : (vsAi ? "Computer's turn (Red)..." : "Red's turn");
        }
      }

      function getMoves(idx) {
        const piece = board[idx];
        if (!piece || Math.sign(piece) !== turn) return [];
        const r = Math.floor(idx / 8);
        const c = idx % 8;
        const isKing = Math.abs(piece) === 2;
        const dirs = [];
        if (piece === -1 || isKing) dirs.push([-1, -1], [-1, 1]); // Black moves up
        if (piece === 1 || isKing) dirs.push([1, -1], [1, 1]);   // Red moves down

        const moves = [];
        dirs.forEach(([dr, dc]) => {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8) {
            const dest = nr * 8 + nc;
            if (board[dest] === 0) {
              moves.push({ from: idx, to: dest, jump: null });
            } else if (Math.sign(board[dest]) !== Math.sign(piece)) {
              // Check jump
              const jnr = nr + dr, jnc = nc + dc;
              if (jnr >= 0 && jnr < 8 && jnc >= 0 && jnc < 8) {
                const jdest = jnr * 8 + jnc;
                if (board[jdest] === 0) {
                  moves.push({ from: idx, to: jdest, jump: dest });
                }
              }
            }
          }
        });
        return moves;
      }

      function executeMove(m) {
        const piece = board[m.from];
        board[m.from] = 0;
        board[m.to] = piece;
        if (m.jump !== null) board[m.jump] = 0;

        // King promotion
        const destR = Math.floor(m.to / 8);
        if (piece === -1 && destR === 0) board[m.to] = -2;
        if (piece === 1 && destR === 7) board[m.to] = 2;

        turn = -turn;
        selectedSquare = null;
        renderCheckers();

        if (vsAi && turn === 1) {
          setTimeout(makeAiCheckersMove, 400);
        }
      }

      function makeAiCheckersMove() {
        const aiMoves = [];
        for (let i = 0; i < 64; i++) {
          if (board[i] > 0) {
            const m = getMoves(i);
            aiMoves.push(...m);
          }
        }
        if (!aiMoves.length) {
          if (statusP) statusP.textContent = "You win!";
          return;
        }
        const jumps = aiMoves.filter(m => m.jump !== null);
        let chosen;
        if (aiDifficulty === 'easy') {
          chosen = aiMoves[Math.floor(Math.random() * aiMoves.length)];
        } else if (aiDifficulty === 'hard') {
          chosen = jumps.length ? jumps[Math.floor(Math.random() * jumps.length)] : aiMoves.sort((a, b) => b.to - a.to)[0];
        } else {
          chosen = jumps.length ? jumps[Math.floor(Math.random() * jumps.length)] : aiMoves[Math.floor(Math.random() * aiMoves.length)];
        }
        executeMove(chosen);
      }

      squares.forEach((sq, idx) => {
        sq.onclick = () => {
          if (vsAi && turn === 1) return;
          const piece = board[idx];
          if (selectedSquare === null) {
            if (piece && Math.sign(piece) === turn) {
              selectedSquare = idx;
              renderCheckers();
            }
          } else {
            const moves = getMoves(selectedSquare);
            const chosen = moves.find(m => m.to === idx);
            if (chosen) {
              executeMove(chosen);
            } else if (piece && Math.sign(piece) === turn) {
              selectedSquare = idx;
              renderCheckers();
            } else {
              selectedSquare = null;
              renderCheckers();
            }
          }
        };
      });

      if (newGameBtn) newGameBtn.onclick = initCheckers;
      initCheckers();
      return;
    }

    // 10. Word Search Maker
    if (ctx.path.includes('word-search')) {
      const textarea = island.querySelector('textarea');
      const genBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Generate'));
      const rightCol = island.querySelector('.grid.h-full.min-h-\\[240px\\], .md\\:grid-cols-\\[280px_1fr\\] > div:last-child');

      function generateWordSearch() {
        const text = (textarea ? textarea.value : '').trim();
        const rawWords = text.split('\n').map(w => w.trim().toUpperCase().replace(/[^A-Z]/g, '')).filter(w => w.length >= 2);
        const words = Array.from(new Set(rawWords)).slice(0, 12);
        if (!words.length) return;

        const maxLen = Math.max(...words.map(w => w.length));
        const size = Math.max(10, Math.min(14, maxLen + 2));
        const grid = Array(size).fill('').map(() => Array(size).fill(''));

        // Place words
        const directions = [[0, 1], [1, 0], [1, 1], [0, -1], [-1, 0]];
        words.forEach(word => {
          let placed = false, attempts = 0;
          while (!placed && attempts < 100) {
            attempts++;
            const dir = directions[Math.floor(Math.random() * directions.length)];
            const r = Math.floor(Math.random() * size);
            const c = Math.floor(Math.random() * size);
            const endR = r + dir[0] * (word.length - 1);
            const endC = c + dir[1] * (word.length - 1);

            if (endR >= 0 && endR < size && endC >= 0 && endC < size) {
              let canPlace = true;
              for (let i = 0; i < word.length; i++) {
                const cell = grid[r + dir[0] * i][c + dir[1] * i];
                if (cell !== '' && cell !== word[i]) { canPlace = false; break; }
              }
              if (canPlace) {
                for (let i = 0; i < word.length; i++) {
                  grid[r + dir[0] * i][c + dir[1] * i] = word[i];
                }
                placed = true;
              }
            }
          }
        });

        // Fill empty
        const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (grid[r][c] === '') grid[r][c] = alpha[Math.floor(Math.random() * alpha.length)];
          }
        }

        if (rightCol) {
          rightCol.innerHTML = `
            <div class="space-y-4">
              <div class="grid gap-1 p-3 rounded-xl border border-[var(--rule)] bg-[var(--card)] shadow-inner overflow-auto" style="grid-template-columns: repeat(${size}, minmax(24px, 1fr)); max-width: 480px">
                ${grid.flat().map((letter, i) => `
                  <button type="button" class="ws-cell aspect-square flex items-center justify-center font-mono font-bold text-sm sm:text-base rounded hover:bg-[var(--accent)] hover:text-[var(--accent-ink)] transition-colors select-none">${letter}</button>
                `).join('')}
              </div>
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)]">
                <p class="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] mb-2">Word Bank (${words.length})</p>
                <div class="flex flex-wrap gap-2">
                  ${words.map(w => `<span class="ws-word px-2.5 py-1 rounded-md text-xs font-semibold bg-[var(--card)] border border-[var(--rule)]">${w}</span>`).join('')}
                </div>
              </div>
            </div>
          `;

          const cells = rightCol.querySelectorAll('.ws-cell');
          cells.forEach(c => {
            c.onclick = () => {
              c.classList.toggle('bg-emerald-500');
              c.classList.toggle('text-white');
            };
          });
        }
      }

      if (genBtn) genBtn.onclick = generateWordSearch;
      generateWordSearch();
      return;
    }

    // 11. Crossword Puzzle Maker
    if (ctx.path.includes('crossword-maker')) {
      const textarea = island.querySelector('textarea');
      const genBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Generate'));
      const rightCol = island.querySelector('.md\\:grid-cols-\\[300px_1fr\\] > div:last-child');

      function generateCrossword() {
        const text = (textarea ? textarea.value : '').trim();
        const lines = text.split('\n').filter(l => l.includes(':'));
        const clues = lines.map(l => {
          const [w, ...rest] = l.split(':');
          return { word: w.trim().toUpperCase().replace(/[^A-Z]/g, ''), clue: rest.join(':').trim() };
        }).filter(c => c.word.length >= 2).slice(0, 10);

        if (!clues.length) return;
        const size = 11;
        const grid = Array(size).fill(null).map(() => Array(size).fill(null));

        // Place first across in center
        const first = clues[0];
        const startR = Math.floor(size / 2);
        const startC = Math.max(0, Math.floor((size - first.word.length) / 2));
        for (let i = 0; i < first.word.length; i++) {
          grid[startR][startC + i] = { letter: first.word[i], num: i === 0 ? 1 : null };
        }

        // Try place down
        let nextNum = 2;
        for (let ci = 1; ci < clues.length; ci++) {
          const item = clues[ci];
          let placed = false;
          for (let i = 0; i < item.word.length && !placed; i++) {
            const ch = item.word[i];
            for (let c = 0; c < size && !placed; c++) {
              if (grid[startR][c] && grid[startR][c].letter === ch) {
                const r0 = startR - i;
                if (r0 >= 0 && r0 + item.word.length < size) {
                  let ok = true;
                  for (let k = 0; k < item.word.length; k++) {
                    if (r0 + k !== startR && grid[r0 + k][c] !== null) { ok = false; break; }
                  }
                  if (ok) {
                    for (let k = 0; k < item.word.length; k++) {
                      if (!grid[r0 + k][c]) {
                        grid[r0 + k][c] = { letter: item.word[k], num: k === 0 ? nextNum : null };
                      }
                    }
                    nextNum++;
                    placed = true;
                  }
                }
              }
            }
          }
        }

        if (rightCol) {
          rightCol.innerHTML = `
            <div class="space-y-5">
              <div class="grid gap-1 p-3 rounded-xl border border-[var(--rule)] bg-[var(--editor-bg)] shadow-md overflow-auto" style="grid-template-columns: repeat(${size}, minmax(28px, 1fr)); max-width: 440px">
                ${grid.flat().map((cell) => `
                  <div class="aspect-square relative flex items-center justify-center font-bold text-sm ${cell ? 'bg-[var(--card)] border border-[var(--rule)] text-[var(--ink)]' : 'bg-transparent'}">
                    ${cell && cell.num ? `<span class="absolute top-0.5 left-0.5 text-[8px] text-[var(--muted)]">${cell.num}</span>` : ''}
                    ${cell ? `<input type="text" maxlength="1" class="w-full h-full text-center uppercase bg-transparent font-bold focus:bg-[var(--tint-teal)] focus:outline-none" />` : ''}
                  </div>
                `).join('')}
              </div>
              <div class="p-4 rounded-xl border border-[var(--rule)] bg-[var(--bg)] text-xs text-[var(--ink)] space-y-2">
                <p class="font-bold uppercase tracking-wider text-[var(--muted)]">Clues</p>
                <ul class="list-disc list-inside space-y-1">
                  ${clues.map(c => `<li><strong>${c.word.length} letters:</strong> ${c.clue}</li>`).join('')}
                </ul>
              </div>
            </div>
          `;
        }
      }

      if (genBtn) genBtn.onclick = generateCrossword;
      generateCrossword();
      return;
    }


  
    // ==========================================
    // 12. BLOCK PUZZLE (Tetris)
    // ==========================================
    if (ctx.path.includes('block-puzzle')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)');
      const statNums = Array.from(island.querySelectorAll('.font-bold.tabular-nums'));
      const scoreEl = statNums[0];
      const bestEl = statNums[1];
      const linesEl = statNums[2] || null;
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New') || (b.textContent || '').includes('Play') || (b.textContent || '').includes('Start'));

      const cols = 10;
      const rows = 20;
      let grid = [];
      let currentPiece = null;
      let score = 0;
      let lines = 0;
      let gameOver = false;
      let dropInterval = null;

      const SHAPES = [
        { name: 'I', color: '#06b6d4', matrix: [[1, 1, 1, 1]] },
        { name: 'O', color: '#eab308', matrix: [[1, 1], [1, 1]] },
        { name: 'T', color: '#a855f7', matrix: [[0, 1, 0], [1, 1, 1]] },
        { name: 'S', color: '#22c55e', matrix: [[0, 1, 1], [1, 1, 0]] },
        { name: 'Z', color: '#ef4444', matrix: [[1, 1, 0], [0, 1, 1]] },
        { name: 'J', color: '#3b82f6', matrix: [[1, 0, 0], [1, 1, 1]] },
        { name: 'L', color: '#f97316', matrix: [[0, 0, 1], [1, 1, 1]] }
      ];

      function getBest() {
        return parseInt(localStorage.getItem('hivly_best_block_puzzle') || '0', 10);
      }
      function updateStats() {
        if (scoreEl) scoreEl.textContent = score.toString();
        if (linesEl) linesEl.textContent = lines.toString();
        const b = Math.max(score, getBest());
        if (bestEl) bestEl.textContent = b.toString();
      }
      updateStats();

      function rotate(matrix) {
        return matrix[0].map((_, i) => matrix.map(row => row[i]).reverse());
      }

      function hardDrop() {
        if (!currentPiece || gameOver) return;
        while (canMove(currentPiece.matrix, currentPiece.x, currentPiece.y + 1)) {
          currentPiece.y++;
          score += 2;
        }
        drop();
      }

      function canMove(matrix, offX, offY) {
        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (matrix[r][c]) {
              const newX = offX + c;
              const newY = offY + r;
              if (newX < 0 || newX >= cols || newY >= rows) return false;
              if (newY >= 0 && grid[newY][newX]) return false;
            }
          }
        }
        return true;
      }

      function spawnPiece() {
        const shape = SHAPES[Math.floor(Math.random() * SHAPES.length)];
        currentPiece = {
          matrix: shape.matrix,
          color: shape.color,
          x: Math.floor((cols - shape.matrix[0].length) / 2),
          y: 0
        };
        if (!canMove(currentPiece.matrix, currentPiece.x, currentPiece.y)) {
          endGame();
        }
      }

      function lockPiece() {
        currentPiece.matrix.forEach((row, r) => {
          row.forEach((val, c) => {
            if (val) {
              const y = currentPiece.y + r;
              const x = currentPiece.x + c;
              if (y >= 0 && y < rows && x >= 0 && x < cols) {
                grid[y][x] = currentPiece.color;
              }
            }
          });
        });

        // Clear completed lines
        let cleared = 0;
        for (let r = rows - 1; r >= 0; r--) {
          if (grid[r].every(cell => cell !== 0)) {
            grid.splice(r, 1);
            grid.unshift(Array(cols).fill(0));
            cleared++;
            r++; // recheck same row index
          }
        }

        if (cleared > 0) {
          lines += cleared;
          score += cleared === 1 ? 100 : cleared === 2 ? 300 : cleared === 3 ? 500 : 800;
          updateStats();
        }

        spawnPiece();
        render();
      }

      function drop() {
        if (gameOver) return;
        if (canMove(currentPiece.matrix, currentPiece.x, currentPiece.y + 1)) {
          currentPiece.y++;
          render();
        } else {
          lockPiece();
        }
      }

      function render() {
        if (!area) return;
        let displayGrid = grid.map(row => [...row]);
        if (currentPiece && !gameOver) {
          currentPiece.matrix.forEach((row, r) => {
            row.forEach((val, c) => {
              if (val) {
                const y = currentPiece.y + r;
                const x = currentPiece.x + c;
                if (y >= 0 && y < rows && x >= 0 && x < cols) {
                  displayGrid[y][x] = currentPiece.color;
                }
              }
            });
          });
        }

        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-4">
            <div class="relative bg-black/90 p-2 rounded-2xl border-2 border-[var(--rule)] shadow-2xl overflow-hidden" style="width: 240px; height: 420px">
              <div class="grid grid-cols-10 grid-rows-20 gap-0.5 w-full h-full">
                ${displayGrid.flat().map(color => `
                  <div class="rounded-sm" style="background-color: ${color || '#1e1b2e'}"></div>
                `).join('')}
              </div>
              ${gameOver ? `
                <div class="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-6 text-center space-y-3">
                  <span class="text-rose-500 font-extrabold text-2xl tracking-wide uppercase">Game Over</span>
                  <span class="text-white font-bold text-lg">Score: ${score}</span>
                  <button id="block-retry-btn" class="px-5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm">Play Again</button>
                </div>
              ` : ''}
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2 mt-4">
              <button id="btn-left" class="px-3 py-2 rounded-xl bg-[var(--card)] border border-[var(--rule)] font-bold text-sm text-[var(--ink)] active:scale-90" title="Move Left">◀</button>
              <button id="btn-rot" class="px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-bold text-sm active:scale-90" title="Rotate">↻ Rotate</button>
              <button id="btn-right" class="px-3 py-2 rounded-xl bg-[var(--card)] border border-[var(--rule)] font-bold text-sm text-[var(--ink)] active:scale-90" title="Move Right">▶</button>
              <button id="btn-drop" class="px-3 py-2 rounded-xl bg-[var(--tint-amber)] text-amber-800 font-bold text-sm active:scale-90" title="Soft Drop">▼</button>
              <button id="btn-hard-drop" class="px-3.5 py-2 rounded-xl bg-rose-600 text-white font-bold text-sm active:scale-90 shadow-sm" title="Hard Drop">⚡ Hard Drop</button>
            </div>
          </div>
        `;

        const retryBtn = area.querySelector('#block-retry-btn');
        if (retryBtn) retryBtn.onclick = startGame;

        const leftBtn = area.querySelector('#btn-left');
        const rotBtn = area.querySelector('#btn-rot');
        const rightBtn = area.querySelector('#btn-right');
        const downBtn = area.querySelector('#btn-drop');

        if (leftBtn) leftBtn.onclick = () => { if (canMove(currentPiece.matrix, currentPiece.x - 1, currentPiece.y)) { currentPiece.x--; render(); } };
        if (rightBtn) rightBtn.onclick = () => { if (canMove(currentPiece.matrix, currentPiece.x + 1, currentPiece.y)) { currentPiece.x++; render(); } };
        if (rotBtn) rotBtn.onclick = () => {
          const rotated = rotate(currentPiece.matrix);
          if (canMove(rotated, currentPiece.x, currentPiece.y)) { currentPiece.matrix = rotated; render(); }
        };
        if (downBtn) downBtn.onclick = drop;
        const hardDropBtn = area.querySelector('#btn-hard-drop');
        if (hardDropBtn) hardDropBtn.onclick = hardDrop;
      }

      function startGame() {
        grid = Array(rows).fill(null).map(() => Array(cols).fill(0));
        score = 0;
        lines = 0;
        gameOver = false;
        clearInterval(dropInterval);
        spawnPiece();
        render();
        updateStats();
        dropInterval = setInterval(drop, 750);
      }

      function endGame() {
        gameOver = true;
        clearInterval(dropInterval);
        const best = getBest();
        if (score > best) localStorage.setItem('hivly_best_block_puzzle', score.toString());
        updateStats();
        render();
      }

      window.addEventListener('keydown', (e) => {
        if (!currentPiece || gameOver) return;
        if (e.key === 'ArrowLeft' || e.key === 'a') {
          if (canMove(currentPiece.matrix, currentPiece.x - 1, currentPiece.y)) { currentPiece.x--; render(); }
        } else if (e.key === 'ArrowRight' || e.key === 'd') {
          if (canMove(currentPiece.matrix, currentPiece.x + 1, currentPiece.y)) { currentPiece.x++; render(); }
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === ' ') {
          const rotated = rotate(currentPiece.matrix);
          if (canMove(rotated, currentPiece.x, currentPiece.y)) { currentPiece.matrix = rotated; render(); }
        } else if (e.key === 'ArrowDown' || e.key === 's') {
          drop();
        }
      });

      if (newGameBtn) newGameBtn.onclick = startGame;

      const pageLeft = island.querySelector('button[aria-label="Move left"]');
      const pageRot = island.querySelector('button[aria-label="Rotate"]');
      const pageRight = island.querySelector('button[aria-label="Move right"]');
      const pageHardDrop = island.querySelector('button[aria-label="Hard drop"]');
      const pageSoftDrop = island.querySelector('button[aria-label="Soft drop"]');
      const pagePlayBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('Play') || (b.textContent || '').includes('Start'));

      if (pageLeft) pageLeft.onclick = (e) => { e.preventDefault(); if (canMove(currentPiece.matrix, currentPiece.x - 1, currentPiece.y)) { currentPiece.x--; render(); } };
      if (pageRight) pageRight.onclick = (e) => { e.preventDefault(); if (canMove(currentPiece.matrix, currentPiece.x + 1, currentPiece.y)) { currentPiece.x++; render(); } };
      if (pageRot) pageRot.onclick = (e) => { e.preventDefault(); const rotated = rotate(currentPiece.matrix); if (canMove(rotated, currentPiece.x, currentPiece.y)) { currentPiece.matrix = rotated; render(); } };
      if (pageHardDrop) pageHardDrop.onclick = (e) => { e.preventDefault(); hardDrop(); };
      if (pageSoftDrop) pageSoftDrop.onclick = (e) => { e.preventDefault(); drop(); };
      if (pagePlayBtn) pagePlayBtn.onclick = (e) => { e.preventDefault(); startGame(); };

      startGame();
      return;
    }

    // ==========================================
    // 13. SOLITAIRE (Klondike Classic)
    // ==========================================
    if (ctx.path.includes('solitaire')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)');
      const drawBtns = Array.from(island.querySelectorAll('button')).filter(b => (b.textContent || '').includes('Draw 1') || (b.textContent || '').includes('Draw 3'));
      let drawCount = 1;
      drawBtns.forEach(btn => {
        btn.onclick = () => {
          drawCount = (btn.textContent || '').includes('3') ? 3 : 1;
          drawBtns.forEach(b => {
            const active = (drawCount === 3 && (b.textContent || '').includes('3')) || (drawCount === 1 && (b.textContent || '').includes('1'));
            b.className = active ? 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors bg-[var(--accent)] text-[var(--accent-ink)]' : 'rounded-md px-3 py-1.5 text-sm font-semibold transition-colors text-[var(--muted)] hover:text-[var(--ink)]';
          });
        };
      });
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New'));

      const suits = ['♠', '♥', '♦', '♣'];
      const values = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

      let deck = [];
      let waste = [];
      let foundations = [[], [], [], []];
      let tableau = [[], [], [], [], [], [], []];
      let moves = 0;

      function createDeck() {
        const d = [];
        suits.forEach(s => {
          values.forEach((v, r) => {
            d.push({ suit: s, value: v, rank: r + 1, color: (s === '♥' || s === '♦') ? 'red' : 'black', faceUp: false });
          });
        });
        for (let i = d.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [d[i], d[j]] = [d[j], d[i]];
        }
        return d;
      }

      function initSolitaire() {
        deck = createDeck();
        waste = [];
        foundations = [[], [], [], []];
        tableau = [[], [], [], [], [], [], []];
        moves = 0;

        for (let i = 0; i < 7; i++) {
          for (let j = 0; j <= i; j++) {
            const card = deck.pop();
            if (j === i) card.faceUp = true;
            tableau[i].push(card);
          }
        }
        render();
      }

      function render() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col p-4 space-y-4 max-w-4xl mx-auto select-none">
            <!-- Top row: Deck, Waste, Foundations -->
            <div class="flex items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <button id="sol-deck" class="w-14 h-20 sm:w-16 sm:h-24 rounded-xl border-2 border-dashed border-[var(--rule)] flex items-center justify-center font-bold text-white shadow-md cursor-pointer active:scale-95" style="background-color: #172554;">
                  ${deck.length > 0 ? `🂠 (${deck.length})` : '↺'}
                </button>
                <div id="sol-waste" class="w-14 h-20 sm:w-16 sm:h-24 rounded-xl border border-[var(--rule)] bg-[var(--card)] flex items-center justify-center font-bold text-lg shadow-sm">
                  ${waste.length > 0 ? `
                    <span style="color: ${waste[waste.length - 1].color === 'red' ? '#ef4444' : '#111827'}">
                      ${waste[waste.length - 1].value}${waste[waste.length - 1].suit}
                    </span>
                  ` : ''}
                </div>
              </div>
              <div class="flex items-center gap-2">
                ${foundations.map((f, i) => `
                  <div data-found="${i}" class="sol-found w-14 h-20 sm:w-16 sm:h-24 rounded-xl border-2 border-[var(--rule)] bg-[var(--bg)] flex items-center justify-center font-bold text-lg cursor-pointer">
                    ${f.length > 0 ? `
                      <span style="color: ${f[f.length - 1].color === 'red' ? '#ef4444' : '#111827'}">
                        ${f[f.length - 1].value}${f[f.length - 1].suit}
                      </span>
                    ` : suits[i]}
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Tableau Columns -->
            <div class="grid grid-cols-7 gap-2 min-h-[300px]">
              ${tableau.map((col, colIdx) => `
                <div data-col="${colIdx}" class="sol-col flex flex-col items-center gap-1.5 p-1 rounded-xl bg-[var(--card)]/40 min-h-[220px]">
                  ${col.map((card, cardIdx) => `
                    <div data-cidx="${cardIdx}" class="sol-card w-full py-2 rounded-lg font-bold text-xs sm:text-sm text-center shadow-sm cursor-pointer transition-all" style="${card.faceUp ? `background-color: #ffffff; color: ${card.color === 'red' ? '#dc2626' : '#111827'}; border: 1px solid #cbd5e1;` : 'background-color: #1e3a8a; color: #93c5fd; border: 1px solid #172554;'}">
                      ${card.faceUp ? `${card.value}${card.suit}` : '🂠'}
                    </div>
                  `).join('')}
                </div>
              `).join('')}
            </div>
          </div>
        `;

        const deckBtn = area.querySelector('#sol-deck');
        if (deckBtn) {
          deckBtn.onclick = () => {
            if (deck.length > 0) {
              const toDraw = Math.min(drawCount, deck.length);
              for (let i = 0; i < toDraw; i++) {
                const card = deck.pop();
                card.faceUp = true;
                waste.push(card);
              }
            } else {
              deck = waste.reverse().map(c => { c.faceUp = false; return c; });
              waste = [];
            }
            render();
          };
        }

        // Click waste card to auto-move to foundation or tableau
        const wasteCard = area.querySelector('#sol-waste');
        if (wasteCard && waste.length > 0) {
          wasteCard.onclick = () => {
            const top = waste[waste.length - 1];
            // Check foundation
            for (let i = 0; i < 4; i++) {
              const f = foundations[i];
              if ((f.length === 0 && top.rank === 1 && top.suit === suits[i]) ||
                  (f.length > 0 && f[f.length - 1].suit === top.suit && f[f.length - 1].rank + 1 === top.rank)) {
                f.push(waste.pop());
                render();
                return;
              }
            }
            // Check tableau
            for (let i = 0; i < 7; i++) {
              const col = tableau[i];
              if (col.length === 0 && top.rank === 13) {
                col.push(waste.pop());
                render();
                return;
              }
              if (col.length > 0) {
                const target = col[col.length - 1];
                if (target.faceUp && target.color !== top.color && target.rank === top.rank + 1) {
                  col.push(waste.pop());
                  render();
                  return;
                }
              }
            }
          };
        }
      }

      if (newGameBtn) newGameBtn.onclick = initSolitaire;
      initSolitaire();
      return;
    }

    // ==========================================
    // 14. NONOGRAM (Picross Puzzles)
    // ==========================================
    if (ctx.path.includes('nonogram')) {
      const area = island.querySelector('.overflow-hidden > :nth-child(2)');
      const newGameBtn = Array.from(island.querySelectorAll('button')).find(b => (b.textContent || '').includes('New'));

      const size = 5;
      // Predefined 5x5 heart puzzle
      const solution = [
        [0, 1, 0, 1, 0],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [0, 1, 1, 1, 0],
        [0, 0, 1, 0, 0]
      ];

      const rowClues = [[1, 1], [5], [5], [3], [1]];
      const colClues = [[2], [4], [4], [4], [2]];
      let userGrid = Array(size).fill(null).map(() => Array(size).fill(0)); // 0: empty, 1: filled, 2: crossed
      let mode = 1; // 1: fill, 2: cross

      function render() {
        if (!area) return;
        area.innerHTML = `
          <div class="flex flex-col items-center justify-center p-6 space-y-4 select-none">
            <div class="flex items-center gap-3">
              <button id="nono-fill-btn" class="px-4 py-2 rounded-xl font-bold text-xs sm:text-sm ${mode === 1 ? 'bg-blue-600 text-white' : 'bg-[var(--card)] text-[var(--ink)] border border-[var(--rule)]'}">■ Fill Mode</button>
              <button id="nono-cross-btn" class="px-4 py-2 rounded-xl font-bold text-xs sm:text-sm ${mode === 2 ? 'bg-rose-600 text-white' : 'bg-[var(--card)] text-[var(--ink)] border border-[var(--rule)]'}">✕ Mark Mode</button>
            </div>
            
            <div class="p-4 bg-[var(--card)] rounded-2xl border border-[var(--rule)] shadow-sm inline-block">
              <!-- Col clues -->
              <div class="grid grid-cols-6 gap-1 mb-1 text-center font-bold text-xs text-[var(--muted)]">
                <div></div>
                ${colClues.map(c => `<div>${c.join('<br>')}</div>`).join('')}
              </div>
              
              <!-- Rows with row clues -->
              <div class="space-y-1">
                ${userGrid.map((row, r) => `
                  <div class="flex items-center gap-1">
                    <div class="w-10 text-right pr-2 font-bold text-xs text-[var(--muted)]">${rowClues[r].join(' ')}</div>
                    ${row.map((cell, c) => `
                      <button type="button" data-r="${r}" data-c="${c}" class="nono-cell w-10 h-10 rounded-lg border border-[var(--rule)] font-black text-sm flex items-center justify-center transition-all ${cell === 1 ? 'bg-blue-600 text-white' : cell === 2 ? 'bg-rose-50 text-rose-600' : 'bg-[var(--bg)]'}">
                        ${cell === 2 ? '✕' : ''}
                      </button>
                    `).join('')}
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        `;

        const fillBtn = area.querySelector('#nono-fill-btn');
        const crossBtn = area.querySelector('#nono-cross-btn');
        if (fillBtn) fillBtn.onclick = () => { mode = 1; render(); };
        if (crossBtn) crossBtn.onclick = () => { mode = 2; render(); };

        area.querySelectorAll('.nono-cell').forEach(btn => {
          btn.onclick = () => {
            const r = parseInt(btn.getAttribute('data-r'), 10);
            const c = parseInt(btn.getAttribute('data-c'), 10);
            userGrid[r][c] = (userGrid[r][c] === mode) ? 0 : mode;
            checkWin();
            render();
          };
          btn.oncontextmenu = (e) => {
            e.preventDefault();
            const r = parseInt(btn.getAttribute('data-r'), 10);
            const c = parseInt(btn.getAttribute('data-c'), 10);
            userGrid[r][c] = (userGrid[r][c] === 2) ? 0 : 2;
            render();
          };
        });
      }

      function checkWin() {
        const won = solution.every((row, r) => row.every((val, c) => (val === 1 && userGrid[r][c] === 1) || (val === 0 && userGrid[r][c] !== 1)));
        if (won) {
          setTimeout(() => {
            alert('🎉 Nonogram Solved! Pixel art discovered.');
          }, 100);
        }
      }

      if (newGameBtn) newGameBtn.onclick = () => {
        userGrid = Array(size).fill(null).map(() => Array(size).fill(0));
        render();
      };
      render();
      return;
    }

    // 15. MEMORY MATCH (Fruits in /game/ - handled by dedicated hivly-game-engine.js)
    if (ctx.path.includes('/game/memory-match')) {
      return;
    }

  }


// ==========================================
  // DYNAMIC TOOLS ENGINE (All 266 New Tools)
  // ==========================================

  registerSuite('setupGamesSuite', setupGamesSuite);
})(typeof window !== 'undefined' ? window.__hivlyCore : null);
