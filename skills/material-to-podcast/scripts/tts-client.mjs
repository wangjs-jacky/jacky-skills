/** Browser/Node fetch client. Keep the API key in the caller's private configuration. */
export function createTTSClient({ baseUrl, apiKey }) {
  const base = new URL(baseUrl);
  if (base.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(base.hostname)) throw new Error('远端服务需要HTTPS');
  const request = async (route, options = {}) => {
    const response = await fetch(base.href.replace(/\/$/, '') + route, { ...options, headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey, ...options.headers } });
    if (!response.ok) { const error = await response.json().catch(() => ({})); throw new Error(error.error?.message || 'TTS HTTP ' + response.status); }
    return response;
  };
  return {
    voices: async ({ signal } = {}) => (await request('/v1/voices', { signal })).json(),
    speech: ({ input, voice = 'female', speed = 1.2, response_format = 'mp3', stream = true, signal }) => request('/v1/audio/speech', { method: 'POST', signal, body: JSON.stringify({ input, voice, speed, response_format, stream }) }),
    async *pcm({ input, voice = 'female', speed = 1.2, signal }) {
      const response = await request('/v1/speech/stream', { method: 'POST', signal, body: JSON.stringify({ input, voice, speed }) });
      const reader = response.body.getReader(), decoder = new TextDecoder(); let buffer = '', done = false;
      try {
        for (;;) {
          const next = await reader.read(); if (next.done) break;
          buffer += decoder.decode(next.value, { stream: true }); buffer = buffer.replaceAll('\r\n', '\n');
          let index;
          while ((index = buffer.indexOf('\n\n')) >= 0) {
            const event = buffer.slice(0, index); buffer = buffer.slice(index + 2);
            const data = event.split('\n').filter(x => x.startsWith('data:')).map(x => x.slice(5).trim()).join('\n'); if (!data) continue;
            const item = JSON.parse(data);
            if (item.type === 'audio.delta') { const raw = atob(item.audio); yield { ...item, pcm: Uint8Array.from(raw, c => c.charCodeAt(0)) }; }
            else if (item.type === 'done') done = true;
            else if (item.type === 'error') throw new Error(item.error?.message || 'TTS流失败');
          }
        }
        if (!done) throw new Error('TTS音频流未完整完成');
      } finally { if (!done) await reader.cancel().catch(() => {}); reader.releaseLock(); }
    },
  };
}
