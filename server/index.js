const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { RateLimiterMemory } = require('rate-limiter-flexible');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// Rate limiters
const authLimiter = new RateLimiterMemory({
  keyGenerator: (req) => req.ip,
  points: 5, // 5 attempts
  duration: 900, // per 15 minutes
});

const aiLimiter = new RateLimiterMemory({
  keyGenerator: (req) => req.ip,
  points: 10, // 10 requests
  duration: 60, // per minute
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/collaborative-editor', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

// User Schema
const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String, required: true },
  avatar: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Document Schema
const documentSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  collaborators: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    permission: { type: String, enum: ['viewer', 'commenter', 'editor'], default: 'viewer' }
  }],
  isPublic: { type: Boolean, default: false },
  shareLink: { type: String, unique: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

const Document = mongoose.model('Document', documentSchema);

// Comment Schema
const commentSchema = new mongoose.Schema({
  document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  position: {
    from: { type: Number, required: true },
    to: { type: Number, required: true }
  },
  resolved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

const Comment = mongoose.model('Comment', commentSchema);

// Version Schema
const versionSchema = new mongoose.Schema({
  document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
  content: { type: String, required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  version: { type: Number, required: true },
  createdAt: { type: Date, default: Date.now }
});

const Version = mongoose.model('Version', versionSchema);

// JWT middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.sendStatus(401);
  }

  jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret', (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// Auth Routes
app.post('/api/auth/register', async (req, res) => {
  try {
    await authLimiter.consume(req.ip);
    
    const { email, password, name } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const user = new User({
      email,
      password: hashedPassword,
      name
    });
    
    await user.save();
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );
    
    res.status(201).json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar
      }
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'RateLimiterError') {
      res.status(429).json({ error: 'Too many attempts, please try again later' });
    } else {
      res.status(500).json({ error: 'Server error' });
    }
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    await authLimiter.consume(req.ip);
    
    const { email, password } = req.body;
    
    // Find user
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    
    // Check password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid credentials' });
    }
    
    // Generate JWT
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );
    
    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        avatar: user.avatar
      }
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'RateLimiterError') {
      res.status(429).json({ error: 'Too many attempts, please try again later' });
    } else {
      res.status(500).json({ error: 'Server error' });
    }
  }
});

