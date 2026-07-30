(() => {
  const board = document.querySelector('#mine-board');
  if (!board) return;
  const status = document.querySelector('#mine-status');
  const timeEl = document.querySelector('#mine-time');
  const leaderboard = document.querySelector('#mine-leaderboard');
  const restart = document.querySelector('#mine-restart');
  const size = 16;
  const mineCount = 40;
  const scoreKey = 'sulsus-minesweeper-times';
  let cells = [];
  let started = false;
  let finished = false;
  let timerId = null;
  let startedAt = 0;
  let elapsed = 0;

  const index = (x, y) => y * size + x;
  const neighbors = (x, y) => {
    const result = [];
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
      if (!dx && !dy) continue;
      const nx = x + dx; const ny = y + dy;
      if (nx >= 0 && nx < size && ny >= 0 && ny < size) result.push(cells[index(nx, ny)]);
    }
    return result;
  };
  const updateTime = () => { timeEl.textContent = `${elapsed}s`; };
  const stopTimer = () => { window.clearInterval(timerId); timerId = null; };
  const startTimer = () => {
    if (timerId) return;
    startedAt = Date.now();
    timerId = window.setInterval(() => { elapsed = Math.floor((Date.now() - startedAt) / 1000); updateTime(); }, 1000);
  };
  const readScores = () => {
    try { const scores = JSON.parse(localStorage.getItem(scoreKey) || '[]'); return Array.isArray(scores) ? scores.filter((score) => Number.isFinite(score)).sort((a, b) => a - b).slice(0, 5) : []; } catch { return []; }
  };
  const renderLeaderboard = () => {
    leaderboard.replaceChildren();
    readScores().forEach((score) => { const item = document.createElement('li'); item.textContent = `${score}s`; leaderboard.append(item); });
  };
  const recordWin = (score) => {
    const scores = [...readScores(), score].sort((a, b) => a - b).slice(0, 5);
    try { localStorage.setItem(scoreKey, JSON.stringify(scores)); } catch { /* local-only leaderboard remains empty if storage is unavailable */ }
    renderLeaderboard();
  };
  const placeMines = (safeIndex) => {
    const mineIndexes = new Set();
    while (mineIndexes.size < mineCount) { const candidate = Math.floor(Math.random() * cells.length); if (candidate !== safeIndex) mineIndexes.add(candidate); }
    mineIndexes.forEach((mineIndex) => { cells[mineIndex].mine = true; });
    cells.forEach((cell) => { cell.count = neighbors(cell.i % size, Math.floor(cell.i / size)).filter((neighbor) => neighbor.mine).length; });
    started = true;
    startTimer();
  };
  const finish = (message, won) => { stopTimer(); finished = true; status.textContent = message; if (won) recordWin(elapsed); render(); };
  const open = (cell) => {
    if (finished || cell.open || cell.flag) return;
    if (!started) placeMines(cell.i);
    cell.open = true;
    if (cell.mine) { cells.forEach((item) => { if (item.mine) item.open = true; }); finish('Game Over', false); return; }
    if (!cell.count) neighbors(cell.i % size, Math.floor(cell.i / size)).forEach(open);
    if (cells.filter((item) => !item.mine && item.open).length === cells.length - mineCount) finish('You Win', true); else render();
  };
  const flag = (cell) => { if (!finished && !cell.open) { cell.flag = !cell.flag; render(); } };
  function render() {
    board.replaceChildren();
    cells.forEach((cell) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = `mine-cell${cell.open ? ' open' : ''}`;
      button.setAttribute('role', 'gridcell'); button.setAttribute('aria-label', cell.open ? (cell.mine ? 'mine' : `count ${cell.count}`) : 'hidden cell');
      button.textContent = cell.open ? (cell.mine ? '✹' : (cell.count || '')) : (cell.flag ? '⚑' : '');
      button.addEventListener('click', () => open(cell));
      button.addEventListener('contextmenu', (event) => { event.preventDefault(); flag(cell); });
      board.append(button);
    });
  }
  function reset() { stopTimer(); cells = Array.from({ length: size * size }, (_, i) => ({ i, mine: false, open: false, flag: false, count: 0 })); started = false; finished = false; elapsed = 0; status.textContent = 'Ready'; updateTime(); renderLeaderboard(); render(); }
  restart.addEventListener('click', reset);
  reset();
})();
