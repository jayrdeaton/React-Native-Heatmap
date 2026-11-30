# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

# @rific/heatmap

GitHub-style activity heatmap for React Native - SVG-rendered calendar grid with six cell visual modes, tooltips, and animations, a month calendar of dates and a static grid of minute, hour or day cells (a one-row strip, a week by hour, the calendar's shape) on the same color scale, plus two experimental extras (jittered scatter plot, pan/pinch-zoomable timeline).

Part of the `@rific`/`@tastic` package ecosystem. Published at https://www.npmjs.com/package/@rific/heatmap.

## Commands

```bash
npm run lint         # ESLint check
npm run fix           # ESLint --fix
npm run typecheck     # tsc --noEmit
npm test               # Jest
npm run test:watch    # Jest watch mode
npm run build          # tsup -> dist/ (CJS + ESM + .d.ts)
npm run build:watch   # tsup --watch
npm run verify          # lint + test + typecheck + build, in that order
```

Always run `npm run lint` before finishing any task.

## Release

Tag-based, using npm trusted publishing (OIDC, no token required):

```bash
npm run release:patch   # npm version patch && npm run release (or release:minor / release:major)
```

`release` itself is `git push --follow-tags`. `preversion` runs `npm run verify` first; `prepublishOnly` runs `npm run build`. The `publish.yml` workflow fires on `v*` tags and delegates to the shared reusable workflow (`infinitetoken/Workflows/.github/workflows/npm-publish.yml@v1`) with `id-token: write` permission for OIDC trusted publishing.

## Architecture

`package.json`'s `"react-native"` export points straight at `src/index.ts`, so Metro resolves the TS source directly at dev time with no build step; `dist/` (CJS + ESM + `.d.ts`, via tsup) is what plain-npm/non-Metro consumers get.

```
src/
  index.ts                        - public exports: default `Heatmap` object (.Calendar/.Grid/.Month/.Scatter/.Timeline) + type-only exports
  types.ts                        - every prop/data type: DataPoint, Segment, ColorScale, HeatmapTheme, HeatmapProps, MonthProps, GridProps, GridTheme, ScatterProps,
                                     TimelineDataPoint, TimeBucket, TimelineTheme, TimelineProps, TooltipData, CellMode, TimelineGranularity,
                                     PressableComponent (the injected pressable's type), TimeZone ('local' | 'utc')
  constants/
    index.ts                      - month/day label arrays, weekday initials, default light/dark accent colors, default light/dark HeatmapTheme
                                     and GridTheme objects
  components/
    HeatmapCalendar.tsx           - public .Calendar: year grid, horizontal scroll + onEndReached, month/day labels, the selected day
                                     (its own, or the host's with selectedDate, taps then only reported) and the tooltip drawn from it;
                                     draws the weeks in view at the first idle moment (requestIdleCallback, setTimeout where it's missing)
                                     and the older ones 4 at a time after it, each once the last is on screen (onShown), over a blank of
                                     their width;
                                     the whole calendar is a Pressable (pressable or React Native's) that clears the selection;
                                     measures how many weeks are in view for the ripple's step (waveStep)
    HeatmapCell.tsx                - one cell; a flat look (solid, or an empty day in any mode) is the square's own View, the other
                                     cellMode variants (gradient/density/stacked/dots/priority) and the outline are SVG;
                                     animated, it holds a stack of looks (useFadeLayers), its next one fading in over the rest on its
                                     column's delay (the ripple); press/pulse animations via RN's built-in Animated API, except
                                     today's pulse on web, a CSS keyframe animation
    FadeLayerView.tsx              - one layer of a fade: Animated.View on the native driver, or on web a CSS keyframe fade, paused
                                     once a newer layer is on top
    WeekColumn.tsx                 - one 7-day week of cells; resolves each day's color/segments/today/selected state and its fade's
                                     delay (the wave step times its distance from where the wave starts); today comes from .Calendar
    DayLabels.tsx                  - Mon/Wed/Fri row labels
    MonthLabels.tsx                - month-name labels positioned by week index
    Tooltip.tsx                    - floating tooltip above a pressed cell, or the caller's renderTooltip
    HeatmapMonth.tsx               - public .Month: one month of dates, only the weeks it needs or six with fixedWeeks (plain Views
                                     and Pressables, no SVG), each day on its color from .Calendar's scale, date text by contrast;
                                     controlled month, arrows bounded by minDate/maxDate, selectedDate outlined, weekStartsOn
    HeatmapGrid.tsx                - public .Grid: rows by columns of local minute, hour or day cells ending at endTime, filled across
                                     or down; flex bars in one row, square cells in several; heat scaled from zero (as .Timeline);
                                     marks as tick rows, pending cells hollow, plain Views unless onCellPress makes each a Pressable;
                                     boundaryGap before a line opening a new day among shares of one; a selected cell's outline;
                                     animated, each cell a memoized GridCellView rippling as .Calendar's days (useFadeLayers)
    HeatmapScatter.tsx             - public .Scatter (experimental, see EXPERIMENTAL.md): deterministic jittered dot swarm from segments
    HeatmapTimeline.tsx            - public .Timeline (experimental, see EXPERIMENTAL.md): pan/pinch-zoomable bucketed strip,
                                     hand-rolled PanResponder built once in a run-once layout effect (see in-file comments on why)
  hooks/
    useFadeLayers.ts               - a cell's looks while its next one fades in over them on its delay, shared by .Calendar's
                                     and .Grid's cells: stopped where it is by a newer look, the ones under it dropped once it's in
    useStable.ts                   - the last value handed in while each new one is equal to it (kept in state), so data a host
                                     makes afresh each render keeps what's memoized on it
  utils/
    clock.ts                       - clockFor(timeZone): Date's getters and setters on the device's clock or UTC's (getUTC*/setUTC*),
                                     which every helper reading days or hours goes through
    colorUtils.ts                  - color scale generation/merging, threshold + auto-scale (interpolated) color lookup, theme merging,
                                     near-black/near-white text by WCAG contrast (getContrastTextColor), GridTheme merging
    dateUtils.ts                   - date string parse/format, week-grid building, month-label placement, default 1-year date range,
                                     .Month's month grid (its weeks, or six with fixedWeeks), month shifting and titles
    timeUtils.ts                   - zoom<->granularity math, time bucketing on the local clock, bucket stepping,
                                     time-label formatting for .Timeline, bucket labels for .Grid
    gridUtils.ts                   - .Grid's cells (window, alignment to a whole unit or an even share of one, blanks, fill, pending,
                                     mark, boundary) and its accessibility labels,
                                     kept pure so the tests can read the colors the mocks don't render
    equalityUtils.ts               - sameDataPoints/sameTimelinePoints: whether two data arrays say the same thing, for useStable;
                                     sameSegments, which HeatmapCell also compares looks with
    layoutUtils.ts                 - cellPadding/cellPitch: the one step everything lined up with the cells uses (grid height, day
                                     rows, month labels, each cell's own margins); waveStep, the ripple's delay per week
  __mocks__/
    react-native.ts                - jest mock: View fires onLayout once; Pressable/ScrollView render as real clickable/scrollable divs
                                     (Pressable's accessibilityState.selected as aria-selected; a press stops at the innermost one, as React
                                     Native's responder does); Animated/Easing/StyleSheet/PanResponder/Platform stubs
    react-native-svg.ts             - jest mock: every SVG primitive stubbed to a passthrough or null
  __tests__/
    components/*.test.tsx          - HeatmapCalendar, HeatmapCell, HeatmapGrid, HeatmapMonth, HeatmapScatter, HeatmapTimeline, Tooltip,
                                     WeekColumn
    feedbackPressable.tsx          - not a suite: a stand-in for @rific/feedback-press's Pressable, for the pressable tests
    utils/*.test.ts                 - colorUtils, dateUtils, equalityUtils, timeUtils, layoutUtils, gridUtils
```

`EXPERIMENTAL.md` documents `Scatter`/`Timeline`: exported today but intentionally left out of `README.md` and treated as unstable (no major-bump guarantee) until promoted. It isn't part of the published npm package itself - only `dist`, `src` (minus `__tests__`/`__mocks__`), `README.md`, and `LICENSE` ship (see `package.json`'s `files` array).

