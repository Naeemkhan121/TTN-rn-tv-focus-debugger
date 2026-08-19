import {
  enableTVFocusDebugger,
  resetFocusMonitor,
  registerFocusNode,
  handleFocusGain,
  handleFocusBlur,
  unregisterFocusNode,
  onScreenUnmount,
  getFocusDiagnostics,
  getValidationRunCount,
  forceValidation,
} from '../src/core/focusMonitor';
import { FocusNodeRegistry } from '../src/core/registry';
import { setActiveRegistry } from '../src/core/focusMonitor';

const EVENTS_PER_SECOND = 25;
const DURATION_SECONDS = 2;
const TOTAL_EVENTS = EVENTS_PER_SECOND * DURATION_SECONDS;

async function simulateRapidKeyPresses(): Promise<void> {
  const registry = new FocusNodeRegistry();
  setActiveRegistry(registry);

  enableTVFocusDebugger({
    enabled: true,
    lite: false,
    maxHistory: 50,
    logDebounceMs: 150,
    validateDebounceMs: 300,
    logSink: {
      info: () => {},
      warn: () => {},
      error: () => {},
    },
  });

  const intervalMs = 1000 / EVENTS_PER_SECOND;
  let eventCount = 0;

  return new Promise((resolve) => {
    const timer = setInterval(() => {
      const id = `bench-node-${eventCount % 10}`;
      if (eventCount % 2 === 0) {
        registerFocusNode(id, {
          screenName: 'Benchmark',
          label: `Node ${id}`,
          testID: id,
        });
        handleFocusGain(id, 'right');
      } else {
        handleFocusBlur(id);
      }

      eventCount += 1;
      if (eventCount >= TOTAL_EVENTS) {
        clearInterval(timer);
        resolve();
      }
    }, intervalMs);
  });
}

describe('benchmark: rapid key presses', () => {
  beforeEach(() => {
    resetFocusMonitor();
  });

  afterEach(() => {
    onScreenUnmount('Benchmark');
    resetFocusMonitor();
  });

  it(`handles ${TOTAL_EVENTS} rapid focus events without unbounded history`, async () => {
    await simulateRapidKeyPresses();

    const diagnostics = getFocusDiagnostics();
    expect(diagnostics.history.length).toBeLessThanOrEqual(50);
  }, 10000);

  it('debounces validation instead of running on every event', async () => {
    await simulateRapidKeyPresses();

    // Allow debounce timer to fire once
    await new Promise((r) => setTimeout(r, 350));
    forceValidation('Benchmark');

    const validationRuns = getValidationRunCount();
    expect(validationRuns).toBeLessThan(TOTAL_EVENTS);
  }, 10000);

  it('cleans up registry after screen unmount', async () => {
    await simulateRapidKeyPresses();
    onScreenUnmount('Benchmark');

    for (let i = 0; i < 10; i += 1) {
      unregisterFocusNode(`bench-node-${i}`);
    }

    expect(getFocusDiagnostics().nodeCount).toBe(0);
  }, 10000);
});
