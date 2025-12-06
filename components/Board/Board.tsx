import React, { useRef, useState, useEffect, useMemo } from 'react';
import { Stage, Layer, Circle, Line, Rect, Image as KonvaImage, Text, Group, Arrow, Shape } from 'react-konva';
import { useGeometryStore } from '../../store/geometryStore';
import { VirtualRuler } from '../Tools/VirtualRuler';
import { VirtualProtractor } from '../Tools/VirtualProtractor';
import { VirtualTriangle } from '../Tools/VirtualTriangle';
import { VirtualTriangle60 } from '../Tools/VirtualTriangle60';
import { ToolMode, Point, Segment, Circle as GeometryCircle, BoardImage } from '../../types';
import Konva from 'konva';
import { Trash2, Minus, MoreHorizontal, MousePointer2 } from 'lucide-react';

interface BoardProps {
  onStageReady: (stage: Konva.Stage) => void;
}

interface UrlImageProps {
  image: BoardImage;
  onMouseDown: (e: Konva.KonvaEventObject<MouseEvent>) => void;
  toolMode: ToolMode;
  isSelected: boolean;
  onDragEnd: (id: string, x: number, y: number) => void;
}

const UrlImage: React.FC<UrlImageProps> = ({ image, onMouseDown, toolMode, isSelected, onDragEnd }) => {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const i = new Image();
    i.src = image.src;
    i.onload = () => setImg(i);
  }, [image.src]);

  return img ? (
    <KonvaImage
      image={img}
      x={image.x}
      y={image.y}
      width={image.width}
      height={image.height}
      draggable={toolMode === ToolMode.SELECT}
      onDragEnd={(e) => {
          onDragEnd(image.id, e.target.x(), e.target.y());
      }}
      onMouseDown={onMouseDown}
      stroke={isSelected ? '#3b82f6' : 'transparent'}
      strokeWidth={2}
      opacity={image.opacity !== undefined ? image.opacity : 1}
    />
  ) : null;
};

// --- Ramer-Douglas-Peucker Algorithm for Line Straightening ---
const perpendicularDistance = (x: number, y: number, x1: number, y1: number, x2: number, y2: number) => {
    let dx = x2 - x1;
    let dy = y2 - y1;
    if (dx === 0 && dy === 0) {
        return Math.sqrt((x - x1) ** 2 + (y - y1) ** 2);
    }
    const t = ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy);
    let closestX, closestY;
    
    if (t < 0) {
        closestX = x1;
        closestY = y1;
    } else if (t > 1) {
        closestX = x2;
        closestY = y2;
    } else {
        closestX = x1 + t * dx;
        closestY = y1 + t * dy;
    }
    
    return Math.sqrt((x - closestX) ** 2 + (y - closestY) ** 2);
};

const ramerDouglasPeucker = (points: number[], epsilon: number): number[] => {
    if (points.length < 5) return points;

    let dmax = 0;
    let index = 0;
    const end = points.length - 2;

    for (let i = 2; i < end; i += 2) {
        const d = perpendicularDistance(points[i], points[i + 1], points[0], points[1], points[end], points[end + 1]);
        if (d > dmax) {
            index = i;
            dmax = d;
        }
    }

    if (dmax > epsilon) {
        const recResults1 = ramerDouglasPeucker(points.slice(0, index + 2), epsilon);
        const recResults2 = ramerDouglasPeucker(points.slice(index), epsilon);
        return recResults1.slice(0, recResults1.length - 2).concat(recResults2);
    } else {
        return [points[0], points[1], points[end], points[end + 1]];
    }
};

// --- Linearity Check ---
// Determines if a set of points forms a straight line within a given tolerance
const isStraightLine = (points: number[], tolerance: number): boolean => {
    if (points.length < 4) return true;
    const startX = points[0];
    const startY = points[1];
    const endX = points[points.length - 2];
    const endY = points[points.length - 1];

    for (let i = 2; i < points.length - 2; i += 2) {
        const d = perpendicularDistance(points[i], points[i+1], startX, startY, endX, endY);
        if (d > tolerance) return false;
    }
    return true;
};

