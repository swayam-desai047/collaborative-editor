// AI Integration module
class AI {
    constructor() {
        this.sidebar = null;
        this.isOpen = false;
        this.currentSelection = null;
        this.isProcessing = false;
        
        this.init();
    }
    
    init() {
        this.sidebar = document.getElementById('ai-sidebar');
        this.bindEvents();
    }
    
    bindEvents() {
        const aiToggle = document.getElementById('ai-toggle');
        const closeAI = document.getElementById('close-ai');
        const aiSend = document.getElementById('ai-send');
        const aiInput = document.getElementById('ai-input');
        
        aiToggle.addEventListener('click', () => this.toggleSidebar());
        closeAI.addEventListener('click', () => this.closeSidebar());
        aiSend.addEventListener('click', () => this.sendMessage());
        
        aiInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        // Bind AI action buttons
        document.querySelectorAll('.ai-action-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const action = e.target.closest('.ai-action-btn').dataset.action;
                this.handleAction(action);
            });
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
        // Close comments sidebar if open
        if (window.comments && window.comments.isOpen) {
            window.comments.closeSidebar();
        }
        
        this.sidebar.classList.remove('hidden');
        this.sidebar.classList.add('animate-slide-in-right');
        this.isOpen = true;
        
        // Focus input
        document.getElementById('ai-input').focus();
    }
    
    closeSidebar() {
        this.sidebar.classList.add('animate-slide-out-right');
        setTimeout(() => {
            this.sidebar.classList.add('hidden');
            this.sidebar.classList.remove('animate-slide-out-right');
        }, 300);
        this.isOpen = false;
    }
    
    showSelectionActions(text) {
        if (!this.isOpen) return;
        
        this.currentSelection = text;
        
        // Update action buttons state
        document.querySelectorAll('.ai-action-btn').forEach(btn => {
            btn.disabled = false;
            btn.classList.remove('opacity-50');
        });
        
        // Show selection preview
        this.addMessage(`Selected: "${text.substring(0, 100)}${text.length > 100 ? '...' : ''}"`, 'system');
    }
    
    async handleAction(action) {
        if (!this.currentSelection || this.isProcessing) return;
        
        this.isProcessing = true;
        
        // Show processing state
        const actionBtn = document.querySelector(`[data-action="${action}"]`);
        const originalContent = actionBtn.innerHTML;
        actionBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1"></i> Processing...';
        actionBtn.disabled = true;
        
        try {
            const response = await window.auth.apiCall('/api/ai/suggest', {
                method: 'POST',
                body: JSON.stringify({
                    text: this.currentSelection,
                    action: action
                }),
            });
            
            if (response && response.ok) {
                const data = await response.json();
                
                // Add user message
                this.addMessage(`${this.getActionLabel(action)}: "${this.currentSelection}"`, 'user');
                
                // Add AI response with typewriter effect
                this.addAIMessage(data.suggestion, action);
                
            } else {
                const error = response ? await response.json() : { error: 'Network error' };
                this.addMessage(`Error: ${error.error}`, 'error');
            }
        } catch (error) {
            console.error('AI request failed:', error);
            this.addMessage('Sorry, the AI service is currently unavailable.', 'error');
        } finally {
            // Reset button state
            actionBtn.innerHTML = originalContent;
            actionBtn.disabled = false;
            this.isProcessing = false;
        }
    }
    
    async sendMessage() {
        const input = document.getElementById('ai-input');
        const message = input.value.trim();
        
        if (!message || this.isProcessing) return;
        
        input.value = '';
        this.isProcessing = true;
        
        // Add user message
        this.addMessage(message, 'user');
        
        // Show typing indicator
        const typingId = this.addTypingIndicator();
        
        try {
            // Get document content for context
            const documentContent = window.editor ? window.editor.getEditorHTML() : '';
            
            const response = await window.auth.apiCall('/api/ai/suggest', {
                method: 'POST',
                body: JSON.stringify({
                    text: `Document context: ${documentContent}\n\nUser question: ${message}`,
                    action: 'answer'
                }),
            });
            
            // Remove typing indicator
            this.removeTypingIndicator(typingId);
            
            if (response && response.ok) {
                const data = await response.json();
                this.addAIMessage(data.suggestion, 'answer');
            } else {
                const error = response ? await response.json() : { error: 'Network error' };
                this.addMessage(`Error: ${error.error}`, 'error');
            }
        } catch (error) {
            this.removeTypingIndicator(typingId);
            console.error('AI request failed:', error);
            this.addMessage('Sorry, the AI service is currently unavailable.', 'error');
        } finally {
            this.isProcessing = false;
        }
    }
    
    addMessage(content, type = 'user') {
        const messagesContainer = document.getElementById('ai-messages');
        
        // Remove placeholder if exists
        const placeholder = messagesContainer.querySelector('.text-center');
        if (placeholder) {
            placeholder.remove();
        }
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `p-3 rounded-lg animate-fade-in ${
            type === 'user' ? 'bg-orange-800 ml-4' :
            type === 'system' ? 'bg-gray-700 text-sm italic' :
            type === 'error' ? 'bg-red-800 border border-red-600' :
            'bg-gray-800 mr-4'
        }`;
        
        messageDiv.textContent = content;
        messagesContainer.appendChild(messageDiv);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    addAIMessage(content, action) {
        const messagesContainer = document.getElementById('ai-messages');
        
        const messageDiv = document.createElement('div');
        messageDiv.className = 'bg-gray-800 mr-4 p-3 rounded-lg animate-fade-in';
        
        // Create message content with action buttons
        const contentDiv = document.createElement('div');
        contentDiv.className = 'mb-3';
        messageDiv.appendChild(contentDiv);
        
        // Typewriter effect
        this.typewriterEffect(contentDiv, content);
        
        // Add action buttons if this is a suggestion
        if (action !== 'answer') {
            const actionsDiv = document.createElement('div');
            actionsDiv.className = 'flex space-x-2 mt-3';
            
            const applyBtn = document.createElement('button');
            applyBtn.className = 'px-3 py-1 bg-orange-600 hover:bg-orange-500 rounded text-sm transition-colors';
            applyBtn.innerHTML = '<i class="fas fa-check mr-1"></i> Apply';
            applyBtn.onclick = () => this.applySuggestion(content);
            
            const copyBtn = document.createElement('button');
            copyBtn.className = 'px-3 py-1 bg-gray-600 hover:bg-gray-500 rounded text-sm transition-colors';
            copyBtn.innerHTML = '<i class="fas fa-copy mr-1"></i> Copy';
            copyBtn.onclick = () => this.copySuggestion(content);
            
            actionsDiv.appendChild(applyBtn);
            actionsDiv.appendChild(copyBtn);
            messageDiv.appendChild(actionsDiv);
        }
        
        messagesContainer.appendChild(messageDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
    
    typewriterEffect(element, text, speed = 30) {
        element.textContent = '';
        let i = 0;
        
        const type = () => {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                i++;
                setTimeout(type, speed);
            }
        };
        
        type();
    }
    
    addTypingIndicator() {
        const messagesContainer = document.getElementById('ai-messages');
        
        const typingDiv = document.createElement('div');
        typingDiv.className = 'bg-gray-800 mr-4 p-3 rounded-lg animate-fade-in';
        typingDiv.innerHTML = `
            <div class="flex items-center space-x-2">
                <div class="flex space-x-1">
                    <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.1s"></div>
                    <div class="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style="animation-delay: 0.2s"></div>
                </div>
                <span class="text-sm text-gray-400">AI is thinking...</span>
            </div>
        `;
        
        const id = 'typing-' + Date.now();
        typingDiv.id = id;
        
        messagesContainer.appendChild(typingDiv);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        return id;
    }
    
    removeTypingIndicator(id) {
        const typingDiv = document.getElementById(id);
        if (typingDiv) {
            typingDiv.remove();
        }
    }
    
    applySuggestion(suggestion) {
        if (window.editor && this.currentSelection) {
            window.editor.replaceSelection(suggestion);
            this.addMessage('Suggestion applied to document', 'system');
        }
    }
    
    copySuggestion(suggestion) {
        navigator.clipboard.writeText(suggestion).then(() => {
            this.addMessage('Suggestion copied to clipboard', 'system');
        }).catch(() => {
            this.addMessage('Failed to copy to clipboard', 'error');
        });
    }
    
    getActionLabel(action) {
        const labels = {
            improve: 'Improve',
            summarize: 'Summarize',
            expand: 'Expand',
            rephrase: 'Rephrase'
        };
        return labels[action] || action;
    }
}

// Initialize AI when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.ai = new AI();
});
