(() => {
  const canvas = document.querySelector('#game-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const scoreEl = document.querySelector('#score');
  const highScoreEl = document.querySelector('#high-score');
  const statusEl = document.querySelector('#game-status');
  const startButton = document.querySelector('#start-game');
  const pauseButton = document.querySelector('#pause-game');
  const restartButton = document.querySelector('#restart-game');
  const grid = 20;
  const cols = canvas.width / grid;
  const rows = canvas.height / grid;
  const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  let snake, direction, queuedDirection, food, enemies, timerId = null, startedAt = 0, score = 0, paused = false;
  let highScore = Number(localStorage.getItem('sulsus-high-score') || 0);
  highScoreEl.textContent = highScore;

  const same = (a, b) => a.x === b.x && a.y === b.y;
  const randomCell = () => ({ x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) });
  const occupied = (cell) => snake.some((part) => same(part, cell)) || enemies.some((enemy) => !enemy.exploding && same(enemy, cell));
  const freeCell = () => { let cell; do { cell = randomCell(); } while (occupied(cell)); return cell; };
  const setStatus = (message) => { statusEl.textContent = message; };

  function reset() {
    snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
    enemies = [];
    direction = directions.right;
    queuedDirection = direction;
    score = 0;
    paused = false;
    food = freeCell();
    enemies = Array.from({ length: 5 }, () => ({ ...freeCell(), vx: Math.random() < .5 ? 1 : -1, vy: Math.random() < .5 ? 1 : -1, exploding: false, explodeAt: Date.now() + 5000, respawnAt: 0, explosionStartedAt: 0 }));
    scoreEl.textContent = '0';
    pauseButton.disabled = true;
    pauseButton.textContent = '일시정지';
    setStatus('대기 중');
    draw();
  }

  function setDirection(next) {
    const candidate = directions[next];
    if (!candidate || (candidate.x + direction.x === 0 && candidate.y + direction.y === 0)) return;
    queuedDirection = candidate;
  }

  function start() {
    if (timerId) return;
    reset();
    startedAt = Date.now();
    setStatus('진행 중');
    pauseButton.disabled = false;
    timerId = window.setInterval(tick, 140);
  }

  function endGame() {
    window.clearInterval(timerId);
    timerId = null;
    pauseButton.disabled = true;
    setStatus('게임 오버');
    if (score > highScore) { highScore = score; localStorage.setItem('sulsus-high-score', String(highScore)); highScoreEl.textContent = highScore; }
    draw(true);
  }

  function respawn(enemy, now) {
    Object.assign(enemy, freeCell(), { vx: Math.random() < .5 ? 1 : -1, vy: Math.random() < .5 ? 1 : -1, exploding: false, explodeAt: now + 5000, respawnAt: 0, explosionStartedAt: 0 });
  }

  function updateEnemies(now) {
    enemies.forEach((enemy) => {
      if (enemy.exploding) { if (now >= enemy.respawnAt) respawn(enemy, now); return; }
      if (now >= enemy.explodeAt) { enemy.exploding = true; enemy.explosionStartedAt = now; enemy.respawnAt = now + 1000; return; }
      const next = { x: (enemy.x + enemy.vx + cols) % cols, y: (enemy.y + enemy.vy + rows) % rows };
      if (!snake.some((part) => same(part, next))) Object.assign(enemy, next);
      if (Math.random() < .25) { enemy.vx = Math.random() < .5 ? enemy.vx : -enemy.vx; enemy.vy = Math.random() < .5 ? enemy.vy : -enemy.vy; }
    });
  }

  function tick() {
    if (paused) return;
    direction = queuedDirection;
    const head = { x: (snake[0].x + direction.x + cols) % cols, y: (snake[0].y + direction.y + rows) % rows };
    const hitSelf = snake.some((part) => same(part, head));
    const hitEnemy = enemies.some((enemy) => !enemy.exploding && same(enemy, head));
    if (hitSelf || hitEnemy) { endGame(); return; }
    snake.unshift(head);
    if (same(head, food)) { score += 10; food = freeCell(); } else snake.pop();
    score = Math.max(score, Math.floor((Date.now() - startedAt) / 1000));
    scoreEl.textContent = score;
    updateEnemies(Date.now());
    draw();
  }

  function draw(gameOver = false) {
    const sky = ctx.createRadialGradient(canvas.width * .7, canvas.height * .25, 10, canvas.width * .5, canvas.height * .5, canvas.width * .8); sky.addColorStop(0, '#283b72'); sky.addColorStop(.45, '#111f4a'); sky.addColorStop(1, '#050b1d'); ctx.fillStyle = sky; ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < 5; i += 1) { const nebula = ctx.createRadialGradient((i * 131 + 70) % canvas.width, (i * 71 + 40) % canvas.height, 2, (i * 131 + 70) % canvas.width, (i * 71 + 40) % canvas.height, 70); nebula.addColorStop(0, 'rgba(99,102,241,.16)'); nebula.addColorStop(1, 'rgba(99,102,241,0)'); ctx.fillStyle = nebula; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.strokeStyle = 'rgba(134,239,172,.10)'; ctx.lineWidth = 1; for (let x = 0; x <= canvas.width; x += grid) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); } for (let y = 0; y <= canvas.height; y += grid) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
    for (let i = 0; i < 24; i += 1) { const x = (i * 83) % canvas.width; const y = (i * 47) % canvas.height; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, 1, 1); }
    ctx.fillStyle = '#facc15'; ctx.fillRect(food.x * grid + 4, food.y * grid + 4, grid - 8, grid - 8);
    enemies.forEach((enemy) => { if (enemy.exploding) { const elapsed = Date.now() - enemy.explosionStartedAt; if (elapsed < 360) { ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(enemy.x * grid + grid / 2, enemy.y * grid + grid / 2, grid * (.35 + elapsed / 180), 0, Math.PI * 2); ctx.stroke(); } return; } ctx.fillStyle = '#fb7185'; ctx.beginPath(); ctx.arc(enemy.x * grid + grid / 2, enemy.y * grid + grid / 2, grid * .35, 0, Math.PI * 2); ctx.fill(); });
    snake.forEach((part, index) => { ctx.fillStyle = index === 0 ? '#86efac' : '#22c55e'; ctx.fillRect(part.x * grid + 2, part.y * grid + 2, grid - 4, grid - 4); });
    if (gameOver) { ctx.fillStyle = 'rgba(15,23,42,.72)'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('게임 오버', canvas.width / 2, canvas.height / 2); }
  }

  function togglePause() { if (!timerId) return; paused = !paused; pauseButton.textContent = paused ? '계속하기' : '일시정지'; setStatus(paused ? '일시정지' : '진행 중'); }
  document.addEventListener('keydown', (event) => { const map = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' }; if (map[event.key]) { event.preventDefault(); setDirection(map[event.key]); } if (event.key.toLowerCase() === 'p') togglePause(); });
  document.querySelectorAll('[data-direction]').forEach((button) => button.addEventListener('click', () => setDirection(button.dataset.direction)));
  startButton.addEventListener('click', start); pauseButton.addEventListener('click', togglePause); restartButton.addEventListener('click', () => { if (timerId) endGame(); start(); });
  reset();
})();
