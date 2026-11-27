/* MMM-DayTheme: a different background color for each day of the week.
 *
 * No card of its own. Once a minute it writes the weekday and part of the day onto <html>
 * (data-day="sat", data-daypart="evening") and sets the day's colors as CSS variables
 * (--day-bg, --day-glow, --day-dot) along with a dark version for night (--night-*).
 * MMM-DayTheme.css paints the page with them.
 *
 * The pastel shows while the page is in day mode (body.mm-day, set by MMM-GlassMonthlyCalendar
 * with dayModeScope "page") and the dark version the rest of the time, so the Glass modules'
 * light/dark palettes and the background switch together at sunrise and sunset.
 */

/* global Module, Log */

const DT_DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

Module.register("MMM-DayTheme", {
  defaults: {
    colors: {
      sun: "#E1F2E8", // pale sage mint
      mon: "#F7F1E3", // warm sand
      tue: "#FCE7DC", // apricot
      wed: "#EDE4F5", // misty lavender
      thu: "#DFF1F7", // ice blue
      fri: "#FAF3D4", // soft buttercream
      sat: "#E2E8F8" // periwinkle
    },
    applyWhen: "day", // "day" (pastel while body.mm-day is set, dark version otherwise) | "always" (pastel all the time)
    night: true, // dark version of the day's color from sunset to sunrise; false keeps custom.css at night
    nightColors: {}, // optional dark base color per day, e.g. { sat: "#14123a" }; otherwise made from the pastel
    dayparts: { morning: 5, afternoon: 12, evening: 17, night: 21 }, // start hour of each part
    updateInterval: 60 * 1000
  },

  getStyles() {
    return ["MMM-DayTheme.css"];
  },

  start() {
    Log.info(`Starting module: ${this.name}`);
    this.apply();
    this.timer = setInterval(() => this.apply(), this.config.updateInterval);
  },

  getDom() {
    const wrapper = document.createElement("div");
    wrapper.style.display = "none";
    return wrapper;
  },

  daypart(hour) {
    const p = Object.assign({}, this.defaults.dayparts, this.config.dayparts);
    if (hour >= p.morning && hour < p.afternoon) return "morning";
    if (hour >= p.afternoon && hour < p.evening) return "afternoon";
    if (hour >= p.evening && hour < p.night) return "evening";
    return "night";
  },

  apply(now = new Date()) {
    const root = document.documentElement;
    const day = DT_DAY_KEYS[now.getDay()];
    const colors = Object.assign({}, this.defaults.colors, this.config.colors);
    const shades = dtDayShades(colors[day]);

    root.dataset.day = day;
    root.dataset.daypart = this.daypart(now.getHours());
    root.dataset.dayThemeWhen = String(this.config.applyWhen).toLowerCase() === "always" ? "always" : "day";
    root.dataset.dayThemeNight = this.config.night === false ? "off" : "on";
    if (shades) {
      root.style.setProperty("--day-bg", shades.bg);
      root.style.setProperty("--day-glow", shades.glow);
      root.style.setProperty("--day-dot", shades.dot);
    }
    const night = dtNightShades(colors[day], (this.config.nightColors || {})[day]);
    if (night) {
      for (const [k, v] of Object.entries(night)) root.style.setProperty(`--night-${k}`, v);
    }
  }
});

/* From one pastel, make the page color plus two deeper shades of the same hue:
   "glow" for the soft color washes and "dot" for the circles the glass cards blur. */
function dtDayShades(hex) {
  const rgb = dtParseHex(hex);
  if (!rgb) return null;
  const [h, s] = dtRgbToHsl(rgb);
  return {
    bg: hex,
    glow: dtHslString(h, Math.min(100, Math.max(s, 45) + 10), 84),
    dot: dtHslString(h, Math.min(100, Math.max(s, 55) + 15), 72)
  };
}

/* The night version: same hue, deep and saturated. "base" and "base2" make the page,
   "glow" / "glow2" / "glow3" the color washes (glow2 and glow3 lean a little to either side
   of the hue for depth), "dot" / "dot2" / "dot3" the circles behind the glass. A nightColors
   entry replaces the base and its hue leads the rest. */
function dtNightShades(dayHex, nightHex) {
  const own = dtParseHex(nightHex);
  const rgb = own || dtParseHex(dayHex);
  if (!rgb) return null;
  const [h, s0, l0] = dtRgbToHsl(rgb);
  const s = Math.min(85, Math.max(s0, 55)); // pastels are pale; give the night real color
  // Dark yellows and sands turn olive, so warm hues lean toward amber and rose instead of green
  const warm = h >= 15 && h <= 75;
  const hc = warm ? h - 10 : h;
  const [a, b] = warm ? [-18, -36] : [28, -28];
  const gl = warm ? 24 : 30; // darker warm glows read as ember rather than mud
  return {
    base: own ? nightHex : dtHslString(hc, Math.min(s, 60), 6),
    base2: own ? dtHslString(h, Math.min(Math.max(s0, 30), 70), Math.min(l0 + 6, 30)) : dtHslString(hc, Math.min(s, 55), 12),
    glow: dtHslString(hc, s, gl),
    glow2: dtHslString(hc + a, s - 5, gl - 4),
    glow3: dtHslString(hc + b, s - 5, gl - 6),
    dot: dtHslString(hc, Math.min(s + 10, 90), 60),
    dot2: dtHslString(hc + a, Math.min(s + 5, 85), 64),
    dot3: dtHslString(hc + b, Math.min(s + 5, 85), 62)
  };
}

function dtParseHex(hex) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex || "").trim());
  if (!m) return null;
  let v = m[1];
  if (v.length === 3) v = v.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(v.slice(i, i + 2), 16));
}

function dtRgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l * 100];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s * 100, l * 100];
}

function dtHslString(h, s, l) {
  return `hsl(${Math.round(((h % 360) + 360) % 360)} ${Math.round(s)}% ${Math.round(l)}%)`;
}

if (typeof module !== "undefined") {
  module.exports = { dtDayShades, dtNightShades, dtParseHex, dtRgbToHsl, DT_DAY_KEYS };
}
