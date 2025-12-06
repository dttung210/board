import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Loader2, X, Sparkles, UploadCloud } from 'lucide-react';
import { analyzeBoard } from '../../services/geminiService';
import { ChatMessage } from '../../types';
import Konva from 'konva';

interface ChatProps {
  getStage: () => Konva.Stage | null;
  isOpen: boolean;
  onClose: () => void;
}

export const Chat: React.FC<ChatProps> = ({ getStage, isOpen, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'model',
      text: 'Xin chào! Tôi là Gia sư Hình học AI. Bạn cần giúp gì về bảng vẽ hiện tại?'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [pendingImage, setPendingImage] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const handleSend = async () => {
    if ((!input.trim() && !pendingImage) || loading) return;
    
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      image: pendingImage || undefined
    };

    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setInput('');
    setPendingImage(null);

    // If user provided specific image, use it. Otherwise, screenshot board.
    let imageBase64 = userMsg.image;
    
    if (!imageBase64) {
        const stage = getStage();
        if (stage) {
            // Capture only visible area if scaled? 
            // For now, capture standard toDataURL. 
            // NOTE: On infinite canvas, we might want to scale down or crop.
            // pixelRatio 1 ensures reasonable size.
            imageBase64 = stage.toDataURL({ pixelRatio: 1 });
        }
    }

    try {
      const responseText = await analyzeBoard(imageBase64 || '', userMsg.text);
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText
      };
      setMessages(prev => [...prev, aiMsg]);

    } catch (e) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: 'Xin lỗi, đã có lỗi xảy ra khi xử lý.'
      };
      setMessages(prev => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  // Drag handlers for Chat
  const handleDrag = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.type === "dragenter" || e.type === "dragover") {
        setDragActive(true);
      } else if (e.type === "dragleave") {
        setDragActive(false);
      }
  };

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          const file = e.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
              const reader = new FileReader();
              reader.onload = (ev) => {
                  if (ev.target?.result) setPendingImage(ev.target.result as string);
              };
              reader.readAsDataURL(file);
          }
      }
  };

  return (
    <div className="absolute bottom-20 right-6 w-96 max-h-[600px] h-[70vh] bg-white rounded-2xl shadow-2xl flex flex-col border border-teal-100 overflow-hidden z-50 animate-in slide-in-from-bottom-10 fade-in duration-200">
      
      {/* Header */}
      <div className="p-4 bg-teal-700 text-white flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-300" />
            <h2 className="font-semibold">AI Assistant</h2>
        </div>
        <button onClick={onClose} className="hover:bg-teal-600 p-1 rounded-full transition-colors">
            <X className="w-5 h-5" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50" ref={scrollRef}>
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            {msg.image && (
                <img src={msg.image} className="w-32 h-auto rounded-lg mb-1 border border-gray-300" alt="uploaded context" />
            )}
            <div
              className={`max-w-[90%] rounded-2xl px-4 py-2 text-sm whitespace-pre-wrap shadow-sm ${
                msg.role === 'user'
                  ? 'bg-teal-600 text-white rounded-br-none'
                  : 'bg-white text-gray-800 border border-gray-200 rounded-bl-none'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
            <div className="flex justify-start">
                <div className="bg-white rounded-2xl px-4 py-2 border border-gray-200 flex items-center gap-2 text-gray-500 text-sm shadow-sm">
                    <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                    Đang phân tích bảng...
                </div>
            </div>
        )}
      </div>

      {/* Input Area */}
      <div 
        className={`p-3 border-t border-gray-200 bg-white relative transition-colors ${dragActive ? 'bg-teal-50' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        {/* Drag Overlay */}
        {dragActive && (
            <div className="absolute inset-0 bg-teal-100/90 z-10 flex flex-col items-center justify-center text-teal-700 pointer-events-none">
                <UploadCloud className="w-8 h-8 mb-1" />
                <span className="text-sm font-semibold">Thả ảnh vào đây</span>
            </div>
        )}

        {/* Pending Image Preview */}
        {pendingImage && (
            <div className="absolute bottom-full left-0 w-full p-2 bg-gray-100 border-t border-gray-200 flex items-center gap-2">
                <img src={pendingImage} className="h-12 w-12 object-cover rounded bg-white border border-gray-300" />
                <span className="text-xs text-gray-500 flex-1 truncate">Ảnh đính kèm</span>
                <button onClick={() => setPendingImage(null)} className="p-1 hover:bg-gray-200 rounded-full">
                    <X className="w-4 h-4 text-gray-500" />
                </button>
            </div>
        )}

        <div className="flex gap-2">
           <div className="relative">
             <input
                 type="file"
                 className="hidden"
                 id="chat-file-upload"
                 accept="image/*"
                 onChange={(e) => {
                     if(e.target.files?.[0]) {
                         const reader = new FileReader();
                         reader.onload = (ev) => setPendingImage(ev.target?.result as string);
                         reader.readAsDataURL(e.target.files[0]);
                     }
                 }}
             />
             <label 
                htmlFor="chat-file-upload"
                className="p-2 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-lg cursor-pointer transition-colors flex items-center h-full"
                title="Tải ảnh lên"
             >
               <ImageIcon className="w-5 h-5" />
             </label>
           </div>
           
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Hỏi AI..."
              className="flex-1 px-3 py-2 bg-gray-100 border-transparent rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 text-sm transition-all"
              disabled={loading}
            />
            <button
              onClick={handleSend}
              disabled={loading || (!input.trim() && !pendingImage)}
              className="p-2 bg-teal-600 text-white rounded-xl hover:bg-teal-700 disabled:opacity-50 disabled:hover:bg-teal-600 transition-colors shadow-sm"
            >
              <Send className="w-5 h-5" />
            </button>
        </div>
      </div>
    </div>
  );
};