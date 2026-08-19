export type {
  TVPlatform,
  FocusDirection,
  DiagnosticSeverity,
  DiagnosticCode,
  TVFocusDebuggerConfig,
  LogSink,
  FocusNodeMeta,
  FocusNodeEntry,
  FocusTransition,
  DiagnosticWarning,
  FocusDiagnosticsSnapshot,
  UseTVFocusDebugOptions,
  TVFocusDebugHandlers,
  FocusDebugPromptContext,
} from './types';

export {
  enableTVFocusDebugger,
  disableTVFocusDebugger,
  getFocusDiagnostics,
  registerFocusNode,
  updateFocusNode,
  unregisterFocusNode,
  handleFocusGain,
  handleFocusBlur,
  setLastDirection,
  createFocusNodeId,
  onScreenMount,
  onScreenRerender,
  onScreenUnmount,
  resetFocusMonitor,
} from './core/focusMonitor';

export { isDebuggerActive, getConfig, setConfig } from './core/devGate';
export { FocusNodeRegistry, globalRegistry } from './core/registry';
export { runValidators } from './core/validators';

export { FocusDebugProvider } from './react/FocusDebugProvider';
export type { FocusDebugProviderProps } from './react/FocusDebugProvider';
export { useTVFocusDebug } from './react/useTVFocusDebug';
export { withTVFocusDebug } from './react/withTVFocusDebug';
export type { WithTVFocusDebugProps } from './react/withTVFocusDebug';

export {
  FOCUS_NAVIGATION_DEBUGGER_PROMPT,
  buildFocusDebugPrompt,
} from './prompts';

export {
  DEFAULT_MAX_HISTORY,
  DEFAULT_LOG_DEBOUNCE_MS,
  DEFAULT_VALIDATE_DEBOUNCE_MS,
} from './constants';
