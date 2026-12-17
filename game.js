(() => {
  const {
    GEM_EMOJI,
    findMatches,
    hasPossibleMove,
    createBoard,
    collapseAndRefill,
    shuffleBoard,
  } = window.Match3;
  const SIZE = 8;
  const TARGET_SCORE = 1200;
  const STARTING_MOVES = 25;
  const $ = (selector) => document.querySelector(selector);
  const boardElement = $("#board");
  const state = {
    board: [],
    score: 0,
    moves: STARTING_MOVES,
    selected: null,
    busy: false,
    finished: false,
    hintTimer: null,
    messageTimer: null,
  };

  const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));

  function updateScoreboard() {
    $("#score").textContent = state.score.toLocaleString("zh-CN");
    $("#moves").textContent = String(state.moves);
    const progress = Math.min(state.score / TARGET_SCORE, 1) * 100;
    $("#progress").style.width = `${progress}%`;
    $("#mission-progress").style.width = `${progress}%`;
    $("#mission-percent").textContent = `${Math.floor(progress)}%`;
    $(".progress-track[role='progressbar']").setAttribute("aria-valuenow", String(Math.min(state.score, TARGET_SCORE)));
  }

  function renderBoard({ falling = false } = {}) {
    const fragment = document.createDocumentFragment();
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        const gem = state.board[row][col];
        if (!gem) {
          const empty = document.createElement("div");
          empty.className = "empty-tile";
          empty.setAttribute("aria-hidden", "true");
          fragment.append(empty);
          continue;
        }
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = `tile tile-${gem}${falling ? " falling" : ""}`;
        tile.dataset.row = String(row);
        tile.dataset.col = String(col);
        tile.textContent = GEM_EMOJI[gem];
        tile.setAttribute("aria-label", `${row + 1} 行 ${col + 1} 列，${gemName(gem)}`);
        tile.setAttribute("aria-pressed", String(state.selected?.row === row && state.selected?.col === col));
        if (state.selected?.row === row && state.selected?.col === col) tile.classList.add("selected");
        fragment.append(tile);
      }
    }
    boardElement.replaceChildren(fragment);
  }

  function gemName(gem) {
    return {
      berry: "草莓",
      citrus: "橙子",
      lemon: "柠檬",
      leaf: "青苹果",
      sky: "蓝宝石",
      plum: "葡萄",
    }[gem];
  }

  function showMessage(message) {
    const element = $("#board-message");
    element.textContent = message;
    element.classList.add("visible");
    window.clearTimeout(state.messageTimer);
    state.messageTimer = window.setTimeout(() => element.classList.remove("visible"), 1500);
  }

  function setBusy(busy) {
    state.busy = busy;
    $("#hint-button").disabled = busy || state.finished;
    $("#restart-button").disabled = busy;
  }

  function areAdjacent(first, second) {
    return Math.abs(first.row - second.row) + Math.abs(first.col - second.col) === 1;
  }

  function swap(first, second) {
    [state.board[first.row][first.col], state.board[second.row][second.col]] = [
      state.board[second.row][second.col],
      state.board[first.row][first.col],
    ];
  }

  async function chooseTile(position) {
    if (state.busy || state.finished) return;
    if (!state.selected) {
      state.selected = position;
      renderBoard();
      return;
    }
    if (state.selected.row === position.row && state.selected.col === position.col) {
      state.selected = null;
      renderBoard();
      return;
    }
    if (!areAdjacent(state.selected, position)) {
      state.selected = position;
      renderBoard();
      return;
    }

    const first = state.selected;
    state.selected = null;
    setBusy(true);
    swap(first, position);
    renderBoard();
    await wait(120);

    if (findMatches(state.board).length === 0) {
      swap(first, position);
      renderBoard();
      const invalid = boardElement.querySelector(`[data-row="${position.row}"][data-col="${position.col}"]`);
      invalid?.classList.add("invalid");
      showMessage("這裡還不能消除，再試一次吧");
      await wait(350);
      setBusy(false);
      return;
    }

    state.moves -= 1;
    updateScoreboard();
    await resolveCascades();
    setBusy(false);
    finishTurn();
  }

  async function resolveCascades() {
    let cascade = 0;
    let matches = findMatches(state.board);
    while (matches.length > 0) {
      cascade += 1;
      const points = matches.length * 10 * cascade;
      state.score += points;
      $("#combo").textContent = cascade > 1 ? `${cascade} 連擊 · +${points}` : `+${points}`;
      renderBoard();
      for (const { row, col } of matches) {
        boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`)?.classList.add("clearing");
      }
      updateScoreboard();
      await wait(190);
      for (const { row, col } of matches) state.board[row][col] = null;
      collapseAndRefill(state.board);
      renderBoard({ falling: true });
      await wait(230);
      matches = findMatches(state.board);
    }
    window.setTimeout(() => {
      if (!state.busy) $("#combo").textContent = "";
    }, 1200);
  }

  function finishTurn() {
    if (state.score >= TARGET_SCORE) {
      finishGame(true);
      return;
    }
    if (state.moves <= 0) {
      finishGame(false);
      return;
    }
    if (!hasPossibleMove(state.board)) {
      shuffleBoard(state.board);
      renderBoard({ falling: true });
      showMessage("沒有可用的步數，幫你重新排列囉！");
    }
  }

  function finishGame(won) {
    state.finished = true;
    $("#hint-button").disabled = true;
    state.selected = null;
    $("#result-icon").textContent = won ? "🌷" : "🌱";
    $("#result-kicker").textContent = won ? "GARDEN IN BLOOM" : "ONE MORE TRY";
    $("#result-title").textContent = won ? "花园亮起来了！" : "再试一次吧！";
    $("#result-copy").textContent = won
      ? `太棒了！你收集到 ${state.score.toLocaleString("zh-CN")} 分，让花园重新绽放。`
      : `你收集到 ${state.score.toLocaleString("zh-CN")} 分，再玩一局就能点亮花园。`;
    $("#result-overlay").hidden = false;
    $("#play-again-button").focus();
  }

  function startGame() {
    window.clearTimeout(state.hintTimer);
    window.clearTimeout(state.messageTimer);
    state.board = createBoard(SIZE, SIZE);
    state.score = 0;
    state.moves = STARTING_MOVES;
    state.selected = null;
    state.finished = false;
    setBusy(false);
    $("#combo").textContent = "";
    $("#board-message").classList.remove("visible");
    $("#result-overlay").hidden = true;
    updateScoreboard();
    renderBoard();
  }

  function showHint() {
    if (state.busy || state.finished) return;
    const hint = findHint();
    if (!hint) {
      shuffleBoard(state.board);
      renderBoard({ falling: true });
      showMessage("棋盤已重新排列，看看新的機會！");
      return;
    }
    window.clearTimeout(state.hintTimer);
    boardElement.querySelectorAll(".hint").forEach((tile) => tile.classList.remove("hint"));
    for (const { row, col } of hint) {
      boardElement.querySelector(`[data-row="${row}"][data-col="${col}"]`)?.classList.add("hint");
    }
    state.hintTimer = window.setTimeout(() => {
      boardElement.querySelectorAll(".hint").forEach((tile) => tile.classList.remove("hint"));
    }, 2100);
  }

  function findHint() {
    for (let row = 0; row < SIZE; row += 1) {
      for (let col = 0; col < SIZE; col += 1) {
        for (const next of [{ row, col: col + 1 }, { row: row + 1, col }]) {
          if (next.row >= SIZE || next.col >= SIZE) continue;
          swap({ row, col }, next);
          const valid = findMatches(state.board).length > 0;
          swap({ row, col }, next);
          if (valid) return [{ row, col }, next];
        }
      }
    }
    return null;
  }

  boardElement.addEventListener("click", (event) => {
    const tile = event.target.closest(".tile");
    if (!tile) return;
    chooseTile({ row: Number(tile.dataset.row), col: Number(tile.dataset.col) });
  });
  $("#hint-button").addEventListener("click", showHint);
  $("#restart-button").addEventListener("click", startGame);
  $("#play-again-button").addEventListener("click", startGame);
  $("#result-overlay").addEventListener("click", (event) => {
    if (event.target === $("#result-overlay")) startGame();
  });

  startGame();
})();
