import React from 'react';
import { Group, Arc, Line, Text, Circle } from 'react-konva';
import { useGeometryStore } from '../../store/geometryStore';

export const VirtualProtractor: React.FC = () => {
  const { virtualTool, updateVirtualTool, toolMode } = useGeometryStore();

  if (virtualTool.type !== 'PROTRACTOR') return null;

  const radius = 200;
  const scale = virtualTool.scale || 1;

  // Generate Ticks
  const ticks = [];
  for (let i = 0; i <= 180; i += 1) {
     if (i % 5 !== 0 && i % 10 !== 0) continue; // Only show 5 and 10 marks
     
     const isTen = i % 10 === 0;
     const angleRad = (Math.PI * i) / 180;
     
     // Outer rim ticks (internal)
     const startR = radius - (isTen ? 15 : 8);
     const endR = radius;
     
     const x1 = Math.cos(angleRad) * startR;
     const y1 = -Math.sin(angleRad) * startR; // Negative Y because canvas Y is down
     const x2 = Math.cos(angleRad) * endR;
     const y2 = -Math.sin(angleRad) * endR;

     ticks.push(
         <Line
            key={`tick-${i}`}
            points={[x1, y1, x2, y2]}
            stroke="#333"
            strokeWidth={1}
            listening={false}
         />
     );

     if (isTen) {
         const textR = radius - 30;
         const tx = Math.cos(angleRad) * textR;
         const ty = -Math.sin(angleRad) * textR;
         ticks.push(
             <Text
                key={`txt-${i}`}
                text={i.toString()}
                x={tx}
                y={ty}
                offsetX={10}
                offsetY={5}
                fontSize={10}
                fill="#555"
                rotation={90 - i} // Keep text somewhat readable or radial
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
            {/* Semi Circle Body */}
            <Arc
                innerRadius={0}
                outerRadius={radius}
                angle={180}
                rotation={180} // Start from left and go up-right
                fill="rgba(255, 255, 255, 0.8)"
                stroke="#888"
                strokeWidth={1}
                shadowColor="black"
                shadowBlur={10}
                shadowOpacity={0.1}
            />
            
            {/* Base Line */}
            <Line 
                points={[-radius, 0, radius, 0]}
                stroke="#000"
                strokeWidth={2}
            />
            
            {/* Center Point */}
            <Circle radius={4} fill="red" />

            {ticks}
        </Group>

        {/* Rotation Handle */}
        <Group
            x={(radius + 30) * scale}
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
                e.target.position({x: (radius + 30) * scale, y: 0});
            }}
        >
             <Circle radius={12} fill="#0d9488" opacity={0.8} />
             <Text text="⟳" x={-6} y={-6} fontSize={14} fill="white" listening={false} />
        </Group>

        {/* Scale Handle */}
        <Group
            x={0}
            y={(-radius - 20) * scale}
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
                     const newScale = Math.max(0.5, Math.min(3, dist / 200)); // 200 is base radius
                     updateVirtualTool({ scale: newScale });
                }
                e.target.position({x: 0, y: (-radius - 20) * scale}); 
            }}
        >
            <Circle radius={12} fill="#9333ea" opacity={0.8} />
            <Text text="↔" x={-6} y={-6} fontSize={12} fill="white" listening={false} />
        </Group>
    </Group>
  );
};