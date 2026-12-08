import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createGameRoomHandler } from './game-rooms.mjs';

const jsonHeaders = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
function send(res, code, value) { res.writeHead(code, jsonHeaders).end(JSON.stringify(value)); }

async function readRequest(req) {
  if (!String(req.headers['content-type']).startsWith('application/json')) throw Error('Dữ liệu cần ở định dạng JSON.');
  let bytes = 0;
  const chunks = [];
  for await (const chunk of req) {
    bytes += chunk.length;
    if (bytes > 110_000) throw Error('Tin nhắn vượt giới hạn.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function localServices({ model = '', ollama = 'http://127.0.0.1:11434' } = {}) {
  const endpoint = new URL('/api/chat', ollama);
  if (endpoint.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(endpoint.hostname) || endpoint.username || endpoint.password) throw Error('EF_OLLAMA_URL cần trỏ tới Ollama cục bộ qua HTTP.');
  const games = createGameRoomHandler();
  let active = 0;
  return createServer({ requestTimeout: 15_000, headersTimeout: 10_000 }, async (req, res) => {
    const origin = req.headers.origin;
    if (origin && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(origin)) { send(res, 403, { error: 'Nguồn yêu cầu không hợp lệ.' }); return; }
    const url = new URL(req.url, 'http://127.0.0.1');
    if (await games(req, res, url)) return;
    if (url.pathname === '/api/capabilities' && req.method === 'GET') { send(res, 200, { tutor: !!model, rooms: true }); return; }
    if (url.pathname !== '/api/tutor' || req.method !== 'POST') { send(res, 404, { error: 'Không tìm thấy chức năng.' }); return; }
    if (!model) { send(res, 503, { error: 'Chưa cấu hình mô hình Ollama.' }); return; }
    if (active >= 2) { send(res, 429, { error: 'Gia sư đang xử lý hai cuộc hội thoại. Hãy thử lại sau.' }); return; }
    active++;
    const cancel = new AbortController();
    res.on('close', () => cancel.abort());
    try {
      let request;
      try { request = await readRequest(req); } catch { send(res, 400, { error: 'Dữ liệu cuộc hội thoại không hợp lệ.' }); return; }
      const { messages, persona, language, level, scenario, translate } = request ?? {};
      if (!Array.isArray(messages) || !messages.length || messages.length > 24 || messages.at(-1)?.role !== 'user' || !messages.every(m => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim() && m.content.length <= 2400) || !['Linh', 'An', 'Mai'].includes(persona) || !['vi','en'].includes(language) || !['A1','A2','B1','B2'].includes(level) || typeof scenario !== 'string' || scenario.length > 1000 || typeof translate !== 'boolean') { send(res, 400, { error: 'Thiết lập cuộc hội thoại không hợp lệ.' }); return; }
      const instructions = `You are ${persona}, an EnglishFlow language tutor. Match the learner's ${level} level. Ask one short English question, correct at most two important mistakes per turn and explain in ${language === 'vi' ? 'Vietnamese' : 'English'}. ${translate ? 'Add a short Vietnamese translation of the English question.' : ''} Never give an official exam score. ${scenario ? `Learner's roleplay brief: ${scenario}` : ''}`;
      const upstream = await fetch(endpoint, { method:'POST', headers:{ 'content-type':'application/json' }, signal:AbortSignal.any([cancel.signal, AbortSignal.timeout(120_000)]), redirect:'error', body:JSON.stringify({ model, stream:true, options:{num_predict:480}, messages:[{role:'system',content:instructions},...messages.map(({role,content})=>({role,content}))] }) });
      if (!upstream.ok || !upstream.body) throw Error('Ollama chưa sẵn sàng. Kiểm tra mô hình đã tải và chạy lại dịch vụ.');
      res.writeHead(200,{ 'Content-Type':'application/x-ndjson; charset=utf-8', 'Cache-Control':'no-store' });
      const decoder = new TextDecoder();
      let buffer = '', emitted = 0, done = false;
      for await (const chunk of upstream.body) {
        buffer += decoder.decode(chunk,{stream:true});
        if (buffer.length > 64_000) throw Error('Phản hồi mô hình vượt giới hạn.');
        const lines = buffer.split('\n'); buffer = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          const row=JSON.parse(line);
          if(row.error) throw Error('Ollama không trả lời được.');
          const delta=row.message?.content;
          if (typeof delta==='string' && delta) {
            emitted += delta.length;
            if (emitted > 12_000) throw Error('Phản hồi mô hình vượt giới hạn.');
            res.write(JSON.stringify({ text:delta })+'\n');
          }
          if(row.done) done = true;
        }
      }
      if (!done || !emitted) throw Error('Phản hồi chưa hoàn tất. Hãy gửi lại.');
      res.end(JSON.stringify({ done:true })+'\n');
    } catch {
      if (!res.destroyed) {
        const error = 'Không nhận được phản hồi từ mô hình cục bộ. Kiểm tra Ollama rồi thử lại.';
        if (res.headersSent) res.end(JSON.stringify({error})+'\n');
        else send(res, 502, { error });
      }
    } finally { active--; cancel.abort(); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.EF_SERVICE_PORT ?? 4180);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('EF_SERVICE_PORT cần ở khoảng 1024–65535.');
  localServices({ model:process.env.EF_TUTOR_MODEL?.trim(), ollama:process.env.EF_OLLAMA_URL }).listen(port,'127.0.0.1',()=>console.log(`EnglishFlow local services: http://127.0.0.1:${port}`));
}