// --- Chaikin's Smoothing Algorithm ---
// "Cuts corners" to create smooth curves from jagged lines
const chaikinSmooth = (points: number[], iterations: number = 1): number[] => {
    if (points.length <= 4) return points;
    
    let currentPoints = points;

    for (let iter = 0; iter < iterations; iter++) {
        const newPoints: number[] = [];
        // Keep first point
        newPoints.push(currentPoints[0], currentPoints[1]);

        for (let i = 0; i < (currentPoints.length / 2) - 1; i++) {
            const p0x = currentPoints[i*2];
            const p0y = currentPoints[i*2+1];
            const p1x = currentPoints[(i+1)*2];
            const p1y = currentPoints[(i+1)*2+1];

            // Q point (75% P0, 25% P1)
            const Qx = 0.75 * p0x + 0.25 * p1x;
            const Qy = 0.75 * p0y + 0.25 * p1y;

            // R point (25% P0, 75% P1)
            const Rx = 0.25 * p0x + 0.75 * p1x;
            const Ry = 0.25 * p0y + 0.75 * p1y;

            newPoints.push(Qx, Qy, Rx, Ry);
        }

        // Keep last point
        newPoints.push(currentPoints[currentPoints.length - 2], currentPoints[currentPoints.length - 1]);
        currentPoints = newPoints;
    }
    return currentPoints;
}

// --- Infinite Grid Component ---
const InfiniteGrid: React.FC<{ size: number; stroke: string; visible: boolean }> = ({ size, stroke, visible }) => {
  return (
    <Shape
      visible={visible}
      stroke={stroke}
      strokeWidth={1}
      listening={false}
      sceneFunc={(context, shape) => {
        const stage = shape.getStage();
        if (!stage) return;

        const transform = stage.getAbsoluteTransform().copy().invert();
        const viewTopLeft = transform.point({ x: 0, y: 0 });
        const viewBottomRight = transform.point({
          x: stage.width(),
          y: stage.height(),
        });

        const startX = Math.floor(viewTopLeft.x / size) * size;
        const endX = Math.ceil(viewBottomRight.x / size) * size;

        const startY = Math.floor(viewTopLeft.y / size) * size;
        const endY = Math.ceil(viewBottomRight.y / size) * size;

        context.beginPath();
        for (let x = startX; x <= endX; x += size) {
          context.moveTo(x, startY);
          context.lineTo(x, endY);
        }
        for (let y = startY; y <= endY; y += size) {
          context.moveTo(startX, y);
          context.lineTo(endX, y);
        }
        context.strokeShape(shape);
      }}
    />
  );
};

// -------------------------------------------------------------

