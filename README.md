# MMM-DayTheme

A [MagicMirror²](https://magicmirror.builders/) module that gives each day of the week its own
background color: a pastel during the day and a dark version of the same color at night. It
switches at sunrise and sunset.

![Saturday to Friday: day on the left, night on the right](screenshots/week.jpg)

It's designed for the liquid-glass modules
[MMM-GlassClock](https://github.com/scottshaffer/MMM-GlassClock),
[MMM-GlassTempest](https://github.com/scottshaffer/MMM-GlassTempest) and
[MMM-GlassMonthlyCalendar](https://github.com/scottshaffer/MMM-GlassMonthlyCalendar): their cards
pick up the day's color, and they switch between light and dark together with the background.

## Install

```sh
cd ~/MagicMirror/modules
git clone https://github.com/scottshaffer/MMM-DayTheme.git
```

Nothing else to install. To update later, run `git pull` in the `MMM-DayTheme` folder.

## Set up

**1. Add the module** to the `modules` list in `config/config.js`:

```js
{
  module: "MMM-DayTheme",
  position: "bottom_left",   // where the theme preview button goes
  config: {
    previewButton: true,     // turn off once you're happy with the colors
    colors: {
      sun: "#E1F2E8",        // pale sage mint
      mon: "#F7F1E3",        // warm sand
      tue: "#FCE7DC",        // apricot
      wed: "#EDE4F5",        // misty lavender
      thu: "#DFF1F7",        // ice blue
      fri: "#FAF3D4",        // soft buttercream
      sat: "#E2E8F8"         // periwinkle
    }
  }
},
```

These are the default colors, so you can leave out `colors` entirely or change only the days
you want. Pick light, soft colors. The night version of each one is worked out for you.

**2. Turn on page-wide day mode** in MMM-GlassMonthlyCalendar. The module watches for this to
know whether it's day or night:

```js
{
  module: "MMM-GlassMonthlyCalendar",
  position: "top_right",
  config: {
    dayMode: "auto",
    dayModeScope: "page"
  }
},
```

**3. Restart MagicMirror.**

## Check the colors

With `previewButton: true` and a `position`, a button appears on screen. Each tap shows the next
theme and names it on the button: Sunday day, Sunday night, Monday day, through Saturday night.
The whole screen changes, so you see exactly how each day will look. Tap once more after
Saturday night, or wait two minutes, to go back to normal.

When you're done, set `previewButton: false`. The colors keep working without the button.

## HDR displays

If your screen has HDR on, the pastels can look blown out and the cards can turn white-on-white.
Add `hdr: true` to get deeper daytime colors and tinted cards with clear edges:

```js
config: {
  hdr: true,
  hdrLightness: 70   // 50–90: lower for deeper color, higher for paler
}
```

If one day still looks too bright, set it on its own: `hdrLightness: { thu: 62, default: 70 }`.

## All options

| Option | Default | What it does |
| :-- | :-- | :-- |
| `colors` | see above | Daytime color for each day (`sun` … `sat`) |
| `nightColors` | made from `colors` | Pick your own dark color for a night, e.g. `{ sat: "#14123a" }` |
| `night` | `true` | `false`: no night colors, so your own `custom.css` background shows at night |
| `applyWhen` | `"day"` | `"always"`: show the pastel all the time instead of switching at night |
| `hdr` | `false` | `true` for HDR screens (see above) |
| `hdrLightness` | `70` | With `hdr`: how light days are, 50–90, or per day `{ thu: 62, default: 70 }` |
| `previewButton` | `true` | Show the theme preview button. It also needs a `position` |
| `previewTimeout` | `120` | Seconds before the preview goes back to normal by itself |

## Troubleshooting

- **The night colors show all day.** Page-wide day mode isn't on. Add `dayModeScope: "page"` to
  MMM-GlassMonthlyCalendar (step 2). Not using that calendar? Set `applyWhen: "always"`.
- **MagicMirror shows a config error** such as "unexpected identifier". A comma is usually
  missing. Every setting needs a comma after it except the last one in its `{ }`, and the comma
  goes before any `// comment`.
- **Nothing changed after editing.** Restart MagicMirror after every config or module update.
- **No button on screen.** The module needs a `position`, and `previewButton` must be `true`.

## For CSS tinkerers

The module writes the current day onto the page, so `custom.css` can style by day or time of day:

```css
html[data-day="sat"] { /* Saturday only */ }
html[data-daypart="evening"]::before { opacity: 0.3; }  /* morning, afternoon, evening, night */
```

The colors are also available as CSS variables: `--day-bg`, `--day-glow`, `--day-dot` and
`--night-base`, `--night-glow`, `--night-dot`.

## Credit

This module was written by Claude Opus.

## License

MIT
