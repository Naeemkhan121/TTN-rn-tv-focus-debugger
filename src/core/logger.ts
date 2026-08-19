import type { FocusTransition } from '../types';
import { getConfig } from './devGate';
import { DIAGNOSTIC_PREFIX } from '../constants';

export class RingBuffer<T> {
  private buffer: T[];
  private index = 0;
  private count = 0;

  constructor(private readonly capacity: number) {
    this.buffer = new Array(capacity);
  }

  push(item: T): void {
    this.buffer[this.index] = item;
    this.index = (this.index + 1) % this.capacity;
    if (this.count < this.capacity) {
      this.count += 1;
    }
  }

  toArray(): T[] {
    if (this.count === 0) {
      return [];
    }
    if (this.count < this.capacity) {
      return this.buffer.slice(0, this.count);
    }
    return this.buffer.slice(this.index).concat(this.buffer.slice(0, this.index));
  }

  get length(): number {
    return this.count;
  }

  clear(): void {
    this.index = 0;
    this.count = 0;
    this.buffer = new Array(this.capacity);
  }
}

type PendingLog = {
  transitions: FocusTransition[];
};

let history = new RingBuffer<FocusTransition>(50);
let pendingLog: PendingLog | null = null;
let logTimer: ReturnType<typeof setTimeout> | null = null;

export function getHistory(): FocusTransition[] {
  return history.toArray();
}

export function resetHistory(capacity?: number): void {
  const maxHistory = capacity ?? getConfig().maxHistory;
  history = new RingBuffer<FocusTransition>(maxHistory);
}

export function recordTransition(transition: FocusTransition): void {
  history.push(transition);

  const config = getConfig();
  if (config.lite) {
    return;
  }

  if (!pendingLog) {
    pendingLog = { transitions: [] };
  }
  pendingLog.transitions.push(transition);

  if (logTimer) {
    return;
  }

  logTimer = setTimeout(() => {
    flushPendingLogs();
  }, config.logDebounceMs);
}

function flushPendingLogs(): void {
  logTimer = null;
  if (!pendingLog || pendingLog.transitions.length === 0) {
    pendingLog = null;
    return;
  }

  const config = getConfig();
  const sink = config.logSink;
  const lines: string[] = [];

  for (let i = 0; i < pendingLog.transitions.length; i += 1) {
    const t = pendingLog.transitions[i];
    const direction = t.direction ? ` via ${t.direction}` : '';
    const label = t.label || t.testID || t.nodeId;
    lines.push(
      `${t.type === 'focus' ? '→' : '←'} ${label}${direction} [${t.screenName ?? 'unknown'}]`,
    );
  }

  sink.info(`${DIAGNOSTIC_PREFIX} ${lines.join(' | ')}`);
  pendingLog = null;
}

export function cancelPendingLogs(): void {
  if (logTimer) {
    clearTimeout(logTimer);
    logTimer = null;
  }
  pendingLog = null;
}

/** @internal For tests */
export function getPendingLogCount(): number {
  return pendingLog?.transitions.length ?? 0;
}

/** @internal For tests */
export function forceFlushLogs(): void {
  if (logTimer) {
    clearTimeout(logTimer);
    logTimer = null;
  }
  flushPendingLogs();
}
