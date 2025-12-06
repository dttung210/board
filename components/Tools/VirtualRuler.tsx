import React from 'react';
import { Group, Rect, Line, Text, Circle } from 'react-konva';
import { useGeometryStore } from '../../store/geometryStore';

export const VirtualRuler: React.FC = () => {
  const { virtualTool, updateVirtualTool, toolMode } = useGeometryStore();
  
  if (virtualTool.type !== 'RULER') return null;

  const width = 400;
  const height = 60;
  const scale = virtualTool.scale || 1;

  // Render ticks
  const ticks = [];
  const tickCount = Math.floor(width / 10);
  
  for (let i = 0; i <= tickCount; i++) {
    const isCm = i % 10 === 0;
    const tickHeight = isCm ? 25 : 12;
    const xPos = i * 10;
    
    ticks.push(
      <Line
        key={`tick-${i}`}
        points={[xPos, 0, xPos, tickHeight]}
        stroke="#333"
        strokeWidth={isCm ? 2 : 1}
        listening={false}
      />
    );

    if (isCm) {
      ticks.push(
        <Text
          key={`text-${i}`}
          text={(i / 10).toString()}
          x={xPos - 5}
          y={28}
          fontSize={12}
          fill="#333"
          listening={false}
        />
      );
    }
  }

  return (
    <Group
      x={virtualTool.x}
      y={virtualTool.y}
      rotation={virtualTool.rotation}
      draggable
      onDragEnd={(e) => {
        updateVirtualTool({ x: e.target.x(), y: e.target.y() });
      }}
      listening={toolMode === 'SELECT' || toolMode === 'PEN' || toolMode.includes('POINT') || toolMode === 'SEGMENT'} 
    >
      <Group scaleX={scale} scaleY={scale}>
          {/* Ruler Body */}
          <Rect
            width={width}
            height={height}
            fill="#fff9c4" // Light yellow
            stroke="#fbc02d"
            strokeWidth={1}
            shadowColor="black"
            shadowBlur={10}
            shadowOpacity={0.15}
            cornerRadius={2}
          />

          {/* Ticks container */}
          <Group y={0}>{ticks}</Group>

          <Text 
            text="Thước kẻ" 
            x={width / 2 - 30} 
            y={height - 20} 
            fontSize={10} 
            fill="#999" 
            listening={false}
          />
      </Group>

      {/* Rotation Handle (Right side) - Adjusted for scale */}
      <Group
        x={(width + 20) * scale}
        y={(height / 2) * scale}
        onMouseDown={(e) => e.cancelBubble = true}
        dragBoundFunc={(pos) => pos}
        draggable
        onDragMove={(e) => {
             const stage = e.target.getStage();
             const center = { x: virtualTool.x, y: virtualTool.y };
             // FIX: Use getRelativePointerPosition to account for Zoom/Pan
             const pointer = stage?.getRelativePointerPosition();
             if (pointer) {
                 const dx = pointer.x - center.x;
                 const dy = pointer.y - center.y;
                 const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                 updateVirtualTool({ rotation: angle });
             }
             e.target.position({x: (width + 20) * scale, y: (height/2) * scale}); 
        }}
      >
        <Circle radius={15} fill="#0d9488" opacity={0.8} />
        <Text text="⟳" x={-7} y={-7} fontSize={16} fill="white" listening={false} />
      </Group>

      {/* Resize Handle (Bottom Right) */}
      <Group
        x={(width) * scale}
        y={(height) * scale + 20}
        draggable
        onMouseDown={(e) => e.cancelBubble = true}
        dragBoundFunc={(pos) => pos}
        onDragMove={(e) => {
            const stage = e.target.getStage();
            const center = { x: virtualTool.x, y: virtualTool.y };
            // FIX: Use getRelativePointerPosition to account for Zoom/Pan
            const pointer = stage?.getRelativePointerPosition();
            if (pointer) {
                 const dx = pointer.x - center.x;
                 const dy = pointer.y - center.y;
                 const dist = Math.sqrt(dx*dx + dy*dy);
                 // Base diagonal approx 400
                 const newScale = Math.max(0.5, Math.min(3, dist / 400));
                 updateVirtualTool({ scale: newScale });
            }
            e.target.position({x: (width) * scale, y: (height) * scale + 20}); 
        }}
      >
          <Circle radius={12} fill="#9333ea" opacity={0.8} />
          <Text text="↔" x={-6} y={-6} fontSize={12} fill="white" listening={false} />
      </Group>
    </Group>
  );
};