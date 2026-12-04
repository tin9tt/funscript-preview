'use strict';
const KEY = 'funscriptPreview.viewPreferences';
const validPps = value => value === null || (Number.isFinite(value) && value > 0);

// One source of truth for all previews in this extension host. Memento persists
// it across editor lifetimes and VS Code restarts, independently of document URIs.
function createViewPreferences(storage, onError = error => console.error('Could not save Funscript Preview preferences', error)) {
  const saved = storage.get(KEY) || {};
  let state = {wrap: saved.wrap === true, pps: validPps(saved.pps) ? saved.pps : null};
  return {
    get: () => ({...state}),
    update(patch) {
      const changed = {};
      if (typeof patch.wrap === 'boolean' && patch.wrap !== state.wrap) changed.wrap = patch.wrap;
      if (validPps(patch.pps) && patch.pps !== state.pps) changed.pps = patch.pps;
      if (!Object.keys(changed).length) return null;
      state = {...state, ...changed};
      // VS Code Memento updates its in-memory value immediately and persists asynchronously.
      Promise.resolve(storage.update(KEY, {...state})).catch(onError);
      return changed;
    }
  };
}
module.exports = {createViewPreferences, KEY};
