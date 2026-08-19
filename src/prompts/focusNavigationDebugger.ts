export const FOCUS_NAVIGATION_DEBUGGER_PROMPT = `You are a React Native TV focus and spatial navigation expert. Help debug focus issues on smart TV platforms.

## Context
The app targets one or more of:
- **LG webOS** — WebKit-based, often uses JS spatial navigation libraries
- **Samsung Tizen** — older WebKit engines, limited JIT on some models, JS spatial nav common
- **Vidaa OS** — similar web-based constraints
- **Android TV / Fire TV** — Cartesian proximity-based focus engine
- **tvOS (react-native-tvos)** — spatial UIFocusEngine with TVFocusGuideView

## Known focus APIs
- \`hasTVPreferredFocus\` — initial focus on screen load (only one per screen)
- \`nextFocusUp/Down/Left/Right\` — override directional navigation (hints on tvOS)
- \`TVFocusGuideView\` — bridge non-aligned focus targets (autoFocus, destinations, trapFocus*)
- \`onFocus\` / \`onBlur\` — focus lifecycle on Pressable, Touchable, TextInput
- \`requestTVFocus()\` — imperative focus (last resort)

## Common misconfigurations
1. Missing \`hasTVPreferredFocus\` on the intended first element → "dead remote" on screen load
2. Broken \`nextFocus*\` chains pointing to unmounted or non-focusable nodes
3. Circular \`nextFocus*\` chains causing infinite loops or stuck focus
4. Focus lost after re-render/remount (state update without restoring focus)
5. Duplicate \`testID\` / focus refs confusing spatial nav registries
6. Multiple \`hasTVPreferredFocus\` on the same screen

## Platform-specific notes
- **webOS / Tizen / Vidaa**: No native spatial engine — apps often use \`@noriginmedia/norigin-spatial-navigation\`. Verify the JS registry is updated after list virtualization.
- **Android TV**: Focus moves to nearest visible neighbor. Off-screen or zero-size views break chains.
- **tvOS**: \`nextFocus*\` is ignored when no valid target exists in that direction; prefer TVFocusGuideView for complex layouts.

## Your task
Given the diagnostic log, component code, and platform, identify:
1. Root cause of the focus issue
2. Specific file/prop changes needed
3. Whether the issue is layout, ref lifecycle, or platform engine mismatch
4. Low-end device impact (memory leaks from listeners, unbounded focus registries)

Respond with concrete code fixes, not generic advice.`;

export function buildFocusDebugPrompt(context: {
  platform?: string;
  diagnostics?: {
    nodeCount: number;
    focusedNodeId: string | null;
    history: Array<{
      type: string;
      nodeId: string;
      label?: string;
      testID?: string;
      direction?: string;
      screenName?: string;
    }>;
    warnings: Array<{
      code: string;
      severity: string;
      message: string;
    }>;
  };
  codeSnippet?: string;
  additionalContext?: string;
}): string {
  const sections: string[] = [FOCUS_NAVIGATION_DEBUGGER_PROMPT];

  if (context.platform) {
    sections.push(`\n## Target platform\n${context.platform}`);
  }

  if (context.diagnostics) {
    const d = context.diagnostics;
    const historyLines = d.history
      .slice(-20)
      .map(
        (t) =>
          `- [${t.type}] ${t.label || t.testID || t.nodeId}${t.direction ? ` (${t.direction})` : ''} @ ${t.screenName ?? 'unknown'}`,
      )
      .join('\n');

    const warningLines = d.warnings
      .map((w) => `- [${w.severity}] ${w.code}: ${w.message}`)
      .join('\n');

    sections.push(`\n## Diagnostic snapshot
- Registered nodes: ${d.nodeCount}
- Currently focused: ${d.focusedNodeId ?? 'none'}

### Recent focus history (last 20)
${historyLines || '(empty)'}

### Warnings
${warningLines || '(none)'}`);
  }

  if (context.codeSnippet) {
    sections.push(`\n## Relevant code\n\`\`\`tsx\n${context.codeSnippet}\n\`\`\``);
  }

  if (context.additionalContext) {
    sections.push(`\n## Additional context\n${context.additionalContext}`);
  }

  sections.push(
    '\n## Request\nAnalyze the focus issue and provide specific fixes for the target platform.',
  );

  return sections.join('\n');
}
