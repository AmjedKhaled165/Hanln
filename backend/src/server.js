require('dotenv').config();

const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const config = require('./config');
const { pool } = require('./config/database');

// Import routes
const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const ordersRoutes = require('./routes/orders.routes');
const trackingRoutes = require('./routes/tracking.routes');
const analyticsRoutes = require('./routes/analytics.routes');
const webhookRoutes = require('./routes/webhook.routes');

// Import middleware
const { errorHandler } = require('./middleware/error.middleware');

const app = express();
const server = http.createServer(app);

// Socket.io setup for real-time features
const io = new Server(server, {
    cors: {
        origin: true, // Allow all origins
        methods: ['GET', 'POST'],
        credentials: true,
    },
    pingTimeout: config.socket.pingTimeout,
    pingInterval: config.socket.pingInterval,
});

// Make io accessible to routes
app.set('io', io);

// Middleware - Allow all origins for development/testing
app.use(cors({
    origin: true, // Allow all origins
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'bypass-tunnel-reminder'],
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files for invoices
app.use('/invoices', express.static(path.join(__dirname, '../invoices')));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/tracking', trackingRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/webhook', webhookRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        service: 'Hala Delivery API',
        version: '1.0.0',
    });
});

// Tracking page (serves static HTML for customers)
app.get('/track/:token', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/tracking.html'));
});

// In-memory state for immediate updates upon subscription
const driverLocations = new Map();
const driverStatuses = new Map();

// Socket.io connection handling
io.on('connection', (socket) => {
    console.log('🔌 Client connected:', socket.id);

    // Driver sends location (for order tracking)
    socket.on('sendLocation', (data) => {
        const { orderId, courierId, latitude, longitude, heading, speed, accuracy } = data;

        // Cache the latest location
        if (courierId) {
            driverLocations.set(courierId, {
                latitude,
                longitude,
                heading: heading || 0,
                speed: speed || 0,
                accuracy: accuracy || 0,
                timestamp: new Date().toISOString()
            });
            // Also assume online if sending location
            if (driverStatuses.get(courierId) !== 'online') {
                driverStatuses.set(courierId, 'online');
                io.emit('driver-status-changed', { driverId: courierId, status: 'online' });
            }
        }

        console.log(`📍 Received location from driver: ${courierId}`);

        // Broadcast to specific order room (e.g., 'order-123')
        if (orderId) {
            io.to(`order-${orderId}`).emit('updateLocation', {
                latitude,
                longitude,
                heading: heading || 0,
                speed: speed || 0
            });
        }

        // Also broadcast to driver-specific room for manager tracking
        if (courierId) {
            const room = `driver-${courierId}`;
            const roomSockets = io.sockets.adapter.rooms.get(room);
            console.log(`📡 Broadcasting to room ${room}, clients in room: ${roomSockets ? roomSockets.size : 0}`);

            io.to(room).emit('updateLocation', {
                latitude,
                longitude,
                heading: heading || 0,
                speed: speed || 0,
                accuracy: accuracy || 0,
                timestamp: new Date().toISOString()
            });
        }

        console.log(`📍 Location update - Order: ${orderId || 'N/A'}, Driver: ${courierId || 'N/A'}: ${latitude}, ${longitude}`);
    });

    // Driver joins their own room to send updates
    socket.on('driver-online', (driverId) => {
        socket.join(`driver-${driverId}`);
        socket.driverId = driverId;
        driverStatuses.set(driverId, 'online');
        console.log(`🚗 Driver ${driverId} is now online`);

        // Notify managers that this driver is online
        io.emit('driver-status-changed', { driverId, status: 'online' });

        // If we have a cached location, re-broadcast it to ensure freshness
        if (driverLocations.has(driverId)) {
            io.to(`driver-${driverId}`).emit('updateLocation', driverLocations.get(driverId));
        }
    });

    // Manager joins to track a specific driver
    socket.on('join-driver-tracking', (driverId) => {
        const room = `driver-${driverId}`;
        socket.join(room);
        const roomSockets = io.sockets.adapter.rooms.get(room);
        console.log(`👀 Manager ${socket.id} joined tracking for driver: ${driverId} (room: ${room}, total in room: ${roomSockets ? roomSockets.size : 0})`);

        // IMMEDIATE UPDATE: Send cached state if available
        if (driverStatuses.has(driverId)) {
            socket.emit('driver-status-changed', { driverId, status: driverStatuses.get(driverId) });
        }
        if (driverLocations.has(driverId)) {
            console.log(`🚀 Sending cached location to new watcher for ${driverId}`);
            socket.emit('updateLocation', driverLocations.get(driverId));
        }
    });

    // Customer joins order room to track
    socket.on('join-tracking', (orderId) => {
        socket.join(`order-${orderId}`);
        console.log(`👀 Client joined tracking room: order-${orderId}`);
    });

    socket.on('disconnect', () => {
        console.log('🔌 Client disconnected:', socket.id);

        // If it was a driver, notify managers
        if (socket.driverId) {
            driverStatuses.set(socket.driverId, 'offline');
            io.emit('driver-status-changed', { driverId: socket.driverId, status: 'offline' });
        }
    });
});

// Error handling middleware (must be last)
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: 'الصفحة غير موجودة', // Page not found
        path: req.path,
    });
});

// Graceful shutdown
const gracefulShutdown = async () => {
    console.log('\n🛑 Shutting down gracefully...');

    server.close(async () => {
        console.log('📡 HTTP server closed');

        try {
            await pool.end();
            console.log('📦 Database pool closed');
        } catch (err) {
            console.error('❌ Error closing database pool:', err);
        }

        process.exit(0);
    });

    // Force close after 10s
    setTimeout(() => {
        console.error('⚠️ Could not close connections in time, forcing shutdown');
        process.exit(1);
    }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

// Start server
const PORT = config.port;

server.listen(PORT, () => {
    console.log(`
  ╔═══════════════════════════════════════════════════╗
  ║                                                   ║
  ║   🚀 Hala (حالا) Delivery API Server              ║
  ║                                                   ║
  ║   Environment: ${config.env.padEnd(33)}║
  ║   Port: ${String(PORT).padEnd(41)}║
  ║   Tracking: ${config.trackingBaseUrl.substring(0, 35).padEnd(36)}║
  ║                                                   ║
  ╚═══════════════════════════════════════════════════╝
  `);
});

module.exports = { app, server, io };
