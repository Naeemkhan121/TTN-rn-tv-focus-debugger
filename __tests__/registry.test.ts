import { FocusNodeRegistry } from '../src/core/registry';

describe('FocusNodeRegistry', () => {
  let registry: FocusNodeRegistry;

  beforeEach(() => {
    registry = new FocusNodeRegistry();
  });

  it('registers and retrieves nodes', () => {
    const entry = registry.register('a', {
      label: 'Button A',
      testID: 'btn-a',
      screenName: 'Home',
    });

    expect(entry.id).toBe('a');
    expect(registry.get('a')?.label).toBe('Button A');
    expect(registry.size()).toBe(1);
  });

  it('unregisters nodes on cleanup', () => {
    registry.register('a', { screenName: 'Home' });
    registry.unregister('a');
    expect(registry.size()).toBe(0);
  });

  it('tracks focus state', () => {
    registry.register('a', { screenName: 'Home' });
    registry.setFocused('a', true);
    expect(registry.getFocusedNode()?.id).toBe('a');
  });

  it('clears screen nodes on unmount', () => {
    registry.register('a', { screenName: 'Home' });
    registry.register('b', { screenName: 'Details' });
    registry.clearScreen('Home');
    expect(registry.size()).toBe(1);
    expect(registry.get('b')).toBeDefined();
  });

  it('bumps screen generation', () => {
    expect(registry.getScreenGeneration('Home')).toBe(0);
    registry.bumpScreenGeneration('Home');
    expect(registry.getScreenGeneration('Home')).toBe(1);
  });
});
