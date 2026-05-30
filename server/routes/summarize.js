import { GoogleGenerativeAI } from '@google/generative-ai';

const MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'];

export async function summarize(req, res) {
  try {
    const { conversation } = req.body;
    if (!conversation || !conversation.length) {
      return res.status(400).json({ error: 'No conversation provided' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    const transcriptText = conversation
      .map((t) => `${t.role.toUpperCase()}: ${t.text}`)
      .join('\n');

    const prompt = {
      text: `You are a clinical summarizer for SwasthiQ (connect@swasthiq.in).

Given this doctor-patient conversation transcript, extract 5-8 key clinical points.

For each point, return a JSON object with:
- "title_en": short English title (3-6 words)
- "title_hi": short Hindi title (3-6 words, in Devanagari)
- "description_en": brief clinical description in English (1-2 sentences)
- "description_hi": brief clinical description in Hindi/Devanagari (1-2 sentences)
- "category": one of ["symptom", "diagnosis", "medication", "instruction", "history", "vitals", "investigation", "follow_up"]

Return ONLY a valid JSON array. No markdown, no explanation.

Conversation:
${transcriptText}`,
    };

    let result;
    for (const modelName of MODELS) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        result = await model.generateContent([prompt]);
        console.log(`Summarized using model: ${modelName}`);
        break;
      } catch (err) {
        console.log(`Summarize model ${modelName} failed: ${err.message?.substring(0, 80)}`);
        if (modelName === MODELS[MODELS.length - 1]) throw err;
      }
    }

    const responseText = result.response.text().trim();
    const jsonStr = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const keyPoints = JSON.parse(jsonStr);

    res.json({ keyPoints });
  } catch (err) {
    console.error('Summarize error:', err);
    res.status(500).json({ error: err.message });
  }
}
