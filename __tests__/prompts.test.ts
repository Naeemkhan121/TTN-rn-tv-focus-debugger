import {
  FOCUS_NAVIGATION_DEBUGGER_PROMPT,
  buildFocusDebugPrompt,
} from '../src/prompts/focusNavigationDebugger';

describe('prompts', () => {
  it('exports focus navigation debugger prompt', () => {
    expect(FOCUS_NAVIGATION_DEBUGGER_PROMPT).toContain('webOS');
    expect(FOCUS_NAVIGATION_DEBUGGER_PROMPT).toContain('Tizen');
    expect(FOCUS_NAVIGATION_DEBUGGER_PROMPT).toContain('Vidaa');
  });

  it('builds prompt with diagnostics context', () => {
    const prompt = buildFocusDebugPrompt({
      platform: 'tizen',
      diagnostics: {
        nodeCount: 3,
        focusedNodeId: 'a',
        history: [
          {
            type: 'focus',
            nodeId: 'a',
            label: 'Card',
            direction: 'right',
            screenName: 'Home',
          },
        ],
        warnings: [
          {
            code: 'BROKEN_FOCUS_CHAIN',
            severity: 'error',
            message: 'broken chain',
          },
        ],
      },
      codeSnippet: '<Pressable testID="card" />',
    });

    expect(prompt).toContain('tizen');
    expect(prompt).toContain('Card');
    expect(prompt).toContain('BROKEN_FOCUS_CHAIN');
    expect(prompt).toContain('Pressable');
  });
});