## Public API

From `src/index.ts` - a single default export, no named value exports:

```ts
import Heatmap, {
  type CellMode,
  type ColorScale,
  type DataPoint,
  type HeatmapProps,
  type HeatmapTheme,
  type GridProps,
  type GridTheme,
  type MonthProps,
  type ScatterProps,
  type TimeBucket,
  type TimelineDataPoint,
  type TimelineGranularity,
  type TimelineProps,
  type TimelineTheme,
  type TimeZone,
  type TooltipData
} from '@rific/heatmap'
```

`Heatmap` is `{ Calendar: HeatmapCalendar, Grid: HeatmapGrid, Month: HeatmapMonth, Scatter: HeatmapScatter, Timeline: HeatmapTimeline }`.

## Peer Dependencies

- `react` >=19.0.0 - required
- `react-native` >=0.76.0 - required
- `react-native-svg` >=15.0.0 - required (`.Calendar`, `.Scatter` and `.Timeline` draw with it; `.Month` and `.Grid` are plain views)

No optional peer dependencies.

## Injected pressable (2026-10-25)

`pressable` on `.Calendar`, `.Month` and `.Grid` (a `PressableComponent`, `React.ComponentType<PressableProps>`) replaces React Native's `Pressable` for every press they draw, so a host can tap through `@rific/feedback-press`'s `Pressable` (a `selection` haptic on touch-down, honoring its provider's toggle), as every other tap in Jay's apps does. Lumber had been calling `useVibration().selection()` in `onDayPress`/`onMonthChange` instead, which fires on release, and gave a tap elsewhere on the calendar nothing. Nothing depends on feedback-press; it's injected, as `@rific/toaster` injects Paper.

- **Per component, not a provider:** the package has no provider, and a host passes it where it presses. Each component resolves `pressable ?? NativePressable` into a local `Pressable`; `.Calendar` hands it down through `WeekColumn` to `HeatmapCell`, and `.Month` to its `Arrow`.
- **The cell's press spring composes:** `HeatmapCell` hands its own `onPressIn`/`onPressOut` to the injected component, which calls them after its own work, so the animation and the haptic both run. Its test checks both.
- **The tap elsewhere:** `.Calendar`'s outer `TouchableWithoutFeedback` became a `Pressable` (the injected one or React Native's) laid out as the row it wrapped, with `onPress` only while a day is selected. A tap with nothing selected did nothing before either, and with feedback-press a press with no `onPress` stays silent, so that tap gives no haptic. Both are accessible by default, as the wrapper was; the calendar's tests find it as the container's first element (`outside`).
- **The mock's Pressable stops a press at the innermost one** (`claim`, on click, mouse down and mouse up), as React Native's responder hands a touch to the deepest Pressable, so a day's press-in doesn't also reach the calendar's.
- Tests: one per component (`pressable` blocks and cases in the Calendar, Cell, Month and Grid suites), through `src/__tests__/feedbackPressable.tsx`, which notes a press-in when the press has `onPress` or `onLongPress`, as feedback-press's gate does, then calls through.

