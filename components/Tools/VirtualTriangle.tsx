import React from 'react';
import { Group, Line, Text, Circle, Path } from 'react-konva';
import { useGeometryStore } from '../../store/geometryStore';

export const VirtualTriangle: React.FC = () => {
  const { virtualTool, updateVirtualTool, toolMode } = useGeometryStore();

  if (virtualTool.type !== 'TRIANGLE') return null;

  const size = 300; 
  const scale = virtualTool.scale || 1;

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
          {/* 45-45-90 Triangle Shape */}
          <Path
            data={`M 0 0 L ${size} 0 L 0 ${-size} Z`} // Draw 90 deg corner at 0,0
            fill="rgba(225, 245, 254, 0.8)" // Light blue plastic look
            stroke="#0288d1"
            strokeWidth={2}
            shadowColor="black"
            shadowBlur={10}
            shadowOpacity={0.15}
          />

          {/* Ticks on the hypotenuse or legs */}
          {[...Array(15)].map((_, i) => (
              <Line 
                 key={i}
                 points={[i * 20, 0, i * 20, -10]}
                 stroke="#01579b"
                 strokeWidth={1}
              />
          ))}

          {/* Center Hole for realism */}
          <Path
            data={`M 40 -40 L ${size/2} -40 L 40 ${-size/2} Z`}
            fill="white"
            stroke="#0288d1"
            strokeWidth={1}
            opacity={0.5}
          />
          
          <Text text="Ê-ke 45°" x={20} y={-30} fill="#01579b" fontSize={12} />
      </Group>

      {/* Rotation Handle */}
       <Group
            x={size * scale}
            y={0}
            draggable
            onDragMove={(e) => {
                const stage = e.target.getStage();
                const center = { x: virtualTool.x, y: virtualTool.y };
                // FIX: Use getRelativePointerPosition
                const pointer = stage?.getRelativePointerPosition();
                if (pointer) {
                    const dx = pointer.x - center.x;
                    const dy = pointer.y - center.y;
                    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                    updateVirtualTool({ rotation: angle });
                }
                e.target.position({x: size * scale, y: 0});
            }}
        >
             <Circle radius={12} fill="#0d9488" opacity={0.8} />
             <Text text="⟳" x={-6} y={-6} fontSize={14} fill="white" listening={false} />
        </Group>

        {/* Scale Handle */}
       <Group
            x={0}
            y={-size * scale}
            draggable
            onMouseDown={(e) => e.cancelBubble = true}
            dragBoundFunc={(pos) => pos}
            onDragMove={(e) => {
                const stage = e.target.getStage();
                const center = { x: virtualTool.x, y: virtualTool.y };
                // FIX: Use getRelativePointerPosition
                const pointer = stage?.getRelativePointerPosition();
                if (pointer) {
                     const dx = pointer.x - center.x;
                     const dy = pointer.y - center.y;
                     const dist = Math.sqrt(dx*dx + dy*dy);
                     const newScale = Math.max(0.5, Math.min(3, dist / size));
                     updateVirtualTool({ scale: newScale });
                }
                e.target.position({x: 0, y: -size * scale});
            }}
        >
             <Circle radius={12} fill="#9333ea" opacity={0.8} />
             <Text text="↔" x={-6} y={-6} fontSize={12} fill="white" listening={false} />
        </Group>

    </Group>
  );
};