export const Board: React.FC<BoardProps> = ({ onStageReady }) => {
  const store = useGeometryStore();
  const stageRef = useRef<Konva.Stage>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<Konva.Layer>(null);
  
  // Optimization: Use Refs for drawing to avoid React render lag
  const isDrawingRef = useRef(false);
  const currentLineRef = useRef<Konva.Line>(null); // Reference to the Konva Line node
  const eraserCursorRef = useRef<Konva.Circle>(null); // Reference to the Eraser Cursor
  const drawingPointsRef = useRef<number[]>([]); // Mutable array for points

  // Responsive Stage using ResizeObserver
  const [dimensions, setDimensions] = useState({ width: window.innerWidth, height: window.innerHeight - 64 });

  useEffect(() => {
    if (!containerRef.current) return;
    const resizeObserver = new ResizeObserver(() => {
        if (containerRef.current) {
            setDimensions({
                width: containerRef.current.clientWidth,
                height: containerRef.current.clientHeight
            });
        }
    });
    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);
  
  // Construction state
  const [tempPoints, setTempPoints] = useState<string[]>([]);
  const [previewPos, setPreviewPos] = useState<{x: number, y: number} | null>(null);

  // Text Input State
  const [inputPos, setInputPos] = useState<{x: number, y: number, screenX: number, screenY: number} | null>(null);
  const [inputText, setInputText] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Graph Input State
  const [graphInputVisible, setGraphInputVisible] = useState(false);
  const [graphExpression, setGraphExpression] = useState("x^2");

  // Laser State
  const [laserPoints, setLaserPoints] = useState<{x: number, y: number, time: number}[]>([]);

  // Context Menu State
  const [menuPos, setMenuPos] = useState<{x: number, y: number} | null>(null);

  useEffect(() => {
    if (stageRef.current) {
      onStageReady(stageRef.current);
    }
  }, [onStageReady]);

  useEffect(() => {
     if (store.toolMode !== ToolMode.TEXT) {
         setInputPos(null);
         setInputText("");
     }
     if (store.toolMode === ToolMode.GRAPH) {
         setGraphInputVisible(true);
     } else {
         setGraphInputVisible(false);
     }
     setTempPoints([]);
     setPreviewPos(null);
     
     // Reset drawing refs when tool changes
     isDrawingRef.current = false;
     drawingPointsRef.current = [];
     if (currentLineRef.current) {
         currentLineRef.current.points([]);
     }

     // Hide eraser cursor if not eraser
     if (store.toolMode !== ToolMode.ERASER && eraserCursorRef.current) {
         eraserCursorRef.current.hide();
     }
  }, [store.toolMode]);

  useEffect(() => {
      if (store.selectedIds.length > 0 && stageRef.current) {
          const stage = stageRef.current;
          const ptr = stage.getPointerPosition();
          if (ptr) {
              setMenuPos({ x: ptr.x, y: ptr.y - 50 });
          } else {
               setMenuPos({ x: window.innerWidth/2, y: window.innerHeight/2 });
          }
      } else {
          setMenuPos(null);
      }
  }, [store.selectedIds]);

  useEffect(() => {
      if (inputPos && inputRef.current) {
          inputRef.current.focus();
      }
  }, [inputPos]);

  useEffect(() => {
      if (store.toolMode !== ToolMode.LASER) {
          setLaserPoints([]);
          return;
      }
      let animId: number;
      const animate = () => {
          const now = Date.now();
          setLaserPoints(prev => {
              const active = prev.filter(p => now - p.time < 500); 
              if (active.length === 0 && prev.length === 0) return prev; 
              return active;
          });
          animId = requestAnimationFrame(animate);
      };
      animId = requestAnimationFrame(animate);
      return () => cancelAnimationFrame(animId);
  }, [store.toolMode]);

  // Paste & Drop Handlers
  useEffect(() => {
      const handlePaste = (e: ClipboardEvent) => {
          const items = e.clipboardData?.items;
          if (!items) return;
          for (const item of items) {
              if (item.type.indexOf('image') !== -1) {
                  const blob = item.getAsFile();
                  if (blob) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                          if (event.target?.result) {
                              store.addImage(event.target.result as string, 200, 200);
                          }
                      };
                      reader.readAsDataURL(blob);
                  }
              }
          }
      };
      window.addEventListener('paste', handlePaste);
      return () => window.removeEventListener('paste', handlePaste);
  }, [store]);

  useEffect(() => {
      const handleDragOver = (e: DragEvent) => e.preventDefault();
      const handleDrop = (e: DragEvent) => {
          e.preventDefault();
          const files = e.dataTransfer?.files;
          if (files && files.length > 0) {
               const file = files[0];
               if (file.type.startsWith('image/')) {
                   const reader = new FileReader();
                   reader.onload = (event) => {
                       if (event.target?.result) {
                            const stage = stageRef.current;
                            if (stage) {
                                const pointer = stage.getRelativePointerPosition() || { x: 200, y: 200 };
                                store.addImage(event.target.result as string, pointer.x, pointer.y);
                            }
                       }
                   };
                   reader.readAsDataURL(file);
               }
          }
      };
      window.addEventListener('dragover', handleDragOver);
      window.addEventListener('drop', handleDrop);
      return () => {
          window.removeEventListener('dragover', handleDragOver);
          window.removeEventListener('drop', handleDrop);
      };
  }, [store]);

  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
      e.evt.preventDefault();
      const stage = e.target.getStage();
      if (!stage) return;
      const oldScale = stage.scaleX();
      const pos = stage.position();

      if (e.evt.ctrlKey || e.evt.metaKey) {
          const scaleBy = 1.05;
          const pointer = stage.getPointerPosition();
          if (!pointer) return;
          const mousePointTo = { x: (pointer.x - stage.x()) / oldScale, y: (pointer.y - stage.y()) / oldScale };
          const newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
          if (newScale > 5 || newScale < 0.1) return;
          stage.scale({ x: newScale, y: newScale });
          const newPos = { x: pointer.x - mousePointTo.x * newScale, y: pointer.y - mousePointTo.y * newScale };
          stage.position(newPos);
      } else {
          const dx = e.evt.shiftKey ? -e.evt.deltaY : -e.evt.deltaX;
          const dy = e.evt.shiftKey ? 0 : -e.evt.deltaY;
          stage.position({ x: pos.x + dx, y: pos.y + dy });
      }
  };

  const submitText = () => {
      if (inputPos && inputText.trim()) {
          store.addText(inputPos.x, inputPos.y, inputText);
      }
      setInputPos(null);
      setInputText("");
  };
  
  const submitGraph = () => {
      if (graphExpression.trim()) {
          store.addGraph(graphExpression);
          setGraphInputVisible(false);
          store.setToolMode(ToolMode.SELECT);
      }
  };

  // Helper to process and save the drawing
  const finishDrawing = () => {
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;

      const rawPoints = drawingPointsRef.current;
      const isEraser = store.toolMode === ToolMode.ERASER;
      
      if (rawPoints.length === 0) return;

      if (isEraser) {
          // For eraser, we just save the path as is, no smoothing needed usually
          store.addFreehandLine(rawPoints, true);
      } else {
          // Pen Logic: Smoothing and Line detection
          if (rawPoints.length === 2) {
              store.addFreehandLine([rawPoints[0], rawPoints[1], rawPoints[0], rawPoints[1]]);
          } 
          else if (rawPoints.length > 2) {
               const cleanPoints = ramerDouglasPeucker(rawPoints, 1.0); 
               const isLine = isStraightLine(cleanPoints, 5.0);

               if (isLine) {
                   store.addFreehandLine([cleanPoints[0], cleanPoints[1], cleanPoints[cleanPoints.length-2], cleanPoints[cleanPoints.length-1]]);
               } else {
                   const smoothed = chaikinSmooth(cleanPoints, 2);
                   store.addFreehandLine(smoothed);
               }
          }
      }
      
      // Reset visual line
      if (currentLineRef.current) {
           currentLineRef.current.points([]);
           currentLineRef.current.getLayer()?.batchDraw();
      }
      drawingPointsRef.current = [];
  };

  const handlePointerDown = (e: Konva.KonvaEventObject<PointerEvent>) => {
    if (e.evt.button === 1) return; // Middle click
    if (e.evt.button === 2 || e.evt.buttons === 32) { // Right click or Space
       e.evt.preventDefault();
       store.setToolMode(store.toolMode === ToolMode.ERASER ? ToolMode.PEN : ToolMode.ERASER);
       return;
    }

    const stage = e.target?.getStage?.();
    if (!stage) return;

    // Handle Text Mode click
    if (store.toolMode === ToolMode.TEXT) {
        if (inputPos) {
            submitText();
            return;
        }
        const pointer = stage.getRelativePointerPosition();
        const absPointer = stage.getPointerPosition();
        if (pointer && absPointer) {
            setInputPos({
                x: pointer.x,
                y: pointer.y,
                screenX: absPointer.x,
                screenY: absPointer.y
            });
        }
        return;
    }

    // Submit any pending text input
    if (inputPos) submitText();
    
    // Ignore clicks on images/text unless in select mode or eraser mode
    if (e.target.className === 'Image' || e.target.className === 'Text') {
        if (store.toolMode !== ToolMode.SELECT && store.toolMode !== ToolMode.ERASER) return;
        // In ERASER mode, if clicking object, we might still want to draw eraser stroke instead of deleting object
        // For now, let's treat eraser as stroke-eraser only. 
        if (store.toolMode === ToolMode.ERASER) {
            // fallthrough to drawing logic
        } else {
            return;
        }
    }

    const pos = stage.getRelativePointerPosition();
    if (!pos) return;

    // --- PEN OR ERASER MODE LOGIC ---
    if (store.toolMode === ToolMode.PEN || store.toolMode === ToolMode.ERASER) {
        const target = e.evt.target;
        if (target instanceof Element && target.setPointerCapture) {
             try { target.setPointerCapture(e.pointerId); } catch(e) {}
        }
        
        isDrawingRef.current = true;
        drawingPointsRef.current = [pos.x, pos.y];
        
        // Update the visual line immediately
        if (currentLineRef.current) {
            const isEraser = store.toolMode === ToolMode.ERASER;
            currentLineRef.current.points(drawingPointsRef.current);
            currentLineRef.current.stroke(isEraser ? '#000000' : store.currentColor);
            currentLineRef.current.strokeWidth(isEraser ? store.eraserSize : store.strokeWidth);
            // Important: For eraser preview, we use destination-out to see what we are erasing
            currentLineRef.current.globalCompositeOperation(isEraser ? 'destination-out' : 'source-over');
            currentLineRef.current.perfectDrawEnabled(false);
            currentLineRef.current.tension(isEraser ? 0 : 0.3); // Eraser doesn't need smoothing preview usually
            currentLineRef.current.getLayer()?.batchDraw();
        }
        return;
    }
    // -----------------------------------

    if (store.toolMode === ToolMode.HAND || store.toolMode === ToolMode.GRAPH) return;

    const snappedPos = store.getSnappingPosition(pos.x, pos.y);
    const { x, y } = snappedPos;

    switch (store.toolMode) {
        case ToolMode.POINT:
            store.addPoint(x, y);
            break;
        case ToolMode.SEGMENT:
            if (tempPoints.length === 0) {
                const id = store.addPoint(x, y);
                setTempPoints([id]);
            } else {
                const p1 = tempPoints[0];
                const p2 = store.addPoint(x, y);
                store.addSegment(p1, p2);
                setTempPoints([]);
                setPreviewPos(null);
            }
            break;
        case ToolMode.CIRCLE:
            if (tempPoints.length === 0) {
                 const id = store.addPoint(x, y);
                 setTempPoints([id]);
            } else {
                 const center = tempPoints[0];
                 const edge = store.addPoint(x, y);
                 store.addCircle(center, edge);
                 setTempPoints([]);
                 setPreviewPos(null);
            }
            break;
        case ToolMode.TRIANGLE:
        case ToolMode.RECTANGLE:
        case ToolMode.QUAD:
             store.addPoint(x, y);
             break;
    }
  };

  const handlePointerMove = (e: Konva.KonvaEventObject<PointerEvent>) => {
      const stage = e.target.getStage();
      if (!stage) return;
      const pos = stage.getRelativePointerPosition();
      if (!pos) return;

      // Update Eraser Cursor
      if (store.toolMode === ToolMode.ERASER && eraserCursorRef.current) {
          eraserCursorRef.current.visible(true);
          eraserCursorRef.current.position({x: pos.x, y: pos.y});
          eraserCursorRef.current.radius(store.eraserSize / 2);
          eraserCursorRef.current.getLayer()?.batchDraw();
      } else if (eraserCursorRef.current) {
          eraserCursorRef.current.visible(false);
      }

      // Laser Logic
      if (store.toolMode === ToolMode.LASER) {
          setLaserPoints(prev => [...prev, { x: pos.x, y: pos.y, time: Date.now() }]);
          return;
      }

      // Drawing Logic (Pen & Eraser)
      if (store.toolMode === ToolMode.PEN || store.toolMode === ToolMode.ERASER) {
          if (isDrawingRef.current) {
               // Filter out points
              const pointLen = drawingPointsRef.current.length;
              if (pointLen >= 2) {
                 const lastX = drawingPointsRef.current[pointLen - 2];
                 const lastY = drawingPointsRef.current[pointLen - 1];
                 const distSq = (pos.x - lastX) ** 2 + (pos.y - lastY) ** 2;
                 if (distSq < 9) return; 
              }

              drawingPointsRef.current.push(pos.x, pos.y);
              if (currentLineRef.current) {
                  currentLineRef.current.points(drawingPointsRef.current);
                  currentLineRef.current.getLayer()?.batchDraw();
              }
          }
          return;
      }

      // Preview Logic (Segment/Circle)
      if (tempPoints.length > 0) {
          const snapped = store.getSnappingPosition(pos.x, pos.y);
          setPreviewPos(snapped);
      }
  };

  const handlePointerUp = (e: Konva.KonvaEventObject<PointerEvent>) => {
       if (store.toolMode === ToolMode.PEN || store.toolMode === ToolMode.ERASER) {
           const target = e.evt.target;
           if (target instanceof Element && target.releasePointerCapture) {
               try { target.releasePointerCapture(e.pointerId); } catch(e){}
           }
           finishDrawing();
       }
  };

  const handlePointerLeave = () => {
      finishDrawing();
      if (eraserCursorRef.current) {
          eraserCursorRef.current.hide();
      }
  };

  const bgFill = store.backgroundMode === 'BLACK' ? '#1a1a1a' : store.backgroundMode === 'GREEN' ? '#14532d' : '#ffffff';
  const gridStroke = store.backgroundMode === 'BLACK' ? '#333' : '#e5e7eb';
  const axisColor = store.backgroundMode === 'WHITE' ? 'black' : 'white';

  return (
    <div 
        ref={containerRef} 
        className="w-full h-full relative" 
        style={{ 
            cursor: store.toolMode === ToolMode.HAND ? 'grab' : (store.toolMode === ToolMode.PEN) ? 'crosshair' : (store.toolMode === ToolMode.ERASER ? 'none' : 'default'),
            touchAction: 'none'
        }}
    >
      <Stage
        ref={stageRef}
        width={dimensions.width}
        height={dimensions.height}
        draggable={store.toolMode === ToolMode.HAND}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onPointerCancel={finishDrawing}
      >
        {/* Layer 1: Background and Grid (Eraser won't affect this) */}
        <Layer id="grid-layer">
            <Rect
                x={-50000} y={-50000} width={100000} height={100000}
                fill={bgFill}
                listening={false}
            />
            
            <InfiniteGrid 
              visible={store.gridVisible}
              size={store.gridSize}
              stroke={gridStroke}
            />
            
            {/* Axes */}
            {store.showAxes && (
                <Group>
                    <Arrow points={[-50000, 0, 50000, 0]} stroke={axisColor} strokeWidth={1} fill={axisColor} />
                    <Arrow points={[0, 50000, 0, -50000]} stroke={axisColor} strokeWidth={1} fill={axisColor} />
                    <Text text="x" x={500} y={10} fill={axisColor} />
                    <Text text="y" x={10} y={-500} fill={axisColor} />
                </Group>
            )}
        </Layer>

        {/* Layer 2: Content (Eraser will punch through this) */}
        <Layer ref={layerRef} id="content-layer">
          
          {/* Images */}
          {store.images.map(img => (
              <UrlImage 
                key={img.id} 
                image={img} 
                onMouseDown={() => store.selectObject(img.id, false)}
                toolMode={store.toolMode}
                isSelected={store.selectedIds.includes(img.id)}
                onDragEnd={store.updateImage}
              />
          ))}

          {/* Graphs */}
          {store.graphs.map(g => (
              <Line
                key={g.id}
                points={g.points}
                stroke={g.color}
                strokeWidth={g.strokeWidth}
                dash={g.dash}
                opacity={g.opacity}
                lineCap="round"
                lineJoin="round"
                onMouseDown={() => {
                    if (store.toolMode === ToolMode.SELECT) store.selectObject(g.id, false);
                    if (store.toolMode === ToolMode.ERASER) { /* Do nothing, stroke eraser handles it */ }
                }}
              />
          ))}

          {/* Segments */}
          {Object.values(store.segments).map((seg: Segment) => {
             const p1 = store.points[seg.startPointId];
             const p2 = store.points[seg.endPointId];
             if (!p1 || !p2) return null;
             const isSelected = store.selectedIds.includes(seg.id);
             return (
                 <Line
                    key={seg.id}
                    points={[p1.x, p1.y, p2.x, p2.y]}
                    stroke={isSelected ? '#3b82f6' : seg.color}
                    strokeWidth={isSelected ? (seg.strokeWidth || 2) + 2 : seg.strokeWidth}
                    dash={seg.dash}
                    opacity={seg.opacity}
                    hitStrokeWidth={10}
                    onMouseDown={() => {
                        if (store.toolMode === ToolMode.SELECT) store.selectObject(seg.id, false);
                    }}
                 />
             );
          })}

          {/* Circles */}
          {Object.values(store.circles).map((circ: GeometryCircle) => {
             const c = store.points[circ.centerPointId];
             const e = store.points[circ.edgePointId];
             if (!c || !e) return null;
             const radius = Math.sqrt((c.x - e.x)**2 + (c.y - e.y)**2);
             const isSelected = store.selectedIds.includes(circ.id);
             return (
                 <Circle
                    key={circ.id}
                    x={c.x}
                    y={c.y}
                    radius={radius}
                    stroke={isSelected ? '#3b82f6' : circ.color}
                    strokeWidth={isSelected ? (circ.strokeWidth || 2) + 2 : circ.strokeWidth}
                    dash={circ.dash}
                    opacity={circ.opacity}
                    hitStrokeWidth={10}
                    onMouseDown={() => {
                        if (store.toolMode === ToolMode.SELECT) store.selectObject(circ.id, false);
                    }}
                 />
             );
          })}

          {/* Freehand Lines (Pen & Eraser) */}
          {store.lines.map(line => {
              const isEraser = line.tool === 'eraser';
              const isStraight = !isEraser && line.points.length <= 4; 
              
              return (
                <Line
                    key={line.id}
                    points={line.points}
                    stroke={isEraser ? '#000000' : (store.selectedIds.includes(line.id) ? '#3b82f6' : line.stroke)}
                    strokeWidth={line.strokeWidth}
                    dash={line.dash}
                    opacity={line.opacity}
                    lineCap="round" 
                    lineJoin="round" 
                    tension={isEraser || isStraight ? 0 : 0.5} 
                    hitStrokeWidth={isEraser ? 0 : 10} // Eraser strokes shouldn't block selection easily
                    globalCompositeOperation={isEraser ? 'destination-out' : 'source-over'}
                    onMouseDown={() => {
                        if (!isEraser && store.toolMode === ToolMode.SELECT) store.selectObject(line.id, false);
                    }}
                />
              );
          })}
          
          {/* Current Drawing Line (Pen or Eraser) */}
          <Line
            ref={currentLineRef}
            points={[]}
            stroke={store.currentColor}
            strokeWidth={store.strokeWidth}
            opacity={store.strokeOpacity}
            lineCap="round" 
            lineJoin="round" 
            tension={0.3} 
            listening={false}
            perfectDrawEnabled={false} 
          />

          {/* Points */}
          {Object.values(store.points).map((pt: Point) => (
             <Circle
                key={pt.id}
                x={pt.x}
                y={pt.y}
                radius={store.selectedIds.includes(pt.id) ? 6 : 4}
                fill={store.selectedIds.includes(pt.id) ? '#3b82f6' : pt.color}
                stroke="white"
                strokeWidth={1}
                draggable={store.toolMode === ToolMode.SELECT}
                onDragMove={(e) => {
                    store.updatePoint(pt.id, e.target.x(), e.target.y());
                }}
                onMouseDown={(e) => {
                     e.cancelBubble = true;
                     if (store.toolMode === ToolMode.SELECT) store.selectObject(pt.id, false);
                     else if (store.toolMode === ToolMode.SEGMENT || store.toolMode === ToolMode.CIRCLE) {
                         // Snapping logic handled in main pointer down
                     }
                }}
             />
          ))}

          {/* Preview Construction */}
          {previewPos && tempPoints.length > 0 && (
             <>
                {store.toolMode === ToolMode.SEGMENT && store.points[tempPoints[0]] && (
                    <Line
                        points={[store.points[tempPoints[0]].x, store.points[tempPoints[0]].y, previewPos.x, previewPos.y]}
                        stroke={store.currentColor}
                        strokeWidth={1}
                        dash={[5, 5]}
                    />
                )}
                {store.toolMode === ToolMode.CIRCLE && store.points[tempPoints[0]] && (
                     <Circle
                        x={store.points[tempPoints[0]].x}
                        y={store.points[tempPoints[0]].y}
                        radius={Math.sqrt((store.points[tempPoints[0]].x - previewPos.x)**2 + (store.points[tempPoints[0]].y - previewPos.y)**2)}
                        stroke={store.currentColor}
                        strokeWidth={1}
                        dash={[5, 5]}
                     />
                )}
             </>
          )}

          {/* Text Objects */}
          {store.texts.map(t => (
             <Text
                key={t.id}
                x={t.x}
                y={t.y}
                text={t.text}
                fontSize={t.fontSize}
                fill={store.selectedIds.includes(t.id) ? '#3b82f6' : t.color}
                opacity={t.opacity}
                draggable={store.toolMode === ToolMode.SELECT}
                onDragEnd={(e) => store.updateText(t.id, { x: e.target.x(), y: e.target.y() })}
                onMouseDown={() => {
                    if (store.toolMode === ToolMode.SELECT) store.selectObject(t.id, false);
                }}
             />
          ))}

          {/* Laser Trail */}
          {laserPoints.length > 0 && (
             <Line
                points={laserPoints.flatMap(p => [p.x, p.y])}
                stroke="red"
                strokeWidth={4}
                lineCap="round"
                lineJoin="round"
                shadowColor="red"
                shadowBlur={10}
                opacity={0.8}
             />
          )}

          {/* Virtual Tools */}
          <VirtualRuler />
          <VirtualProtractor />
          <VirtualTriangle />
          <VirtualTriangle60 />

          {/* Eraser Cursor */}
          <Circle
            ref={eraserCursorRef}
            stroke="#000"
            strokeWidth={1}
            fill="rgba(255, 255, 255, 0.2)"
            visible={false}
            listening={false}
          />

        </Layer>
      </Stage>

      {/* Inputs UI Overlay */}
      {inputPos && (
          <textarea
             ref={inputRef}
             value={inputText}
             onChange={e => setInputText(e.target.value)}
             onBlur={submitText}
             onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) submitText(); }}
             style={{
                 position: 'absolute',
                 left: inputPos.screenX,
                 top: inputPos.screenY,
                 zIndex: 100,
                 background: 'transparent',
                 border: '1px dashed #333',
                 outline: 'none',
                 color: store.currentColor,
                 fontSize: '20px',
                 fontFamily: 'sans-serif',
                 minWidth: '100px',
                 minHeight: '30px'
             }}
             placeholder="Nhập văn bản..."
          />
      )}

      {graphInputVisible && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-white p-4 rounded-xl shadow-xl border border-teal-200 z-50 flex gap-2 animate-in slide-in-from-top-4">
              <input
                type="text"
                value={graphExpression}
                onChange={e => setGraphExpression(e.target.value)}
                placeholder="y = x^2..."
                className="border p-2 rounded w-64 focus:ring-2 focus:ring-teal-500 outline-none"
              />
              <button onClick={submitGraph} className="bg-teal-600 text-white px-4 py-2 rounded hover:bg-teal-700">Vẽ</button>
              <button onClick={() => setGraphInputVisible(false)} className="text-gray-500 px-2 hover:bg-gray-100 rounded">Hủy</button>
          </div>
      )}

      {/* Context Menu (Simple) */}
      {menuPos && store.selectedIds.length > 0 && (
          <div 
            className="absolute bg-white shadow-lg rounded-lg p-2 flex gap-2 border border-gray-100 animate-in fade-in zoom-in-95 duration-100 z-50"
            style={{ left: menuPos.x, top: menuPos.y }}
          >
              <button onClick={store.deleteSelected} className="p-2 text-red-500 hover:bg-red-50 rounded" title="Xóa">
                  <Trash2 size={16} />
              </button>
              <div className="w-px bg-gray-200" />
              <button onClick={() => store.updateSelectedObjects({ color: '#ef4444' })} className="w-6 h-6 rounded-full bg-red-500" />
              <button onClick={() => store.updateSelectedObjects({ color: '#3b82f6' })} className="w-6 h-6 rounded-full bg-blue-500" />
              <button onClick={() => store.updateSelectedObjects({ color: '#000000' })} className="w-6 h-6 rounded-full bg-black border border-gray-200" />
          </div>
      )}
    </div>
  );
};