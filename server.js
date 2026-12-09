const express = require('express');
const cors = require('cors');
const neko = require('./nekopoi');

const app = express();
app.use(cors()); // Allow all (sesuai request)
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Helper response
const sendRes = (res, data, status = 200) => {
    res.status(status).json({ status: status === 200, data: data });
};

// Endpoints
app.get('/api/recent', async (req, res) => {
    try { sendRes(res, await neko.recent()); } 
    catch (e) { sendRes(res, e.message, 500); }
});

app.get('/api/search', async (req, res) => {
    try { sendRes(res, await neko.search(req.query.q, req.query.page)); } 
    catch (e) { sendRes(res, e.message, 500); }
});

app.get('/api/series', async (req, res) => {
    try { sendRes(res, await neko.series(req.query.id)); } 
    catch (e) { sendRes(res, e.message, 500); }
});

app.get('/api/post', async (req, res) => {
    try { sendRes(res, await neko.post(req.query.id)); } 
    catch (e) { sendRes(res, e.message, 500); }
});

app.get('/api/genre', async (req, res) => {
    try { sendRes(res, await neko.genre()); } 
    catch (e) { sendRes(res, e.message, 500); }
});

app.get('/', (req, res) => res.send('Yumzz Neko API is Running...'));

app.listen(PORT, () => {
    console.log(`[YUMZZ NEKO API] Berjalan di port ${PORT}`);
});