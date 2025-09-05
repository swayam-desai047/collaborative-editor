// MongoDB initialization script
db = db.getSiblingDB('collaborative-editor');

// Create collections with validation
db.createCollection('users', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['email', 'password', 'name'],
            properties: {
                email: {
                    bsonType: 'string',
                    pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
                },
                password: {
                    bsonType: 'string',
                    minLength: 6
                },
                name: {
                    bsonType: 'string',
                    minLength: 1,
                    maxLength: 100
                }
            }
        }
    }
});

db.createCollection('documents', {
    validator: {
        $jsonSchema: {
            bsonType: 'object',
            required: ['title', 'owner'],
            properties: {
                title: {
                    bsonType: 'string',
                    minLength: 1,
                    maxLength: 200
                },
                content: {
                    bsonType: 'string'
                },
                isPublic: {
                    bsonType: 'bool'
                }
            }
        }
    }
});

// Create indexes for better performance
db.users.createIndex({ "email": 1 }, { unique: true });
db.users.createIndex({ "createdAt": -1 });

db.documents.createIndex({ "owner": 1, "updatedAt": -1 });
db.documents.createIndex({ "collaborators.user": 1 });
db.documents.createIndex({ "shareLink": 1 }, { unique: true, sparse: true });
db.documents.createIndex({ "title": "text", "content": "text" });

db.comments.createIndex({ "document": 1, "createdAt": -1 });
db.comments.createIndex({ "user": 1 });

db.versions.createIndex({ "document": 1, "version": -1 });
db.versions.createIndex({ "createdAt": -1 });

db.sessions.createIndex({ "document": 1, "isActive": 1 });
db.sessions.createIndex({ "user": 1, "isActive": 1 });
db.sessions.createIndex({ "createdAt": 1 }, { expireAfterSeconds: 86400 }); // 24 hours

db.aiinteractions.createIndex({ "user": 1, "createdAt": -1 });
db.aiinteractions.createIndex({ "action": 1, "createdAt": -1 });

// Create demo user and document
const demoUser = {
    email: 'demo@example.com',
    password: '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // 'password'
    name: 'Demo User',
    avatar: '',
    createdAt: new Date(),
    lastActive: new Date()
};

const insertedUser = db.users.insertOne(demoUser);

const demoDocument = {
    title: 'Welcome to Collaborative Editor',
    content: '<h1>Welcome to the Collaborative Editor!</h1><p>This is a powerful real-time collaborative editor with AI integration.</p><h2>Features</h2><ul><li>Real-time collaboration with multiple users</li><li>AI-powered text suggestions and improvements</li><li>Comments and discussions</li><li>Version history</li><li>Dark theme with beautiful animations</li></ul><p>Start typing to see the magic happen!</p>',
    owner: insertedUser.insertedId,
    collaborators: [],
    isPublic: true,
    shareLink: 'demo-document-123',
    tags: ['demo', 'welcome'],
    folder: 'root',
    createdAt: new Date(),
    updatedAt: new Date()
};

db.documents.insertOne(demoDocument);

print('Database initialized successfully with demo data!');
