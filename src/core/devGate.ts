import type { TVFocusDebuggerConfig } from '../types';
import {
  DEFAULT_LOG_DEBOUNCE_MS,
  DEFAULT_MAX_HISTORY,
  DEFAULT_VALIDATE_DEBOUNCE_MS,
} from '../constants';

declare const __DEV__: boolean;

let config: Required<
  Pick<
    TVFocusDebuggerConfig,
  'lite' | 'maxHistory' | 'logDebounceMs' | 'validateDebounceMs' | 'platform'
  >
> & {
  enabled: boolean;
  logSink: NonNullable<TVFocusDebuggerConfig['logSink']>;
} = {
  enabled: typeof __DEV__ !== 'undefined' ? __DEV__ : false,
  lite: false,
  maxHistory: DEFAULT_MAX_HISTORY,
  logDebounceMs: DEFAULT_LOG_DEBOUNCE_MS,
  validateDebounceMs: DEFAULT_VALIDATE_DEBOUNCE_MS,
  platform: 'auto',
  logSink: {
    info: (message: string) => console.log(message),
    warn: (message: string) => console.warn(message),
    error: (message: string) => console.error(message),
  },
};

export function getConfig() {
  return config;
}

export function setConfig(partial: TVFocusDebuggerConfig): void {
  config = {
    ...config,
    ...partial,
    logSink: partial.logSink ?? config.logSink,
    enabled:
      partial.enabled !== undefined
        ? partial.enabled
        : typeof __DEV__ !== 'undefined'
          ? __DEV__
          : false,
  };
}

export function resetConfig(): void {
  config = {
    enabled: typeof __DEV__ !== 'undefined' ? __DEV__ : false,
    lite: false,
    maxHistory: DEFAULT_MAX_HISTORY,
    logDebounceMs: DEFAULT_LOG_DEBOUNCE_MS,
    validateDebounceMs: DEFAULT_VALIDATE_DEBOUNCE_MS,
    platform: 'auto',
    logSink: {
      info: (message: string) => console.log(message),
      warn: (message: string) => console.warn(message),
      error: (message: string) => console.error(message),
    },
  };
}

export function isDebuggerActive(): boolean {
  if (typeof __DEV__ !== 'undefined' && !__DEV__) {
    return false;
  }
  return config.enabled;
}