// Document Routes
app.get('/api/documents', authenticateToken, async (req, res) => {
  try {
    const documents = await Document.find({
      $or: [
        { owner: req.user.userId },
        { 'collaborators.user': req.user.userId }
      ]
    }).populate('owner', 'name email').sort({ updatedAt: -1 });
    
    res.json(documents);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/documents', authenticateToken, async (req, res) => {
  try {
    const { title } = req.body;
    
    const document = new Document({
      title,
      owner: req.user.userId,
      shareLink: require('uuid').v4()
    });
    
    await document.save();
    await document.populate('owner', 'name email');
    
    res.status(201).json(document);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/documents/:id', authenticateToken, async (req, res) => {
  try {
    const document = await Document.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('collaborators.user', 'name email');
    
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Check permissions
    const isOwner = document.owner._id.toString() === req.user.userId;
    const isCollaborator = document.collaborators.some(
      collab => collab.user._id.toString() === req.user.userId
    );
    
    if (!isOwner && !isCollaborator && !document.isPublic) {
      return res.status(403).json({ error: 'Access denied' });
    }
    
    res.json(document);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/documents/:id', authenticateToken, async (req, res) => {
  try {
    const { title, content } = req.body;
    
    const document = await Document.findById(req.params.id);
    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }
    
    // Check permissions
    const isOwner = document.owner.toString() === req.user.userId;
    const collaborator = document.collaborators.find(
      collab => collab.user.toString() === req.user.userId
    );
    
    if (!isOwner && (!collaborator || collaborator.permission === 'viewer')) {
      return res.status(403).json({ error: 'Permission denied' });
    }
    
    // Save version before updating
    if (content && content !== document.content) {
      const lastVersion = await Version.findOne({ document: document._id })
        .sort({ version: -1 });
      
      const newVersion = new Version({
        document: document._id,
        content: document.content,
        user: req.user.userId,
        version: lastVersion ? lastVersion.version + 1 : 1
      });
      
      await newVersion.save();
    }
    
    // Update document
    if (title) document.title = title;
    if (content) document.content = content;
    document.updatedAt = new Date();
    
    await document.save();
    
    res.json(document);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// AI Integration
const OpenAI = require('openai');
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.post('/api/ai/suggest', authenticateToken, async (req, res) => {
  try {
    await aiLimiter.consume(req.ip);
    
    const { text, action } = req.body;
    
    let prompt = '';
    switch (action) {
      case 'improve':
        prompt = `Improve this text while maintaining its meaning: "${text}"`;
        break;
      case 'summarize':
        prompt = `Provide a concise summary of this text: "${text}"`;
        break;
      case 'expand':
        prompt = `Expand and elaborate on this text: "${text}"`;
        break;
      case 'rephrase':
        prompt = `Rephrase this text in a different way: "${text}"`;
        break;
      default:
        prompt = `Help improve this text: "${text}"`;
    }
    
    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 500,
      temperature: 0.7,
    });
    
    res.json({
      suggestion: completion.choices[0].message.content,
      action
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'RateLimiterError') {
      res.status(429).json({ error: 'AI request limit exceeded' });
    } else {
      res.status(500).json({ error: 'AI service error' });
    }
  }
});

// WebSocket for real-time collaboration
const activeUsers = new Map(); // documentId -> Set of users
const documentRooms = new Map(); // documentId -> Set of socketIds

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  socket.on('join-document', async (data) => {
    const { documentId, user } = data;
    
    // Join the document room
    socket.join(documentId);
    
    // Track active users
    if (!activeUsers.has(documentId)) {
      activeUsers.set(documentId, new Map());
    }
    if (!documentRooms.has(documentId)) {
      documentRooms.set(documentId, new Set());
    }
    
    activeUsers.get(documentId).set(socket.id, {
      ...user,
      cursor: null,
      selection: null
    });
    documentRooms.get(documentId).add(socket.id);
    
    // Notify other users
    socket.to(documentId).emit('user-joined', {
      socketId: socket.id,
      user
    });
    
    // Send current active users to the new user
    const currentUsers = Array.from(activeUsers.get(documentId).entries())
      .filter(([id]) => id !== socket.id)
      .map(([id, userData]) => ({ socketId: id, ...userData }));
    
    socket.emit('active-users', currentUsers);
  });
  
  socket.on('document-change', (data) => {
    const { documentId, delta, user } = data;
    
    // Broadcast to all other users in the document
    socket.to(documentId).emit('document-change', {
      delta,
      user,
      socketId: socket.id
    });
  });
  
  socket.on('cursor-update', (data) => {
    const { documentId, cursor, selection } = data;
    
    // Update user's cursor position
    for (const [docId, users] of activeUsers.entries()) {
      if (docId === documentId && users.has(socket.id)) {
        const userData = users.get(socket.id);
        userData.cursor = cursor;
        userData.selection = selection;
        break;
      }
    }
    
    // Broadcast cursor update to other users
    socket.to(documentId).emit('cursor-update', {
      socketId: socket.id,
      cursor,
      selection
    });
  });
  
  socket.on('add-comment', async (data) => {
    const { documentId, comment } = data;
    
    try {
      const newComment = new Comment(comment);
      await newComment.save();
      await newComment.populate('user', 'name email');
      
      // Broadcast to all users in the document
      io.to(documentId).emit('comment-added', newComment);
    } catch (error) {
      socket.emit('error', { message: 'Failed to add comment' });
    }
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    
    // Remove user from all documents
    for (const [documentId, users] of activeUsers.entries()) {
      if (users.has(socket.id)) {
        users.delete(socket.id);
        
        // Notify other users
        socket.to(documentId).emit('user-left', {
          socketId: socket.id
        });
        
        // Clean up empty documents
        if (users.size === 0) {
          activeUsers.delete(documentId);
        }
      }
    }
    
    for (const [documentId, sockets] of documentRooms.entries()) {
      if (sockets.has(socket.id)) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          documentRooms.delete(documentId);
        }
      }
    }
  });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
