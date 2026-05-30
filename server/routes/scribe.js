import { GoogleGenerativeAI } from '@google/generative-ai';

const MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'];

const TRANSCRIPT_TO_SOAP_PROMPT = `You are a clinical AI scribe for Indian outpatient clinics.

Convert the consultation transcript into a single JSON object with exactly two top-level keys:
- "soap_note"
- "prescription_document"

Return raw JSON only. Do not wrap the response in markdown fences.

Rules:
1. Understand Hindi, English, and code-switched Hindi-English consultations.
2. Keep SOAP clinically concise and useful for a doctor.
3. Convert medicine brand names to generic names in uppercase when possible.
4. Frequency must use Indian abbreviations only: OD, BD, TDS, QID, SOS, HS.
5. Timing must be only "A/F", "B/F", or null.
6. total_quantity should be doses per day multiplied by duration_days.
7. If something is not mentioned, use null or an empty array instead of inventing details.
8. Keep prescription content suitable for doctor review, not patient marketing language.

Use this exact structure:
{
  "soap_note": {
    "chief_complaint": "",
    "history_of_present_illness": "",
    "review_of_systems": null,
    "physical_examination": null,
    "assessment": "",
    "plan": ""
  },
  "prescription_document": {
    "diagnosis_label": "",
    "medications": [
      {
        "drug_name": "",
        "dosage": "",
        "frequency": "OD",
        "timing": null,
        "duration_days": 0,
        "total_quantity": 0,
        "route": "oral",
        "instructions": null
      }
    ],
    "investigations": [],
    "advice": null,
    "follow_up": null
  }
}`;

async function callWithRetry(fn, retries = 3, baseDelay = 10000) {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      const message = err?.message || '';
      const isRetryable =
        message.includes('429') ||
        message.includes('503') ||
        message.includes('Too Many Requests') ||
        message.includes('Service Unavailable') ||
        message.includes('high demand') ||
        message.includes('UNAVAILABLE');

      if (isRetryable && i < retries) {
        const delay = baseDelay * (i + 1);
        console.log(`Gemini scribe retry in ${delay / 1000}s (attempt ${i + 2}/${retries + 1})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        throw err;
      }
    }
  }
}

function cleanGeminiJson(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return text;

  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }

  return text;
}

function parseJsonLenient(text) {
  try {
    return JSON.parse(text);
  } catch {
    const withoutTrailingCommas = text.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(withoutTrailingCommas);
  }
}

function normalizeFrequency(value) {
  const raw = String(value || '').trim().toUpperCase();
  const map = {
    'ONCE DAILY': 'OD',
    'ONCE A DAY': 'OD',
    'TWICE DAILY': 'BD',
    'TWICE A DAY': 'BD',
    'THREE TIMES DAILY': 'TDS',
    'THREE TIMES A DAY': 'TDS',
    'THRICE DAILY': 'TDS',
    'FOUR TIMES DAILY': 'QID',
    'FOUR TIMES A DAY': 'QID',
    'AS NEEDED': 'SOS',
    'WHEN NEEDED': 'SOS',
    'AT BEDTIME': 'HS',
  };

  if (['OD', 'BD', 'TDS', 'QID', 'SOS', 'HS'].includes(raw)) {
    return raw;
  }

  return map[raw] || 'OD';
}

function normalizeTiming(value) {
  const raw = String(value || '').trim().toUpperCase().replace(/\s+/g, '');
  if (['A/F', 'AF', 'AFTERFOOD'].includes(raw)) return 'A/F';
  if (['B/F', 'BF', 'BEFOREFOOD'].includes(raw)) return 'B/F';
  return null;
}

function normalizeDuration(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
}

function getFrequencyMultiplier(frequency) {
  const map = { OD: 1, BD: 2, TDS: 3, QID: 4, SOS: 1, HS: 1 };
  return map[frequency] || 1;
}

function normalizeMedication(medication) {
  const frequency = normalizeFrequency(medication?.frequency);
  const durationDays = normalizeDuration(medication?.duration_days);
  const totalQuantity =
    normalizeDuration(medication?.total_quantity) || durationDays * getFrequencyMultiplier(frequency);

  return {
    drug_name: String(medication?.drug_name || '').trim(),
    dosage: String(medication?.dosage || '').trim(),
    frequency,
    timing: normalizeTiming(medication?.timing),
    duration_days: durationDays,
    total_quantity: totalQuantity,
    route: String(medication?.route || 'oral').trim() || 'oral',
    instructions: medication?.instructions ? String(medication.instructions).trim() : null,
  };
}

function normalizeSoapNote(soapNote) {
  return {
    chief_complaint: String(soapNote?.chief_complaint || '').trim(),
    history_of_present_illness: String(soapNote?.history_of_present_illness || '').trim(),
    review_of_systems: soapNote?.review_of_systems ? String(soapNote.review_of_systems).trim() : null,
    physical_examination: soapNote?.physical_examination ? String(soapNote.physical_examination).trim() : null,
    assessment: String(soapNote?.assessment || '').trim(),
    plan: String(soapNote?.plan || '').trim(),
  };
}

function normalizePrescription(prescription) {
  return {
    diagnosis_label: String(prescription?.diagnosis_label || '').trim(),
    medications: Array.isArray(prescription?.medications)
      ? prescription.medications.map(normalizeMedication).filter((medication) => medication.drug_name)
      : [],
    investigations: Array.isArray(prescription?.investigations)
      ? prescription.investigations.map((item) => String(item || '').trim()).filter(Boolean)
      : [],
    advice: prescription?.advice ? String(prescription.advice).trim() : null,
    follow_up: prescription?.follow_up ? String(prescription.follow_up).trim() : null,
  };
}

export async function scribeFromText(req, res) {
  try {
    const transcript = String(req.body?.transcript || '').trim();

    if (transcript.length < 20) {
      return res.status(400).json({ error: 'Transcript too short. Please speak for a few sentences first.' });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

    let result;
    let usedModel;

    for (const modelName of MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        });

        result = await callWithRetry(() =>
          model.generateContent(`${TRANSCRIPT_TO_SOAP_PROMPT}\n\nTranscript:\n${transcript}`)
        );
        usedModel = modelName;
        break;
      } catch (err) {
        console.log(`Scribe model ${modelName} failed: ${err.message?.substring(0, 120)}`);
        if (modelName === MODELS[MODELS.length - 1]) throw err;
      }
    }

    const rawText = result.response.text().trim();
    const parsed = parseJsonLenient(cleanGeminiJson(rawText));
    const soapNote = normalizeSoapNote(parsed.soap_note || {});
    const prescription = normalizePrescription(parsed.prescription_document || {});

    res.json({
      transcript: {
        original: transcript,
        hindi: '',
        english: '',
      },
      soap_note: soapNote,
      prescription_document: prescription,
      meta: {
        model: usedModel,
        mode: 'live_mic',
        transcript_chars: transcript.length,
      },
    });
  } catch (err) {
    console.error('Gemini live scribe error:', err);
    res.status(500).json({ error: err.message || 'Gemini live scribe failed' });
  }
}
