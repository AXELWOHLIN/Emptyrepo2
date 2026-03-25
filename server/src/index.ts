import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import type { GenerateRequest } from '@ai-canvas/shared';
import { generateImage } from './generate.js';
import { setupWSServer } from './websocket.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', 'uploads');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(uploadsDir));

// File upload config
const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Room storage (in-memory for v1)
const rooms = new Map<string, { id: string; name: string; createdAt: string }>();

// Routes
app.get('/api/rooms/:id', (req, res) => {
  const { id } = req.params;
  let room = rooms.get(id);
  if (!room) {
    room = { id, name: 'Untitled Canvas', createdAt: new Date().toISOString() };
    rooms.set(id, room);
  }
  res.json(room);
});

app.post('/api/rooms', (_req, res) => {
  const id = uuidv4();
  const room = { id, name: 'Untitled Canvas', createdAt: new Date().toISOString() };
  rooms.set(id, room);
  res.json(room);
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }
  const url = `/uploads/${req.file.filename}`;
  res.json({ url, filename: req.file.filename });
});

app.post('/api/generate', async (req, res) => {
  const body = req.body as GenerateRequest;
  if (!body.prompt) {
    res.status(400).json({ success: false, error: 'Prompt is required' });
    return;
  }
  const result = await generateImage(body);
  res.json(result);
});

// Setup WebSocket for Yjs sync
setupWSServer(server);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
