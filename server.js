import express from 'express';
import cors from 'cors';
import * as neko from './nekopoi.js';

const app = express();
app.use(cors());
app.use(express.json());

const CREATOR = 'SAURUS';
const SALURAN = 'https://whatsapp.com/channel/0029VbDhTC6KLaHjHKXl552C';

const sendRes = (res, data, status = 200) => {
  res.status(status).json({
    Creator: CREATOR,
    Saluran: SALURAN,
    status: status === 200,
    data
  });
};

const wrap = (fn) => async (req, res) => {
  try { sendRes(res, await fn(req)); }
  catch (e) { sendRes(res, e.message, 500); }
};

app.get('/api/recent',        wrap(() => neko.recent()));
app.get('/api/genre',         wrap(() => neko.genre()));
app.get('/api/comingsoon',    wrap(() => neko.comingsoon()));
app.get('/api/listall',       wrap(() => neko.listall()));
app.get('/api/search',        wrap(r => neko.search(r.query.q, r.query.page)));
app.get('/api/searchByGenre', wrap(r => neko.searchByGenre(r.query.genre, r.query.page)));
app.get('/api/category',      wrap(r => neko.category(r.query.slug, r.query.page)));
app.get('/api/all',           wrap(r => neko.all({
  letter: r.query.letter || '',
  type: r.query.type || '',
  page: r.query.page || 1
})));
app.get('/api/series',        wrap(r => neko.series(r.query.id)));
app.get('/api/post',          wrap(r => neko.post(r.query.id)));
app.get('/api/stream',        wrap(r => neko.extractEmbed(r.query.url)));

app.get('/', (_, res) => res.send('Yumzz Neko API is Running...'));

// ====== VERCEL SUPPORT ======
// Kalau di Vercel (serverless), Express auto-handle via handler ini.
// Kalau di lokal, listen normal.
const PORT = process.env.PORT || 3000;
if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => console.log(`[YUMZZ NEKO API] port ${PORT}`));
}

export default app;