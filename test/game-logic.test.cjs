const test = require("node:test");
const assert = require("node:assert/strict");
const {
  GEM_TYPES,
  GEM_EMOJI,
  findMatches,
  hasPossibleMove,
  createBoard,
  collapseAndRefill,
  shuffleBoard,
} = require("../game-logic.js");

test("new boards start without matches and always offer a legal move", () => {
  const board = createBoard(8, 8);

  assert.equal(board.length, 8);
  assert.ok(board.every((row) => row.length === 8 && row.every((gem) => GEM_TYPES.includes(gem))));
  assert.deepEqual(findMatches(board), []);
  assert.equal(hasPossibleMove(board), true);
});

test("each gem type has a display icon", () => {
  assert.deepEqual(Object.keys(GEM_EMOJI).sort(), [...GEM_TYPES].sort());
  assert.ok(Object.values(GEM_EMOJI).every(Boolean));
});

test("findMatches includes intersecting horizontal and vertical runs once", () => {
  const board = [
    ["berry", "berry", "berry", "leaf"],
    ["leaf", "citrus", "leaf", "leaf"],
    ["plum", "citrus", "plum", "leaf"],
    ["sky", "citrus", "sky", "citrus"],
  ];

  const matches = findMatches(board);
  assert.deepEqual(matches.map(({ row, col }) => [row, col]), [
    [0, 0], [0, 1], [0, 2],
    [1, 1], [2, 1], [3, 1],
    [0, 3], [1, 3], [2, 3],
  ]);
});

test("findMatches ignores runs shorter than three", () => {
  assert.deepEqual(findMatches([
    ["berry", "berry", "leaf"],
    ["citrus", "plum", "sky"],
    ["sky", "citrus", "leaf"],
  ]), []);
});

test("collapseAndRefill moves surviving gems down and fills empty cells", () => {
  const board = [
    [null, "berry"],
    ["leaf", null],
    [null, "plum"],
  ];
  const random = () => 0;

  collapseAndRefill(board, random);

  assert.deepEqual(board, [
    ["berry", "berry"],
    ["berry", "berry"],
    ["leaf", "plum"],
  ]);
});

test("shuffleBoard removes immediate matches and keeps a legal move", () => {
  const board = Array.from({ length: 8 }, (_, row) =>
    Array.from({ length: 8 }, (_, col) => GEM_TYPES[(row + col) % GEM_TYPES.length]),
  );
  const originalCount = countGems(board);

  shuffleBoard(board);

  assert.deepEqual(countGems(board), originalCount);
  assert.deepEqual(findMatches(board), []);
  assert.equal(hasPossibleMove(board), true);
});

function countGems(board) {
  return board.flat().reduce((counts, gem) => {
    counts[gem] = (counts[gem] ?? 0) + 1;
    return counts;
  }, {});
}
