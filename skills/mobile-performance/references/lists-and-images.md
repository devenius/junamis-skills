# Lists and images

## When to load this reference

Load for scroll jank, long or heterogeneous lists, blank cells, or memory growth from images.

## 1. Why lists are the usual suspect

A virtualized list mounts a window of rows around the viewport and unmounts the rest. When windowing is broken, rows are mounted for the whole data set and memory and render cost grow with the list length. Before tuning props, confirm the list is actually virtualizing: scroll to the middle and check that off-screen rows are not all alive.

## 2. FlatList defaults (React Native, checked 2026-12-08)

From the current React Native documentation:

| Prop | Default | Effect |
|---|---|---|
| `initialNumToRender` | 10 | Rows in the first batch; never unmounted for scroll-to-top |
| `maxToRenderPerBatch` | 10 | Rows rendered per batch while scrolling |
| `updateCellsBatchingPeriod` | 50 ms | Delay between batch renders |
| `windowSize` | 21 | Viewport-height units kept mounted (10 above, 10 below, 1 visible) |
| `removeClippedSubviews` | `true` Android, `false` otherwise | Detaches off-screen native views; can cause missing content on iOS with transforms |

These are the installed version's defaults only if the docs and the lockfile agree; verify for the project's version.

## 3. Order of work

1. **Stable keys.** `keyExtractor` returns a server ID. Index keys remount rows and lose state.
2. **Cheap rows.** A row renders text and a thumbnail, not a chart, a network call, or a new object per render. Move formatting and filtering out of `renderItem`.
3. **Stable `renderItem`.** Define it outside the component or wrap it once; inline arrows defeat memoization.
4. **Memoized row.** Wrap the row in `memo` only after a profile shows it re-rendering with unchanged props.
5. **`getItemLayout`.** When every row has a fixed height, it skips async measurement. Do not use it with variable heights.
6. **Window tuning.** Lower `windowSize` to trade blank space for memory; raise `maxToRenderPerBatch` to trade JS work for fewer blanks. Change one at a time and re-measure.
7. **`removeClippedSubviews`.** Test on both platforms; it can drop content with transforms or absolute positioning.

## 4. When the row is the cost

- Move images to display size (see below) before switching list libraries.
- Split heterogeneous lists by row type so recycling pools do not thrash.
- Avoid nested vertical lists inside a scroll container; use headers and footers.
- If a tuned list still drops frames in a release build, evaluate a recycling list library against your actual data and device. Do not switch libraries to hide an expensive row.

## 5. Images

| Mistake | Consequence | Fix |
|---|---|---|
| Full-resolution photo in a thumbnail | Large decode cost and memory | Request the display size from the image service/CDN |
| No explicit dimensions | Layout shift and extra measurement | Fixed width/height or aspect ratio |
| No placeholder | Flash of blank | Blurhash or a low-quality placeholder that does not shift layout |
| Unbounded cache | Memory grows until the OS kills the app | Set a cache budget; clear on logout |
| Decode on the main thread | Dropped frames while scrolling | Use a library that decodes off the main thread where supported |
| Recycled cell shows the previous image | Wrong image flash | Key the image state by item ID / use `recyclingKey` |

## 6. Verification

- Scroll to the end in a release build on a mid-range Android device and an older iPhone; watch memory and dropped frames.
- Rotate, background/foreground, and revisit the screen several times; memory should return near baseline.
- Re-test with a screen reader after virtualization changes.
- Report the before/after trace, not just "smoother".