## Values made each render, and today's pulse on web (2026-10-26)

Found profiling Lumber's desktop app, where the React Compiler dropped a hand-written `useMemo` around a Date in Lumber's `LogHeatmap` and the heatmap re-rendered about 18 times a second at idle. Lumber passes stable dates now; these keep any host safe.

- **Dates are keyed on values:** `.Calendar`'s grid memo is keyed on `startDate`'s and `endDate`'s days (`toDateString`), so `endDate={new Date()}` doesn't rebuild the grid and every column each render. `buildWeekGrid` counts whole days to match: it walks at noon and compares `YYYY-MM-DD` strings. Before, it compared the Dates themselves, so a start later in its day than the end dropped the end day, and in a zone that skips midnight (Chile's September change) the cursor slid to 01:00 and dropped the range's last day. `.Scatter` and `.Timeline` key on `getTime()`, since their output depends on the exact moment.
- **Data is compared by what it says:** `useStable(data, sameDataPoints)` (or `sameTimelinePoints`) in `.Calendar`, `.Month`, `.Scatter` and `.Timeline`. In `.Calendar` a fresh-but-equal array used to give every cell a new `dataPoint` and `segments`, redrawing each SVG cell through `HeatmapCell`'s memo. Metadata is compared one level deep. `colorScale`, `theme` and `renderCell` stay identity-compared: a new `colorScale` or `theme` only re-renders the week columns (the cells take primitives), and a function can't be compared by value. `.Grid` memoizes nothing.
- **A cell's onPress never changes:** `handleCellPress` reads the selection, data map, `select` and `onDayPress` from a ref written in a layout effect, so its deps are `[]`. When it depended on them, a tap (a new `selectedDate`) or a host's inline `onDayPress` or `onSelectionChange` handed every cell a new `onPress`, past `HeatmapCell`'s memo: counted with `renderCell`, a tap on a year of days redrew all 366 cells where only the one or two whose outline changes should. The week columns still re-render on a tap (they take `selectedDate`), but their cells hold. The React Compiler wouldn't have fixed it, since it memoizes the handler on the same inputs.
- **Today's pulse on web is CSS:** react-native-web runs `useNativeDriver` animations in JavaScript, so `Animated.loop` committed every frame while today was on screen (60 a second in an offscreen Electron window at 60fps). On web (`Platform.OS`, read at render so the tests can switch it) the cell draws inside a `View` with `animationKeyframes` (1 to 1.2 and back), `cubic-bezier(0.37, 0, 0.63, 1)` (Easing.inOut(Easing.sin) to within 0.2%) on each half, and 5 animationDurations a pulse, as the native loop's two 2.5 timings (`PULSE_HALF`). It's a view of its own because a CSS animation of `transform` overrides the press spring's transform on the same view.
- **Keyframe transforms must be CSS strings:** react-native-web 0.21 turns a `transform` array into CSS only at a style's top level (`preprocess`); inside `animationKeyframes` an array becomes a declaration the browser drops, so every step comes out empty and nothing moves. The first version did this; the jest mock can't catch it. It was caught by bundling a page with esbuild against Lumber's react-native-web (react-native-svg swapped for a DOM `<svg>` shim, since its web build imports native modules) and loading it offscreen in Lumber-Desktop's Electron: with strings, the keyframes read `scale(1)`/`scale(1.2)`, the wrapper's computed transform moved through 1.19, 1.09 and 1.01, and React made 0 commits a second at idle.
- **Tests:** the cell suite spies on the mocked `View` and `Animated.View` (`jest.spyOn(ReactNative, 'View')`) to read the pulse's style and the transforms; the date and data tests spy on `buildWeekGrid`, `buildDataMap`, `parseDate`, `inferTimeBounds` and `buildTimeDataMap`. Each new test fails on the code before this change. `buildWeekGrid`'s daylight saving test only bites under a `TZ=` with daylight saving; it passed under America/New_York, America/Santiago, Europe/London, Australia/Lord_Howe, Asia/Bangkok and UTC.

## Rippling to the next state (2026-10-27)

Jay liked the calendar's load ripple and asked for changes to ripple too. Before, a day only faded when it went from no data to some (with the column's delay) or back (at once, with no delay), and every other change (a host's level filter, a new busiest day rescaling every shade) snapped. Now any change to what a day draws ripples.

- **A stack of looks:** `HeatmapCell` keeps the looks it draws (`Look`: has data, mode, color, empty color, normalized value, segments) as layers over its empty base. A new look is pushed during render (state derived from props, as `useStable` does) and fades in over the rest on its column's delay; once it's in, the layers under it go. Fading the new color in over the old, rather than out to empty and back, blends them: an opaque color at opacity t over another is their mix at t, so a day passes through the shades between. Going empty is the empty color fading in over the data, so it waits for the wave too. `sameLook` compares only what a mode draws (a solid day only its color; segments by value), so a value in the same shade, or data rebuilt equal, doesn't fade.
- **Interruptions:** a newer look arriving mid-fade stops the one in progress where it is (a stopped native animation holds its value; on web the layer's CSS animation is paused), so a day caught mid-fade carries on from its blend and one the wave hadn't reached still shows the look before. At most 4 layers (`MAX_LAYERS`); past that the oldest one caught mid-fade goes, never the bottom one, which is the only one drawn whole. A first version dropped the bottom one, and in the iOS simulator four quick level taps blanked the older weeks for a frame.
- **Layers are opaque:** each draws its own empty color under it (the gradient mode's center otherwise showed the layer below), so dropping the layers under a finished one never changes the cell. The outline (today, selected) is its own layer over them all, so it never fades. Each layer's gradient and clip ids carry the layer's id, since web ids are global.
- **The wave's cap:** `waveStep(animationDuration, weeksInView)` is a tenth of `animationDuration` a week (35ms), but no more than lets the wave cross the weeks in view in 1.2 animationDurations (420ms). A phone's 13 weeks keep the full step (12 steps of 35ms), and a 1200pt desktop window's 45 cross in the same time instead of 1.5s. `.Calendar` counts the weeks in view from its container's width (`onLayout`); before it's measured, the full step. The first load's ripple is the same wave, so it got quicker on wide screens too and stayed the same on phones.
- **Web:** react-native-web runs Animated from JavaScript, a commit a frame, so on web a fading layer is a CSS keyframe animation (opacity 0 to 1, fill mode both so it waits at 0 through its delay), and a timer for its delay and duration settles it. Its curve, `cubic-bezier(0.385, 0.05, 0.615, 0.95)`, is Animated.timing's default `Easing.inOut(Easing.ease)` to within 0.35% (fitted numerically).
- **When it doesn't fade:** not `animated`, or a `renderCell` drawing the day (Lumber's first sync), changes at once; a day with data when the cell mounts shows it at once.
- **Checked** in Lumber in the iOS simulator (iPhone 18 Pro, RN 0.88, recorded and pulled apart frame by frame): the ERROR filter rippling from today across 14 weeks with each day blending, FATAL, clearing back to all exactly as before, and four quick taps with no blank frames after the fix. In Lumber Dev over CDP at 1200pt: 47 week delays from 0 to 496ms, every layer settled within about a second with none left paused, and two levels tapped 150ms apart leaving 36 layers paused mid-fade that held their opacity. Lumber's heatmap and screen tests pass on it. Not checked: Android, and the non-solid cell modes on a device (the tests draw all six).
- **Tests:** `HeatmapCell.test.tsx` (`fading to the next look`) replaces `Rect` with an element carrying its fill, so a test reads the layers drawn in order, and holds `Animated.timing`'s fades to finish or stop them itself; 7 of its 10 tests fail on the cell before this change. `WeekColumn.test.tsx` and `HeatmapCalendar.test.tsx` cover the step (the mock View measures 300pt), `layoutUtils.test.ts` `waveStep`. The `react-native` mock's `start` callback now gets `{ finished: true }`.

## Hours in quarter days, and the Grid's ripple (2026-10-27)

For Lumber's hourly heatmap (6 rows of hours in columns, a day to every 4, for an app too new for the calendar's weeks), made of `.Grid` rather than a component of its own.

- **Shares of a unit align:** a line (a row, or a column filled down) that evenly divides an hour (15, 20 or 30 minutes) or a day (6, 8 or 12 hours) now aligns as a whole one did, by default when there's more than one line: each starts on its share (`lineStart`), and the cells after the one under way are blank. Shares step on the clock (`setHours`), so a 6-hour line still starts at 06:00 across a daylight saving change; whole units step as before. Two existing tests used 12- and 3-hour lines meaning to slide, now 10 and 5 hours; a grid with a share-of-a-day line that relied on sliding needs `align={false}` (a behavior change for 0.9.0).
- **Days set apart:** a cell that opens an aligned line starting a new day (or hour, or week) is `boundary`; `.Grid` adds `theme.boundaryGap` (0 by default) before that line, as a column's `marginLeft` on every row and on the marks under it, or a row's `marginTop`. The first line gets none.
- **`selected`:** the cell holding that moment gets an outline (`theme.selectedColor`, `#0f0f0f` light, `#f0f0f0` dark, 1.5 wide) laid over it, which never fades.
- **`animated`:** each cell is a `GridCellView` (memoized, every prop a value, so a redraw with the same data redraws no cell) keeping its looks with `useFadeLayers`, the hook `HeatmapCell`'s fade became, and drawing each through `FadeLayerView`. The wave runs across the columns (all in view, so `waveStep(animationDuration, columns)`), from the newest by default. Going to or from a hollow pending look changes at once (`canFade`), since there's nothing to blend. The press handler never changes (a ref holds the latest `onCellPress` and the buckets by start), so a host's inline handler doesn't redraw every cell. Fades assume opaque fills; a translucent one shows the look under it until its fade ends.
- **Keyed by time:** every cell is keyed by its bucket's start, not its index, so when the grid moves on a column the cells still in view keep their looks (and any fade) as they move over, and only the new column mounts.
- **Checked** in Lumber's hourly heatmap, in the iOS simulator (switching to hours rippling in from today, ERROR rippling across 14 columns with a tapped hour's outline holding still) and in Lumber Dev at 1200pt (45 columns, ERROR's delays 0 to 420ms, every fade settled by 0.8s, the outline on one cell). Not checked: Android.
- **Tests:** `gridUtils.test.ts` covers 6-hour columns, 12-hour rows (and sliding with `align={false}`), 15-minute columns and `boundary`; `HeatmapGrid.test.tsx` the gap (by the mocked View's styles), the outline, the ripple's delay, no fade for equal data or a window moving on, pending cells snapping, and a press reaching the newest handler.

## UTC days and hours (2026-11-11)

For Lumber's setting to show times in UTC: `timeZone` on `.Calendar`, `.Month` and `.Grid`, `'local'` (the default, unchanged) or `'utc'`. `.Timeline` and `.Scatter` stay on the device's clock.

- **One clock, passed down:** `clockFor(timeZone)` (utils/clock.ts) is Date's own getters and setters for `'local'` and their `getUTC`/`setUTC` twins for `'utc'`, so the local path makes exactly the calls it made before and there's no second copy of the date math. `toDateString`, `parseDate`, `buildWeekGrid`, `getTodayString`, `getDefaultDateRange`, `bucketStart`, `shiftBucket`, `buildTimeDataMap`, `formatBucketLabel`, `buildGridCells` (and its `lineStart`, `shiftLine`, `opensUnit`) and `getCellLabel` take a `timeZone` defaulting to `'local'`; no module keeps one. The clock's setters pass on only the arguments given, since Date's setters read an explicit `undefined` as NaN.
- **What the zone changes:** `.Calendar` and `.Month`'s today, and the days `.Calendar`'s `startDate` and `endDate` fall on. Day strings (`date`, `minDate`, `maxDate`, `selectedDate`, `month`) are labels and never converted. `.Grid` buckets, aligns, steps and labels on the zone's clock; `endTime`, `minTime`, `pendingBefore`, `selected` and timestamps stay moments. In UTC an hour is 3,600,000 ms and a 6-hour line starts at 00:00, 06:00, 12:00 or 18:00.
- **Today moves on:** `WeekColumn` read today once, at module load (TODO.md had it), so a calendar left open overnight kept the launch day. `.Calendar` now reads `getTodayString(timeZone)` each render and passes it down as `today`, a string, so the columns' memo holds until midnight. Without `endDate` the default year ends on that today, so its grid memo is keyed on it too and moves on with it rather than leaving today past the end.
- **Local 6-hour lines across daylight saving (not changed):** on the device's clock a 6-hour line steps on the clock but its cells step in real time, so in New York the line holding the November change shows 01:00 twice and never reaches 05:00, and in March 06:00 is drawn at the end of one line and the start of the next. UTC has neither.
- **Tests** (each `timeZone` or `in UTC` block) pick moments half an hour either side of a UTC midnight, so in any zone off UTC one of them falls on another local day, and the DST cases sit on the US changes of November 1 and March 8, 2026. Run them under `TZ=`: with `clockFor` forced to the local clock, 25 fail under America/New_York and 23 under Asia/Bangkok and Asia/Kolkata, and none under UTC, where the two clocks agree.

## Testing

- Framework: Jest via `@infinitetoken/jest-config/react-native` (jsdom `testEnvironment`), `@testing-library/react`
- Mocks: `src/__mocks__/react-native.ts`, `src/__mocks__/react-native-svg.ts` - wired in `jest.config.cjs`'s `moduleNameMapper`
- 363 tests across 14 suites (8 component suites + 6 util suites), all passing as of this writing, under `TZ=` America/New_York, Asia/Bangkok, Asia/Kolkata, Australia/Lord_Howe, America/Santiago, Europe/London and UTC
- `.Month`'s colors can't be read in its component tests (the mock renders no styles), so its fill and text color are pinned through the utils they come from: `getAutoScaleColor`/`getColorForValue` and `getContrastTextColor` in colorUtils.test.ts, the grid in dateUtils.test.ts. Its tests pin today with `jest.useFakeTimers({ now })`
- `.Grid` is the same: without `onCellPress` it's only Views, which the mock renders as nothing, so its windows, alignment, colors, pending cells, marks and labels are pinned in gridUtils.test.ts and the component tests press cells made buttons. The tests build times with local `Date`s (`new Date(2026, 9, 24, 9)`), so they pass in any time zone; checked on 2026-10-24 under `TZ=` Asia/Bangkok, Asia/Kolkata (half hour), America/New_York, Australia/Lord_Howe (half-hour daylight saving) and UTC
- One bucketing, on the device's clock unless a `timeZone` of `'utc'` is passed (see UTC days and hours): `bucketStart`/`buildTimeDataMap` start a day at local midnight and an hour at :00 (`setHours`/`setMinutes`), and `shiftBucket` steps days on the calendar, so `.Grid` and `.Timeline` agree with an app that counts local days (Lumber's heatmap once lit Thursday for Friday's 01:22 logs from UTC days). Until 2026-10-24 `.Timeline` floored epoch milliseconds and labeled with `getUTC*`, so on a UTC+7 device its days started at 07:00 and its labels read UTC times; it now steps by `shiftBucket` too, each cell as wide as its real span (a 23 or 25 hour day across a daylight saving change). Its tests pin a tapped hour and a tapped day to local boundaries, and pass under every `TZ=` above
- Every part of `.Calendar` that lines up with the cells steps by `cellPitch` (utils/layoutUtils.ts). Until 2026-10-22 each used `cellSize + gutterSize` while a cell also took `cellPadding` on every side, so with the default theme the grid cut most of Saturday's row off, the day labels slid 2pt a row off their cells and the month labels 4pt a week. The component tests' `react-native` mock renders no styles, so this is pinned by layoutUtils.test.ts; it was checked by eye in Solitaire's web build
- Coverage is collected on every run and held to the fleet's 70% global `coverageThreshold` from `@infinitetoken/jest-config` (no local override in `jest.config.cjs`); real coverage sits far above it (about 99% statements, 96% branches)
- Don't use React Native APIs that 0.88 removed: `InteractionManager` throws an invariant on access in dev and is undefined in production (react-native-web still exports it, so web alone won't catch it). Defer work with the `requestIdleCallback` global instead; jsdom has none, so tests stub it on `globalThis` to cover that path
- When adding new component or util behavior, add a corresponding test case

## Code Style

Enforced by ESLint + Prettier - run `npm run lint` before finishing any task. `eslint.config.cjs` is a bare `require('@infinitetoken/eslint-config/react-native')` - no local overrides; `tsconfig.json` only adds `include`/`exclude` on top of `@infinitetoken/tsconfig/react-native`.

**Prettier config** (`@infinitetoken/eslint-config/prettier`):
- Single quotes, JSX single quotes
- No semicolons
- No trailing commas
- Print width: 1000 (effectively disabled)

**ESLint rules (warnings unless noted):**
- `simple-import-sort` - imports and exports must be sorted
- `react-native/no-inline-styles`, `react-native/no-unused-styles`
- `no-console` - no console statements
- `@typescript-eslint/no-unused-vars` - `varsIgnorePattern`/`argsIgnorePattern`/`caughtErrorsIgnorePattern` all `^_` (unused bindings prefixed `_` are allowed)
- `@typescript-eslint/no-explicit-any` - off inside `__tests__/`/`__mocks__/` (still linted otherwise, just permitted `any` for fixtures/mocking)
- `react-hooks/rules-of-hooks` - error, not a warning
- `react-hooks/exhaustive-deps`, `react-hooks/refs`, `react-hooks/immutability`, `react-hooks/preserve-manual-memoization`, `react-hooks/set-state-in-effect`
- `package-json/order-properties`, `package-json/sort-collections` - on `package.json` itself

## Cheap to draw on a budget phone (2026-11-30)

Jay, in CardTastic: its Stats screen was slow to open on his LG Stylo 6 (Android 10, Cortex-A53), and the calendar was most of it: 1.4 to 1.7 s of React render and about 2,250 native views for a year (365 days), all in one commit, then a RenderThread that never rested. CardTastic's CLAUDE.md, "The Stats screen on the LG Stylo 6", has the method and every number.

- **A flat look is a plain `View`.** Every day was a `Pressable`, an `Animated.View`, a `View` and one or two `Svg`s, and an `Svg` is three native views (itself, a group, the rect) that Android draws in software. A solid day, and an empty day in any mode, draws one flat color, so the square's own `backgroundColor` is it: two views a day, no SVG, about 790 for the year. `isFlat` says which looks; the bottom look, once settled, is the square itself, so a fade is layers over it and nothing sits under it. The other modes draw as before, over the square in the empty color, and the outline stays an `Svg` over everything (one or two a calendar).
- **The press spring's `Animated.View` comes with the first press** (`springs`): a year of them was a fifth of the render. The square that gives way to it takes no touches (`pointerEvents: 'none'`), so the touch is on the `Pressable`, which stays: a touch whose own view goes under it never ends on a phone, and a browser sends no click for one. What a `renderCell` draws is in an `Animated.View` from the start, as it was, so a press never mounts a host's component again.
- **The weeks in view first** (`drawnWeeks`, counted from the newest): at the first idle moment, as the whole year was, the weeks that fit (or a phone's, if it hasn't been measured) plus one; then `WEEKS_A_STEP` (4) more at a time, over a blank of the rest's width so nothing moves. The columns are keyed by their distance from the newest, so a range reaching further back mounts only its own days (keyed from the oldest, every day mounted again).
- **Each step waits for the last to be on screen** (`onShown`: two animation frames, then an idle moment). Idle moments alone are the JavaScript thread's, and it's idle while Android's main thread is still building the views of the commit before, so a screen that had handed over all its steps couldn't draw until every one was built.
- **`todayPulses`** (new prop on `.Calendar`): how many times today pulses before it rests. Any endless animation has the whole window redrawn every frame on Android (the RenderThread walks every view, off screen or not): CardTastic's Stats sat at 95% of one for as long as it was open. Left out, it pulses forever, as it did.
- **Same pixels:** a View's `borderRadius` square is the `Rect`'s `rx` square.
- **Tests:** `HeatmapCell.test.tsx` reads the squares' colors off `View` and `Animated.View` as well as `Rect` (`drawsItsFill`), plus the plain View until the first press, `renderCell` mounted once, a flat look over an SVG one, and `todayPulses`; `HeatmapCalendar.test.tsx` the weeks in view first, the blank's width, the two frames, no further idle moments once drawn, and the weeks kept where they are. Each fails with its line undone.
- **Not checked:** iOS on a device or simulator, Lumber (its calendar takes the same path), and the five SVG modes on a device.
