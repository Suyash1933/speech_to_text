import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import { geminiTranscribe } from './routes/gemini.js';
import { sarvamTranscribe } from './routes/sarvam.js';
import { summarize } from './routes/summarize.js';
import { scribeFromText } from './routes/scribe.js';

dotenv.config({ path: '../.env' });

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '50mb' }));

app.post('/api/transcribe/gemini', upload.single('audio'), geminiTranscribe);
app.post('/api/transcribe/sarvam', upload.single('audio'), sarvamTranscribe);
app.post('/api/summarize', summarize);
app.post('/api/scribe/live', scribeFromText);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
