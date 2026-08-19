import type { FocusNodeEntry, FocusNodeMeta } from '../types';

let nextId = 0;

export function createNodeId(): string {
  nextId += 1;
  return `focus-node-${nextId}`;
}

export class FocusNodeRegistry {
  private nodes = new Map<string, FocusNodeEntry>();
  private screenMountGenerations = new Map<string, number>();

  register(id: string, meta: FocusNodeMeta): FocusNodeEntry {
    const screenName = meta.screenName ?? 'unknown';
    const currentGeneration = this.screenMountGenerations.get(screenName) ?? 0;

    const entry: FocusNodeEntry = {
      id,
      label: meta.label,
      testID: meta.testID,
      screenName,
      hasTVPreferredFocus: meta.hasTVPreferredFocus ?? false,
      focusable: meta.focusable !== false,
      nextFocusUp: meta.nextFocusUp,
      nextFocusDown: meta.nextFocusDown,
      nextFocusLeft: meta.nextFocusLeft,
      nextFocusRight: meta.nextFocusRight,
      mountGeneration: currentGeneration,
      isFocused: false,
      registeredAt: Date.now(),
    };

    this.nodes.set(id, entry);
    return entry;
  }

  update(id: string, meta: Partial<FocusNodeMeta>): FocusNodeEntry | undefined {
    const existing = this.nodes.get(id);
    if (!existing) {
      return undefined;
    }

    const updated: FocusNodeEntry = {
      ...existing,
      ...meta,
      id: existing.id,
      mountGeneration: existing.mountGeneration,
      isFocused: existing.isFocused,
      registeredAt: existing.registeredAt,
    };

    this.nodes.set(id, updated);
    return updated;
  }

  unregister(id: string): void {
    this.nodes.delete(id);
  }

  get(id: string): FocusNodeEntry | undefined {
    return this.nodes.get(id);
  }

  getAll(): FocusNodeEntry[] {
    const result: FocusNodeEntry[] = [];
    this.nodes.forEach((node) => {
      result.push(node);
    });
    return result;
  }

  getByScreen(screenName: string): FocusNodeEntry[] {
    return this.getAll().filter((node) => node.screenName === screenName);
  }

  setFocused(id: string, focused: boolean): void {
    const node = this.nodes.get(id);
    if (node) {
      node.isFocused = focused;
    }
  }

  getFocusedNode(): FocusNodeEntry | undefined {
    let focused: FocusNodeEntry | undefined;
    this.nodes.forEach((node) => {
      if (node.isFocused) {
        focused = node;
      }
    });
    return focused;
  }

  bumpScreenGeneration(screenName: string): number {
    const next = (this.screenMountGenerations.get(screenName) ?? 0) + 1;
    this.screenMountGenerations.set(screenName, next);
    return next;
  }

  getScreenGeneration(screenName: string): number {
    return this.screenMountGenerations.get(screenName) ?? 0;
  }

  clearScreen(screenName: string): void {
    const toDelete: string[] = [];
    this.nodes.forEach((node, id) => {
      if (node.screenName === screenName) {
        toDelete.push(id);
      }
    });
    toDelete.forEach((id) => this.nodes.delete(id));
    this.screenMountGenerations.delete(screenName);
  }

  clear(): void {
    this.nodes.clear();
    this.screenMountGenerations.clear();
  }

  size(): number {
    return this.nodes.size;
  }
}

export const globalRegistry = new FocusNodeRegistry();
