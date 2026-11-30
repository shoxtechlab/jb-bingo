(() => {
  const STORAGE_KEY = 'shimanami-bingo-numbers-v1';
  const numberEl = document.querySelector('#currentNumber');
  const statusEl = document.querySelector('#statusText');
  const button = document.querySelector('#startButton');
  const buttonText = document.querySelector('#buttonText');
  const historyEl = document.querySelector('#numberHistory');
  const emptyEl = document.querySelector('#historyEmpty');
  const countEl = document.querySelector('#drawCount');
  const resetDialog = document.querySelector('#resetDialog');
  const numberStage = document.querySelector('#numberStage');
  const displayButtons = [...document.querySelectorAll('[data-display]')];
  let drawn = loadNumbers();
  let spinning = false;
  let timer = null;
  let candidate = null;
  let displayMode = localStorage.getItem('shimanami-bingo-display') || 'expressway';

  function setDisplayMode(mode) {
    displayMode = ['expressway', 'route', 'led'].includes(mode) ? mode : 'expressway';
    numberStage.className = `number-stage ${displayMode}-display`;
    document.querySelector('#numberLabel').textContent = displayMode === 'led' ? '通行番号　抽選案内' : displayMode === 'route' ? 'ROUTE NUMBER' : 'EXPRESSWAY';
    displayButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.display === displayMode));
    localStorage.setItem('shimanami-bingo-display', displayMode);
  }

  function loadNumbers() {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(value) ? value.filter(n => Number.isInteger(n) && n >= 1 && n <= 75) : [];
    } catch { return []; }
  }

  function remainingNumbers() {
    const used = new Set(drawn);
    return Array.from({ length: 75 }, (_, i) => i + 1).filter(n => !used.has(n));
  }

  function randomRemaining() {
    const remaining = remainingNumbers();
    return remaining[Math.floor(Math.random() * remaining.length)];
  }

  function renderHistory() {
    historyEl.replaceChildren(...drawn.map((n, index) => {
      const li = document.createElement('li');
      li.textContent = n;
      if (index === drawn.length - 1) li.className = 'latest';
      return li;
    }));
    emptyEl.hidden = drawn.length > 0;
    countEl.textContent = `${drawn.length} / 75`;
  }

  function toggleDraw() {
    if (drawn.length === 75 && !spinning) {
      statusEl.textContent = '全数字コンプリート！';
      return;
    }
    if (!spinning) startSpin(); else stopSpin();
  }

  function startSpin() {
    spinning = true;
    button.classList.add('running');
    numberEl.classList.add('spinning');
    buttonText.textContent = 'ストップ';
    statusEl.textContent = '走行中…';
    timer = window.setInterval(() => {
      candidate = randomRemaining();
      numberEl.textContent = candidate;
    }, 75);
  }

  function stopSpin() {
    window.clearInterval(timer);
    spinning = false;
    candidate = candidate || randomRemaining();
    drawn.push(candidate);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(drawn));
    numberEl.textContent = candidate;
    numberEl.classList.remove('spinning');
    button.classList.remove('running');
    buttonText.textContent = 'スタート';
    statusEl.textContent = '数字が決まりました！';
    renderHistory();
    candidate = null;
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  button.addEventListener('click', toggleDraw);
  document.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !resetDialog.open && event.target.tagName !== 'BUTTON') {
      event.preventDefault(); toggleDraw();
    }
  });
  document.querySelector('#resetButton').addEventListener('click', () => resetDialog.showModal());
  resetDialog.addEventListener('close', () => {
    if (resetDialog.returnValue !== 'confirm') return;
    window.clearInterval(timer); spinning = false; drawn = []; candidate = null;
    localStorage.removeItem(STORAGE_KEY);
    numberEl.textContent = '?'; numberEl.classList.remove('spinning'); button.classList.remove('running');
    buttonText.textContent = 'スタート'; statusEl.textContent = '準備OK！'; renderHistory();
  });
  document.querySelector('#fullscreenButton').addEventListener('click', toggleFullscreen);
  document.querySelector('#fullscreenTop').addEventListener('click', toggleFullscreen);
  displayButtons.forEach(btn => btn.addEventListener('click', () => setDisplayMode(btn.dataset.display)));
  document.addEventListener('fullscreenchange', () => {
    document.querySelector('.header-action-label').textContent = document.fullscreenElement ? '全画面を終了' : '全画面表示';
  });
  setDisplayMode(displayMode);
  renderHistory();
})();
