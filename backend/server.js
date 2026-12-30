import express from 'express';
import cors from 'cors';
import http from 'http';
import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import User from './models/User.js';
import Conversation from './models/Conversation.js';
import {
  setChatIO,
  conversationRoom,
  isConversationParticipant
} from './controllers/chatController.js';
import { startChatCleanupScheduler } from './services/chatCleanup.js';
import { ensureAdminExists } from './services/adminBootstrap.js';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Route imports
import authRoutes from './routes/authRoutes.js';
import propertyRoutes from './routes/propertyRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import imageRoutes from './routes/imageRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';

const app = express();
const PORT = process.env.PORT || 3000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

// Middlewares
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}));
app.use(express.json());

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/conversations', chatRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/reviews', reviewRoutes);

// Multer / upload error handler
app.use((err, req, res, next) => {
  if (err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File exceeds maximum size of 3MB.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: 'Maximum 13 images allowed.' });
    }
    if (err.message && err.message.includes('Invalid file type')) {
      return res.status(400).json({ message: err.message });
    }
    console.error('Unhandled server error:', err);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
  next();
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: FRONTEND_URL,
    credentials: true
  }
});

// Socket authentication: the JWT is verified exactly like middleware/auth.js and
// the user is resolved from the database, never from client supplied data.
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;

    if (!token) {
      return next(new Error('Authentication required'));
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findOne({ userId: decoded.userId });

    if (!user) {
      return next(new Error('Invalid authentication'));
    }

    socket.data.user = { userId: user.userId, name: user.name, role: user.role };
    next();
  } catch (error) {
    console.error('Socket Authentication Error:', error);
    next(new Error('Invalid or expired token'));
  }
});

io.on('connection', (socket) => {
  const user = socket.data.user;

  const joinConversation = async (conversationId, ack) => {
    if (!conversationId) {
      return typeof ack === 'function' ? ack({ ok: false, message: 'Conversation id is required.' }) : undefined;
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation || !isConversationParticipant(conversation, user.userId)) {
      return typeof ack === 'function' ? ack({ ok: false, message: 'You are not authorized to join this conversation.' }) : undefined;
    }

    socket.join(conversationRoom(conversationId));
    return typeof ack === 'function' ? ack({ ok: true, conversationId }) : undefined;
  };

  socket.on('join-conversation', (conversationId, ack) => {
    joinConversation(conversationId, ack).catch((error) => {
      console.error('Join Conversation Error:', error);
      if (typeof ack === 'function') ack({ ok: false, message: 'Could not join conversation.' });
    });
  });

  socket.on('leave-conversation', (conversationId) => {
    if (conversationId) {
      socket.leave(conversationRoom(conversationId));
    }
  });
});

setChatIO(io);

const startServer = async () => {
  await connectDB();

  // Admin bootstrap: creates the Admin account only when the database has none.
  // Runs after the MongoDB connection is ready; a failure aborts startup.
  await ensureAdminExists();

  // Chat retention: inactive conversations (3 months) are pruned on start and daily.
  startChatCleanupScheduler();

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`RentNest backend is listening at http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\nPort ${PORT} is already in use.`);
      console.error(`Please stop the existing process or change PORT in backend/.env.`);
      process.exit(1);
    } else {
      console.error("Critical error starting RentNest server:", err);
      process.exit(1);
    }
  });
};

startServer().catch((err) => {
  console.error("Critical error starting RentNest server:", err);
  process.exit(1);
});
