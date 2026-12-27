// Minimal observable store around a pure reducer.
// React port: replace with `useReducer(reducer, initial)` + context.

export function createStore(reducer, initialState) {
  let state = initialState;
  const listeners = new Set();

  return {
    getState() {
      return state;
    },
    dispatch(action) {
      const next = reducer(state, action);
      if (next !== state) {
        const previous = state;
        state = next;
        for (const listener of [...listeners]) listener(state, previous, action);
      }
      return action;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
