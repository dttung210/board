

import { create } from 'zustand';
import { Point, Segment, Circle, FreehandLine, ToolMode, VirtualToolState, VirtualToolType, BoardImage, BackgroundMode, BoardText, FunctionGraph } from '../types';
import { v4 as uuidv4 } from 'uuid';

interface HistoryState {
  points: Record<string, Point>;
  segments: Record<string, Segment>;
  circles: Record<string, Circle>;
  lines: FreehandLine[];
  images: BoardImage[];
  texts: BoardText[];
  graphs: FunctionGraph[];
}

interface GeometryState {
  points: Record<string, Point>;
  segments: Record<string, Segment>;
  circles: Record<string, Circle>;
  lines: FreehandLine[];
  images: BoardImage[];
  texts: BoardText[];
  graphs: FunctionGraph[];
  
  toolMode: ToolMode;
  currentColor: string;
  strokeWidth: number;
  strokeOpacity: number;
  currentDash: number[]; // Empty for solid, [10, 10] for dashed, etc.
  eraserSize: number; // Added eraser size
  
  backgroundMode: BackgroundMode;
  showAxes: boolean;
  gridVisible: boolean;
  gridSize: number;
  
  selectedIds: string[];
  
  virtualTool: VirtualToolState;

  // History
  history: HistoryState[];
  historyStep: number;
  
  // Actions
  setToolMode: (mode: ToolMode) => void;
  setColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setStrokeOpacity: (opacity: number) => void;
  setDashStyle: (dash: number[]) => void;
  setEraserSize: (size: number) => void; // Added action
  
  setBackgroundMode: (mode: BackgroundMode) => void;
  toggleAxes: () => void;
  setGridVisible: (visible: boolean) => void;
  setGridSize: (size: number) => void;
  
  addPoint: (x: number, y: number) => string;
  updatePoint: (id: string, x: number, y: number) => void;
  
  addSegment: (p1Id: string, p2Id: string) => void;
  addCircle: (centerId: string, edgeId: string) => void;
  
  addFreehandLine: (points: number[], isEraser?: boolean) => void; // Updated signature
  
  addText: (x: number, y: number, text: string) => void;
  updateText: (id: string, attrs: Partial<BoardText>) => void;

  addImage: (fileStr: string, x?: number, y?: number) => void;
  updateImage: (id: string, attrs: Partial<BoardImage>) => void;

  addGraph: (expression: string) => void;
  
  cycleVirtualTool: () => void;
  updateVirtualTool: (updates: Partial<VirtualToolState>) => void;
  
  selectObject: (id: string, multi: boolean) => void;
  updateSelectedObjects: (updates: Partial<{ color: string, strokeWidth: number, dash: number[], opacity: number }>) => void;
  deleteObject: (id: string) => void; 
  deleteSelected: () => void;
  clearSelection: () => void;
  clearBoard: () => void;
  
  getSnappingPosition: (x: number, y: number) => { x: number, y: number };

  // History Actions
  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  loadData: (data: any) => void;
  serialize: () => string;
}

const MAX_HISTORY = 50;

