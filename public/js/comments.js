// Comments system module
class Comments {
    constructor() {
        this.sidebar = null;
        this.isOpen = false;
        this.comments = [];
        this.currentSelection = null;
        
        this.init();
                        <button class="text-xs text-orange-400 hover:text-orange-300 transition-colors" onclick="window.comments.jumpToComment('${comment.id}')">   }
    
    init() {
        this.sidebar = document.getElementById('comments-sidebar');
        this.bindEvents();
        this.loadComments();
    }
    
    bindEvents() {
        const commentsToggle = document.getElementById('comments-toggle');
        const closeComments = document.getElementById('close-comments');
        const saveComment = document.getElementById('save-comment');
        const cancelComment = document.getElementById('cancel-comment');
        
        commentsToggle.addEventListener('click', () => this.toggleSidebar());
        closeComments.addEventListener('click', () => this.closeSidebar());
        saveComment.addEventListener('click', () => this.saveComment());
        cancelComment.addEventListener('click', () => this.cancelComment());
        
        // Listen for text selection in editor
        document.addEventListener('selectionchange', () => {
            this.handleSelectionChange();
        });
        
        // Listen for keyboard shortcut to add comment (Ctrl+Alt+M)
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.altKey && e.key === 'm') {
                e.preventDefault();
                this.startComment();
            }
        });
    }
    
    toggleSidebar() {
        if (this.isOpen) {
            this.closeSidebar();
        } else {
            this.openSidebar();
        }
    }
    
    openSidebar() {
        // Close AI sidebar if open
        if (window.ai && window.ai.isOpen) {
            window.ai.closeSidebar();
        }
        
        this.sidebar.classList.remove('hidden');
        this.sidebar.classList.add('animate-slide-in-right');
        this.isOpen = true;
    }
    
    closeSidebar() {
        this.sidebar.classList.add('animate-slide-out-right');
        setTimeout(() => {
            this.sidebar.classList.add('hidden');
            this.sidebar.classList.remove('animate-slide-out-right');
        }, 300);
        this.isOpen = false;
    }
    
    handleSelectionChange() {
        if (!window.editor || !window.editor.editorView) return;
        
        const selection = window.editor.editorView.state.selection;
        
        if (!selection.empty) {
            const { from, to } = selection;
            const text = window.editor.editorView.state.doc.textBetween(from, to);
            
            this.currentSelection = {
                from,
                to,
                text: text.trim()
            };
            
            // Show comment option in UI if comments sidebar is open
            if (this.isOpen && text.trim().length > 0) {
                this.showCommentOption();
            }
        } else {
            this.currentSelection = null;
            this.hideCommentForm();
        }
    }
    
    showCommentOption() {
        if (!this.currentSelection) return;
        
        // Show add comment form
        const form = document.getElementById('add-comment-form');
        form.classList.remove('hidden');
        
        // Focus the comment textarea
        document.getElementById('comment-text').focus();
    }
    
    hideCommentForm() {
        const form = document.getElementById('add-comment-form');
        form.classList.add('hidden');
        document.getElementById('comment-text').value = '';
    }
    
    startComment() {
        if (!this.currentSelection) {
            this.showNotification('Please select text to comment on', 'warning');
            return;
        }
        
        if (!this.isOpen) {
            this.openSidebar();
        }
        
        this.showCommentOption();
    }
    
    async saveComment() {
        const commentText = document.getElementById('comment-text').value.trim();
        
        if (!commentText || !this.currentSelection) {
            this.showNotification('Please enter a comment', 'warning');
            return;
        }
        
        const comment = {
            document: window.editor.currentDocument._id,
            user: window.auth.user.id,
            content: commentText,
            position: {
                from: this.currentSelection.from,
                to: this.currentSelection.to
            },
            selectedText: this.currentSelection.text,
            createdAt: new Date().toISOString()
        };
        
        try {
            // For demo purposes, add comment locally
            // In production, this would be an API call
            comment.id = 'comment-' + Date.now();
            comment.user = window.auth.user; // Full user object for display
            
            this.addComment(comment);
            this.hideCommentForm();
            
            // Broadcast to other users via collaboration
            if (window.collaboration) {
                window.collaboration.broadcastComment(comment);
            }
            
            this.showNotification('Comment added', 'success');
            
        } catch (error) {
            console.error('Failed to save comment:', error);
            this.showNotification('Failed to save comment', 'error');
        }
    }
    
    cancelComment() {
        this.hideCommentForm();
    }
    
    addComment(comment) {
        this.comments.push(comment);
        this.renderComments();
        this.addCommentMarker(comment);
    }
    
    renderComments() {
        const container = document.getElementById('comments-list');
        
        if (this.comments.length === 0) {
            container.innerHTML = `
                <div class="text-sm text-gray-400 text-center py-8">
                    Select text and add comments to start collaborating.
                </div>
            `;
            return;
        }
        
        container.innerHTML = '';
        
        // Sort comments by creation date (newest first)
        const sortedComments = [...this.comments].sort((a, b) => 
            new Date(b.createdAt) - new Date(a.createdAt)
        );
        
        sortedComments.forEach(comment => {
            const commentElement = this.createCommentElement(comment);
            container.appendChild(commentElement);
        });
    }
    
    createCommentElement(comment) {
        const div = document.createElement('div');
        div.className = 'bg-gray-800 rounded-lg p-4 border border-gray-700 animate-fade-in comment-item';
        div.dataset.commentId = comment.id;
        
        const timeAgo = this.formatTimeAgo(new Date(comment.createdAt));
        
        div.innerHTML = `
            <div class="flex items-start space-x-3">
                <div class="w-8 h-8 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
                    ${comment.user.name.charAt(0).toUpperCase()}
                </div>
                <div class="flex-1 min-w-0">
                    <div class="flex items-center justify-between mb-2">
                        <span class="font-medium text-sm">${comment.user.name}</span>
                        <span class="text-xs text-gray-400">${timeAgo}</span>
                    </div>
                    <div class="text-xs text-gray-400 mb-2 italic">
                        "${comment.selectedText.substring(0, 50)}${comment.selectedText.length > 50 ? '...' : ''}"
                    </div>
                    <div class="text-sm text-gray-200 whitespace-pre-wrap">
                        ${this.escapeHtml(comment.content)}
                    </div>
                    <div class="flex items-center space-x-2 mt-3">
                        <button class="text-xs text-orange-400 hover:text-orange-300 transition-colors" onclick="window.comments.jumpToComment('${comment.id}')">
                            <i class="fas fa-eye mr-1"></i>
                            View in document
                        </button>
                        ${comment.user.id === window.auth.user.id ? `
                            <button class="text-xs text-red-400 hover:text-red-300 transition-colors" onclick="window.comments.deleteComment('${comment.id}')">
                                <i class="fas fa-trash mr-1"></i>
                                Delete
                            </button>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        
        return div;
    }
    
    addCommentMarker(comment) {
        if (!window.editor || !window.editor.editorView) return;
        
        try {
            // Create a visual marker in the editor for the comment
            const marker = document.createElement('span');
            marker.className = 'comment-marker bg-yellow-400 bg-opacity-20 border-l-2 border-yellow-400 cursor-pointer';
            marker.dataset.commentId = comment.id;
            marker.title = `Comment by ${comment.user.name}: ${comment.content.substring(0, 100)}...`;
            
            // In a real implementation, you would use ProseMirror decorations
            // For now, we'll just log that a marker should be added
            console.log('Comment marker should be added at position', comment.position);
            
        } catch (error) {
            console.warn('Failed to add comment marker:', error);
        }
    }
    
    jumpToComment(commentId) {
        const comment = this.comments.find(c => c.id === commentId);
        if (!comment || !window.editor || !window.editor.editorView) return;
        
        try {
            // Scroll to the comment position in the editor
            const { from, to } = comment.position;
            
            // Set selection to the commented text
            const tr = window.editor.editorView.state.tr.setSelection(
                window.editor.editorView.state.selection.constructor.create(
                    window.editor.editorView.state.doc, from, to
                )
            );
            
            window.editor.editorView.dispatch(tr);
            window.editor.editorView.focus();
            
            // Highlight the comment temporarily
            this.highlightComment(commentId);
            
        } catch (error) {
            console.warn('Failed to jump to comment:', error);
        }
    }
    
    highlightComment(commentId) {
        const element = document.querySelector(`[data-comment-id="${commentId}"]`);
        if (element) {
            element.classList.add('bg-yellow-600', 'bg-opacity-30');
            setTimeout(() => {
                element.classList.remove('bg-yellow-600', 'bg-opacity-30');
            }, 2000);
        }
    }
    
    deleteComment(commentId) {
        if (!confirm('Are you sure you want to delete this comment?')) return;
        
        try {
            // Remove from local array
            this.comments = this.comments.filter(c => c.id !== commentId);
            
            // Re-render comments
            this.renderComments();
            
            // Remove marker from editor
            this.removeCommentMarker(commentId);
            
            this.showNotification('Comment deleted', 'success');
            
        } catch (error) {
            console.error('Failed to delete comment:', error);
            this.showNotification('Failed to delete comment', 'error');
        }
    }
    
    removeCommentMarker(commentId) {
        const marker = document.querySelector(`[data-comment-id="${commentId}"]`);
        if (marker) {
            marker.remove();
        }
    }
    
    handleNewComment(comment) {
        // Handle comment received from collaboration
        this.addComment(comment);
        
        if (comment.user.id !== window.auth.user.id) {
            this.showNotification(`New comment from ${comment.user.name}`, 'info');
        }
    }
    
    async loadComments() {
        // In production, this would load comments from the API
        // For demo, we'll start with empty comments
        this.comments = [];
        this.renderComments();
    }
    
    formatTimeAgo(date) {
        const now = new Date();
        const diff = now - date;
        const seconds = Math.floor(diff / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        const days = Math.floor(hours / 24);
        
        if (days > 0) return `${days}d ago`;
        if (hours > 0) return `${hours}h ago`;
        if (minutes > 0) return `${minutes}m ago`;
        return 'Just now';
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    showNotification(message, type = 'info') {
        // Reuse collaboration notification system
        if (window.collaboration) {
            window.collaboration.showNotification(message, type);
        }
    }
}

// Initialize comments when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.comments = new Comments();
});
