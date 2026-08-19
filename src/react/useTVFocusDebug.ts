import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { TVFocusDebugHandlers, UseTVFocusDebugOptions } from '../types';
import {
  createFocusNodeId,
  handleFocusBlur,
  handleFocusGain,
  registerFocusNode,
  setLastDirection,
  unregisterFocusNode,
  updateFocusNode,
} from '../core/focusMonitor';
import { isDebuggerActive } from '../core/devGate';
import { useFocusDebugScreen } from './FocusDebugProvider';

const NOOP_HANDLERS: TVFocusDebugHandlers = {
  onFocus: () => {},
  onBlur: () => {},
};

export function useTVFocusDebug(
  options: UseTVFocusDebugOptions = {},
): TVFocusDebugHandlers {
  const screenFromContext = useFocusDebugScreen();
  const nodeIdRef = useRef<string | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const screenName = options.screenName ?? screenFromContext ?? 'unknown';

  useEffect(() => {
    if (!isDebuggerActive()) {
      return undefined;
    }

    if (!nodeIdRef.current) {
      nodeIdRef.current = createFocusNodeId();
    }

    const id = nodeIdRef.current;
    registerFocusNode(id, {
      ...optionsRef.current,
      screenName,
    });

    return () => {
      unregisterFocusNode(id);
      nodeIdRef.current = null;
    };
  }, [screenName]);

  useEffect(() => {
    if (!isDebuggerActive() || !nodeIdRef.current) {
      return;
    }

    updateFocusNode(nodeIdRef.current, {
      ...optionsRef.current,
      screenName,
    });
  });

  const onFocus = useCallback(() => {
    if (!isDebuggerActive() || !nodeIdRef.current) {
      return;
    }

    const direction = optionsRef.current.direction;
    if (direction) {
      setLastDirection(direction);
    }

    handleFocusGain(nodeIdRef.current, direction);
  }, []);

  const onBlur = useCallback(() => {
    if (!isDebuggerActive() || !nodeIdRef.current) {
      return;
    }

    handleFocusBlur(nodeIdRef.current);
  }, []);

  return useMemo(() => {
    if (!isDebuggerActive()) {
      return NOOP_HANDLERS;
    }
    return { onFocus, onBlur };
  }, [onFocus, onBlur]);
}
