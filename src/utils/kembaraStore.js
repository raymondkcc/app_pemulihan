import { getActiveProfile, getProfileStore, setActiveProfile, updateProfile, continueAsGuest as continueLocalGuest } from "./profileStore.js";

const STORE_KEY = "pemulihan-learning-local-v1";
const SESSION_KEY = "pemulihan-learning-session-v1";
const FREE_PLAYER = {
  id: "local-player",
  nickname: "Pemain",
  avatarId: "bintang",
  track: "both",
  progress: {},
  isGuest: false,
  isLocal: true
};

function readStore() {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORE_KEY) || "null");
    return value && typeof value === "object" ? value : { adults: [], students: [], classes: [] };
  } catch {
    return { adults: [], students: [], classes: [] };
  }
}

function writeStore(value) {
  try { window.localStorage.setItem(STORE_KEY, JSON.stringify(value)); } catch { /* local-only fallback */ }
  return value;
}

function readSession() {
  try {
    const value = JSON.parse(window.localStorage.getItem(SESSION_KEY) || "null");
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

function writeSession(value) {
  try { window.localStorage.setItem(SESSION_KEY, JSON.stringify(value)); } catch { /* local-only fallback */ }
  return value;
}

function studentFromProfile(profile) {
  if (!profile) return { ...FREE_PLAYER };
  return { ...FREE_PLAYER, ...profile, track: "both", isGuest: false, isLocal: true };
}

function nextId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function startKembaraAuth() { return Promise.resolve(); }
export function whenAuthReady() { return Promise.resolve(); }
export async function refreshAppMeta() { return true; }
export function getKembaraStore() { return readStore(); }
export function getKembaraSession() { return readSession(); }
export function getActiveAdult() { return null; }
export function getActiveStudent() { return studentFromProfile(getActiveProfile()); }
export function getDemoStudent() { return getActiveStudent(); }
export function getDemoConfig() { return { active: true, studentToken: "", teacherToken: "" }; }
export function isDemoSessionValid() { return true; }
export function isGuestPathAllowed() { return true; }
export function hasAdmin() { return false; }

export function logoutStudent() {
  writeSession({ ...readSession(), studentId: null });
  return true;
}

export async function logoutAdult() {
  writeSession({ ...readSession(), adultId: null });
  return { ok: true };
}

export function clearClassSession() { return logoutStudent(); }
export function markGuestDemoComplete() { return true; }
export function continueAsGuest() {
  continueLocalGuest();
  return getActiveStudent();
}

export async function startDemoSession() { return { ok: true }; }
export async function loginAdult() { return { ok: true, adult: { id: "local-adult", name: "Pemain", role: "teacher", plan: "free", active: true } }; }
export async function loginAdultWithGoogle() { return loginAdult(); }

export async function findStudentByCode(code) {
  const normalized = String(code || "").trim().toUpperCase();
  return readStore().students.find((student) => student.studentCode === normalized) || null;
}
export async function loginStudentWithCode(code) {
  const student = await findStudentByCode(code);
  return student ? { ok: true, student } : { ok: false, error: "Kod tidak diperlukan. Pilih profil tempatan untuk mula." };
}
export async function loginStudentWithQrToken(code) { return loginStudentWithCode(code); }
export async function loginStudentWithPictures() { return { ok: true, student: getActiveStudent() }; }
export async function loginStudentWithClassCode() { return { ok: true, student: getActiveStudent(), faces: [] }; }

export function getAdultClass(adultId) {
  return readStore().classes.find((item) => item.adultId === adultId) || null;
}
export function listStudentsForAdult(adultId) {
  return readStore().students.filter((student) => !student.archived && (!adultId || student.ownerId === adultId));
}
export function studentSeatCount(adultId) { return listStudentsForAdult(adultId).length; }

export async function ensureAdultClass(adultId = "local-adult") {
  const store = readStore();
  const existing = store.classes.find((item) => item.adultId === adultId);
  if (existing) return existing;
  const record = { id: nextId("class"), adultId, code: "FREE", name: "Ruang pembelajaran" };
  writeStore({ ...store, classes: [...store.classes, record] });
  return record;
}

export async function addStudent({ nickname, avatarId = "bintang", track = "both" } = {}) {
  const store = readStore();
  const student = { id: nextId("student"), nickname: String(nickname || "Pemain").trim(), avatarId, track, ownerId: "local-adult", archived: false };
  writeStore({ ...store, students: [...store.students, student] });
  return student;
}

export async function updateStudent(studentId, patch) {
  const store = readStore();
  const students = store.students.map((student) => student.id === studentId ? { ...student, ...patch } : student);
  writeStore({ ...store, students });
  return students.find((student) => student.id === studentId) || null;
}
export async function updateStudentProfile(studentId, patch) { return updateStudent(studentId, patch); }
export async function archiveStudent(studentId) { return updateStudent(studentId, { archived: true }); }
export async function setStudentLock(studentId, pictureIds) { return updateStudent(studentId, { lock: pictureIds, hasLock: true }); }
export async function resetStudentLock(studentId) { return updateStudent(studentId, { lock: null, hasLock: false }); }
export async function createStudentQrCode(studentId) { return { ok: true, token: studentId, url: `${window.location.origin}/murid?student=${encodeURIComponent(studentId)}` }; }
export async function findClassByCode(code) { return readStore().classes.find((item) => item.code === String(code || "").trim().toUpperCase()) || null; }
export async function listClassFaces(code) { const classRecord = await findClassByCode(code); return { ok: Boolean(classRecord), classRecord, faces: classRecord ? listStudentsForAdult(classRecord.adultId) : [] }; }

export async function loadAdultWorkspace() { return { adult: null, classRecord: await ensureAdultClass(), students: listStudentsForAdult("local-adult") }; }
export async function loadAdminWorkspace() { return { adults: [], students: readStore().students, classes: readStore().classes }; }
export async function bootstrapAdmin({ name = "Pemain", email = "", password = "" } = {}) { return { ok: true, adult: { id: "local-admin", name, email, password, role: "admin", plan: "free", active: true } }; }
export async function createAdult({ name = "Pemain", email = "", role = "teacher" } = {}) { return { ok: true, adult: { id: nextId("adult"), name, email, role, plan: "free", active: true } }; }
export async function setAdultLimit() { return { ok: true }; }
export async function setAdultActive() { return { ok: true }; }
export async function updateAdultAccount(adultId, patch) { return { ok: true, adult: { id: adultId, ...patch, plan: "free" } }; }
export async function deleteAdultAccount() { return { ok: true }; }
export async function makeAdmin() { return { ok: true }; }
export async function setDemoActive(active) { return { ok: true, active: Boolean(active) }; }

export { FREE_PLAYER };
