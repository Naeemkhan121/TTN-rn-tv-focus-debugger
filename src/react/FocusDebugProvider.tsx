import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';
import {
  onScreenMount,
  onScreenRerender,
  onScreenUnmount,
} from '../core/focusMonitor';
import { isDebuggerActive } from '../core/devGate';

interface FocusDebugContextValue {
  screenName: string;
}

const FocusDebugContext = createContext<FocusDebugContextValue | null>(null);

export interface FocusDebugProviderProps {
  screenName: string;
  children: ReactNode;
  /** Call when the screen re-renders with new data (e.g. after fetch) */
  trackRerender?: boolean;
}

export function FocusDebugProvider({
  screenName,
  children,
  trackRerender = false,
}: FocusDebugProviderProps): ReactNode {
  const renderCount = useRef(0);

  useEffect(() => {
    if (!isDebuggerActive()) {
      return undefined;
    }

    onScreenMount(screenName);

    return () => {
      onScreenUnmount(screenName);
    };
  }, [screenName]);

  useEffect(() => {
    if (!isDebuggerActive() || !trackRerender) {
      return;
    }

    if (renderCount.current > 0) {
      onScreenRerender(screenName);
    }
    renderCount.current += 1;
  });

  const value = useMemo(() => ({ screenName }), [screenName]);

  return (
    <FocusDebugContext.Provider value={value}>
      {children}
    </FocusDebugContext.Provider>
  );
}

export function useFocusDebugScreen(): string | undefined {
  const context = useContext(FocusDebugContext);
  return context?.screenName;
}

export function useFocusDebugContext(): FocusDebugContextValue | null {
  return useContext(FocusDebugContext);
}
