import { RingBuffer } from '../src/core/logger';
import {
  enableTVFocusDebugger,
  disableTVFocusDebugger,
  getFocusDiagnostics,
  handleFocusGain,
  handleFocusBlur,
  registerFocusNode,
  unregisterFocusNode,
  resetFocusMonitor,
  getValidationRunCount,
  forceValidation,
  forceFlushLogs,
} from '../src/core/focusMonitor';
import { isDebuggerActive } from '../src/core/devGate';

describe('focusMonitor', () => {
  const logs: string[] = [];
  const warnings: string[] = [];

  beforeEach(() => {
    resetFocusMonitor();
    logs.length = 0;
    warnings.length = 0;
    enableTVFocusDebugger({
      enabled: true,
      lite: false,
      maxHistory: 10,
      logDebounceMs: 50,
      validateDebounceMs: 100,
      logSink: {
        info: (msg) => logs.push(msg),
        warn: (msg) => warnings.push(msg),
        error: (msg) => warnings.push(msg),
      },
    });
  });

  afterEach(() => {
    resetFocusMonitor();
  });

  it('is inactive when disabled', () => {
    disableTVFocusDebugger();
    expect(isDebuggerActive()).toBe(false);

    registerFocusNode('x', { screenName: 'Home' });
    expect(getFocusDiagnostics().nodeCount).toBe(0);
  });

  it('records focus transitions in bounded history', () => {
    for (let i = 0; i < 15; i += 1) {
      const id = `node-${i}`;
      registerFocusNode(id, { screenName: 'Home', label: `Item ${i}` });
      handleFocusGain(id, 'right');
      handleFocusBlur(id);
    }

    const history = getFocusDiagnostics().history;
    expect(history.length).toBeLessThanOrEqual(10);
  });

  it('suppresses transition logs in lite mode', () => {
    enableTVFocusDebugger({ enabled: true, lite: true, logDebounceMs: 10 });
    registerFocusNode('a', { screenName: 'Home', label: 'A' });
    handleFocusGain('a', 'right');

    forceFlushLogs();
    expect(logs.length).toBe(0);
  });

  it('still emits warnings in lite mode', () => {
    enableTVFocusDebugger({ enabled: true, lite: true, validateDebounceMs: 10 });
    registerFocusNode('a', {
      screenName: 'Home',
      nextFocusRight: 'missing',
    });

    forceValidation('Home');
    expect(warnings.length).toBeGreaterThan(0);
  });

  it('cleans up registry on unregister', () => {
    registerFocusNode('a', { screenName: 'Home' });
    expect(getFocusDiagnostics().nodeCount).toBe(1);
    unregisterFocusNode('a');
    expect(getFocusDiagnostics().nodeCount).toBe(0);
  });

  it('debounces validation runs', () => {
    for (let i = 0; i < 20; i += 1) {
      const id = `n-${i}`;
      registerFocusNode(id, { screenName: 'Home' });
      handleFocusGain(id, 'down');
    }

    const runsBeforeWait = getValidationRunCount();
    expect(runsBeforeWait).toBeLessThan(20);
  });
});

describe('RingBuffer', () => {
  it('caps capacity', () => {
    const buf = new RingBuffer<number>(5);
    for (let i = 0; i < 10; i += 1) {
      buf.push(i);
    }
    expect(buf.length).toBe(5);
    expect(buf.toArray()).toEqual([5, 6, 7, 8, 9]);
  });
});
