const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.static('public')); // Serve admin map

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // Allow all origins for simplicity (Expo app, web dashboard)
    methods: ["GET", "POST"]
  }
});

// Admin room name
const ADMIN_ROOM = 'live-tracking';

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Identify if user is admin or driver? 
  // For simplicity, admins join the 'live-tracking' room manually or automatically.
  socket.on('join-admin', () => {
    socket.join(ADMIN_ROOM);
    console.log(`Socket ${socket.id} joined admin room`);
  });

  // Listen for driver location updates
  socket.on('driver-location-update', (data) => {
    // data: { driverId, lat, lng }
    console.log('Location Update:', data);

    // Broadcast to admins
    io.to(ADMIN_ROOM).emit('update-map', data);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
