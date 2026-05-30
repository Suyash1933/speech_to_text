export async function transcribeWithGemini(audioBlob, filename) {
  const form = new FormData();
  form.append('audio', audioBlob, filename || 'recording.webm');

  const res = await fetch('/api/transcribe/gemini', { method: 'POST', body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || 'Gemini transcription failed');
  }
  return res.json();
}

export async function transcribeWithSarvam(audioBlob, filename) {
  const form = new FormData();
  form.append('audio', audioBlob, filename || 'recording.webm');

  const res = await fetch('/api/transcribe/sarvam', { method: 'POST', body: form });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || 'Sarvam transcription failed');
  }
  return res.json();
}

export async function summarizeConversation(conversation) {
  const res = await fetch('/api/summarize', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversation }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || 'Summarization failed');
  }
  return res.json();
}

export async function generateSoapFromTranscript(transcript) {
  const res = await fetch('/api/scribe/live', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transcript }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || 'SOAP generation failed');
  }
  return res.json();
}
