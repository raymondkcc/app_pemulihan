import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { transformWithOxc } from "vite";

const root = new URL("../src/", import.meta.url);

function testWindow(path) {
  const storage = new Map();
  const location = new URL(path, "https://app.test");
  return {
    location: { pathname: location.pathname, search: location.search, replace(value) { this.redirect = value; } },
    localStorage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    dispatchEvent() {}
  };
}

async function loadModule(entry, window, mocks, stubComponents = false) {
  const context = vm.createContext({ window, URL, URLSearchParams, console, CustomEvent: class {} });
  const cache = new Map();
  async function moduleFor(id) {
    if (cache.has(id)) return cache.get(id);
    let exports = mocks[id];
    if (!exports && (id.endsWith(".css") || (stubComponents && id.endsWith(".jsx") && id !== entry))) {
      exports = { default: function Activity(props) { return { props }; } };
    }
    let module;
    if (exports) {
      module = new vm.SyntheticModule(Object.keys(exports), function () {
        for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
      }, { context, identifier: id });
    } else {
      let source = await readFile(new URL(id), "utf8");
      if (id.endsWith(".jsx")) source = (await transformWithOxc(source, new URL(id).pathname, { jsx: { runtime: "automatic" } })).code;
      module = new vm.SourceTextModule(source, { context, identifier: id });
    }
    cache.set(id, module);
    return module;
  }
  const module = await moduleFor(entry);
  await module.link((specifier, parent) => moduleFor(specifier.startsWith(".") ? new URL(specifier, parent.identifier).href : specifier));
  await module.evaluate();
  return module.namespace;
}

async function renderRoute(path, { adult = null, student = null } = {}) {
  const window = testWindow(path);
  const jsx = (type, props, key) => ({ type, props, key });
  const app = await loadModule(new URL("App.jsx", root).href, window, {
    react: { useEffect() {}, useState: (value) => [typeof value === "function" ? value() : value, () => {}] },
    "react/jsx-runtime": { jsx, jsxs: jsx },
    [new URL("utils/kembaraStore.js", root).href]: {
      getActiveAdult: () => adult, getActiveStudent: () => student,
      isGuestPathAllowed: () => false, isDemoSessionValid: () => false,
      refreshAppMeta() {}, startDemoSession() {}, startKembaraAuth() {}, whenAuthReady() {}
    },
    [new URL("utils/interfaceAudio.js", root).href]: { isInteractiveTarget() {}, playInterfaceClick() {} },
    "lucide-react": { BookOpen() {}, Calculator() {}, Flag() {}, Footprints() {}, Sparkles() {} }
  }, true);
  const appElement = app.default();
  const route = appElement.type();
  return { result: route?.type ? route.type(route.props) : route, window };
}

test("all activities are available without teacher or student access checks", async () => {
  const paths = ["/addition-regroup", "/minus-regroup", "/zombie-defense", "/mosquito-splat", "/kvk"];
  for (const path of paths) {
    const { result, window } = await renderRoute(path);
    assert.equal(window.location.redirect, undefined);
    assert.ok(result?.props);
    assert.equal(result.props.backHref, path === "/kvk" ? "/murid/bahasa-melayu?category=suku-kata" : "/murid/matematik/aktiviti");
  }
  const { result } = await renderRoute("/murid/bahasa-melayu?category=perkataan");
  assert.equal(result.props.initialCategory, "perkataan");
  assert.equal(result.props.teachingMode, false);
});

test("standalone activities return to the local learning space", async () => {
  for (const path of ["/addition-regroup", "/minus-regroup", "/zombie-defense", "/mosquito-splat?game=mosquito"]) {
    const { result } = await renderRoute(path);
    assert.equal(result.props.backHref, "/murid/matematik/aktiviti");
  }
  const { result, window } = await renderRoute("/murid/matematik/aktiviti");
  result.props.onBack();
  assert.equal(window.location.href, "/murid/ruang");
});

test("legacy teacher routes resolve to the unrestricted learning space", async () => {
  for (const path of ["/cikgu", "/akaun", "/admin", "/demo/student", "/demo/teacher", "/cikgu/mengajar"]) {
    const { result } = await renderRoute(path);
    assert.equal(result, null);
  }
});

test("the learning dashboard is available regardless of former role", async () => {
  const { result } = await renderRoute("/murid/ruang", { adult: { id: "old-teacher" }, student: { id: "old-student" } });
  assert.ok(result?.props);
});

test("local store does not use remote authentication", async () => {
  const window = testWindow("/");
  const store = await loadModule(new URL("utils/kembaraStore.js", root).href, window, {});
  assert.equal(store.getActiveAdult(), null);
  assert.equal(store.getActiveStudent().isLocal, true);
  assert.equal((await store.loginAdult("ignored", "ignored")).ok, true);
  assert.equal(store.getActiveAdult(), null);
  assert.equal((await store.loginStudentWithPictures()).ok, true);
  assert.equal(store.getActiveStudent().isLocal, true);
});
