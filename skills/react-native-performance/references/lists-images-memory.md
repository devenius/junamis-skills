# Lists, images and memory

## When to load this reference

Load when scrolling janks, rows re-render, images spike memory, or memory grows after navigation.

## List virtualization

Virtualization mounts only a window of rows around the viewport. All tuning is a trade between blank areas, memory and JS work per batch.

### FlatList / VirtualizedList props

| Prop | Default | Raising it | Lowering it |
|---|---|---|---|
| `windowSize` | 21 (10 viewports above and below) | Fewer blank areas, more memory and mount cost | Less memory, more blank areas |
| `maxToRenderPerBatch` | 10 | Fewer blanks, longer JS batches that can block presses | Shorter batches, more blanks |
| `updateCellsBatchingPeriod` | 50 ms | Less frequent, larger batches | More frequent, smaller batches |
| `initialNumToRender` | 10 | Covers the viewport on first paint, slower initial render | Faster first render, possible blanks |
| `removeClippedSubviews` | true on Android, false otherwise | Detaches off-screen native views (main-thread win) | Avoids known missing-content bugs with transforms/absolute positioning |

Other high-value settings:

- `getItemLayout` when rows have a known fixed size: skips async measurement.
- `keyExtractor` returning a stable domain ID, never the index.
- `React.memo` on the row with a precise comparator, and a stable `renderItem` (`useCallback`, hoisted).
- Keep rows small: no heavy formatting, filtering or large trees per row; precompute derived fields.

### FlashList selection

| Situation | Choice |
|---|---|
| New Architecture, modern RN | FlashList 2.x (JS-only, view recycling, no size estimates) |
| Legacy architecture | FlashList 1.x, or FlatList |
| Small list, simple rows | FlatList is fine; do not add a dependency for nothing |

FlashList 2.x is New Architecture only. Verify architecture before recommending it, and check the installed version.

### Anti-patterns

- A `FlatList` inside a `ScrollView` (renders everything). Use the list's `ListHeaderComponent`/`ListFooterComponent` or one list.
- Index keys, which remount rows on insert/reorder and lose local state.
- Recreating `data` or `renderItem` every render.
- Dynamic row heights in huge lists without measurement strategy.

## Images

- Request display-sized images (width/height in the URL or via CDN transforms), not full-resolution originals decoded into thumbnails.
- Prefer modern formats and a caching image component; cap the memory cache.
- Provide placeholders and explicit dimensions to avoid layout jumps.
- Preload only what the next screen needs; clear caches on memory warning and on logout (privacy).
- On iOS, animating an image's width/height re-crops and rescales; animate `transform: [{ scale }]` instead.

## Memory

| Symptom | Likely cause | Evidence to collect |
|---|---|---|
| Grows after navigating back and forth | Retained screens, listeners, timers, subscriptions | Repeated-navigation memory graph; heap snapshot diffs |
| Spikes while scrolling images | Oversized decodes, unbounded cache | Platform memory profiler alongside scroll |
| Killed in background | Native resources, large caches | OS memory pressure logs; per-screen footprint |
| Grows only over time | Closures capturing large objects, uncleared intervals | Heap snapshots at intervals; retained-object paths |

Use platform memory tools (Instruments Allocations/Leaks, Android Studio Memory Profiler, Perfetto) rather than the JS heap alone: native image memory and view memory are invisible to a JS-only view. Always remove listeners, clear timers and unsubscribe in effect cleanup, and cancel in-flight requests on unmount.

## Version caveats

FlashList, Reanimated, Gesture Handler and React Native versions interact. Read the lockfile; do not assume the newest version is installed, and check each library's RN compatibility table before upgrading.
