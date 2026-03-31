import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import attractionRoutes from './routes/attractions.js';
import recommendationRoutes from './routes/recommendations.js';
import voiceRoutes from './routes/voice.js';
import deepseekVoiceRoutes from './routes/voice-deepseek.js';
import adminRoutes from './routes/admin.js';
import virtualGuideRoutes from './routes/virtual-guide.js';
import routePlanRoutes from './routes/routes.js';
import parkingRoutes from './routes/parking.js';
import dormitoryRoutes from './routes/dormitories.js';
import commentRoutes from './routes/comments.js';
import servicesRoutes from './routes/services.js';
import { initDatabase } from './database/db.js';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3000;
let onlineUsers = 0;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

app.use('/api/attractions', attractionRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/voice', deepseekVoiceRoutes);
app.use('/api/voice', voiceRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/virtual-guide', virtualGuideRoutes);
app.use('/api/routes', routePlanRoutes);
app.use('/api/parking', parkingRoutes);
app.use('/api/dormitories', dormitoryRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/services', servicesRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Service is running' });
});

app.get('/api/online-users', (req, res) => {
  res.json({ success: true, count: onlineUsers });
});

io.on('connection', (socket) => {
  onlineUsers++;
  io.emit('online-users-update', onlineUsers);

  socket.on('disconnect', () => {
    onlineUsers--;
    io.emit('online-users-update', onlineUsers);
  });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Server error',
    message: err.message
  });
});

async function startServer() {
  try {
    await initDatabase();
    httpServer.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to initialize server:', error);
    process.exit(1);
  }
}

startServer();
