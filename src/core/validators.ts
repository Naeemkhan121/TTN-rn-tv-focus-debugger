import type {
  DiagnosticCode,
  DiagnosticSeverity,
  DiagnosticWarning,
  FocusDirection,
} from '../types';
import type { FocusNodeRegistry } from './registry';
import { DIAGNOSTIC_PREFIX } from '../constants';

const DIRECTION_KEYS: Array<{
  key: 'nextFocusUp' | 'nextFocusDown' | 'nextFocusLeft' | 'nextFocusRight';
  direction: FocusDirection;
}> = [
  { key: 'nextFocusUp', direction: 'up' },
  { key: 'nextFocusDown', direction: 'down' },
  { key: 'nextFocusLeft', direction: 'left' },
  { key: 'nextFocusRight', direction: 'right' },
];

export function runValidators(
  registry: FocusNodeRegistry,
  screenName?: string,
): DiagnosticWarning[] {
  const warnings: DiagnosticWarning[] = [];
  const nodes = screenName
    ? registry.getByScreen(screenName)
    : registry.getAll();
  const now = Date.now();

  checkDuplicatePreferredFocus(nodes, warnings, now);
  checkDuplicateRefs(nodes, warnings, now);
  checkMissingRefs(nodes, warnings, now);
  checkBrokenChains(registry, nodes, warnings, now);
  checkCircularChains(nodes, warnings, now);

  return warnings;
}

function pushWarning(
  warnings: DiagnosticWarning[],
  code: DiagnosticCode,
  severity: DiagnosticSeverity,
  message: string,
  nodeId?: string,
  screenName?: string,
): void {
  warnings.push({
    code,
    severity,
    message: `${DIAGNOSTIC_PREFIX} ${message}`,
    nodeId,
    screenName,
    timestamp: Date.now(),
  });
}

function checkDuplicatePreferredFocus(
  nodes: ReturnType<FocusNodeRegistry['getAll']>,
  warnings: DiagnosticWarning[],
  _now: number,
): void {
  const preferred = nodes.filter((n) => n.hasTVPreferredFocus);
  if (preferred.length > 1) {
    pushWarning(
      warnings,
      'DUPLICATE_PREFERRED_FOCUS',
      'warning',
      `Multiple hasTVPreferredFocus elements on screen "${preferred[0].screenName}": ${preferred.map((n) => n.testID || n.id).join(', ')}`,
      preferred[0].id,
      preferred[0].screenName,
    );
  }
}

function checkDuplicateRefs(
  nodes: ReturnType<FocusNodeRegistry['getAll']>,
  warnings: DiagnosticWarning[],
  _now: number,
): void {
  const seen = new Map<string, string>();

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (!node.testID) {
      continue;
    }
    const key = `${node.screenName}:${node.testID}`;
    const existing = seen.get(key);
    if (existing) {
      pushWarning(
        warnings,
        'DUPLICATE_FOCUS_REF',
        'warning',
        `Duplicate testID "${node.testID}" on screen "${node.screenName}"`,
        node.id,
        node.screenName,
      );
    } else {
      seen.set(key, node.id);
    }
  }
}

function checkMissingRefs(
  nodes: ReturnType<FocusNodeRegistry['getAll']>,
  warnings: DiagnosticWarning[],
  _now: number,
): void {
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    for (let j = 0; j < DIRECTION_KEYS.length; j += 1) {
      const { key, direction } = DIRECTION_KEYS[j];
      const targetId = node[key];
      if (targetId === '') {
        pushWarning(
          warnings,
          'MISSING_FOCUS_REF',
          'warning',
          `nextFocus${capitalize(direction)} is set but empty on "${node.testID || node.id}"`,
          node.id,
          node.screenName,
        );
      }
    }
  }
}