export const useGeometryStore = create<GeometryState>((set, get) => ({
  points: {},
  segments: {},
  circles: {},
  lines: [],
  images: [],
  texts: [],
  graphs: [],
  
  toolMode: ToolMode.PEN,
  currentColor: '#000000',
  strokeWidth: 2,
  strokeOpacity: 1,
  currentDash: [],
  eraserSize: 30, // Default medium size
  
  backgroundMode: 'GREEN', 
  showAxes: false,
  gridVisible: true,
  gridSize: 50,
  
  selectedIds: [],
  
  virtualTool: {
    type: 'NONE',
    x: 400,
    y: 300,
    rotation: 0,
    scale: 1,
  },

  history: [],
  historyStep: -1,

  pushHistory: () => {
    const { points, segments, circles, lines, images, texts, graphs, history, historyStep } = get();
    const newSnapshot: HistoryState = {
        points: { ...points },
        segments: { ...segments },
        circles: { ...circles },
        lines: [...lines],
        images: [...images],
        texts: [...texts],
        graphs: [...graphs]
    };

    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(newSnapshot);
    if (newHistory.length > MAX_HISTORY) newHistory.shift();

    set({
        history: newHistory,
        historyStep: newHistory.length - 1
    });
  },

  undo: () => {
    const { history, historyStep } = get();
    if (historyStep > 0) {
        const prevStep = historyStep - 1;
        const snapshot = history[prevStep];
        set({
            points: snapshot.points,
            segments: snapshot.segments,
            circles: snapshot.circles,
            lines: snapshot.lines,
            images: snapshot.images,
            texts: snapshot.texts,
            graphs: snapshot.graphs,
            historyStep: prevStep,
            selectedIds: []
        });
    }
  },

  redo: () => {
    const { history, historyStep } = get();
    if (historyStep < history.length - 1) {
        const nextStep = historyStep + 1;
        const snapshot = history[nextStep];
        set({
            points: snapshot.points,
            segments: snapshot.segments,
            circles: snapshot.circles,
            lines: snapshot.lines,
            images: snapshot.images,
            texts: snapshot.texts,
            graphs: snapshot.graphs,
            historyStep: nextStep,
            selectedIds: []
        });
    }
  },

  setToolMode: (mode) => set({ toolMode: mode, selectedIds: [] }),
  setColor: (color) => set({ currentColor: color }),
  setStrokeWidth: (width) => set({ strokeWidth: width }),
  setStrokeOpacity: (opacity) => set({ strokeOpacity: opacity }),
  setDashStyle: (dash) => set({ currentDash: dash }),
  setEraserSize: (size) => set({ eraserSize: size }),
  
  setBackgroundMode: (mode) => set({ backgroundMode: mode }),
  toggleAxes: () => set(state => ({ showAxes: !state.showAxes })),
  setGridVisible: (visible) => set({ gridVisible: visible }),
  setGridSize: (size) => set({ gridSize: size }),

  addPoint: (x, y) => {
    get().pushHistory();
    const id = uuidv4();
    const { currentColor, strokeOpacity } = get();
    set((state) => ({
      points: { ...state.points, [id]: { id, x, y, color: currentColor, opacity: strokeOpacity } },
    }));
    return id;
  },

  updatePoint: (id, x, y) => {
    set((state) => ({
      points: { ...state.points, [id]: { ...state.points[id], x, y } },
    }));
  },

  addSegment: (p1Id, p2Id) => {
    if (p1Id === p2Id) return;
    const { currentColor, segments, strokeWidth, strokeOpacity, currentDash } = get();
    
    const exists = (Object.values(segments) as Segment[]).some(
      s => (s.startPointId === p1Id && s.endPointId === p2Id) || (s.startPointId === p2Id && s.endPointId === p1Id)
    );
    if (exists) return;

    get().pushHistory();
    const id = uuidv4();
    set((state) => ({
      segments: { ...state.segments, [id]: { 
          id, startPointId: p1Id, endPointId: p2Id, 
          color: currentColor, strokeWidth, opacity: strokeOpacity, dash: currentDash 
      } },
    }));
  },

  addCircle: (centerId, edgeId) => {
    if (centerId === edgeId) return;
    get().pushHistory();
    const id = uuidv4();
    const { currentColor, strokeWidth, strokeOpacity, currentDash } = get();
    set((state) => ({
      circles: { ...state.circles, [id]: { 
          id, centerPointId: centerId, edgePointId: edgeId, 
          color: currentColor, strokeWidth, opacity: strokeOpacity, dash: currentDash
      } },
    }));
  },

  addFreehandLine: (points, isEraser = false) => {
    get().pushHistory();
    const { currentColor, strokeWidth, strokeOpacity, currentDash, eraserSize } = get();
    const id = uuidv4();
    
    const newStroke: FreehandLine = { 
        id, 
        tool: isEraser ? 'eraser' : 'pen',
        points, 
        stroke: isEraser ? '#000000' : currentColor, // Eraser color doesn't matter for destination-out
        strokeWidth: isEraser ? eraserSize : strokeWidth, 
        opacity: isEraser ? 1 : strokeOpacity, 
        dash: isEraser ? [] : currentDash 
    };

    set((state) => ({
      lines: [...state.lines, newStroke],
    }));
  },

  addText: (x, y, text) => {
      if (!text.trim()) return;
      get().pushHistory();
      const id = uuidv4();
      const { currentColor, strokeOpacity } = get();
      set(state => ({
          texts: [...state.texts, { id, x, y, text, fontSize: 20, color: currentColor, opacity: strokeOpacity }]
      }));
  },

  updateText: (id, attrs) => {
      set(state => ({
          texts: state.texts.map(t => t.id === id ? { ...t, ...attrs } : t)
      }));
  },

  addImage: (fileStr, x = 100, y = 100) => {
      get().pushHistory();
      const img = new Image();
      img.src = fileStr;
      img.onload = () => {
          const id = uuidv4();
          let width = img.width;
          let height = img.height;
          if (width > 500) {
              const ratio = 500 / width;
              width = 500;
              height = height * ratio;
          }
          
          set(state => ({
              images: [...state.images, { id, x, y, width, height, src: fileStr, opacity: 1 }]
          }));
      };
  },

  updateImage: (id, attrs) => {
      set(state => ({
          images: state.images.map(img => img.id === id ? { ...img, ...attrs } : img)
      }));
  },

  addGraph: (expression) => {
      get().pushHistory();
      const id = uuidv4();
      const { currentColor, strokeWidth, strokeOpacity, currentDash } = get();
      
      const points: number[] = [];
      const UNIT = 50; 
      for (let i = -200; i <= 200; i++) {
          const xVal = i / 10;
          try {
             const safeExpr = expression
                .replace(/sin/g, 'Math.sin')
                .replace(/cos/g, 'Math.cos')
                .replace(/tan/g, 'Math.tan')
                .replace(/sqrt/g, 'Math.sqrt')
                .replace(/pi/g, 'Math.PI')
                .replace(/\^/g, '**');
             
             // eslint-disable-next-line no-new-func
             const f = new Function('x', `return ${safeExpr}`);
             const yVal = f(xVal);
             
             if (isFinite(yVal)) {
                 points.push(xVal * UNIT, -yVal * UNIT);
             }
          } catch (e) {
              console.warn("Graph eval error", e);
              break;
          }
      }

      set(state => ({
          graphs: [...state.graphs, { 
              id, expression, points, color: currentColor, strokeWidth, opacity: strokeOpacity, dash: currentDash 
          }]
      }));
  },

  cycleVirtualTool: () => {
    set((state) => {
      const order: VirtualToolType[] = ['NONE', 'RULER', 'PROTRACTOR', 'TRIANGLE', 'TRIANGLE_60'];
      const currentIndex = order.indexOf(state.virtualTool.type);
      const nextType = order[(currentIndex + 1) % order.length];
      return {
        virtualTool: {
          ...state.virtualTool,
          type: nextType,
          rotation: 0,
          scale: 1, 
          x: window.innerWidth / 2 - 150,
          y: window.innerHeight / 2
        }
      };
    });
  },

  updateVirtualTool: (updates) => set((state) => ({
    virtualTool: { ...state.virtualTool, ...updates }
  })),

  selectObject: (id, multi) => set((state) => ({
    selectedIds: multi ? [...state.selectedIds, id] : [id]
  })),

  updateSelectedObjects: (updates) => {
      get().pushHistory();
      set((state) => {
          const { selectedIds } = state;
          const newSegments = { ...state.segments };
          const newCircles = { ...state.circles };
          const newLines = state.lines.map(l => selectedIds.includes(l.id) ? { ...l, stroke: updates.color || l.stroke, strokeWidth: updates.strokeWidth || l.strokeWidth, dash: updates.dash !== undefined ? updates.dash : l.dash, opacity: updates.opacity !== undefined ? updates.opacity : l.opacity } : l);
          const newTexts = state.texts.map(t => selectedIds.includes(t.id) ? { ...t, color: updates.color || t.color, opacity: updates.opacity !== undefined ? updates.opacity : t.opacity } : t);
          const newGraphs = state.graphs.map(g => selectedIds.includes(g.id) ? { ...g, color: updates.color || g.color, strokeWidth: updates.strokeWidth || g.strokeWidth, dash: updates.dash !== undefined ? updates.dash : g.dash, opacity: updates.opacity !== undefined ? updates.opacity : g.opacity } : g);
          const newPoints = { ...state.points };

          selectedIds.forEach(id => {
              if (newSegments[id]) newSegments[id] = { ...newSegments[id], ...updates };
              if (newCircles[id]) newCircles[id] = { ...newCircles[id], ...updates };
              if (newPoints[id]) {
                  newPoints[id] = { ...newPoints[id] };
                  if (updates.color) newPoints[id].color = updates.color;
                  if (updates.opacity !== undefined) newPoints[id].opacity = updates.opacity;
              }
          });

          return {
              segments: newSegments,
              circles: newCircles,
              lines: newLines,
              texts: newTexts,
              graphs: newGraphs,
              points: newPoints
          };
      });
  },

  deleteObject: (id) => {
      get().pushHistory();
      set((state) => {
        const newPoints = { ...state.points };
        const newSegments = { ...state.segments };
        const newCircles = { ...state.circles };
        let newImages = [...state.images];
        let newLines = [...state.lines];
        let newTexts = [...state.texts];
        let newGraphs = [...state.graphs];
        
        if (newTexts.some(t => t.id === id)) newTexts = newTexts.filter(t => t.id !== id);
        else if (newImages.some(i => i.id === id)) newImages = newImages.filter(i => i.id !== id);
        else if (newLines.some(l => l.id === id)) newLines = newLines.filter(l => l.id !== id);
        else if (newGraphs.some(g => g.id === id)) newGraphs = newGraphs.filter(g => g.id !== id);

        if (newPoints[id]) {
          delete newPoints[id];
          for (const sId in newSegments) {
            if (newSegments[sId].startPointId === id || newSegments[sId].endPointId === id) delete newSegments[sId];
          }
          for (const cId in newCircles) {
            if (newCircles[cId].centerPointId === id || newCircles[cId].edgePointId === id) delete newCircles[cId];
          }
        } 
        else if (newSegments[id]) delete newSegments[id];
        else if (newCircles[id]) delete newCircles[id];

        return { points: newPoints, segments: newSegments, circles: newCircles, lines: newLines, images: newImages, texts: newTexts, graphs: newGraphs };
      });
  },

  deleteSelected: () => {
      const { selectedIds } = get();
      selectedIds.forEach(id => get().deleteObject(id));
      set({ selectedIds: [] });
  },

  clearSelection: () => set({ selectedIds: [] }),

  clearBoard: () => {
    get().pushHistory();
    set({
        points: {},
        segments: {},
        circles: {},
        lines: [],
        images: [],
        texts: [],
        graphs: [],
        selectedIds: []
    });
  },

  getSnappingPosition: (x, y) => {
    const { virtualTool } = get();
    
    if (virtualTool.type !== 'RULER') return { x, y };
    
    const SNAP_DISTANCE = 25;
    const rad = (virtualTool.rotation * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);

    const px = x - virtualTool.x;
    const py = y - virtualTool.y;

    const dot = px * dx + py * dy;
    
    const closestX = virtualTool.x + dot * dx;
    const closestY = virtualTool.y + dot * dy;

    const dist = Math.sqrt((x - closestX) ** 2 + (y - closestY) ** 2);
    
    const effectiveLength = 400 * virtualTool.scale;
    const isWithinLength = dot >= -20 && dot <= effectiveLength + 20;

    if (dist < SNAP_DISTANCE && isWithinLength) {
      return { x: closestX, y: closestY };
    }

    return { x, y };
  },

  serialize: () => {
      const { points, segments, circles, lines, images, texts, graphs, backgroundMode } = get();
      return JSON.stringify({
          version: 3,
          backgroundMode,
          points, segments, circles, lines, images, texts, graphs
      });
  },

  loadData: (data) => {
      try {
          const parsed = typeof data === 'string' ? JSON.parse(data) : data;
          get().pushHistory();
          set({
              points: parsed.points || {},
              segments: parsed.segments || {},
              circles: parsed.circles || {},
              lines: parsed.lines || [],
              images: parsed.images || [],
              texts: parsed.texts || [],
              graphs: parsed.graphs || [],
              backgroundMode: parsed.backgroundMode || 'GREEN'
          });
      } catch (e) {
          console.error("Failed to load data", e);
          alert("Lỗi file không đúng định dạng.");
      }
  }

}));