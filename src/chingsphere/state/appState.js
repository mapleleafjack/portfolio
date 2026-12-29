// Application state: a plain object, a pure reducer and serialisable actions.
// No DOM, no Three.js — this module is directly reusable in React (`useReducer`).

export const ActionType = {
  SELECT: 'SELECT',
  CLEAR_SELECTION: 'CLEAR_SELECTION',
  HOVER: 'HOVER',
  TOGGLE_LINE: 'TOGGLE_LINE',
  RESET_TRANSFORM: 'RESET_TRANSFORM',
  START_PICK_TARGET: 'START_PICK_TARGET',
  CANCEL_PICK_TARGET: 'CANCEL_PICK_TARGET',
  PICK_TARGET: 'PICK_TARGET',
  SET_PATH_INDEX: 'SET_PATH_INDEX',
  SET_PATH_STEP: 'SET_PATH_STEP',
  ADVANCE_PATH: 'ADVANCE_PATH',
  PLAY_PATH: 'PLAY_PATH',
  STOP_PATH: 'STOP_PATH',
  SET_LEVEL_HOVER: 'SET_LEVEL_HOVER',
  SET_LEVEL_LOCK: 'SET_LEVEL_LOCK',
  TOGGLE_SHOW_ALL_EDGES: 'TOGGLE_SHOW_ALL_EDGES',
  TOGGLE_SHOW_NEIGHBOURS: 'TOGGLE_SHOW_NEIGHBOURS',
  TOGGLE_SHOW_GUIDES: 'TOGGLE_SHOW_GUIDES',
  TOGGLE_SHOW_LABELS: 'TOGGLE_SHOW_LABELS',
  TOGGLE_AUTO_ROTATE: 'TOGGLE_AUTO_ROTATE',
  TOGGLE_INSPECTOR_MINIMIZED: 'TOGGLE_INSPECTOR_MINIMIZED',
  TOGGLE_CONTROLS_MINIMIZED: 'TOGGLE_CONTROLS_MINIMIZED',
  SET_VIEW_MODE: 'SET_VIEW_MODE',
};

export function createInitialState() {
  return {
    selectedId: null,
    hoveredId: null,
    // Transformation target, stored as a mask of lines toggled relative to the selected hexagram.
    lineMask: 0,
    pathIndex: 0,
    pathStep: 0,
    pathPlaying: false,
    pickTarget: false,
    levelHover: null,
    levelLock: null,
    showAllEdges: false,
    showNeighbours: true,
    showGuides: true,
    showLabels: true,
    autoRotate: false,
    inspectorMinimized: false,
    controlsMinimized: false,
    viewMode: '3d',
  };
}

const RESET_TRANSFORM = {
  lineMask: 0,
  pathIndex: 0,
  pathStep: 0,
  pathPlaying: false,
  pickTarget: false,
};

