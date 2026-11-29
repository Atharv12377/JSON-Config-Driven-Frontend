import { createStore } from 'zustand/vanilla';

export function createFlowDraft(initial) {
  return createStore((set) => ({
    draft: structuredClone(initial),
    replace: (draft) => set({ draft: structuredClone(draft) }),
    change: (path, value) => set(({ draft }) => {
      const next = structuredClone(draft);
      let parent = next;
      for (const key of path.slice(0, -1)) parent = parent[key] ??= {};
      if (value === undefined) delete parent[path.at(-1)];
      else parent[path.at(-1)] = value;
      return { draft: next };
    }),
  }));
}

export function slugFrom(name) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
