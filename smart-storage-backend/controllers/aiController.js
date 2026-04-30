const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

exports.askAI = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    // Build valid alternating history for chat
    const chatHistory = [];
    for (let i = 0; i + 1 < history.length; i += 2) {
      const u = history[i];
      const m = history[i + 1];
      if (u?.role === "user" && m?.role === "model" && u.text && m.text) {
        chatHistory.push({ role: "user",  parts: [{ text: u.text }] });
        chatHistory.push({ role: "model", parts: [{ text: m.text }] });
      }
    }

    const chat = ai.chats.create({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: "You are a helpful assistant for a secure file storage app. Always respond in the same language the user writes in. If they write in Hindi, respond in Hindi. If they write in English, respond in English. If they write in Hinglish, respond in Hinglish.",
      },
      history: chatHistory,
    });

    const response = await chat.sendMessage({ message });
    res.json({ reply: response.text });

  } catch (error) {
    console.error("Gemini Error:", error.message);
    res.status(500).json({ error: error.message });
  }
};
