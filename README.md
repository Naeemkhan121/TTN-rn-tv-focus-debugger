# rn-tv-focus-debugger

Lightweight, dev-only focus and spatial navigation debugger for React Native TV apps. Diagnose focus issues on LG webOS, Samsung Tizen, Vidaa OS, Android TV, and tvOS.

## Features

- Logs focus transitions (gain/loss, direction, screen) in human-readable format
- Detects common misconfigurations:
  - Missing `hasTVPreferredFocus` on initial-focus elements
  - Broken or circular `nextFocusUp/Down/Left/Right` chains
  - Focus lost after re-render/remount
  - Duplicate or missing focus refs
- **Lite mode** — warnings only, no verbose transition logs (for low-end TV QA)
- **Zero production impact** — tree-shakeable, gated behind `__DEV__` and an explicit `enabled` flag
- Platform-aware AI prompt templates for deeper debugging

## Installation

```bash
npm install rn-tv-focus-debugger
# or
yarn add rn-tv-focus-debugger
```

### Peer dependencies

```json
{
  "react": ">=18.0.0",
  "react-native": ">=0.73.0"
}
```

### react-native-tvos

If your app uses the TV fork, alias `react-native` to `react-native-tvos` in `package.json`:

```json
{
  "dependencies": {
    "react-native": "npm:react-native-tvos@0.76.0-0"
  }
}
```

This package peers on `react-native` only and works with both the fork and built-in TV support.

## Quick start

```tsx
import { Pressable, Text } from 'react-native';
import {
  FocusDebugProvider,
  enableTVFocusDebugger,
  useTVFocusDebug,
} from 'rn-tv-focus-debugger';

// Call once at app startup (dev/QA builds only)
enableTVFocusDebugger({
  platform: 'tizen', // 'webos' | 'tizen' | 'vidaa' | 'androidtv' | 'tvos' | 'auto'
  lite: false,
});

export default function App() {
  return (
    <FocusDebugProvider screenName="Home">
      <HomeScreen />
    </FocusDebugProvider>
  );
}

function HomeScreen() {
  return <Card title="Featured" />;
}

function Card({ title }: { title: string }) {
  const focusDebug = useTVFocusDebug({ label: title, testID: 'home-card' });

  return (
    <Pressable {...focusDebug} onPress={() => {}}>
      <Text>{title}</Text>
    </Pressable>
  );
}
```

## Lite mode (low-end devices)

On QA devices with limited RAM/CPU (512MB–1GB, older WebKit on Tizen/webOS), enable lite mode to suppress transition logs and keep only critical warnings:

```ts
enableTVFocusDebugger({ lite: true, platform: 'webos' });
```

| Mode | Transition logs | Warnings/errors |
|------|----------------|-----------------|
| Default | Yes (debounced) | Yes |
| Lite | No | Yes |

## Production build safety

All diagnostic logic is:

1. **Compile-time gated** — Metro/babel strip `__DEV__` blocks in release builds
2. **Runtime gated** — `enabled` defaults to `__DEV__`; set `enabled: false` to force off
3. **Tree-shakeable** — `"sideEffects": false` in package.json

In production, `useTVFocusDebug` returns no-op handlers with near-zero overhead. Do not call `enableTVFocusDebugger({ enabled: true })` in production.

## API

### `enableTVFocusDebugger(config?)`

| Option | Default | Description |
|--------|---------|-------------|
| `enabled` | `__DEV__` | Master switch |
| `lite` | `false` | Warnings only |
| `maxHistory` | `50` | Ring buffer size |
| `logDebounceMs` | `150` | Debounce transition logs |
| `validateDebounceMs` | `300` | Debounce validation runs |
| `platform` | `'auto'` | Target TV platform |
| `logSink` | `console.*` | Custom log output |

### `disableTVFocusDebugger()`

Disables the debugger and tears down timers/registry.

### `getFocusDiagnostics()`

Returns a snapshot: `history`, `warnings`, `nodeCount`, `focusedNodeId`.

### `FocusDebugProvider`

Wraps a screen. Tracks mount/unmount and optional re-renders (`trackRerender`).

### `useTVFocusDebug(options)`

Returns `{ onFocus, onBlur }` handlers to spread onto focusable components.

### `withTVFocusDebug(Component, defaultOptions?)`

HOC for class or legacy components.

## AI prompt templates

```ts
import {
  FOCUS_NAVIGATION_DEBUGGER_PROMPT,
  buildFocusDebugPrompt,
  getFocusDiagnostics,
} from 'rn-tv-focus-debugger';

const prompt = buildFocusDebugPrompt({
  platform: 'vidaa',
  diagnostics: getFocusDiagnostics(),
  codeSnippet: myComponentSource,
  additionalContext: 'Focus disappears after FlatList scroll',
});

// Copy `prompt` into your AI assistant
```

## Platform notes

| Platform | Focus engine | Tips |
|----------|-------------|------|
| LG webOS | JS spatial nav (often Norigin) | Pass explicit `direction` in `useTVFocusDebug` if needed |
| Samsung Tizen | JS spatial nav | Use `lite: true` on older models; test in Tizen Studio Emulator |
| Vidaa OS | JS spatial nav | Same as webOS/Tizen |
| Android TV | Cartesian proximity | Verify off-screen items don't steal focus |
| tvOS | UIFocusEngine | Prefer `TVFocusGuideView` over `nextFocus*` for complex layouts |

## Manual QA checklist

### LG webOS TV Simulator

1. Install [webOS TV Simulator](https://webostv.developer.lge.com/develop/tools/simulator-installation)
2. Enable debugger: `enableTVFocusDebugger({ platform: 'webos' })`
3. Navigate a grid with D-pad; verify transition logs in Web Inspector console
4. Navigate 10+ screens; confirm no slowdown (registry cleans up on unmount)
5. Run 5+ minutes; check memory in Web Inspector stays stable

### Samsung Tizen Studio Emulator

1. Install [Tizen Studio](https://developer.tizen.org/development/tizen-studio/download)
2. Enable debugger with `lite: true` on older emulator images
3. Repeat navigation and memory checks above
4. Test rapid D-pad input; logs should be debounced, not per-keypress

### Vidaa SDK

1. Use Vidaa SDK simulator if available for your target SDK version
2. If no simulator, test on hardware with `lite: true`
3. Verify focus warnings appear for broken `nextFocus*` chains

### Prolonged navigation test (all platforms)

1. Navigate between 10+ screens over 5–10 minutes
2. Confirm `getFocusDiagnostics().nodeCount` returns to 0 after leaving a screen
3. No increasing lag on key presses

## Development

```bash
npm install
npm run lint
npm test
npm run test:benchmark
npm run benchmark   # standalone 10s rapid-key simulation
npm run build
```

## License

MIT
