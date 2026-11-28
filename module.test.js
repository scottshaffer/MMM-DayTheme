/* Tests for MMM-DayTheme.js (fake DOM, no browser). Run with: npm test */

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const SRC = fs.readFileSync(path.join(__dirname, "MMM-DayTheme.js"), "utf8");

function setup(config = {}) {
  const props = {};
  const root = { dataset: {}, style: { setProperty: (k, v) => (props[k] = v) } };
  const sandbox = {
    Module: { register: (n, d) => (sandbox.def = d) },
    Log: { info() {} },
    document: { documentElement: root, createElement: () => ({ style: {} }) },
    setInterval: () => 1
  };
  vm.runInNewContext(SRC, sandbox);
  const m = Object.create(sandbox.def);
  m.name = "MMM-DayTheme";
  m.config = Object.assign({}, sandbox.def.defaults, config);
  return { m, root, props, sandbox };
}

// Nov 28 2026 is a Saturday, Nov 29 a Sunday
test("Saturday morning gets periwinkle and the morning part", () => {
  const { m, root, props } = setup();
  m.apply(new Date(2026, 10, 28, 9, 0));
  assert.equal(root.dataset.day, "sat");
  assert.equal(root.dataset.daypart, "morning");
  assert.equal(props["--day-bg"], "#E2E8F8");
  assert.match(props["--day-glow"], /^hsl\(/);
  assert.match(props["--day-dot"], /^hsl\(/);
});

test("each weekday maps to its color", () => {
  const { m, props } = setup();
  const want = ["#E1F2E8", "#F7F1E3", "#FCE7DC", "#EDE4F5", "#DFF1F7", "#FAF3D4", "#E2E8F8"];
  for (let i = 0; i < 7; i++) {
    m.apply(new Date(2026, 10, 29 + i, 12)); // Sun Nov 29 .. Sat Dec 5
    assert.equal(props["--day-bg"], want[i]);
  }
});

test("dayparts follow the configured hours", () => {
  const { m } = setup();
  assert.equal(m.daypart(4), "night");
  assert.equal(m.daypart(5), "morning");
  assert.equal(m.daypart(12), "afternoon");
  assert.equal(m.daypart(17), "evening");
  assert.equal(m.daypart(21), "night");
  const custom = setup({ dayparts: { night: 23 } }).m;
  assert.equal(custom.daypart(22), "evening");
});

test("colors can be overridden per day and applyWhen is recorded", () => {
  const { m, root, props } = setup({ colors: { sun: "#ffc0cb" }, applyWhen: "always" });
  m.apply(new Date(2026, 10, 29, 10));
  assert.equal(props["--day-bg"], "#ffc0cb");
  assert.equal(root.dataset.dayThemeWhen, "always");
  m.apply(new Date(2026, 10, 30, 10)); // Monday keeps its default
  assert.equal(props["--day-bg"], "#F7F1E3");
});

test("a bad color leaves the previous colors in place", () => {
  const { m, props } = setup({ colors: { sun: "pink-ish" } });
  m.apply(new Date(2026, 10, 28, 10));
  m.apply(new Date(2026, 10, 29, 10));
  assert.equal(props["--day-bg"], "#E2E8F8");
});

test("deeper shades keep the pastel's hue", () => {
  const { sandbox } = setup();
  const s = vm.runInNewContext('dtDayShades("#E2E8F8")', sandbox);
  const hue = Number(/hsl\((\d+)/.exec(s.dot)[1]);
  assert.ok(hue > 215 && hue < 235, `hue ${hue}`);
});

test("night colors are set for the day and the night option is recorded", () => {
  const { m, root, props } = setup();
  m.apply(new Date(2026, 10, 28, 22)); // Saturday night
  assert.equal(root.dataset.dayThemeNight, "on");
  for (const k of ["base", "base2", "glow", "glow2", "glow3", "dot", "dot2", "dot3"]) {
    assert.match(props[`--night-${k}`], /^hsl\(/, k);
  }
  const base = /hsl\((\d+) (\d+)% (\d+)%\)/.exec(props["--night-base"]);
  assert.ok(Number(base[3]) <= 10, "night base is dark");
});

test("night: false is written to the page", () => {
  const { m, root } = setup({ night: false });
  m.apply(new Date(2026, 10, 28, 22));
  assert.equal(root.dataset.dayThemeNight, "off");
});

test("warm nights lean toward amber and rose, never green", () => {
  const { sandbox } = setup();
  for (const hex of ["#F7F1E3", "#FAF3D4", "#FCE7DC"]) {
    const n = vm.runInNewContext(`dtNightShades("${hex}")`, sandbox);
    for (const v of Object.values(n)) {
      const hue = Number(/hsl\((\d+)/.exec(v)[1]);
      assert.ok(hue <= 45 || hue >= 330, `${hex} ${v}`);
    }
  }
});

test("a nightColors entry becomes the night base", () => {
  const { m, props } = setup({ nightColors: { sat: "#14123a" } });
  m.apply(new Date(2026, 10, 28, 22));
  assert.equal(props["--night-base"], "#14123a");
});

test("preview steps run Sunday day, Sunday night ... Saturday night", () => {
  const { sandbox } = setup();
  const step = (n) => vm.runInNewContext(`dtPreviewStep(${n})`, sandbox);
  assert.deepEqual({ ...step(0) }, { step: 0, dayIndex: 0, night: false });
  assert.deepEqual({ ...step(1) }, { step: 1, dayIndex: 0, night: true });
  assert.deepEqual({ ...step(12) }, { step: 12, dayIndex: 6, night: false });
  assert.deepEqual({ ...step(13) }, { step: 13, dayIndex: 6, night: true });
});

test("while previewing, the previewed day's colors are used", () => {
  const { m, root, props, sandbox } = setup();
  m.preview = vm.runInNewContext("dtPreviewStep(5)", sandbox); // Tuesday night
  m.apply(new Date(2026, 10, 28, 10)); // a Saturday
  assert.equal(root.dataset.day, "tue");
  assert.equal(props["--day-bg"], "#FCE7DC");
});

test("hdr: true deepens the day colors and is written to the page", () => {
  const { m, root, props } = setup({ hdr: true });
  m.apply(new Date(2026, 10, 28, 10)); // Saturday
  assert.equal(root.dataset.dayThemeHdr, "on");
  const bg = /hsl\((\d+) (\d+)% (\d+)%\)/.exec(props["--day-bg"]);
  assert.ok(bg, props["--day-bg"]);
  assert.ok(Number(bg[3]) <= 80, "page is no longer near-white");
  assert.ok(Number(bg[1]) > 215 && Number(bg[1]) < 235, "keeps the periwinkle hue");
  const plain = setup();
  plain.m.apply(new Date(2026, 10, 28, 10));
  assert.equal(plain.root.dataset.dayThemeHdr, "off");
  assert.equal(plain.props["--day-bg"], "#E2E8F8");
});

test("hdrLightness sets how deep the HDR page is, within 50-90", () => {
  const light = (cfg, date = new Date(2026, 10, 28, 10)) => {
    const { m, props } = setup(Object.assign({ hdr: true }, cfg));
    m.apply(date);
    return Number(/(\d+)%\)$/.exec(props["--day-bg"])[1]);
  };
  assert.ok(light({}) >= 68); // Saturday's periwinkle already sits near the shared brightness
  assert.ok(light({ hdrLightness: 62 }) < light({}));
  assert.equal(light({ hdrLightness: 20 }), light({ hdrLightness: 50 }));
  assert.equal(light({ hdrLightness: 99 }), light({ hdrLightness: 90 }));
});

test("HDR evens out brightness: Thursday's cyan is pulled darker than Saturday's blue", () => {
  const bgL = (date) => {
    const { m, props } = setup({ hdr: true });
    m.apply(date);
    return Number(/(\d+)%\)$/.exec(props["--day-bg"])[1]);
  };
  const thu = bgL(new Date(2026, 11, 3, 10));
  const sat = bgL(new Date(2026, 10, 28, 10));
  assert.ok(thu <= sat - 6, `thu ${thu} sat ${sat}`);
});

test("hdrLightness can be set per day", () => {
  const bgL = (cfg, date) => {
    const { m, props } = setup(Object.assign({ hdr: true }, cfg));
    m.apply(date);
    return Number(/(\d+)%\)$/.exec(props["--day-bg"])[1]);
  };
  const thu = new Date(2026, 11, 3, 10);
  const sat = new Date(2026, 10, 28, 10);
  assert.ok(bgL({ hdrLightness: { thu: 60 } }, thu) < bgL({}, thu));
  assert.equal(bgL({ hdrLightness: { thu: 60 } }, sat), bgL({}, sat)); // other days keep the default
  assert.equal(bgL({ hdrLightness: { default: 62 } }, sat), bgL({ hdrLightness: 62 }, sat));
});
