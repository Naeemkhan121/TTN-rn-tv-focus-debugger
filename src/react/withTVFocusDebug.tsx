import {
  forwardRef,
  useMemo,
  type ComponentType,
} from 'react';
import { useTVFocusDebug } from './useTVFocusDebug';
import type { UseTVFocusDebugOptions } from '../types';

export interface WithTVFocusDebugProps {
  focusDebugOptions?: UseTVFocusDebugOptions;
}

export function withTVFocusDebug<P extends object>(
  WrappedComponent: ComponentType<P>,
  defaultOptions?: UseTVFocusDebugOptions,
) {
  const displayName =
    WrappedComponent.displayName || WrappedComponent.name || 'Component';

  const WithTVFocusDebug = forwardRef<unknown, P & WithTVFocusDebugProps>(
    (props, ref) => {
      const { focusDebugOptions, ...rest } = props as P &
        WithTVFocusDebugProps;
      const mergedOptions = useMemo(
        () => ({ ...defaultOptions, ...focusDebugOptions }),
        [focusDebugOptions],
      );
      const focusHandlers = useTVFocusDebug(mergedOptions);

      return (
        <WrappedComponent
          ref={ref}
          {...(rest as P)}
          onFocus={mergeHandlers(
            (rest as { onFocus?: () => void }).onFocus,
            focusHandlers.onFocus,
          )}
          onBlur={mergeHandlers(
            (rest as { onBlur?: () => void }).onBlur,
            focusHandlers.onBlur,
          )}
        />
      );
    },
  );

  WithTVFocusDebug.displayName = `withTVFocusDebug(${displayName})`;
  return WithTVFocusDebug;
}

function mergeHandlers(
  original?: () => void,
  debug?: () => void,
): () => void {
  if (!original && !debug) {
    return () => {};
  }
  if (!original) {
    return debug!;
  }
  if (!debug) {
    return original;
  }
  return () => {
    debug();
    original();
  };
}
