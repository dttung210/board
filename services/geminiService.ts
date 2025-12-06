

import { GoogleGenAI } from "@google/genai";
import { ChatMessage } from '../types';

// NOTE: In a real app, strict error handling for missing API key should be enforced.
// Here we assume it's available via process.env.API_KEY as per instructions.
const apiKey = process.env.API_KEY || '';

const ai = new GoogleGenAI({ apiKey });

const SYSTEM_INSTRUCTION = `
Bạn là một Giáo viên Toán học theo phương pháp Socratic.
Nhiệm vụ của bạn là phân tích bảng hình học của học sinh.
KHÔNG ĐƯỢC giải bài toán trực tiếp cho học sinh.
Thay vào đó, hãy đưa ra các gợi ý, chỉ ra các tính chất hình học (ví dụ: 'Hãy để ý hai góc này là góc so le trong', 'Tam giác này có đặc điểm gì đặc biệt?').
Hướng dẫn học sinh đi đến lời giải.
Sử dụng LaTeX cho các công thức toán học nếu cần.
Trả lời bằng Tiếng Việt.
`;

export const analyzeBoard = async (imageBase64: string, prompt: string): Promise<string> => {
  try {
    if (!apiKey) {
        return "Lỗi: Chưa cấu hình API Key.";
    }

    // Clean base64 string if it contains metadata header
    const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg);base64,/, '');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
            { inlineData: { mimeType: 'image/png', data: cleanBase64 } },
            { text: prompt || "Hãy phân tích hình vẽ này và hướng dẫn tôi giải bài toán." }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    return response.text || "Xin lỗi, tôi không thể phân tích hình ảnh này lúc này.";

  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Đã xảy ra lỗi khi kết nối với AI Tutor.";
  }
};
