const RANGE_LEVELS = Object.freeze({
  tambah: Object.freeze([
    { id: "under-5", label: "Bawah 5", english: "Under 5", hint: "Jumlah kurang daripada 5", limit: 5 },
    { id: "under-10", label: "Bawah 10", english: "Under 10", hint: "Jumlah kurang daripada 10", limit: 10 },
    { id: "under-18", label: "Bawah 18", english: "Under 18", hint: "Jumlah kurang daripada 18", limit: 18 }
  ]),
  tolak: Object.freeze([
    { id: "under-5", label: "Bawah 5", english: "Under 5", hint: "Nombor kurang daripada 5", limit: 5 },
    { id: "under-10", label: "Bawah 10", english: "Under 10", hint: "Nombor kurang daripada 10", limit: 10 },
    { id: "under-13", label: "Bawah 13", english: "Under 13", hint: "Nombor kurang daripada 13", limit: 13 },
    { id: "under-15", label: "Bawah 15", english: "Under 15", hint: "Nombor kurang daripada 15", limit: 15 },
    { id: "under-18", label: "Bawah 18", english: "Under 18", hint: "Nombor kurang daripada 18", limit: 18 }
  ])
});

const RANGE_OPERATIONS = Object.freeze(["tambah", "tolak"]);
const RANGE_DIFFICULTIES = Object.freeze(["easy", "medium", "hard"]);

export function hasRangeLevels(operation) {
  return RANGE_OPERATIONS.includes(operation);
}

export function getRangeLevels(operation) {
  return RANGE_LEVELS[operation] || null;
}

export function getDefaultRangeLevel(operation) {
  const levels = getRangeLevels(operation);
  if (!levels?.length) return null;
  return "under-10";
}

export function getRangeLevel(operation, levelId) {
  const levels = getRangeLevels(operation);
  if (!levels?.length) return null;
  return levels.find((level) => level.id === levelId) || levels.find((level) => level.id === getDefaultRangeLevel(operation)) || levels[0];
}

export function getRangeDifficulty(operation, levelId) {
  const levels = getRangeLevels(operation);
  if (!levels?.length) return "easy";
  const index = Math.max(0, levels.findIndex((level) => level.id === levelId));
  return RANGE_DIFFICULTIES[Math.min(RANGE_DIFFICULTIES.length - 1, Math.floor((index / levels.length) * RANGE_DIFFICULTIES.length))];
}

export function getRangeLimit(operation, levelId) {
  return getRangeLevel(operation, levelId)?.limit || null;
}

export function isFactInRange(operation, fact, levelId) {
  const limit = getRangeLimit(operation, levelId);
  if (!limit || !fact) return false;
  if (operation === "tambah") return fact.answer < limit;
  if (operation === "tolak") return fact.first < limit && fact.answer >= 0;
  return false;
}

export function createRangeQuestion(operation, levelId, random = Math.random) {
  const limit = getRangeLimit(operation, levelId);
  if (!limit || !["tambah", "tolak"].includes(operation)) return null;

  const randomInteger = (min, max) => Math.floor(random() * (max - min + 1)) + min;

  if (operation === "tambah") {
    const answer = randomInteger(2, limit - 1);
    const first = randomInteger(1, answer - 1);
    return { a: first, b: answer - first, answer };
  }

  const first = randomInteger(1, limit - 1);
  const second = randomInteger(1, first);
  return { a: first, b: second, answer: first - second };
}
