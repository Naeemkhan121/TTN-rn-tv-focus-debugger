import type {
  DiagnosticWarning,
  FocusDebugPromptContext,
  FocusDirection,
  FocusDiagnosticsSnapshot,
  FocusNodeMeta,
  FocusTransition,
  TVFocusDebuggerConfig,
} from '../types';
import {
  FOCUS_LOST_CHECK_DELAY_MS,
  INITIAL_FOCUS_CHECK_DELAY_MS,
} from '../constants';
import { getConfig, isDebuggerActive, resetConfig, setConfig } from './devGate';
import {
  cancelPendingLogs,
  forceFlushLogs,
  getHistory,
  recordTransition,
  resetHistory,
} from './logger';
import {
  createNodeId,
  FocusNodeRegistry,
  globalRegistry,
} from './registry';
import {
  checkFocusLostAfterRerender,
  checkMissingInitialFocus,
  runValidators,
} from './validators';

let activeRegistry: FocusNodeRegistry = globalRegistry;
let warnings: DiagnosticWarning[] = [];
let validateTimer: ReturnType<typeof setTimeout> | null = null;
let initialFocusTimer: ReturnType<typeof setTimeout> | null = null;
let focusLostTimer: ReturnType<typeof setTimeout> | null = null;
let validationRunCount = 0;
let lastDirection: FocusDirection = 'unknown';

export function enableTVFocusDebugger(config?: TVFocusDebuggerConfig): void {
  setConfig(config ?? {});
  resetHistory(getConfig().maxHistory);
}

export function disableTVFocusDebugger(): void {
  setConfig({ enabled: false });
  teardown();
}

export function getFocusDiagnostics(): FocusDiagnosticsSnapshot {
  const config = getConfig();
  const focused = activeRegistry.getFocusedNode();

  return {
    enabled: isDebuggerActive(),
    lite: config.lite,
    platform: config.platform,
    nodeCount: activeRegistry.size(),
    focusedNodeId: focused?.id ?? null,
    history: getHistory(),
    warnings: warnings.slice(),
  };
}

export function setActiveRegistry(registry: FocusNodeRegistry): void {
  activeRegistry = registry;
}

export function resetFocusMonitor(): void {
  teardown();
  activeRegistry = globalRegistry;
  globalRegistry.clear();
  warnings = [];
  validationRunCount = 0;
  lastDirection = 'unknown';
  resetConfig();
  resetHistory();
}

export function registerFocusNode(
  id: string,
  meta: FocusNodeMeta,
): string {
  if (!isDebuggerActive()) {
    return id;
  }

  activeRegistry.register(id, meta);
  scheduleValidation(meta.screenName);
  return id;
}

export function updateFocusNode(
  id: string,
  meta: Partial<FocusNodeMeta>,
): void {
  if (!isDebuggerActive()) {
    return;
  }

  activeRegistry.update(id, meta);
  scheduleValidation(meta.screenName);
}

export function unregisterFocusNode(id: string): void {
  if (!isDebuggerActive()) {
    return;
  }

  activeRegistry.unregister(id);
}

export function handleFocusGain(
  id: string,
  direction?: FocusDirection,
): void {
  if (!isDebuggerActive()) {
    return;
  }

  const node = activeRegistry.get(id);
  if (!node) {
    return;
  }

  activeRegistry.setFocused(id, true);
  const resolvedDirection = direction ?? lastDirection;

  const transition: FocusTransition = {
    nodeId: id,
    label: node.label,
    testID: node.testID,
    screenName: node.screenName,
    direction: resolvedDirection,
    type: 'focus',
    timestamp: Date.now(),
  };

  recordTransition(transition);
  scheduleValidation(node.screenName);
}

export function handleFocusBlur(id: string): void {
  if (!isDebuggerActive()) {
    return;
  }

  const node = activeRegistry.get(id);
  if (!node) {
    return;
  }

  activeRegistry.setFocused(id, false);

  const transition: FocusTransition = {
    nodeId: id,
    label: node.label,
    testID: node.testID,
    screenName: node.screenName,
    type: 'blur',
    timestamp: Date.now(),
  };

  recordTransition(transition);
}

