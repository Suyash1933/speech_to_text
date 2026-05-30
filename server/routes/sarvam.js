import fetch from 'node-fetch';
import FormData from 'form-data';
import ffmpeg from 'fluent-ffmpeg';
import { path as ffmpegPath } from '@ffmpeg-installer/ffmpeg';
import { tmpdir } from 'os';
import { writeFile, readFile, unlink, readdir } from 'fs/promises';
import { join } from 'path';
import { randomUUID } from 'crypto';

ffmpeg.setFfmpegPath(ffmpegPath);

const CHUNK_DURATION = 25;

function getAudioDuration(filePath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, metadata) => {
      if (err) return reject(err);
      resolve(metadata.format.duration || 0);
    });
  });
}

function splitAudio(inputPath, outputDir, chunkId) {
  return new Promise((resolve, reject) => {
    const outputPattern = join(outputDir, `${chunkId}_chunk_%03d.wav`);
    ffmpeg(inputPath)
      .outputOptions([
        '-f', 'segment',
        '-segment_time', String(CHUNK_DURATION),
        '-ar', '16000',
        '-ac', '1',
        '-acodec', 'pcm_s16le',
      ])
      .output(outputPattern)
      .on('end', async () => {
        const files = await readdir(outputDir);
        const chunks = files
          .filter(f => f.startsWith(`${chunkId}_chunk_`) && f.endsWith('.wav'))
          .sort()
          .map(f => join(outputDir, f));
        resolve(chunks);
      })
      .on('error', reject)
      .run();
  });
}

async function transcribeChunk(buffer, langCode, apiKey) {
  const form = new FormData();
  form.append('file', buffer, { filename: 'chunk.wav', contentType: 'audio/wav' });
  form.append('model', 'saaras:v3');
  form.append('language_code', langCode);
  form.append('with_timestamps', 'false');

  const response = await fetch('https://api.sarvam.ai/speech-to-text', {
    method: 'POST',
    headers: {
      'api-subscription-key': apiKey,
      ...form.getHeaders(),
    },
    body: form,
  });

  const text = await response.text();
  if (!response.ok) {
    console.log(`Sarvam chunk [${langCode}] error: ${text.substring(0, 150)}`);
    return '';
  }

  try {
    const data = JSON.parse(text);
    return data.transcript || data.text || '';
  } catch {
    return '';
  }
}

// Translate text using Sarvam's translate API
async function translateText(text, sourceLang, targetLang, apiKey) {
  if (!text) return '';

  try {
    const response = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: text,
        source_language_code: sourceLang,
        target_language_code: targetLang,
        model: 'mayura:v2',
      }),
    });

    const resText = await response.text();
    if (!response.ok) {
      console.log(`Sarvam translate [${sourceLang}->${targetLang}] error: ${resText.substring(0, 150)}`);
      return '';
    }

    const data = JSON.parse(resText);
    return data.translated_text || '';
  } catch (err) {
    console.log(`Sarvam translate error: ${err.message}`);
    return '';
  }
}

export async function sarvamTranscribe(req, res) {
  const tmpFiles = [];

  try {
    if (!req.file) return res.status(400).json({ error: 'No audio file provided' });

    const ext = (req.file.originalname || '').split('.').pop()?.toLowerCase();
    const chunkId = randomUUID().substring(0, 8);
    const tmpDir = tmpdir();
    const inputPath = join(tmpDir, `${chunkId}_input.${ext || 'webm'}`);

    await writeFile(inputPath, req.file.buffer);
    tmpFiles.push(inputPath);

    console.log(`Sarvam: Processing "${req.file.originalname}" (${req.file.buffer.length} bytes)`);

    let duration;
    try {
      duration = await getAudioDuration(inputPath);
    } catch (e) {
      console.log('Could not get duration, assuming short:', e.message);
      duration = 0;
    }

    console.log(`Sarvam: Audio duration = ${duration.toFixed(1)}s`);

    let hiTranscript = '';

    if (duration > 0 && duration <= 30) {
      // Short audio — send directly (Hindi transcription only)
      hiTranscript = await transcribeChunk(req.file.buffer, 'hi-IN', process.env.SARVAM_API_KEY);
    } else {
      // Long audio — split into chunks
      console.log(`Sarvam: Splitting into ~${CHUNK_DURATION}s chunks`);
      const chunkPaths = await splitAudio(inputPath, tmpDir, chunkId);
      tmpFiles.push(...chunkPaths);
      console.log(`Sarvam: Created ${chunkPaths.length} chunks`);

      const hiParts = [];
      for (const chunkPath of chunkPaths) {
        const chunkBuffer = await readFile(chunkPath);
        const part = await transcribeChunk(chunkBuffer, 'hi-IN', process.env.SARVAM_API_KEY);
        hiParts.push(part);
      }
      hiTranscript = hiParts.filter(Boolean).join(' ');
    }

    if (!hiTranscript) {
      return res.status(400).json({
        error: 'Sarvam returned no transcript.',
        transcript: '', hindi: '', english: '',
      });
    }

    // Translate Hindi transcript to English using Sarvam's translate API
    console.log('Sarvam: Translating Hindi -> English');
    const enTranscript = await translateText(hiTranscript, 'hi-IN', 'en-IN', process.env.SARVAM_API_KEY);

    console.log(`Sarvam: Hindi transcript length=${hiTranscript.length}, English translation length=${enTranscript.length}`);

    res.json({
      transcript: hiTranscript,
      hindi: hiTranscript,
      english: enTranscript,
    });
  } catch (err) {
    console.error('Sarvam transcription error:', err);
    res.status(500).json({ error: err.message });
  } finally {
    for (const f of tmpFiles) {
      unlink(f).catch(() => {});
    }
  }
}
