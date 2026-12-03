import { createEmptyProgress, normaliseProgress } from "./multiplicationFacts.js";

const STORAGE_PREFIX = "pemulihan-multiplication-zombie-v1";
function storageKey(studentId) { return `${STORAGE_PREFIX}:${studentId || "local-player"}`; }
function readLocal(studentId) {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey(studentId)) || "null");
    return parsed && typeof parsed === "object" ? parsed : { progress: createEmptyProgress(), sessions: [] };
  } catch {
    return { progress: createEmptyProgress(), sessions: [] };
  }
}
function writeLocal(studentId, value) {
  try { window.localStorage.setItem(storageKey(studentId), JSON.stringify(value)); } catch { /* local-only fallback */ }
  return value;
}
export function mergeMultiplicationProgress(left, right) {
  const first = normaliseProgress(left);
  const second = normaliseProgress(right);
  return Object.fromEntries(Object.keys(first).map((key) => {
    const a = first[key];
    const b = second[key];
    const latest = (Date.parse(b.lastAnsweredAt || "") || 0) >= (Date.parse(a.lastAnsweredAt || "") || 0) ? b : a;
    return [key, { ...latest, attempts: Math.max(a.attempts, b.attempts), correct: Math.max(a.correct, b.correct), wrong: Math.max(a.wrong, b.wrong) }];
  }));
}
export function loadMultiplicationProgress(student) {
  const local = readLocal(student?.id);
  return mergeMultiplicationProgress(local.progress, student?.progress?.multiplicationFacts || {});
}
export function saveLocalMultiplicationSession({ studentId, progress, factDeltas = {}, outcomes = [], summary }) {
  const current = readLocal(studentId);
  const record = { ...summary, factDeltas, outcomes, savedAt: new Date().toISOString(), syncState: "local" };
  const sessions = [...(Array.isArray(current.sessions) ? current.sessions : []).filter((item) => item.sessionId !== record.sessionId), record].slice(-20);
  return writeLocal(studentId, { progress: normaliseProgress(progress), sessions });
}
export async function persistMultiplicationSession(args = {}) {
  return { ok: true, localOnly: true, local: saveLocalMultiplicationSession(args) };
}
export async function loadMultiplicationReport(studentId) {
  const local = readLocal(studentId);
  return Object.entries(local.progress || {}).map(([key, stat]) => ({ key, ...stat }));
}
