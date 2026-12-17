(function attachMatch3(root) {
  const GEM_TYPES = ["berry", "citrus", "lemon", "leaf", "sky", "plum"];
  const GEM_EMOJI = {
    berry: "🍓",
    citrus: "🍊",
    lemon: "🍋",
    leaf: "🍏",
    sky: "💎",
    plum: "🍇",
  };

  function randomGem(random = Math.random) {
    return GEM_TYPES[Math.floor(random() * GEM_TYPES.length)];
  }

  function findMatches(board) {
    const matches = new Map();
    const rows = board.length;
    const cols = board[0]?.length ?? 0;

    function recordRun(cells) {
      if (cells.length < 3) return;
      for (const [row, col] of cells) {
        matches.set(`${row},${col}`, { row, col, type: board[row][col] });
      }
    }

    for (let row = 0; row < rows; row += 1) {
      let runStart = 0;
      for (let col = 1; col <= cols; col += 1) {
        if (col < cols && board[row][col] && board[row][col] === board[row][runStart]) continue;
        if (board[row][runStart]) {
          recordRun(Array.from({ length: col - runStart }, (_, offset) => [row, runStart + offset]));
        }
        runStart = col;
      }
    }

    for (let col = 0; col < cols; col += 1) {
      let runStart = 0;
      for (let row = 1; row <= rows; row += 1) {
        if (row < rows && board[row][col] && board[row][col] === board[runStart][col]) continue;
        if (board[runStart]?.[col]) {
          recordRun(Array.from({ length: row - runStart }, (_, offset) => [runStart + offset, col]));
        }
        runStart = row;
      }
    }

    return [...matches.values()];
  }

  function hasPossibleMove(board) {
    const rows = board.length;
    const cols = board[0]?.length ?? 0;

    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        for (const [nextRow, nextCol] of [[row, col + 1], [row + 1, col]]) {
          if (nextRow >= rows || nextCol >= cols) continue;
          [board[row][col], board[nextRow][nextCol]] = [board[nextRow][nextCol], board[row][col]];
          const createsMatch = findMatches(board).length > 0;
          [board[row][col], board[nextRow][nextCol]] = [board[nextRow][nextCol], board[row][col]];
          if (createsMatch) return true;
        }
      }
    }
    return false;
  }

  function createBoard(rows = 8, cols = 8, random = Math.random) {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const board = Array.from({ length: rows }, () => Array(cols).fill(null));

      for (let row = 0; row < rows; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          const choices = GEM_TYPES.filter((type) =>
            !(col >= 2 && board[row][col - 1] === type && board[row][col - 2] === type)
            && !(row >= 2 && board[row - 1][col] === type && board[row - 2][col] === type),
          );
          board[row][col] = choices[Math.floor(random() * choices.length)];
        }
      }

      if (hasPossibleMove(board)) return board;
    }

    return createFallbackBoard(rows, cols);
  }

  function createFallbackBoard(rows, cols) {
    return Array.from({ length: rows }, (_, row) =>
      Array.from({ length: cols }, (_, col) => GEM_TYPES[(row * 2 + col) % GEM_TYPES.length]),
    );
  }

  function collapseAndRefill(board, random = Math.random) {
    const rows = board.length;
    const cols = board[0]?.length ?? 0;

    for (let col = 0; col < cols; col += 1) {
      const remaining = [];
      for (let row = rows - 1; row >= 0; row -= 1) {
        if (board[row][col]) remaining.push(board[row][col]);
      }
      for (let row = rows - 1; row >= 0; row -= 1) {
        board[row][col] = remaining[rows - 1 - row] ?? randomGem(random);
      }
    }
    return board;
  }

  function shuffleBoard(board, random = Math.random) {
    const gems = board.flat();
    for (let attempt = 0; attempt < 200; attempt += 1) {
      for (let index = gems.length - 1; index > 0; index -= 1) {
        const other = Math.floor(random() * (index + 1));
        [gems[index], gems[other]] = [gems[other], gems[index]];
      }
      const shuffled = Array.from({ length: board.length }, (_, row) =>
        gems.slice(row * board[0].length, (row + 1) * board[0].length),
      );
      if (findMatches(shuffled).length === 0 && hasPossibleMove(shuffled)) {
        for (let row = 0; row < board.length; row += 1) board[row] = shuffled[row];
        return board;
      }
    }
    const fallback = createBoard(board.length, board[0].length, random);
    for (let row = 0; row < board.length; row += 1) board[row] = fallback[row];
    return board;
  }

  const api = { GEM_TYPES, GEM_EMOJI, findMatches, hasPossibleMove, createBoard, collapseAndRefill, shuffleBoard };
  root.Match3 = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : window);
