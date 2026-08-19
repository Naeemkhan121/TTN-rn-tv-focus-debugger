export type TVPlatform =
  | 'webos'
  | 'tizen'
  | 'vidaa'
  | 'androidtv'
  | 'tvos'
  | 'auto';

export type FocusDirection = 'up' | 'down' | 'left' | 'right' | 'select' | 'unknown';

export type DiagnosticSeverity = 'info' | 'warning' | 'error';

export type DiagnosticCode =
  | 'MISSING_INITIAL_FOCUS'
  | 'DUPLICATE_PREFERRED_FOCUS'
  | 'BROKEN_FOCUS_CHAIN'
  | 'CIRCULAR_FOCUS_CHAIN'
  | 'FOCUS_LOST_AFTER_RERENDER'
  | 'DUPLICATE_FOCUS_REF'
  | 'MISSING_FOCUS_REF';

export interface TVFocusDebuggerConfig {
  /** Default: __DEV__ */
  enabled?: boolean;
  /** Warnings only, no transition logs */
  lite?: boolean;
  /** Ring buffer size for focus history. Default: 50 */
  maxHistory?: number;
  /** Debounce for transition logs in ms. Default: 150 */
  logDebounceMs?: number;
  /** Debounce for validation runs in ms. Default: 300 */
  validateDebounceMs?: number;
  /** Target TV platform for diagnostics and prompts */
  platform?: TVPlatform;
  /** Custom log sink. Default: console.log / console.warn / console.error */
  logSink?: LogSink;
}

export interface LogSink {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export interface FocusNodeMeta {
  label?: string;
  testID?: string;
  screenName?: string;
  hasTVPreferredFocus?: boolean;
  focusable?: boolean;
  nextFocusUp?: string;
  nextFocusDown?: string;
  nextFocusLeft?: string;
  nextFocusRight?: string;
}

export interface FocusNodeEntry extends FocusNodeMeta {
  id: string;
  mountGeneration: number;
  isFocused: boolean;
  registeredAt: number;
}

export interface FocusTransition {
  nodeId: string;
  label?: string;
  testID?: string;
  screenName?: string;
  direction?: FocusDirection;
  type: 'focus' | 'blur';
  timestamp: number;
}

export interface DiagnosticWarning {
  code: DiagnosticCode;
  severity: DiagnosticSeverity;
  message: string;
  nodeId?: string;
  screenName?: string;
  timestamp: number;
}

export interface FocusDiagnosticsSnapshot {
  enabled: boolean;
  lite: boolean;
  platform: TVPlatform;
  nodeCount: number;
  focusedNodeId: string | null;
  history: FocusTransition[];
  warnings: DiagnosticWarning[];
}

export interface UseTVFocusDebugOptions extends FocusNodeMeta {
  /** Explicit direction for the last navigation (useful on web-based TVs) */
  direction?: FocusDirection;
}

export interface TVFocusDebugHandlers {
  onFocus: () => void;
  onBlur: () => void;
}

export interface FocusDebugPromptContext {
  platform?: TVPlatform;
  diagnostics?: FocusDiagnosticsSnapshot;
  codeSnippet?: string;
  additionalContext?: string;
}

declare const __DEV__: boolean;

export { __DEV__ };
