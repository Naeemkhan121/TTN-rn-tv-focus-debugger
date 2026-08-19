import { FocusNodeRegistry } from '../src/core/registry';
import { runValidators } from '../src/core/validators';

describe('validators', () => {
  let registry: FocusNodeRegistry;

  beforeEach(() => {
    registry = new FocusNodeRegistry();
  });

  it('detects duplicate hasTVPreferredFocus', () => {
    registry.register('a', {
      screenName: 'Home',
      testID: 'a',
      hasTVPreferredFocus: true,
    });
    registry.register('b', {
      screenName: 'Home',
      testID: 'b',
      hasTVPreferredFocus: true,
    });

    const warnings = runValidators(registry, 'Home');
    expect(
      warnings.some((w) => w.code === 'DUPLICATE_PREFERRED_FOCUS'),
    ).toBe(true);
  });

  it('detects broken nextFocus chain', () => {
    registry.register('a', {
      screenName: 'Home',
      testID: 'a',
      nextFocusRight: 'missing',
    });

    const warnings = runValidators(registry, 'Home');
    expect(warnings.some((w) => w.code === 'BROKEN_FOCUS_CHAIN')).toBe(true);
  });

  it('detects circular nextFocus chain', () => {
    registry.register('a', {
      screenName: 'Home',
      testID: 'a',
      nextFocusRight: 'b',
    });
    registry.register('b', {
      screenName: 'Home',
      testID: 'b',
      nextFocusRight: 'a',
    });

    const warnings = runValidators(registry, 'Home');
    expect(warnings.some((w) => w.code === 'CIRCULAR_FOCUS_CHAIN')).toBe(true);
  });

  it('detects duplicate testID refs', () => {
    registry.register('a', { screenName: 'Home', testID: 'card' });
    registry.register('b', { screenName: 'Home', testID: 'card' });

    const warnings = runValidators(registry, 'Home');
    expect(warnings.some((w) => w.code === 'DUPLICATE_FOCUS_REF')).toBe(true);
  });
});
