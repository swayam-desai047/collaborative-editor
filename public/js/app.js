// Main application controller
class App {
    constructor() {
        this.init();
    }
    
    init() {
        this.bindGlobalEvents();
        this.setupShareModal();
        this.setupUserMenu();
        this.setupKeyboardShortcuts();
    }
    
    bindGlobalEvents() {
        // Handle window resize for responsive design
        window.addEventListener('resize', () => {
            this.handleResize();
        });
        
        // Handle visibility change for collaboration
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                console.log('Document hidden, pausing collaboration');
            } else {
                console.log('Document visible, resuming collaboration');
            }
        });
        
        // Handle beforeunload to warn about unsaved changes
        window.addEventListener('beforeunload', (e) => {
            // In production, check if there are unsaved changes
            // For demo, we'll skip this warning
            return;
        });
    }
    
    setupShareModal() {
        const shareBtn = document.getElementById('share-btn');
        const shareModal = document.getElementById('share-modal');
        const closeShare = document.getElementById('close-share');
        const copyLink = document.getElementById('copy-link');
        const addCollaborator = document.getElementById('add-collaborator');
        
        shareBtn.addEventListener('click', () => this.openShareModal());
        closeShare.addEventListener('click', () => this.closeShareModal());
        
        copyLink.addEventListener('click', () => {
            const linkInput = document.getElementById('share-link');
            linkInput.select();
            document.execCommand('copy');
            
            // Show feedback
            const originalText = copyLink.innerHTML;
            copyLink.innerHTML = '<i class="fas fa-check"></i>';
            copyLink.classList.add('bg-green-600');
            
            setTimeout(() => {
                copyLink.innerHTML = originalText;
                copyLink.classList.remove('bg-green-600');
            }, 2000);
        });
        
        addCollaborator.addEventListener('click', () => this.addCollaborator());
        
        // Close modal when clicking outside
        shareModal.addEventListener('click', (e) => {
            if (e.target === shareModal) {
                this.closeShareModal();
            }
        });
    }
    
    setupUserMenu() {
        const userMenuBtn = document.getElementById('user-menu-btn');
        const userMenu = document.getElementById('user-menu');
        
        userMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            userMenu.classList.toggle('hidden');
        });
        
        // Close menu when clicking outside
        document.addEventListener('click', () => {
            userMenu.classList.add('hidden');
        });
    }
    
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + S: Save document
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.saveDocument();
            }
            
            // Ctrl/Cmd + /: Show keyboard shortcuts help
            if ((e.ctrlKey || e.metaKey) && e.key === '/') {
                e.preventDefault();
                this.showKeyboardShortcuts();
            }
            
            // Ctrl/Cmd + Shift + C: Toggle comments
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
                e.preventDefault();
                if (window.comments) {
                    window.comments.toggleSidebar();
                }
            }
            
            // Ctrl/Cmd + Shift + A: Toggle AI assistant
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'A') {
                e.preventDefault();
                if (window.ai) {
                    window.ai.toggleSidebar();
                }
            }
            
            // Escape: Close modals and sidebars
            if (e.key === 'Escape') {
                this.handleEscape();
            }
        });
    }
    
    handleEscape() {
        // Close share modal
        const shareModal = document.getElementById('share-modal');
        if (!shareModal.classList.contains('hidden')) {
            this.closeShareModal();
            return;
        }
        
        // Close AI sidebar
        if (window.ai && window.ai.isOpen) {
            window.ai.closeSidebar();
            return;
        }
        
        // Close comments sidebar
        if (window.comments && window.comments.isOpen) {
            window.comments.closeSidebar();
            return;
        }
    }
    
    openShareModal() {
        const shareModal = document.getElementById('share-modal');
        const shareLink = document.getElementById('share-link');
        
        // Generate share link
        const currentUrl = window.location.origin;
        const documentId = window.editor?.currentDocument?._id || 'demo-doc';
        const shareUrl = `${currentUrl}/document/${documentId}`;
        
        shareLink.value = shareUrl;
        shareModal.classList.remove('hidden');
    }
    
    closeShareModal() {
        const shareModal = document.getElementById('share-modal');
        shareModal.classList.add('hidden');
        
        // Clear form
        document.getElementById('collaborator-email').value = '';
        document.getElementById('collaborator-permission').value = 'viewer';
    }
    
    async addCollaborator() {
        const email = document.getElementById('collaborator-email').value.trim();
        const permission = document.getElementById('collaborator-permission').value;
        
        if (!email) {
            this.showNotification('Please enter an email address', 'warning');
            return;
        }
        
        if (!this.isValidEmail(email)) {
            this.showNotification('Please enter a valid email address', 'warning');
            return;
        }
        
        try {
            // In production, this would be an API call
            console.log('Adding collaborator:', { email, permission });
            
            // For demo, just show success
            this.showNotification(`Collaborator added with ${permission} permissions`, 'success');
            
            // Clear form
            document.getElementById('collaborator-email').value = '';
            
        } catch (error) {
            console.error('Failed to add collaborator:', error);
            this.showNotification('Failed to add collaborator', 'error');
        }
    }
    
    async saveDocument() {
        if (window.editor) {
            await window.editor.autoSave();
            this.showNotification('Document saved', 'success');
        }
    }
    
    showKeyboardShortcuts() {
        const shortcuts = [
            { key: 'Ctrl/Cmd + S', description: 'Save document' },
            { key: 'Ctrl/Cmd + B', description: 'Bold text' },
            { key: 'Ctrl/Cmd + I', description: 'Italic text' },
            { key: 'Ctrl/Cmd + `', description: 'Code formatting' },
            { key: 'Ctrl/Cmd + Shift + C', description: 'Toggle comments' },
            { key: 'Ctrl/Cmd + Shift + A', description: 'Toggle AI assistant' },
            { key: 'Ctrl + Alt + M', description: 'Add comment to selection' },
            { key: 'Shift + Ctrl + 1-3', description: 'Heading levels' },
            { key: 'Shift + Ctrl + 0', description: 'Paragraph' },
            { key: 'Escape', description: 'Close modals/sidebars' }
        ];
        
        let content = '<h3 class="text-lg font-semibold mb-4">Keyboard Shortcuts</h3>';
        content += '<div class="space-y-2">';
        
        shortcuts.forEach(shortcut => {
            content += `
                <div class="flex justify-between items-center">
                    <span class="text-sm">${shortcut.description}</span>
                    <kbd class="px-2 py-1 bg-gray-700 rounded text-xs font-mono">${shortcut.key}</kbd>
                </div>
            `;
        });
        
        content += '</div>';
        
        this.showModal('Keyboard Shortcuts', content);
    }
    
    showModal(title, content) {
        // Create modal dynamically
        const modal = document.createElement('div');
        modal.className = 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50';
        modal.innerHTML = `
            <div class="glass rounded-xl p-6 w-full max-w-md mx-4 animate-fade-in">
                <div class="flex justify-between items-center mb-4">
                    <h2 class="text-xl font-bold">${title}</h2>
                    <button class="text-gray-400 hover:text-white transition-colors" onclick="this.closest('.fixed').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="text-gray-300">
                    ${content}
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Remove modal when clicking outside
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }
    
    handleResize() {
        // Handle responsive design changes
        const width = window.innerWidth;
        
        if (width < 768) {
            // Mobile: Auto-close sidebars
            if (window.ai && window.ai.isOpen) {
                window.ai.closeSidebar();
            }
            if (window.comments && window.comments.isOpen) {
                window.comments.closeSidebar();
            }
        }
    }
    
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }
    
    showNotification(message, type = 'info') {
        if (window.collaboration) {
            window.collaboration.showNotification(message, type);
        }
    }
}

// Theme management
class ThemeManager {
    constructor() {
        this.currentTheme = 'dark';
        this.init();
    }
    
    init() {
        this.applyTheme();
        this.setupThemeToggle();
    }
    
    applyTheme() {
        document.documentElement.setAttribute('data-theme', this.currentTheme);
        
        // Update meta theme-color for mobile browsers
        let metaThemeColor = document.querySelector('meta[name="theme-color"]');
        if (!metaThemeColor) {
            metaThemeColor = document.createElement('meta');
            metaThemeColor.name = 'theme-color';
            document.head.appendChild(metaThemeColor);
        }
        metaThemeColor.content = this.currentTheme === 'dark' ? '#0d0d0d' : '#ffffff';
    }
    
    setupThemeToggle() {
        // Add theme toggle to user menu if needed
        // For now, we'll stick with dark theme as requested
    }
}

// Performance monitoring
class PerformanceMonitor {
    constructor() {
        this.metrics = {
            loadTime: 0,
            renderTime: 0,
            collaborationLatency: 0
        };
        
        this.init();
    }
    
    init() {
        this.measureLoadTime();
        this.setupPerformanceObserver();
    }
    
    measureLoadTime() {
        window.addEventListener('load', () => {
            const navigation = performance.getEntriesByType('navigation')[0];
            this.metrics.loadTime = navigation.loadEventEnd - navigation.loadEventStart;
            console.log('App load time:', this.metrics.loadTime, 'ms');
        });
    }
    
    setupPerformanceObserver() {
        if ('PerformanceObserver' in window) {
            const observer = new PerformanceObserver((list) => {
                list.getEntries().forEach((entry) => {
                    if (entry.entryType === 'measure') {
                        console.log('Performance measure:', entry.name, entry.duration, 'ms');
                    }
                });
            });
            
            observer.observe({ entryTypes: ['measure'] });
        }
    }
    
    markStart(name) {
        performance.mark(`${name}-start`);
    }
    
    markEnd(name) {
        performance.mark(`${name}-end`);
        performance.measure(name, `${name}-start`, `${name}-end`);
    }
}

// Initialize everything when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Initialize core app
    window.app = new App();
    
    // Initialize theme manager
    window.themeManager = new ThemeManager();
    
    // Initialize performance monitoring
    window.performanceMonitor = new PerformanceMonitor();
    
    // Hide loading screen once everything is initialized
    setTimeout(() => {
        const loadingScreen = document.getElementById('loading-screen');
        if (loadingScreen && window.auth && window.auth.user) {
            loadingScreen.classList.add('hidden');
        }
    }, 1000);
});

// Service Worker registration for offline support
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => {
                console.log('SW registered: ', registration);
            })
            .catch(registrationError => {
                console.log('SW registration failed: ', registrationError);
            });
    });
}
