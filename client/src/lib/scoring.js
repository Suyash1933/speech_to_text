// Levenshtein distance at word level
function wordLevenshtein(a, b) {
  const wordsA = a.toLowerCase().split(/\s+/).filter(Boolean);
  const wordsB = b.toLowerCase().split(/\s+/).filter(Boolean);
  const m = wordsA.length;
  const n = wordsB.length;

  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        wordsA[i - 1] === wordsB[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

function isHindi(word) {
  return /[\u0900-\u097F]/.test(word);
}

function isEnglish(word) {
  return /^[a-zA-Z]/.test(word);
}

// Clinical terms dictionary — English + Hindi
const MEDICAL_TERMS_EN = [
  'blood pressure', 'bp', 'sugar', 'diabetes', 'ecg', 'xray', 'x-ray',
  'ct scan', 'mri', 'injection', 'tablet', 'capsule', 'syrup', 'dosage',
  'fever', 'temperature', 'pulse', 'oxygen', 'spo2', 'hemoglobin',
  'cholesterol', 'thyroid', 'creatinine', 'urea', 'bilirubin',
  'ultrasound', 'sonography', 'prescription', 'diagnosis', 'antibiotic',
  'paracetamol', 'medicine', 'doctor', 'patient', 'headache', 'cough',
  'cold', 'vomiting', 'diarrhea', 'weakness', 'breathing', 'pain',
  'report', 'operation', 'surgery', 'follow up', 'follow-up',
];

const MEDICAL_TERMS_HI = [
  'दवाई', 'बुखार', 'सिरदर्द', 'पेट दर्द', 'खांसी', 'जुकाम',
  'चक्कर', 'उल्टी', 'दस्त', 'कमजोरी', 'सांस', 'दर्द',
  'गोली', 'सुई', 'जांच', 'रिपोर्ट', 'ऑपरेशन', 'डॉक्टर',
  'मरीज़', 'बीमारी', 'इलाज', 'दवा', 'तबीयत', 'परेशानी',
  'एंटीबायोटिक', 'पैरासिटामोल', 'मेडिसिन', 'ब्लड प्रेशर',
  'शुगर', 'टेस्ट', 'फॉलोअप',
];

const ALL_MEDICAL_TERMS = [...MEDICAL_TERMS_EN, ...MEDICAL_TERMS_HI];

function findMedicalTerms(text) {
  const lower = text.toLowerCase();
  return ALL_MEDICAL_TERMS.filter((term) => lower.includes(term));
}

function countCodeSwitches(text) {
  const words = text.split(/\s+/).filter(Boolean);
  let switches = 0;
  let lastLang = null;

  for (const word of words) {
    let lang = null;
    if (isHindi(word)) lang = 'hi';
    else if (isEnglish(word)) lang = 'en';

    if (lang && lastLang && lang !== lastLang) switches++;
    if (lang) lastLang = lang;
  }
  return switches;
}

function classifyWords(text) {
  const words = text.split(/\s+/).filter(Boolean);
  let hindi = 0, english = 0, other = 0;
  for (const w of words) {
    if (isHindi(w)) hindi++;
    else if (isEnglish(w)) english++;
    else other++;
  }
  return { hindi, english, other, total: words.length };
}

// Compute Sarvam accuracy score (using Gemini as reference)
function computeSarvamAccuracy(geminiText, sarvamText) {
  if (!geminiText || !sarvamText) return null;
  // Strip speaker labels for fair comparison
  const clean = (t) => t.replace(/^(Doctor|Patient|डॉक्टर|मरीज़?)\s*:\s*/gim, '').trim();
  const g = clean(geminiText);
  const s = clean(sarvamText);

  const gWords = g.toLowerCase().split(/\s+/).filter(Boolean);
  const sWords = s.toLowerCase().split(/\s+/).filter(Boolean);
  if (gWords.length === 0) return null;

  const dist = wordLevenshtein(g, s);
  const maxLen = Math.max(gWords.length, sWords.length, 1);
  const wer = dist / maxLen;
  const accuracy = Math.max(0, Math.round((1 - wer) * 100));

  // Medical term overlap
  const gMed = new Set(findMedicalTerms(g));
  const sMed = new Set(findMedicalTerms(s));
  const medOverlap = gMed.size > 0
    ? Math.round(([...gMed].filter(t => sMed.has(t)).length / gMed.size) * 100)
    : (sMed.size === 0 ? 100 : 0);

  // Code-switch handling score
  const gSwitches = countCodeSwitches(g);
  const sSwitches = countCodeSwitches(s);
  const switchScore = gSwitches > 0
    ? Math.max(0, Math.round((1 - Math.abs(gSwitches - sSwitches) / gSwitches) * 100))
    : (sSwitches === 0 ? 100 : 50);

  // Hindi accuracy (how well Sarvam captures Hindi content)
  const gLang = classifyWords(g);
  const sLang = classifyWords(s);
  const hindiAccuracy = gLang.hindi > 0
    ? Math.min(100, Math.round((sLang.hindi / gLang.hindi) * 100))
    : 100;
  const englishAccuracy = gLang.english > 0
    ? Math.min(100, Math.round((sLang.english / gLang.english) * 100))
    : 100;

  // Weighted overall Sarvam score
  const overall = Math.round(
    accuracy * 0.4 +
    medOverlap * 0.25 +
    switchScore * 0.15 +
    hindiAccuracy * 0.1 +
    englishAccuracy * 0.1
  );

  return {
    overall,
    wordAccuracy: accuracy,
    medicalTermOverlap: medOverlap,
    codeSwitchScore: switchScore,
    hindiAccuracy,
    englishAccuracy,
    wer: Math.round(wer * 100),
  };
}

export function computeScores(turns) {
  if (!turns.length) return null;

  let totalDistance = 0;
  let totalWords = 0;
  let geminiMedTerms = new Set();
  let sarvamMedTerms = new Set();
  let geminiSwitches = 0;
  let sarvamSwitches = 0;
  let geminiLang = { hindi: 0, english: 0, total: 0 };
  let sarvamLang = { hindi: 0, english: 0, total: 0 };
  let allGemini = '';
  let allSarvam = '';

  for (const turn of turns) {
    const g = turn.geminiText || '';
    const s = turn.sarvamText || '';
    allGemini += ' ' + g;
    allSarvam += ' ' + s;

    const dist = wordLevenshtein(g, s);
    const maxLen = Math.max(
      g.split(/\s+/).filter(Boolean).length,
      s.split(/\s+/).filter(Boolean).length,
      1
    );
    totalDistance += dist;
    totalWords += maxLen;

    findMedicalTerms(g).forEach((t) => geminiMedTerms.add(t));
    findMedicalTerms(s).forEach((t) => sarvamMedTerms.add(t));

    geminiSwitches += countCodeSwitches(g);
    sarvamSwitches += countCodeSwitches(s);

    const gLang = classifyWords(g);
    const sLang = classifyWords(s);
    geminiLang.hindi += gLang.hindi;
    geminiLang.english += gLang.english;
    geminiLang.total += gLang.total;
    sarvamLang.hindi += sLang.hindi;
    sarvamLang.english += sLang.english;
    sarvamLang.total += sLang.total;
  }

  const agreementScore = totalWords > 0 ? Math.round((1 - totalDistance / totalWords) * 100) : 0;
  const sarvamAccuracy = computeSarvamAccuracy(allGemini, allSarvam);

  return {
    agreementScore,
    sarvamAccuracy,
    gemini: {
      medicalTermsFound: [...geminiMedTerms],
      medicalTermCount: geminiMedTerms.size,
      codeSwitches: geminiSwitches,
      hindiWords: geminiLang.hindi,
      englishWords: geminiLang.english,
      totalWords: geminiLang.total,
      hindiPercent: geminiLang.total > 0 ? Math.round((geminiLang.hindi / geminiLang.total) * 100) : 0,
      englishPercent: geminiLang.total > 0 ? Math.round((geminiLang.english / geminiLang.total) * 100) : 0,
    },
    sarvam: {
      medicalTermsFound: [...sarvamMedTerms],
      medicalTermCount: sarvamMedTerms.size,
      codeSwitches: sarvamSwitches,
      hindiWords: sarvamLang.hindi,
      englishWords: sarvamLang.english,
      totalWords: sarvamLang.total,
      hindiPercent: sarvamLang.total > 0 ? Math.round((sarvamLang.hindi / sarvamLang.total) * 100) : 0,
      englishPercent: sarvamLang.total > 0 ? Math.round((sarvamLang.english / sarvamLang.total) * 100) : 0,
    },
  };
}
