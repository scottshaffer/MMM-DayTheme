# MMM-DayTheme

A [MagicMirror²](https://magicmirror.builders/) helper that gives the page a different background
for each day of the week: a pastel by day and a dark version of the same color by night. It pairs
with the liquid-glass modules
([MMM-GlassClock](https://github.com/scottshaffer/MMM-GlassClock),
[MMM-GlassTempest](https://github.com/scottshaffer/MMM-GlassTempest),
[MMM-GlassMonthlyCalendar](https://github.com/scottshaffer/MMM-GlassMonthlyCalendar)):
the background and the calendar's glass take the day's color, and switch between the pastel and
the night version at sunrise and sunset along with the Glass modules' light and dark looks.

![Saturday to Friday: day on the left, night on the right](screenshots/week.jpg)

| Day | Day color | Night |
| :-- | :-- | :-- |
| Sunday | pale sage mint `#E1F2E8` | deep forest green |
| Monday | warm sand `#F7F1E3` | bronze |
| Tuesday | apricot `#FCE7DC` | ember red |
| Wednesday | misty lavender `#EDE4F5` | deep plum |
| Thursday | ice blue `#DFF1F7` | deep teal |
| Friday | soft buttercream `#FAF3D4` | honey gold |
| Saturday | periwinkle `#E2E8F8` | midnight indigo |

## Install

```sh
cd ~/MagicMirror/modules
git clone https://github.com/scottshaffer/MMM-DayTheme.git
```

No `npm install` needed.

## Configure

Give it a position to get the theme preview button there; leave the position out and it works
without showing anything:

```js
{
  module: "MMM-DayTheme",
  position: "bottom_left"
},
```

### Theme preview button

Each tap shows the next theme with the day's name on the button: Sunday day, Sunday night,
Monday day … Saturday night (14 in all). The background and every Glass card switch with it,
so you see exactly what that day and night will look like. The tap after Saturday night goes
back to the live theme, as does leaving it alone for two minutes (`previewTimeout`). Turn the
button off with `previewButton: false`.

Day and night follow the page's day mode (`body.mm-day`). Have MMM-GlassMonthlyCalendar set it
for the whole page so the colors change at sunrise and sunset:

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

### Options

| Option | Default | Description |
| :-- | :-- | :-- |
| `colors` | the table above | Any day's color, e.g. `{ sun: "#FFE4EC" }`; days you leave out keep theirs |
| `applyWhen` | `"day"` | `"day"`: pastel in day mode, night version otherwise. `"always"`: pastel all the time |
| `night` | `true` | `false` keeps your custom.css background at night |
| `nightColors` | `{}` | A dark base color for any night, e.g. `{ sat: "#14123a" }`; its hue leads that night's washes and circles |
| `dayparts` | `{ morning: 5, afternoon: 12, evening: 17, night: 21 }` | Hour each part of the day starts |
| `updateInterval` | `60000` | How often it checks the time, ms |
| `hdr` | `false` | `true` for an HDR display: deeper daytime colors, tinted glass cards with colored edges, and firmer text, so nothing turns white-on-white. Night is unchanged |
| `hdrLightness` | `70` | With `hdr`, how light the daytime page is, 50–90. Lower it if days still look washed out, raise it for a paler look. Set it per day with an object: `{ thu: 62, default: 70 }`. Cyans and yellows (Thursday, Friday, Monday, Sunday) are automatically set darker than blues and purples so every day looks about equally bright |
| `previewButton` | `true` | Show the theme preview button (needs a `position`) |
| `previewTimeout` | `120` | Seconds without a tap before the preview goes back to live |

The deeper shades for the color washes, the circles behind the glass and the whole night look
are worked out from each pastel, so one color per day is all you set. Warm colors (sand,
buttercream, apricot) go toward amber and rose at night rather than olive.

## Styling your own way

The module writes these onto `<html>`, for use in `custom.css`:

| | Example |
| :-- | :-- |
| `data-day` | `sun` … `sat` |
| `data-daypart` | `morning`, `afternoon`, `evening`, `night` |
| `--day-bg`, `--day-glow`, `--day-dot` | the day's pastel and two deeper shades |
| `--night-base`, `--night-base2`, `--night-glow` … `--night-glow3`, `--night-dot` … `--night-dot3` | the night version |

```css
/* Dim the circles in the evening */
html[data-daypart="evening"]::before { opacity: 0.3; }
```

## Tests

```sh
npm test
```
## CREDIT
This module was written by Claude Opus

## License

MIT