export function appReducer(state, action) {
  switch (action.type) {
    case ActionType.SELECT: {
      if (state.selectedId === action.id) return state;
      return {
        ...state,
        selectedId: action.id,
        ...RESET_TRANSFORM,
      };
    }
    case ActionType.CLEAR_SELECTION: {
      if (state.selectedId == null && state.lineMask === 0 && !state.pickTarget) return state;
      return {
        ...state,
        selectedId: null,
        ...RESET_TRANSFORM,
      };
    }
    case ActionType.HOVER: {
      const id = action.id ?? null;
      if (state.hoveredId === id) return state;
      return { ...state, hoveredId: id };
    }
    case ActionType.TOGGLE_LINE: {
      if (state.selectedId == null) return state;
      const lineIndex = action.lineIndex;
      if (lineIndex < 0 || lineIndex > 5) return state;
      return {
        ...state,
        lineMask: state.lineMask ^ (1 << lineIndex),
        pathIndex: 0,
        pathStep: 0,
        pathPlaying: false,
      };
    }
    case ActionType.RESET_TRANSFORM: {
      return { ...state, lineMask: 0, pathIndex: 0, pathStep: 0, pathPlaying: false };
    }
    case ActionType.START_PICK_TARGET: {
      if (state.selectedId == null || state.pickTarget) return state;
      return { ...state, pickTarget: true };
    }
    case ActionType.CANCEL_PICK_TARGET: {
      if (!state.pickTarget) return state;
      return { ...state, pickTarget: false };
    }
    case ActionType.PICK_TARGET: {
      if (state.selectedId == null) return state;
      return {
        ...state,
        lineMask: action.mask ?? 0,
        pathIndex: 0,
        pathStep: 0,
        pathPlaying: false,
        pickTarget: false,
      };
    }
    case ActionType.SET_PATH_INDEX: {
      if (state.lineMask === 0) return state;
      return {
        ...state,
        pathIndex: action.index ?? 0,
        pathStep: 0,
        pathPlaying: false,
      };
    }
    case ActionType.SET_PATH_STEP: {
      if (state.lineMask === 0) return state;
      return {
        ...state,
        pathStep: Math.max(0, action.step ?? 0),
        pathPlaying: action.playing ?? state.pathPlaying,
      };
    }
    case ActionType.PLAY_PATH: {
      if (state.lineMask === 0) return state;
      const length = action.pathLength ?? 0;
      const step = state.pathStep >= length ? 0 : state.pathStep;
      return { ...state, pathStep: step, pathPlaying: true };
    }
    case ActionType.STOP_PATH: {
      if (!state.pathPlaying) return state;
      return { ...state, pathPlaying: false };
    }
    case ActionType.ADVANCE_PATH: {
      if (!state.pathPlaying) return state;
      const length = action.pathLength ?? 0;
      const count = Math.max(1, action.pathCount ?? 1);
      if (state.pathStep < length) {
        const nextStep = state.pathStep + 1;
        return {
          ...state,
          pathStep: nextStep,
          pathPlaying: count > 1 || nextStep < length,
        };
      }
      // Every ordering has been played: loop on to the next one.
      return {
        ...state,
        pathIndex: ((state.pathIndex + 1) % count + count) % count,
        pathStep: 0,
      };
    }
    case ActionType.SET_LEVEL_HOVER: {
      const level = action.level ?? null;
      if (state.levelHover === level) return state;
      return { ...state, levelHover: level };
    }
    case ActionType.SET_LEVEL_LOCK: {
      const level = action.level ?? null;
      if (state.levelLock === level) return state;
      return { ...state, levelLock: level };
    }
    case ActionType.TOGGLE_SHOW_ALL_EDGES:
      return { ...state, showAllEdges: !state.showAllEdges };
    case ActionType.TOGGLE_SHOW_NEIGHBOURS:
      return { ...state, showNeighbours: !state.showNeighbours };
    case ActionType.TOGGLE_SHOW_GUIDES:
      return { ...state, showGuides: !state.showGuides };
    case ActionType.TOGGLE_SHOW_LABELS:
      return { ...state, showLabels: !state.showLabels };
    case ActionType.TOGGLE_AUTO_ROTATE:
      return { ...state, autoRotate: !state.autoRotate };
    case ActionType.TOGGLE_INSPECTOR_MINIMIZED:
      return { ...state, inspectorMinimized: !state.inspectorMinimized };
    case ActionType.TOGGLE_CONTROLS_MINIMIZED:
      return { ...state, controlsMinimized: !state.controlsMinimized };
    case ActionType.SET_VIEW_MODE:
      if (!['2d', '3d'].includes(action.mode) || state.viewMode === action.mode) return state;
      return { ...state, viewMode: action.mode, hoveredId: null };
    default:
      return state;
  }
}

// Action creators (pass `model` where a hexagram id → binary mask conversion is needed).
export const actions = {
  select: (id) => ({ type: ActionType.SELECT, id }),
  clearSelection: () => ({ type: ActionType.CLEAR_SELECTION }),
  hover: (id) => ({ type: ActionType.HOVER, id }),
  toggleLine: (lineIndex) => ({ type: ActionType.TOGGLE_LINE, lineIndex }),
  resetTransform: () => ({ type: ActionType.RESET_TRANSFORM }),
  startPickTarget: () => ({ type: ActionType.START_PICK_TARGET }),
  cancelPickTarget: () => ({ type: ActionType.CANCEL_PICK_TARGET }),
  pickTarget: (mask) => ({ type: ActionType.PICK_TARGET, mask }),
  setPathIndex: (index) => ({ type: ActionType.SET_PATH_INDEX, index }),
  setPathStep: (step, playing) => ({ type: ActionType.SET_PATH_STEP, step, playing }),
  playPath: (pathLength) => ({ type: ActionType.PLAY_PATH, pathLength }),
  stopPath: () => ({ type: ActionType.STOP_PATH }),
  advancePath: (pathLength, pathCount = 1) => ({ type: ActionType.ADVANCE_PATH, pathLength, pathCount }),
  setLevelHover: (level) => ({ type: ActionType.SET_LEVEL_HOVER, level }),
  setLevelLock: (level) => ({ type: ActionType.SET_LEVEL_LOCK, level }),
  toggleShowAllEdges: () => ({ type: ActionType.TOGGLE_SHOW_ALL_EDGES }),
  toggleShowNeighbours: () => ({ type: ActionType.TOGGLE_SHOW_NEIGHBOURS }),
  toggleShowGuides: () => ({ type: ActionType.TOGGLE_SHOW_GUIDES }),
  toggleShowLabels: () => ({ type: ActionType.TOGGLE_SHOW_LABELS }),
  toggleAutoRotate: () => ({ type: ActionType.TOGGLE_AUTO_ROTATE }),
  toggleInspectorMinimized: () => ({ type: ActionType.TOGGLE_INSPECTOR_MINIMIZED }),
  toggleControlsMinimized: () => ({ type: ActionType.TOGGLE_CONTROLS_MINIMIZED }),
  setViewMode: (mode) => ({ type: ActionType.SET_VIEW_MODE, mode }),
};
