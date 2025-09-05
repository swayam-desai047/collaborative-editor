// Real-time collaboration module
class Collaboration {
    constructor() {
        this.socket = null;
        this.currentDocumentId = null;
        this.activeUsers = new Map();
        this.userColors = [
            '#FF6B35', '#FFAA44', '#CC4400', '#FF8800', 
            '#FF9955', '#FFBB66', '#DD5511', '#FF7722'
        ];
        this.myColor = this.userColors[0];
        
        this.init();
    }
    
    init() {
        this.connect();
        this.bindEvents();
    }
    
    connect() {
        try {
            this.socket = io('http://localhost:5000', {
                auth: {
                    token: window.auth.token
                }
            });
            
            this.socket.on('connect', () => {
                console.log('Connected to collaboration server');
                this.updateConnectionStatus(true);
            });
            
            this.socket.on('disconnect', () => {
                console.log('Disconnected from collaboration server');
                this.updateConnectionStatus(false);
            });
            
            this.socket.on('user-joined', (data) => {
                this.handleUserJoined(data);
            });
            
            this.socket.on('user-left', (data) => {
                this.handleUserLeft(data);
            });
            
            this.socket.on('active-users', (users) => {
                this.updateActiveUsers(users);
            });
            
            this.socket.on('document-change', (data) => {
                this.handleDocumentChange(data);
            });
            
            this.socket.on('cursor-update', (data) => {
                this.handleCursorUpdate(data);
            });
            
            this.socket.on('comment-added', (comment) => {
                if (window.comments) {
                    window.comments.handleNewComment(comment);
                }
            });
            
        } catch (error) {
            console.warn('Failed to connect to collaboration server:', error);
        }
    }
    
    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
        }
    }
    
    bindEvents() {
        // Track cursor/selection changes in editor
        document.addEventListener('selectionchange', () => {
            this.handleSelectionChange();
        });
    }
    
    joinDocument(documentId) {
        if (!this.socket || !window.auth.user) return;
        
        this.currentDocumentId = documentId;
        
        // Assign a color to this user
        this.myColor = this.userColors[
            this.hashCode(window.auth.user.id) % this.userColors.length
        ];
        
        this.socket.emit('join-document', {
            documentId,
            user: {
                id: window.auth.user.id,
                name: window.auth.user.name,
                email: window.auth.user.email,
                color: this.myColor
            }
        });
    }
    
    handleUserJoined(data) {
        const { socketId, user } = data;
        
        this.activeUsers.set(socketId, user);
        this.updateActiveUsersUI();
        
        // Show notification
        this.showNotification(`${user.name} joined the document`, 'success');
    }
    
    handleUserLeft(data) {
        const { socketId } = data;
        
        const user = this.activeUsers.get(socketId);
        if (user) {
            this.activeUsers.delete(socketId);
            this.updateActiveUsersUI();
            this.removeCursor(socketId);
            
            // Show notification
            this.showNotification(`${user.name} left the document`, 'info');
        }
    }
    
    updateActiveUsers(users) {
        this.activeUsers.clear();
        users.forEach(user => {
            this.activeUsers.set(user.socketId, user);
        });
        this.updateActiveUsersUI();
    }
    
    updateActiveUsersUI() {
        const container = document.getElementById('active-users');
        container.innerHTML = '';
        
        // Add current user
        const currentUserAvatar = this.createUserAvatar(window.auth.user, this.myColor, true);
        container.appendChild(currentUserAvatar);
        
        // Add other users
        this.activeUsers.forEach((user, socketId) => {
            const avatar = this.createUserAvatar(user, user.color, false);
            container.appendChild(avatar);
        });
    }
    
    createUserAvatar(user, color, isCurrentUser = false) {
        const avatar = document.createElement('div');
        avatar.className = `w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-medium border-2 ${isCurrentUser ? 'border-white' : 'border-gray-600'} tooltip`;
        avatar.style.backgroundColor = color;
        avatar.textContent = user.name.charAt(0).toUpperCase();
        avatar.setAttribute('data-tooltip', `${user.name}${isCurrentUser ? ' (You)' : ''}`);
        
        if (!isCurrentUser) {
            avatar.classList.add('animate-pulse');
        }
        
        return avatar;
    }
    
    handleDocumentChange(data) {
        const { delta, user, socketId } = data;
        
        // Apply changes from other users
        if (window.editor && window.editor.editorView && socketId !== this.socket.id) {
            // In a real implementation, you would apply the delta changes
            // For now, we'll just show that changes are being received
            console.log('Received document change from', user.name, delta);
        }
    }
    
    handleSelectionChange() {
        if (!this.socket || !this.currentDocumentId || !window.editor || !window.editor.editorView) {
            return;
        }
        
        const selection = window.editor.editorView.state.selection;
        const { from, to } = selection;
        
        // Get cursor position in viewport coordinates
        const coords = window.editor.editorView.coordsAtPos(from);
        
        this.socket.emit('cursor-update', {
            documentId: this.currentDocumentId,
            cursor: {
                from,
                to,
                coords: coords ? { left: coords.left, top: coords.top } : null
            },
            selection: selection.empty ? null : { from, to }
        });
    }
    
    handleCursorUpdate(data) {
        const { socketId, cursor, selection } = data;
        const user = this.activeUsers.get(socketId);
        
        if (!user || !cursor) return;
        
        // Update or create cursor element
        this.updateCursor(socketId, user, cursor, selection);
    }
    
    updateCursor(socketId, user, cursor, selection) {
        const editorElement = document.getElementById('editor');
        if (!editorElement) return;
        
        // Remove existing cursor
        this.removeCursor(socketId);
        
        // Create cursor element
        if (cursor.coords) {
            const cursorElement = document.createElement('div');
            cursorElement.id = `cursor-${socketId}`;
            cursorElement.className = 'yjs-cursor animate-glow';
            cursorElement.style.borderLeftColor = user.color;
            cursorElement.style.position = 'absolute';
            cursorElement.style.left = cursor.coords.left + 'px';
            cursorElement.style.top = cursor.coords.top + 'px';
            cursorElement.style.height = '20px';
            cursorElement.style.zIndex = '1000';
            
            // Add user name label
            const nameLabel = document.createElement('div');
            nameLabel.className = 'yjs-cursor-name';
            nameLabel.style.backgroundColor = user.color;
            nameLabel.textContent = user.name;
            cursorElement.appendChild(nameLabel);
            
            editorElement.appendChild(cursorElement);
            
            // Auto-remove cursor after 5 seconds of inactivity
            setTimeout(() => {
                this.removeCursor(socketId);
            }, 5000);
        }
        
        // Handle selection highlight
        if (selection && window.editor && window.editor.editorView) {
            this.updateSelectionHighlight(socketId, user, selection);
        }
    }
    
    updateSelectionHighlight(socketId, user, selection) {
        // Remove existing selection
        this.removeSelectionHighlight(socketId);
        
        try {
            const { from, to } = selection;
            const startCoords = window.editor.editorView.coordsAtPos(from);
            const endCoords = window.editor.editorView.coordsAtPos(to);
            
            if (startCoords && endCoords) {
                const highlight = document.createElement('div');
                highlight.id = `selection-${socketId}`;
                highlight.className = 'yjs-cursor-selection';
                highlight.style.backgroundColor = user.color;
                highlight.style.position = 'absolute';
                highlight.style.left = Math.min(startCoords.left, endCoords.left) + 'px';
                highlight.style.top = Math.min(startCoords.top, endCoords.top) + 'px';
                highlight.style.width = Math.abs(endCoords.left - startCoords.left) + 'px';
                highlight.style.height = Math.abs(endCoords.bottom - startCoords.top) + 'px';
                highlight.style.zIndex = '999';
                
                document.getElementById('editor').appendChild(highlight);
                
                // Auto-remove highlight after 3 seconds
                setTimeout(() => {
                    this.removeSelectionHighlight(socketId);
                }, 3000);
            }
        } catch (error) {
            console.warn('Failed to create selection highlight:', error);
        }
    }
    
    removeCursor(socketId) {
        const cursor = document.getElementById(`cursor-${socketId}`);
        if (cursor) {
            cursor.remove();
        }
        this.removeSelectionHighlight(socketId);
    }
    
    removeSelectionHighlight(socketId) {
        const selection = document.getElementById(`selection-${socketId}`);
        if (selection) {
            selection.remove();
        }
    }
    
    updateConnectionStatus(connected) {
        // You could add a connection status indicator in the UI
        const statusClass = connected ? 'text-green-400' : 'text-red-400';
        console.log('Connection status:', connected ? 'Connected' : 'Disconnected');
    }
    
    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `fixed top-4 right-4 p-4 rounded-lg shadow-lg z-50 animate-fade-in ${
            type === 'success' ? 'bg-green-800 border border-green-600' :
            type === 'error' ? 'bg-red-800 border border-red-600' :
            'bg-orange-800 border border-orange-600'
        }`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Auto-remove after 3 seconds
        setTimeout(() => {
            notification.classList.add('animate-slide-out-right');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }
    
    // Helper function to generate consistent colors for users
    hashCode(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash);
    }
    
    // Send document changes to other users
    broadcastChange(delta) {
        if (this.socket && this.currentDocumentId) {
            this.socket.emit('document-change', {
                documentId: this.currentDocumentId,
                delta,
                user: window.auth.user
            });
        }
    }
    
    // Send comment to other users
    broadcastComment(comment) {
        if (this.socket && this.currentDocumentId) {
            this.socket.emit('add-comment', {
                documentId: this.currentDocumentId,
                comment
            });
        }
    }
}

// Initialize collaboration when auth is ready
document.addEventListener('DOMContentLoaded', () => {
    const checkAuth = () => {
        if (window.auth && window.auth.user) {
            window.collaboration = new Collaboration();
        } else {
            setTimeout(checkAuth, 100);
        }
    };
    checkAuth();
});
