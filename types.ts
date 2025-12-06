

export enum ToolMode {
  SELECT = 'SELECT',
  HAND = 'HAND', // For panning
  POINT = 'POINT',
  SEGMENT = 'SEGMENT',
  CIRCLE = 'CIRCLE',
  TRIANGLE = 'TRIANGLE',
  QUAD = 'QUAD', // Quadrilateral
  RECTANGLE = 'RECTANGLE',
  PEN = 'PEN',
  ERASER = 'ERASER',
  TEXT = 'TEXT',
  LASER = 'LASER',
  GRAPH = 'GRAPH'
}

export interface Point {
  id: string;
  x: number;
  y: number;
  label?: string;
  color?: string;
  opacity?: number;
}

export interface Segment {
  id: string;
  startPointId: string;
  endPointId: string;
  color?: string;
  dash?: number[];
  strokeWidth?: number;
  opacity?: number;
}

export interface Circle {
  id: string;
  centerPointId: string;
  edgePointId: string;
  color?: string;
  dash?: number[];
  strokeWidth?: number;
  opacity?: number;
}

export interface FreehandLine {
  id: string;
  tool: 'pen' | 'eraser'; // Added to distinguish strokes
  points: number[];
  stroke: string;
  strokeWidth: number;
  dash?: number[];
  opacity?: number;
}

export interface BoardText {
  id: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  color: string;
  opacity?: number;
}

export interface BoardImage {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  src: string;
  opacity?: number;
}

export interface FunctionGraph {
    id: string;
    expression: string;
    points: number[];
    color: string;
    strokeWidth: number;
    dash?: number[];
    opacity?: number;
}

export type VirtualToolType = 'NONE' | 'RULER' | 'PROTRACTOR' | 'TRIANGLE' | 'TRIANGLE_60';

export interface VirtualToolState {
  type: VirtualToolType;
  x: number;
  y: number;
  rotation: number;
  scale: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  image?: string;
  isLoading?: boolean;
}

export type CanvasMode = 'GEOMETRY' | 'FREEHAND';
export type BackgroundMode = 'WHITE' | 'GREEN' | 'BLACK';