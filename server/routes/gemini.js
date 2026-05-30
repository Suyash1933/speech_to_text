import { GoogleGenerativeAI } from '@google/generative-ai';

async function callWithRetry(fn, retries = 3, baseDelay = 10000) {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const isRetryable = err.message?.includes('429') || err.message?.includes('503') ||
        err.message?.includes('Too Many Requests') || err.message?.includes('Service Unavailable') ||
        err.message?.includes('high demand') || err.message?.includes('UNAVAILABLE');
      if (isRetryable && i < retries) {
        const delay = baseDelay * (i + 1);
        console.log(`Gemini error — retrying in ${delay / 1000}s (attempt ${i + 2}/${retries + 1})`);
        await new Promise((r) => setTimeout(r, delay));
      } else {
        throw err;
      }
    }
  }
}

// Models to try in order of preference
const MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'];

export async function geminiTranscribe(req, res) {
  try {
    if (!req.file) return res.status(400).json({ error: 'No audio file provided' });

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    const audioBase64 = req.file.buffer.toString('base64');
    // Force audio mime type — browsers/uploads may send video/webm for .webm files
    const ext = (req.file.originalname || '').split('.').pop()?.toLowerCase();
    const audioMimeMap = {
      webm: 'audio/webm', mp3: 'audio/mp3', wav: 'audio/wav',
      m4a: 'audio/mp4', ogg: 'audio/ogg', flac: 'audio/flac',
      aac: 'audio/aac', mp4: 'audio/mp4',
    };
    const mimeType = audioMimeMap[ext] || req.file.mimetype?.replace('video/', 'audio/') || 'audio/webm';

    // Try models in order until one works
    let result;
    let usedModel;
    for (const modelName of MODELS) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        result = await callWithRetry(() =>
          model.generateContent([
        {
          inlineData: {
            mimeType,
            data: audioBase64,
          },
        },
        {
          text: `You are a clinical speech transcription and diarization system.

This audio is a medical conversation between a Doctor and a Patient in India. The speech may be in Hindi, English, or Hindi-English code-switched.

Your task:
1. Transcribe the audio exactly as spoken
2. Identify and label each speaker as "Doctor" or "Patient" based on context (the doctor asks questions, gives instructions, prescribes; the patient describes symptoms, answers questions)
3. Preserve the original language — Hindi words in Devanagari, English words in English
4. Include medical terminology exactly as spoken
5. After the original transcription, provide a BILINGUAL version:
   - If the original is in Hindi, add an English translation
   - If the original is in English, add a Hindi translation
   - If code-switched, provide both a pure Hindi and pure English version

Return the output in this exact format:

=== ORIGINAL TRANSCRIPT ===
Doctor: <text as spoken>
Patient: <text as spoken>
Doctor: <text as spoken>
...

=== HINDI VERSION (हिंदी) ===
डॉक्टर: <Hindi text>
मरीज़: <Hindi text>
...

=== ENGLISH VERSION ===
Doctor: <English text>
Patient: <English text>
...

Return ONLY the labeled transcription in the above format, nothing else.`,
        },
          ])
        );
        usedModel = modelName;
        break; // success, stop trying
      } catch (err) {
        console.log(`Model ${modelName} failed: ${err.message?.substring(0, 80)}`);
        if (modelName === MODELS[MODELS.length - 1]) throw err; // last model, give up
      }
    }

    const transcript = result.response.text().trim();
    console.log(`Transcribed using model: ${usedModel}`);
    res.json({ transcript, model: usedModel });
  } catch (err) {
    console.error('Gemini transcription error:', err);
    res.status(500).json({ error: err.message });
  }
}
