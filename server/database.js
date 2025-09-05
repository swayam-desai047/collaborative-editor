// Database configuration and initialization
const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/collaborative-editor', {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });

        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error('Database connection error:', error);
        process.exit(1);
    }
};

// User Model
const userSchema = new mongoose.Schema({
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    name: { type: String, required: true },
    avatar: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
    lastActive: { type: Date, default: Date.now }
});

userSchema.index({ email: 1 });

// Document Model
const documentSchema = new mongoose.Schema({
    title: { type: String, required: true },
    content: { type: String, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    collaborators: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        permission: { type: String, enum: ['viewer', 'commenter', 'editor'], default: 'viewer' },
        addedAt: { type: Date, default: Date.now }
    }],
    isPublic: { type: Boolean, default: false },
    shareLink: { type: String, unique: true },
    tags: [String],
    folder: { type: String, default: 'root' },
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now }
});

documentSchema.index({ owner: 1, updatedAt: -1 });
documentSchema.index({ 'collaborators.user': 1 });
documentSchema.index({ shareLink: 1 });

// Comment Model
const commentSchema = new mongoose.Schema({
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    position: {
        from: { type: Number, required: true },
        to: { type: Number, required: true }
    },
    selectedText: { type: String, required: true },
    resolved: { type: Boolean, default: false },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    resolvedAt: { type: Date },
    replies: [{
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        content: String,
        createdAt: { type: Date, default: Date.now }
    }],
    createdAt: { type: Date, default: Date.now }
});

commentSchema.index({ document: 1, createdAt: -1 });

// Version Model for document history
const versionSchema = new mongoose.Schema({
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    content: { type: String, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, required: true },
    changes: { type: String }, // Diff/delta of changes
    description: { type: String, default: 'Auto-save' },
    createdAt: { type: Date, default: Date.now }
});

versionSchema.index({ document: 1, version: -1 });

// Session Model for collaboration tracking
const sessionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document', required: true },
    socketId: { type: String, required: true },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date },
    isActive: { type: Boolean, default: true }
});

sessionSchema.index({ document: 1, isActive: 1 });
sessionSchema.index({ user: 1, isActive: 1 });

// AI Interaction Model for analytics
const aiInteractionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    document: { type: mongoose.Schema.Types.ObjectId, ref: 'Document' },
    action: { type: String, required: true }, // improve, summarize, expand, rephrase, answer
    input: { type: String, required: true },
    output: { type: String, required: true },
    responseTime: { type: Number }, // in milliseconds
    rating: { type: Number, min: 1, max: 5 }, // User feedback
    createdAt: { type: Date, default: Date.now }
});

aiInteractionSchema.index({ user: 1, createdAt: -1 });
aiInteractionSchema.index({ action: 1, createdAt: -1 });

// Export models
const User = mongoose.model('User', userSchema);
const Document = mongoose.model('Document', documentSchema);
const Comment = mongoose.model('Comment', commentSchema);
const Version = mongoose.model('Version', versionSchema);
const Session = mongoose.model('Session', sessionSchema);
const AIInteraction = mongoose.model('AIInteraction', aiInteractionSchema);

module.exports = {
    connectDB,
    User,
    Document,
    Comment,
    Version,
    Session,
    AIInteraction
};
