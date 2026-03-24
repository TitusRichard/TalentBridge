//0 load environment variables
require('dotenv').config();

//1 import express
const express = require('express');
const http    = require('http');
const path    = require('path');
const { Server } = require('socket.io');
const jwt     = require('jsonwebtoken');

//5 import db connection
const db=require('./config/db');

//6 import cors
const cors = require('cors');

//7 import routes
const router = require('./router/route');

// import chat models for socket message persistence
const Message      = require('./model/messageModel');
const Conversation = require('./model/conversationModel');

//2 app creation
const job_application = express();
const httpServer      = http.createServer(job_application);

//8 use cors
job_application.use(cors());

//9 use json
job_application.use(express.json());

// serve uploaded files (profile images, resumes)
job_application.use('/uploads', express.static(path.join(__dirname, 'uploads')));

//10 use routes
job_application.use(router);

// ── Socket.IO ──────────────────────────────────────────────────────
const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
});

// Authenticate socket connections via JWT
io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication error'));
    try {
        const decoded = jwt.verify(token, process.env.jwtKey);
        socket.userId = decoded.userId.toString();
        socket.role   = decoded.role;
        next();
    } catch {
        next(new Error('Authentication error'));
    }
});

io.on('connection', (socket) => {
    console.log(`[Socket] connected: ${socket.userId} (${socket.role})`);

    // Client joins their own user room so the server can push to them
    socket.join(socket.userId);

    // ── join_conversation ──
    // Client joins a conversation room to receive messages
    socket.on('join_conversation', (conversationId) => {
        socket.join(`conv:${conversationId}`);
    });

    // ── leave_conversation ──
    socket.on('leave_conversation', (conversationId) => {
        socket.leave(`conv:${conversationId}`);
    });

    // ── send_message ──
    // Persist & broadcast a new message
    socket.on('send_message', async ({ conversationId, text }) => {
        if (!conversationId || !text?.trim()) return;
        try {
            const conv = await Conversation.findById(conversationId);
            if (!conv) return;

            // Verify sender is a participant
            const isRecruiter = conv.recruiter.toString() === socket.userId;
            const isUser      = conv.user.toString()      === socket.userId;
            if (!isRecruiter && !isUser) return;

            // Persist message
            const msg = await Message.create({
                conversation: conversationId,
                sender:       socket.userId,
                text:         text.trim(),
            });

            // Update conversation last-message + increment OTHER side's unread
            const unreadUpdate = isRecruiter
                ? { $inc: { unreadUser: 1 } }
                : { $inc: { unreadRecruiter: 1 } };

            await Conversation.findByIdAndUpdate(conversationId, {
                lastMessage:   text.trim(),
                lastMessageAt: msg.createdAt,
                lastMessageBy: socket.userId,
                ...unreadUpdate,
            });

            // Populate sender name for broadcast
            await msg.populate('sender', 'name profileImage role');

            // Broadcast to everyone in the conversation room (including sender)
            io.to(`conv:${conversationId}`).emit('new_message', msg);

            // Also ping the OTHER participant's personal room (for notification badge)
            const otherUserId = isRecruiter
                ? conv.user.toString()
                : conv.recruiter.toString();
            io.to(otherUserId).emit('conversation_updated', {
                conversationId,
                lastMessage:   text.trim(),
                lastMessageAt: msg.createdAt,
            });
        } catch (err) {
            socket.emit('error', { message: err.message });
        }
    });

    // ── typing indicators ──
    socket.on('typing',      ({ conversationId }) => socket.to(`conv:${conversationId}`).emit('peer_typing',      { conversationId, userId: socket.userId }));
    socket.on('stop_typing', ({ conversationId }) => socket.to(`conv:${conversationId}`).emit('peer_stop_typing', { conversationId, userId: socket.userId }));

    socket.on('disconnect', () => {
        console.log(`[Socket] disconnected: ${socket.userId}`);
    });
});

//3 port connect
const port = process.env.PORT || 3000;

//4 start the server (use httpServer instead of job_application)
httpServer.listen(port, () => {
    console.log('Server started on port', port);
});