function checkBrokenChains(
  registry: FocusNodeRegistry,
  nodes: ReturnType<FocusNodeRegistry['getAll']>,
  warnings: DiagnosticWarning[],
  _now: number,
): void {
  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    for (let j = 0; j < DIRECTION_KEYS.length; j += 1) {
      const { key, direction } = DIRECTION_KEYS[j];
      const targetId = node[key];
      if (!targetId) {
        continue;
      }

      const target = registry.get(targetId);
      if (!target) {
        pushWarning(
          warnings,
          'BROKEN_FOCUS_CHAIN',
          'error',
          `nextFocus${capitalize(direction)} on "${node.testID || node.id}" points to missing node "${targetId}"`,
          node.id,
          node.screenName,
        );
        continue;
      }

      if (target.focusable === false) {
        pushWarning(
          warnings,
          'BROKEN_FOCUS_CHAIN',
          'error',
          `nextFocus${capitalize(direction)} on "${node.testID || node.id}" points to non-focusable node "${target.testID || target.id}"`,
          node.id,
          node.screenName,
        );
      }
    }
  }
}

function checkCircularChains(
  nodes: ReturnType<FocusNodeRegistry['getAll']>,
  warnings: DiagnosticWarning[],
  _now: number,
): void {
  const nodeMap = new Map<string, (typeof nodes)[0]>();
  for (let i = 0; i < nodes.length; i += 1) {
    nodeMap.set(nodes[i].id, nodes[i]);
  }

  const visitedGlobal = new Set<string>();

  for (let i = 0; i < nodes.length; i += 1) {
    const start = nodes[i];
    if (visitedGlobal.has(start.id)) {
      continue;
    }

    const path: string[] = [];
    const pathSet = new Set<string>();
    let current: (typeof nodes)[0] | undefined = start;

    while (current) {
      if (pathSet.has(current.id)) {
        pushWarning(
          warnings,
          'CIRCULAR_FOCUS_CHAIN',
          'error',
          `Circular nextFocus chain detected: ${path.concat(current.id).join(' → ')}`,
          current.id,
          current.screenName,
        );
        break;
      }

      pathSet.add(current.id);
      path.push(current.id);
      visitedGlobal.add(current.id);

      const nextId =
        current.nextFocusRight ||
        current.nextFocusDown ||
        current.nextFocusLeft ||
        current.nextFocusUp;

      if (!nextId) {
        break;
      }

      current = nodeMap.get(nextId);
    }
  }
}

export function checkMissingInitialFocus(
  registry: FocusNodeRegistry,
  screenName: string,
): DiagnosticWarning | null {
  const nodes = registry.getByScreen(screenName);
  if (nodes.length === 0) {
    return null;
  }

  const hasPreferred = nodes.some((n) => n.hasTVPreferredFocus);
  const hasFocused = nodes.some((n) => n.isFocused);

  if (!hasPreferred && !hasFocused) {
    return {
      code: 'MISSING_INITIAL_FOCUS',
      severity: 'warning',
      message: `${DIAGNOSTIC_PREFIX} No hasTVPreferredFocus and no focused element on screen "${screenName}" after mount`,
      screenName,
      timestamp: Date.now(),
    };
  }

  return null;
}

export function checkFocusLostAfterRerender(
  registry: FocusNodeRegistry,
  screenName: string,
  generationBefore: number,
): DiagnosticWarning | null {
  const currentGeneration = registry.getScreenGeneration(screenName);
  if (currentGeneration <= generationBefore) {
    return null;
  }

  const nodes = registry.getByScreen(screenName);
  const hasFocused = nodes.some((n) => n.isFocused);

  if (!hasFocused) {
    return {
      code: 'FOCUS_LOST_AFTER_RERENDER',
      severity: 'error',
      message: `${DIAGNOSTIC_PREFIX} Focus lost after re-render/remount on screen "${screenName}" (generation ${generationBefore} → ${currentGeneration})`,
      screenName,
      timestamp: Date.now(),
    };
  }

  return null;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