export function setLastDirection(direction: FocusDirection): void {
  lastDirection = direction;
}

export function createFocusNodeId(): string {
  return createNodeId();
}

export function onScreenMount(screenName: string): void {
  if (!isDebuggerActive()) {
    return;
  }

  activeRegistry.bumpScreenGeneration(screenName);

  if (initialFocusTimer) {
    clearTimeout(initialFocusTimer);
  }

  initialFocusTimer = setTimeout(() => {
    const warning = checkMissingInitialFocus(activeRegistry, screenName);
    if (warning) {
      emitWarning(warning);
    }
    initialFocusTimer = null;
  }, INITIAL_FOCUS_CHECK_DELAY_MS);

  scheduleFocusLostCheck(screenName);
}

export function onScreenUnmount(screenName: string): void {
  if (!isDebuggerActive()) {
    return;
  }

  activeRegistry.clearScreen(screenName);
  cancelPendingLogs();
}

export function onScreenRerender(screenName: string): void {
  if (!isDebuggerActive()) {
    return;
  }

  const generationBefore = activeRegistry.getScreenGeneration(screenName);
  activeRegistry.bumpScreenGeneration(screenName);
  scheduleFocusLostCheck(screenName, generationBefore);
}

function scheduleFocusLostCheck(
  screenName: string,
  generationBefore?: number,
): void {
  if (focusLostTimer) {
    clearTimeout(focusLostTimer);
  }

  const before =
    generationBefore ?? activeRegistry.getScreenGeneration(screenName);

  focusLostTimer = setTimeout(() => {
    const warning = checkFocusLostAfterRerender(
      activeRegistry,
      screenName,
      before,
    );
    if (warning) {
      emitWarning(warning);
    }
    focusLostTimer = null;
  }, FOCUS_LOST_CHECK_DELAY_MS);
}

function scheduleValidation(screenName?: string): void {
  if (validateTimer) {
    return;
  }

  validateTimer = setTimeout(() => {
    validateTimer = null;
    runValidation(screenName);
  }, getConfig().validateDebounceMs);
}

function runValidation(screenName?: string): void {
  validationRunCount += 1;
  const newWarnings = runValidators(activeRegistry, screenName);

  for (let i = 0; i < newWarnings.length; i += 1) {
    emitWarning(newWarnings[i]);
  }
}

function emitWarning(warning: DiagnosticWarning): void {
  const exists = warnings.some(
    (w) => w.code === warning.code && w.nodeId === warning.nodeId && w.message === warning.message,
  );
  if (exists) {
    return;
  }

  warnings.push(warning);
  const sink = getConfig().logSink;

  if (warning.severity === 'error') {
    sink.error(warning.message);
  } else if (warning.severity === 'warning') {
    sink.warn(warning.message);
  } else {
    sink.info(warning.message);
  }
}

function teardown(): void {
  if (validateTimer) {
    clearTimeout(validateTimer);
    validateTimer = null;
  }
  if (initialFocusTimer) {
    clearTimeout(initialFocusTimer);
    initialFocusTimer = null;
  }
  if (focusLostTimer) {
    clearTimeout(focusLostTimer);
    focusLostTimer = null;
  }
  cancelPendingLogs();
  activeRegistry.clear();
}

/** @internal For tests */
export function getValidationRunCount(): number {
  return validationRunCount;
}

/** @internal For tests */
export function getWarnings(): DiagnosticWarning[] {
  return warnings.slice();
}

/** @internal For tests */
export function forceValidation(screenName?: string): void {
  if (validateTimer) {
    clearTimeout(validateTimer);
    validateTimer = null;
  }
  runValidation(screenName);
}

/** @internal For tests */
export { forceFlushLogs };

export type { FocusDebugPromptContext };
