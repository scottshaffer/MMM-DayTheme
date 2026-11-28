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
const DT_DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/* Preview step 0..13 -> Sunday day, Sunday night, Monday day ... Saturday night */
function dtPreviewStep(step) {
  return { step, dayIndex: Math.floor(step / 2), night: step % 2 === 1 };
}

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
    hdr: false, // true for an HDR display: deeper daytime colors and tinted (not white) glass cards
    hdrLightness: 70, // with hdr: how light the daytime page is, 50-90 (lower = deeper); or per day, e.g. { thu: 62 }
    updateInterval: 60 * 1000,
    previewButton: true, // with a position (e.g. "bottom_left"), shows a button that steps through every theme
    previewTimeout: 120 // seconds without a tap before the preview goes back to the live theme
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
    if (!this.data.position || this.config.previewButton === false) {
      wrapper.style.display = "none";
      return wrapper;
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dt-preview-button";
    button.innerHTML = '<i class="fa-solid fa-palette dt-icon"></i><span class="dt-text"><span class="dt-label"></span><span class="dt-sub"></span></span>';
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      this.stepPreview();
    });
    wrapper.appendChild(button);
    this.button = button;
    this.renderButton();
    return wrapper;
  },

  /* ---- Theme preview: each tap shows the next theme, Sunday day, Sunday night ... Saturday
     night, then back to live. While previewing, the page and every Glass card are held in the
     previewed mode; when it ends, the live day/night state is put back exactly as it was. ---- */

  stepPreview() {
    const next = this.preview ? this.preview.step + 1 : 0;
    if (next >= 14) {
      this.endPreview();
      return;
    }
    if (!this.preview) {
      this.saved = { mmDay: document.body.classList.contains("mm-day"), lightEls: new Map() };
      this.holdTimer = setInterval(() => this.holdMode(), 500);
    }
    this.preview = dtPreviewStep(next);
    this.apply();
    this.holdMode();
    this.renderButton();
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => this.endPreview(), (Number(this.config.previewTimeout) || 120) * 1000);
  },

  endPreview() {
    if (!this.preview) return;
    clearInterval(this.holdTimer);
    clearTimeout(this.idleTimer);
    this.preview = null;
    document.body.classList.toggle("mm-day", this.saved.mmDay);
    for (const [el, cls] of this.saved.lightEls) {
      if (el.isConnected) el.classList.add(cls);
    }
    this.saved = null;
    this.apply();
    this.renderButton();
  },

  // Day: body.mm-day lights every Glass module. Night: also take off the modules' own light
  // classes (remembered, to put back later). Repeated while previewing, since a card can
  // re-render with its live class.
  holdMode() {
    if (!this.preview) return;
    const day = !this.preview.night;
    document.body.classList.toggle("mm-day", day);
    if (day) return;
    for (const cls of ["gc-light", "gt-light", "gmc-light"]) {
      for (const el of document.querySelectorAll(`.${cls}`)) {
        this.saved.lightEls.set(el, cls);
        el.classList.remove(cls);
      }
    }
  },

  renderButton() {
    if (!this.button) return;
    const label = this.button.querySelector(".dt-label");
    const sub = this.button.querySelector(".dt-sub");
    if (this.preview) {
      label.textContent = `${DT_DAY_NAMES[this.preview.dayIndex]} \u00b7 ${this.preview.night ? "Night" : "Day"}`;
      sub.textContent = this.preview.step === 13 ? "Tap to go back to live" : `Theme ${this.preview.step + 1} of 14 \u00b7 tap for next`;
      this.button.classList.add("dt-previewing");
    } else {
      label.textContent = "Preview themes";
      sub.textContent = "Tap to step through each day";
      this.button.classList.remove("dt-previewing");
    }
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
    const day = DT_DAY_KEYS[this.preview ? this.preview.dayIndex : now.getDay()];
    const colors = Object.assign({}, this.defaults.colors, this.config.colors);
    const hdr = this.config.hdr === true;
    // hdrLightness is one number for every day, or per day: { thu: 62, default: 70 }
    const hl = this.config.hdrLightness;
    const dayLightness = hl && typeof hl === "object" ? (hl[day] ?? hl.default ?? 70) : hl;
    const shades = dtDayShades(colors[day], hdr ? dayLightness : false);

    root.dataset.day = day;
    root.dataset.daypart = this.daypart(now.getHours());
    root.dataset.dayThemeWhen = String(this.config.applyWhen).toLowerCase() === "always" ? "always" : "day";
    root.dataset.dayThemeNight = this.config.night === false ? "off" : "on";
    root.dataset.dayThemeHdr = hdr ? "on" : "off";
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
function dtDayShades(hex, hdrLightness = false) {
  const rgb = dtParseHex(hex);
  if (!rgb) return null;
  const [h, s] = dtRgbToHsl(rgb);
  if (hdrLightness !== false) {
    // HDR pushes anything near white to full brightness, so the page drops to a mid-light
    // tone of the same hue and the shades go deeper with it.
    // Cyans and yellows look far brighter than blues and purples at the same HSL lightness,
    // so each shade is pulled most of the way toward one shared brightness, and color is capped so
    // nothing glares.
    const l = Math.min(90, Math.max(50, Number(hdrLightness) || 70));
    const shade = (sat, light) => {
      const sc = Math.min(sat, 60);
      return dtHslString(h, sc, dtEvenLightness(h, sc, light));
    };
    return {
      bg: shade(Math.max(s, 40) + 5, l),
      glow: shade(Math.max(s, 50) + 10, l - 10),
      dot: shade(Math.max(s, 55) + 15, l - 22)
    };
  }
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

/* Lightness for hue h / saturation s whose brightness sits 70% of the way (geometrically) from
   what lightness l gives and a shared target: three quarters of a neutral grey at l, which is
   where blues and purples already sit. Never lighter than l. */
function dtEvenLightness(h, s, l) {
  const lum = (light) => dtLuminance(dtHslToRgb(h, s, light));
  const target = lum(l) ** 0.3 * (0.75 * dtLinear(l / 100)) ** 0.7;
  if (lum(l) <= target) return l;
  let lo = 5;
  let hi = l;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (lum(mid) > target) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

function dtHslToRgb(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

function dtLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function dtLuminance([r, g, b]) {
  return 0.2126 * dtLinear(r) + 0.7152 * dtLinear(g) + 0.0722 * dtLinear(b);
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
  module.exports = { dtPreviewStep, dtDayShades, dtNightShades, dtParseHex, dtRgbToHsl, DT_DAY_KEYS };
}
