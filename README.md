# 🌌 Collaborative Editor - Real-Time Google Docs Clone

A modern, real-time collaborative editor with AI integration, built with a dark theme and beautiful animations. This application supports multi-user editing, live cursors, comments, AI-powered suggestions, and more.

![Demo](https://via.placeholder.com/800x400/0a0a0f/3b82f6?text=Collaborative+Editor+Demo)

## ✨ Features

### 🚀 Core Functionality
- **Real-time collaboration** with multiple users
- **Live cursors** with user names and colored highlights
- **Conflict-free editing** using Yjs CRDT
- **Auto-save** and version history
- **Comments and discussions** on selected text
- **Document sharing** with permission controls

### 🤖 AI Integration
- **Text improvement** suggestions
- **Summarization** and expansion
- **Rephrasing** capabilities
- **Document Q&A** with context awareness
- **Typewriter animations** for AI responses

### 🎨 UI/UX Design
- **Dark theme** with glassmorphism effects
- **Smooth animations** and transitions
- **Responsive design** (mobile, tablet, desktop)
- **Keyboard shortcuts** for power users
- **Accessibility features** (ARIA labels, high contrast)

### 🔧 Technical Features
- **WebSocket real-time sync** via Socket.IO
- **Offline support** with service workers
- **Performance monitoring** and optimization
- **Rate limiting** and security measures
- **Docker containerization** for easy deployment

## 🛠️ Tech Stack

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), Tailwind CSS
- **Editor**: ProseMirror with Yjs for collaborative editing
- **Backend**: Node.js, Express.js, MongoDB
- **Real-time**: Socket.IO, Yjs WebSocket provider
- **AI**: OpenAI GPT-3.5/4 (configurable)
- **Infrastructure**: Docker, Nginx, Redis (optional)
- **Authentication**: JWT with bcrypt
- **Database**: MongoDB with Mongoose ODM

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Docker and Docker Compose (recommended)
- MongoDB (if not using Docker)

### Option 1: Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd collaborative-editor
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Start with Docker Compose**
   ```bash
   docker-compose up -d
   ```

4. **Access the application**
   - Open http://localhost in your browser
   - Demo credentials: `demo@example.com` / `password`

### Option 2: Local Development

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start MongoDB**
   ```bash
   # Using Docker
   docker run -d -p 27017:27017 --name mongodb mongo:7.0
   
   # Or use local MongoDB installation
   mongod
   ```

3. **Set up environment**
   ```bash
   cp .env.example .env
   # Configure your .env file
   ```

4. **Start the application**
   ```bash
   # Development mode with hot reload
   npm run dev
   
   # Production mode
   npm start
   ```

5. **Access the application**
   - Frontend: http://localhost:3000
   - API: http://localhost:5000
   - Yjs WebSocket: ws://localhost:1234

## 📁 Project Structure

```
collaborative-editor/
├── public/                 # Frontend static files
│   ├── index.html         # Main HTML file
│   ├── js/
│   │   ├── auth.js        # Authentication module
│   │   ├── editor.js      # ProseMirror editor with Yjs
│   │   ├── collaboration.js # Real-time collaboration
│   │   ├── ai.js          # AI integration
│   │   ├── comments.js    # Comments system
│   │   └── app.js         # Main application controller
│   └── sw.js              # Service worker for offline support
├── server/                # Backend Node.js application
│   ├── index.js           # Main server file
│   ├── database.js        # MongoDB models and connection
│   └── yjs-server.js      # Yjs WebSocket server
├── docker-compose.yml     # Docker services configuration
├── Dockerfile             # Main app container
├── Dockerfile.yjs         # Yjs server container
├── nginx.conf             # Nginx reverse proxy config
├── mongo-init.js          # MongoDB initialization
└── package.json           # Dependencies and scripts
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file with the following variables:

```bash
# Server Configuration
PORT=5000
CLIENT_URL=http://localhost:3000

# Database
MONGODB_URI=mongodb://localhost:27017/collaborative-editor

# JWT Secret (change in production!)
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

# OpenAI API Key (optional, for AI features)
OPENAI_API_KEY=your-openai-api-key-here

