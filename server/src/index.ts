import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import authRoutes from './routes/authRoutes';
import assessmentRoutes from './routes/assessmentRoutes';
import leaderboardRoutes from './routes/leaderboardRoutes';
import progressRoutes from './routes/progressRoutes';
import { errorHandler } from './middleware/errorHandler';
import { getSession } from './services/authService';
import { getLeaderboard } from './services/leaderboardService';

const app = express();
const server = http.createServer(app);

// Socket.IO setup
const io = new SocketIOServer(server, {
    cors: {
        origin: process.env.CORS_ORIGIN
            ? process.env.CORS_ORIGIN.split(',')
            : ['http://localhost:5173', 'http://127.0.0.1:5173'],
        methods: ['GET', 'POST'],
    },
});

// Middleware
app.use(cors({
    origin: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(',')
        : ['http://localhost:5173', 'http://127.0.0.1:5173'],
}));
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/assessment', assessmentRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/progress', progressRoutes);

// Health check
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler (must be after routes)
app.use(errorHandler);

// WebSocket connection handling
io.on('connection', (socket) => {
    console.log(`[WS] Client connected: ${socket.id}`);

    socket.on('authenticate', (data: { sessionToken: string }) => {
        const session = getSession(data.sessionToken);
        if (session) {
            socket.data.userId = session.userId;
            socket.join('assessment'); // Join assessment room
            console.log(`[WS] User ${session.userId} authenticated`);

            // Send current leaderboard
            socket.emit('leaderboard:update', {
                rankings: getLeaderboard(),
                timestamp: new Date().toISOString(),
            });
        } else {
            socket.emit('auth:error', { message: 'Invalid session' });
        }
    });

    socket.on('disconnect', () => {
        console.log(`[WS] Client disconnected: ${socket.id}`);
    });
});

// Export io for broadcasting from services
export function broadcastLeaderboardUpdate(): void {
    io.to('assessment').emit('leaderboard:update', {
        rankings: getLeaderboard(),
        timestamp: new Date().toISOString(),
    });
}

// broadcastLeaderboardUpdate is already exported via its function declaration above

const PORT = process.env.PORT || 3001;

server.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
    console.log(`📡 WebSocket server ready`);
    console.log(`🌐 Accessible on the network`);
});

export { app, server, io };
