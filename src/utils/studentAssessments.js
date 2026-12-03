export const ASSESSMENT_SKILLS = {
  bm: [
    { id: "huruf", label: "Huruf" },
    { id: "vokal", label: "Vokal" },
    { id: "suku-kata-kv", label: "Suku Kata KV" },
    { id: "suku-kata-kvk", label: "Suku Kata KVK" },
    { id: "perkataan", label: "Perkataan" }
  ],
  math: [
    { id: "tambah", label: "Tambah" },
    { id: "tolak", label: "Tolak" },
    { id: "darab", label: "Darab" },
    { id: "bahagi", label: "Bahagi" }
  ]
};

function keyFor(studentId) { return `pemulihan-assessments-v1:${studentId || "local-player"}`; }
function read(studentId) {
  try {
    const rows = JSON.parse(window.localStorage.getItem(keyFor(studentId)) || "[]");
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}
function write(studentId, rows) {
  try { window.localStorage.setItem(keyFor(studentId), JSON.stringify(rows)); } catch { /* local-only fallback */ }
  return rows;
}

export async function persistStudentAssessment({ studentId, subject, skillId, score, total }) {
  const record = { id: `${subject}-${skillId}`, studentId, subject, skillId, score: Number(score) || 0, total: Number(total) || 0, updatedAt: new Date().toISOString() };
  const rows = [...read(studentId).filter((item) => item.id !== record.id), record];
  write(studentId, rows);
  return { ok: true, localOnly: true, record };
}
export async function loadStudentAssessmentResults(studentId) { return read(studentId); }
export function getAssessmentSummary(rows = []) {
  const total = rows.reduce((sum, row) => sum + (Number(row.total) || 0), 0);
  const score = rows.reduce((sum, row) => sum + (Number(row.score) || 0), 0);
  return { score, total, percentage: total ? Math.round((score / total) * 100) : 0 };
}