# Environment
NODE_ENV=development
```

### AI Integration Setup

1. **Get OpenAI API Key**
   - Visit https://platform.openai.com/api-keys
   - Create a new API key
   - Add it to your `.env` file

2. **Configure AI Models**
   - Edit `server/index.js` to change AI models
   - Supported: GPT-3.5-turbo, GPT-4, Claude, etc.

## 🎯 Usage Guide

### Basic Editing
- Start typing in the editor
- Use keyboard shortcuts (Ctrl+B for bold, Ctrl+I for italic)
- See real-time changes from other users

### Collaboration
- Share documents using the share button
- See live cursors of other users
- Add comments by selecting text and using Ctrl+Alt+M

### AI Features
1. **Text Suggestions**
   - Select text in the editor
   - Open AI sidebar (Ctrl+Shift+A)
   - Choose an action: Improve, Summarize, Expand, or Rephrase

2. **Document Q&A**
   - Ask questions about the document in the AI chat
   - Get contextual answers based on document content

### Keyboard Shortcuts
- `Ctrl/Cmd + S` - Save document
- `Ctrl/Cmd + B` - Bold text
- `Ctrl/Cmd + I` - Italic text
- `Ctrl/Cmd + Shift + C` - Toggle comments
- `Ctrl/Cmd + Shift + A` - Toggle AI assistant
- `Ctrl + Alt + M` - Add comment to selection
- `Escape` - Close modals/sidebars

## 🚢 Deployment

### Production Deployment with Docker

1. **Prepare production environment**
   ```bash
   # Create production .env
   cp .env.example .env.production
   
   # Update with production values
   NODE_ENV=production
   MONGODB_URI=mongodb://your-production-db
   JWT_SECRET=your-production-secret
   ```

2. **Deploy with Docker Compose**
   ```bash
   docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ```

### Cloud Deployment Options

#### Vercel (Frontend) + Fly.io (Backend)

1. **Deploy Frontend to Vercel**
   ```bash
   # Install Vercel CLI
   npm i -g vercel
   
   # Deploy
   vercel --prod
   ```

2. **Deploy Backend to Fly.io**
   ```bash
   # Install Fly CLI
   curl -L https://fly.io/install.sh | sh
   
   # Deploy
   fly launch
   fly deploy
   ```

#### AWS/GCP/Azure

- Use Docker containers with your preferred cloud provider
- Set up MongoDB Atlas for managed database
- Configure environment variables in your cloud console

## 🔒 Security Features

- **JWT Authentication** with secure token handling
- **Rate limiting** for API endpoints and AI requests
- **Input sanitization** to prevent XSS attacks
- **CORS protection** with configurable origins
- **Helmet.js** for security headers
- **Environment-based secrets** management

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage

# Run e2e tests
npm run test:e2e
```

## 📊 Monitoring and Analytics

The application includes built-in monitoring for:
- **Performance metrics** (load time, render time)
- **Collaboration analytics** (active users, document changes)
- **AI usage statistics** (requests, response times, user feedback)
- **Error tracking** and logging

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user

### Document Endpoints
- `GET /api/documents` - Get user's documents
- `POST /api/documents` - Create new document
- `GET /api/documents/:id` - Get specific document
- `PUT /api/documents/:id` - Update document

### AI Endpoints
- `POST /api/ai/suggest` - Get AI suggestions

## 🐛 Troubleshooting

### Common Issues

1. **WebSocket connection fails**
   - Check if Yjs server is running on port 1234
   - Verify firewall settings
   - Ensure WebSocket URLs are correct

2. **AI features not working**
   - Verify OpenAI API key is set correctly
   - Check API quota and rate limits
   - Review server logs for errors

3. **Database connection issues**
   - Ensure MongoDB is running
   - Check connection string in .env
   - Verify network connectivity

### Debug Mode

Enable debug logging:
```bash
NODE_ENV=development DEBUG=* npm run dev
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **ProseMirror** for the powerful editor framework
- **Yjs** for conflict-free collaborative editing
- **Socket.IO** for real-time communication
- **OpenAI** for AI capabilities
- **Tailwind CSS** for beautiful styling

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Check the documentation
- Review troubleshooting guide

---

**Made with ❤️ for collaborative editing**
