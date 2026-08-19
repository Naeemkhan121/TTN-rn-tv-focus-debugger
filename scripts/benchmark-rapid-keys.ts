/**
 * Standalone benchmark script for rapid key press simulation.
 * Run: npm run benchmark
 */
import {
  enableTVFocusDebugger,
  resetFocusMonitor,
  registerFocusNode,
  handleFocusGain,
  handleFocusBlur,
  onScreenUnmount,
  getFocusDiagnostics,
  getValidationRunCount,
  forceValidation,
} from '../src/core/focusMonitor';

const EVENTS_PER_SECOND = 25;
const DURATION_SECONDS = 10;
const TOTAL_EVENTS = EVENTS_PER_SECOND * DURATION_SECONDS;

async function main(): Promise<void> {
  resetFocusMonitor();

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

  const startMem = process.memoryUsage().heapUsed;
  const intervalMs = 1000 / EVENTS_PER_SECOND;
  let eventCount = 0;

  console.log(
    `Simulating ${TOTAL_EVENTS} focus events at ${EVENTS_PER_SECOND}/sec...`,
  );

  await new Promise<void>((resolve) => {
    const timer = setInterval(() => {
      const id = `bench-node-${eventCount % 20}`;
      registerFocusNode(id, {
        screenName: 'Benchmark',
        label: `Node ${id}`,
        testID: id,
      });
      handleFocusGain(id, 'right');
      handleFocusBlur(id);

      eventCount += 1;
      if (eventCount >= TOTAL_EVENTS) {
        clearInterval(timer);
        resolve();
      }
    }, intervalMs);
  });

  await new Promise((r) => setTimeout(r, 350));
  forceValidation('Benchmark');
  onScreenUnmount('Benchmark');

  const endMem = process.memoryUsage().heapUsed;
  const memDeltaMB = (endMem - startMem) / 1024 / 1024;
  const diagnostics = getFocusDiagnostics();
  const validationRuns = getValidationRunCount();

  console.log('\n--- Benchmark Results ---');
  console.log(`Events processed: ${TOTAL_EVENTS}`);
  console.log(`History size: ${diagnostics.history.length} (max 50)`);
  console.log(`Validation runs: ${validationRuns} (debounced, << ${TOTAL_EVENTS})`);
  console.log(`Registry size after cleanup: ${diagnostics.nodeCount}`);
  console.log(`Heap delta: ${memDeltaMB.toFixed(2)} MB`);

  const failures: string[] = [];

  if (diagnostics.history.length > 50) {
    failures.push(`History exceeded cap: ${diagnostics.history.length}`);
  }
  if (validationRuns >= TOTAL_EVENTS) {
    failures.push(`Validation not debounced: ${validationRuns} runs`);
  }
  if (diagnostics.nodeCount !== 0) {
    failures.push(`Registry leak: ${diagnostics.nodeCount} nodes remain`);
  }
  if (memDeltaMB > 50) {
    failures.push(`Excessive memory growth: ${memDeltaMB.toFixed(2)} MB`);
  }

  if (failures.length > 0) {
    console.error('\nFAILED:');
    failures.forEach((f) => console.error(`  - ${f}`));
    process.exit(1);
  }

  console.log('\nPASSED');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
