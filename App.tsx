

import React, { useState, useCallback, useRef } from 'react';
import { 
  MousePointer2, 
  Circle as CircleIcon, 
  Minus, 
  Dot, 
  PenTool, 
  Eraser,
  Triangle,
  Square,
  RotateCw,
  Download,
  FilePlus2,
  ImagePlus,
  Grid3X3,
  Hand,
  Bot,
  X,
  Type,
  Zap,
  Undo2,
  Redo2,
  Save,
  FolderOpen,
  TrendingUp,
  Crosshair,
  RectangleHorizontal,
  Settings2,
  MoreHorizontal
} from 'lucide-react';
import { Board } from './components/Board/Board';
import { Chat } from './components/Sidebar/Chat';
import { useGeometryStore } from './store/geometryStore';
import { ToolMode, VirtualToolType } from './types';
import Konva from 'konva';

const App: React.FC = () => {
  const store = useGeometryStore();
  const [stageInstance, setStageInstance] = useState<Konva.Stage | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  const handleStageReady = useCallback((stage: Konva.Stage) => {
    setStageInstance(stage);
  }, []);

  const getStage = () => stageInstance;

  // Colors Palette
  const colors = [
      { hex: '#000000', name: 'Black' },
      { hex: '#ffffff', name: 'White' },
      { hex: '#ef4444', name: 'Red' }, 
      { hex: '#3b82f6', name: 'Blue' },
      { hex: '#22c55e', name: 'Green' }, 
      { hex: '#eab308', name: 'Yellow' } 
  ];

  const handleExportImage = () => {
      if (stageInstance) {
          const uri = stageInstance.toDataURL({ pixelRatio: 2 });
          const link = document.createElement('a');
          link.download = 'teaching-board-export.png';
          link.href = uri;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
      }
  };

  const handleSaveJson = () => {
      const data = store.serialize();
      const blob = new Blob([data], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.download = 'bai-giang.json';
      link.href = url;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
  };

  const handleLoadJson = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const reader = new FileReader();
          reader.onload = (event) => {
              if (event.target?.result) {
                  store.loadData(event.target.result as string);
              }
          };
          reader.readAsText(e.target.files[0]);
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const reader = new FileReader();
          reader.onload = (event) => {
              if (event.target?.result) {
                  if (stageInstance) {
                      const scale = stageInstance.scaleX();
                      const pos = stageInstance.position();
                      const cx = (-pos.x + stageInstance.width() / 2) / scale;
                      const cy = (-pos.y + stageInstance.height() / 2) / scale;
                      store.addImage(event.target.result as string, cx, cy);
                  } else {
                      store.addImage(event.target.result as string, 200, 200);
                  }
              }
          };
          reader.readAsDataURL(e.target.files[0]);
      }
  };
  
  const getVirtualToolIcon = (type: VirtualToolType) => {
      switch(type) {
          case 'RULER': return '📏';
          case 'PROTRACTOR': return '📐'; 
          case 'TRIANGLE': return '🔺'; 
          case 'TRIANGLE_60': return '📐'; 
          default: return '🛠️';
      }
  };

  return (
    <div className="flex flex-col h-screen bg-teal-50 font-sans overflow-hidden">
      
      {/* --- Top Bar --- */}
      <div className="h-16 bg-teal-700 shadow-md flex items-center justify-between px-4 z-20 shrink-0 text-white">
        
        {/* Left: Branding & File Ops */}
        <div className="flex items-center gap-4">
             <div className="flex items-center gap-2 mr-4">
                 <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center text-teal-100 font-bold shadow-sm backdrop-blur-sm border border-white/20">
                   TB
                 </div>
                 <span className="font-bold text-teal-50 hidden md:block text-lg">Teaching Board</span>
             </div>
             
             <div className="flex items-center gap-1 border-l pl-4 border-teal-600/50">
                 <button onClick={store.clearBoard} className="p-2 text-teal-100 hover:bg-white/10 rounded-lg transition-colors" title="Bảng mới">
                    <FilePlus2 size={20} />
                 </button>
                 <button onClick={handleSaveJson} className="p-2 text-teal-100 hover:bg-white/10 rounded-lg transition-colors" title="Lưu bài giảng">
                    <Save size={20} />
                 </button>
                 <div className="relative">
                    <button onClick={() => jsonInputRef.current?.click()} className="p-2 text-teal-100 hover:bg-white/10 rounded-lg transition-colors" title="Mở bài giảng">
                        <FolderOpen size={20} />
                    </button>
                    <input type="file" ref={jsonInputRef} className="hidden" accept=".json" onChange={handleLoadJson} />
                 </div>
                 <div className="relative">
                    <button 
                        onClick={() => fileInputRef.current?.click()} 
                        className="p-2 text-teal-100 hover:bg-white/10 rounded-lg transition-colors" 
                        title="Thêm ảnh"
                    >
                        <ImagePlus size={20} />
                    </button>
                    <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
                 </div>
                 <button onClick={handleExportImage} className="p-2 text-teal-100 hover:bg-white/10 rounded-lg transition-colors" title="Xuất ảnh PNG">
                    <Download size={20} />
                 </button>
                 
                 <div className="w-px h-6 bg-teal-600/50 mx-1" />

                 {/* Board Settings Popover Trigger */}
                 <div className="relative">
                     <button 
                        onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                        className={`p-2 rounded-lg transition-colors ml-2 flex items-center gap-1 ${
                            isSettingsOpen 
                            ? 'bg-teal-900 text-white' 
                            : 'text-teal-100 hover:bg-white/10'
                        }`}
                        title="Cài đặt Bảng & Lưới"
                     >
                        <Settings2 size={20} />
                     </button>
                     
                     {/* Board Settings Popup */}
                     {isSettingsOpen && (
                         <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-200 text-gray-800 p-4 z-50 animate-in fade-in zoom-in-95 duration-100">
                             <h3 className="text-sm font-semibold text-gray-500 mb-3 uppercase tracking-wider">Màu Nền</h3>
                             <div className="flex gap-2 mb-4">
                                 <button onClick={() => store.setBackgroundMode('GREEN')} className={`flex-1 h-10 rounded-lg border-2 ${store.backgroundMode === 'GREEN' ? 'border-teal-500' : 'border-transparent'}`} style={{background: '#14532d'}} title="Bảng Xanh"></button>
                                 <button onClick={() => store.setBackgroundMode('WHITE')} className={`flex-1 h-10 rounded-lg border-2 ${store.backgroundMode === 'WHITE' ? 'border-teal-500' : 'border-gray-200'}`} style={{background: '#ffffff'}} title="Bảng Trắng"></button>
                                 <button onClick={() => store.setBackgroundMode('BLACK')} className={`flex-1 h-10 rounded-lg border-2 ${store.backgroundMode === 'BLACK' ? 'border-teal-500' : 'border-gray-600'}`} style={{background: '#1a1a1a'}} title="Bảng Đen"></button>
                             </div>
                             
                             <h3 className="text-sm font-semibold text-gray-500 mb-2 uppercase tracking-wider">Lưới</h3>
                             <div className="flex flex-col gap-2">
                                 <label className="flex items-center gap-2 cursor-pointer hover:bg-gray-50 p-2 rounded-lg">
                                     <input type="checkbox" checked={store.gridVisible} onChange={(e) => store.setGridVisible(e.target.checked)} className="w-4 h-4 text-teal-600 rounded focus:ring-teal-500" />
                                     <span>Hiển thị lưới</span>
                                 </label>
                                 <div className="flex items-center gap-2 p-2">
                                     <span className="text-sm w-16">Kích thước:</span>
                                     <div className="flex bg-gray-100 rounded-lg p-1 flex-1">
                                         <button onClick={() => store.setGridSize(25)} className={`flex-1 text-xs py-1 rounded ${store.gridSize === 25 ? 'bg-white shadow text-teal-700 font-medium' : 'text-gray-500'}`}>Nhỏ</button>
                                         <button onClick={() => store.setGridSize(50)} className={`flex-1 text-xs py-1 rounded ${store.gridSize === 50 ? 'bg-white shadow text-teal-700 font-medium' : 'text-gray-500'}`}>Vừa</button>
                                         <button onClick={() => store.setGridSize(100)} className={`flex-1 text-xs py-1 rounded ${store.gridSize === 100 ? 'bg-white shadow text-teal-700 font-medium' : 'text-gray-500'}`}>Lớn</button>
                                     </div>
                                 </div>
                             </div>

                             <div className="h-px bg-gray-200 my-3" />
                             
                             <button 
                                onClick={store.toggleAxes}
                                className={`w-full flex items-center gap-2 p-2 rounded-lg transition-colors ${store.showAxes ? 'bg-teal-50 text-teal-700' : 'hover:bg-gray-50'}`}
                             >
                                <Crosshair size={18} />
                                <span>Hệ Trục Tọa Độ</span>
                             </button>
                         </div>
                     )}
                 </div>
             </div>
        </div>

        {/* Center: Tools & Colors */}
        <div className="flex items-center gap-4">
            
            <div className="flex bg-teal-800/50 p-1 rounded-xl gap-0.5 shadow-inner border border-teal-600 mr-2">
                <button onClick={store.undo} disabled={store.historyStep <= 0} className="p-2 rounded-lg text-teal-100 hover:bg-white/10 disabled:opacity-30">
                    <Undo2 size={18} />
                </button>
                <button onClick={store.redo} disabled={store.historyStep >= store.history.length - 1} className="p-2 rounded-lg text-teal-100 hover:bg-white/10 disabled:opacity-30">
                    <Redo2 size={18} />
                </button>
            </div>

            <div className="flex bg-teal-800/50 p-1 rounded-xl gap-0.5 shadow-inner border border-teal-600">
                <ToolButton mode={ToolMode.HAND} icon={Hand} store={store} />
                <ToolButton mode={ToolMode.SELECT} icon={MousePointer2} store={store} />
                <ToolButton mode={ToolMode.PEN} icon={PenTool} store={store} />
                <ToolButton mode={ToolMode.ERASER} icon={Eraser} store={store} />
                <ToolButton mode={ToolMode.TEXT} icon={Type} store={store} />
                <ToolButton mode={ToolMode.LASER} icon={Zap} store={store} />
                <ToolButton mode={ToolMode.GRAPH} icon={TrendingUp} store={store} />
            </div>

            <div className="flex bg-teal-800/50 p-1 rounded-xl gap-0.5 shadow-inner border border-teal-600 hidden xl:flex">
                <ToolButton mode={ToolMode.POINT} icon={Dot} store={store} />
                <ToolButton mode={ToolMode.SEGMENT} icon={Minus} store={store} />
                <ToolButton mode={ToolMode.TRIANGLE} icon={Triangle} store={store} />
                <ToolButton mode={ToolMode.RECTANGLE} icon={RectangleHorizontal} store={store} />
                <ToolButton mode={ToolMode.QUAD} icon={Square} store={store} />
                <ToolButton mode={ToolMode.CIRCLE} icon={CircleIcon} store={store} />
            </div>

            <button 
                onClick={store.cycleVirtualTool}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all shadow-sm ${
                    store.virtualTool.type !== 'NONE' 
                    ? 'bg-amber-100 border-amber-300 text-amber-900' 
                    : 'bg-teal-600 border-teal-500 text-teal-100 hover:bg-teal-500'
                }`}
            >
                <span className="text-xl">{getVirtualToolIcon(store.virtualTool.type)}</span>
                {store.virtualTool.type !== 'NONE' && <RotateCw size={14} className="ml-1 opacity-70" />}
            </button>

            {/* Separator */}
            <div className="w-px h-8 bg-teal-600/50 mx-2" />

            {/* Tool Properties */}
            <div className="flex flex-col gap-1 items-start mr-2">
                
                {/* ERASER PROPERTIES */}
                {store.toolMode === ToolMode.ERASER ? (
                     <div className="flex items-center gap-1 bg-teal-800/50 p-1 rounded-lg">
                        <button 
                            onClick={() => store.setEraserSize(10)} 
                            className={`w-6 h-6 rounded-full flex items-center justify-center border ${store.eraserSize === 10 ? 'bg-white border-white' : 'border-teal-400 hover:bg-teal-700'}`}
                            title="Tẩy nhỏ"
                        >
                            <div className={`w-2 h-2 rounded-full ${store.eraserSize === 10 ? 'bg-teal-900' : 'bg-teal-100'}`} />
                        </button>
                         <button 
                            onClick={() => store.setEraserSize(30)} 
                            className={`w-8 h-8 rounded-full flex items-center justify-center border ${store.eraserSize === 30 ? 'bg-white border-white' : 'border-teal-400 hover:bg-teal-700'}`}
                            title="Tẩy vừa"
                        >
                            <div className={`w-4 h-4 rounded-full ${store.eraserSize === 30 ? 'bg-teal-900' : 'bg-teal-100'}`} />
                        </button>
                        <button 
                            onClick={() => store.setEraserSize(60)} 
                            className={`w-10 h-10 rounded-full flex items-center justify-center border ${store.eraserSize === 60 ? 'bg-white border-white' : 'border-teal-400 hover:bg-teal-700'}`}
                            title="Tẩy to"
                        >
                            <div className={`w-6 h-6 rounded-full ${store.eraserSize === 60 ? 'bg-teal-900' : 'bg-teal-100'}`} />
                        </button>
                     </div>
                ) : (
                    /* PEN PROPERTIES */
                    <>
                        <div className="flex items-center gap-2">
                            {/* Stroke Width Slider */}
                            <div className="flex items-center group relative" title="Độ dày nét">
                                <div className="w-6 text-center text-xs font-mono">{store.strokeWidth}px</div>
                                <input 
                                    type="range" 
                                    min="1" max="20" step="1" 
                                    value={store.strokeWidth}
                                    onChange={(e) => store.setStrokeWidth(parseInt(e.target.value))}
                                    className="w-20 h-1 bg-teal-900/50 rounded-lg appearance-none cursor-pointer accent-teal-300"
                                />
                            </div>
                            {/* Dash Toggle */}
                            <button 
                                onClick={() => store.setDashStyle(store.currentDash.length > 0 ? [] : [10, 10])}
                                className={`p-1 rounded ${store.currentDash.length > 0 ? 'bg-teal-900 text-white' : 'text-teal-200 hover:bg-teal-800'}`}
                                title="Kiểu nét (Liền/Đứt)"
                            >
                                {store.currentDash.length > 0 ? <MoreHorizontal size={14} /> : <Minus size={14} />}
                            </button>
                        </div>
                        
                        {/* Opacity Slider */}
                        <div className="flex items-center group relative" title="Độ đậm nhạt">
                            <div className="w-6 text-center text-xs font-mono">{Math.round(store.strokeOpacity * 100)}%</div>
                            <input 
                                type="range" 
                                min="0.1" max="1" step="0.1" 
                                value={store.strokeOpacity}
                                onChange={(e) => store.setStrokeOpacity(parseFloat(e.target.value))}
                                className="w-20 h-1 bg-teal-900/50 rounded-lg appearance-none cursor-pointer accent-teal-300"
                            />
                        </div>
                    </>
                )}
            </div>

            {/* Color Picker (Only show for non-eraser tools) */}
            {store.toolMode !== ToolMode.ERASER && (
                <div className="flex gap-1 items-center flex-wrap w-24">
                    {colors.map(c => (
                        <button
                            key={c.hex}
                            onClick={() => store.setColor(c.hex)}
                            className={`w-5 h-5 rounded-full border border-white/20 shadow-sm transition-transform ${
                                store.currentColor === c.hex ? 'scale-125 ring-2 ring-offset-2 ring-offset-teal-700 ring-white' : 'hover:scale-110'
                            }`}
                            style={{ backgroundColor: c.hex }}
                            title={c.name}
                        />
                    ))}
                </div>
            )}

        </div>

        {/* Right: API Status */}
        <div className="w-[80px] hidden lg:block text-right text-xs font-mono text-teal-200/70">
            {process.env.API_KEY ? 'Gemini 🟢' : 'No Key 🔴'}
        </div>
      </div>

      {/* --- Main Content Area --- */}
      <div className="flex-1 relative overflow-hidden">
          <Board onStageReady={handleStageReady} />

          {/* Chat Floating Button */}
          <button
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`absolute bottom-6 right-6 p-4 rounded-full shadow-2xl transition-all transform hover:scale-105 z-40 flex items-center gap-2 font-semibold ${
                isChatOpen 
                ? 'bg-white text-teal-700 border-2 border-teal-600' 
                : 'bg-gradient-to-r from-teal-500 to-emerald-600 text-white hover:shadow-emerald-500/30'
            }`}
          >
            {isChatOpen ? <X size={24} /> : <Bot size={28} />}
            {!isChatOpen && <span className="hidden md:inline">Hỏi AI</span>}
          </button>

          <Chat 
            getStage={getStage} 
            isOpen={isChatOpen} 
            onClose={() => setIsChatOpen(false)} 
          />
      </div>
    </div>
  );
};

const ToolButton = ({ mode, icon: Icon, store }: { mode: ToolMode, icon: any, store: any }) => (
    <button
        onClick={() => store.setToolMode(mode)}
        className={`p-2 rounded-lg transition-all ${
            store.toolMode === mode
            ? 'bg-teal-100 text-teal-900 shadow-sm'
            : 'text-teal-100 hover:bg-white/10 hover:text-white'
        }`}
        title={mode}
    >
        <Icon size={20} />
    </button>
);

export default App;