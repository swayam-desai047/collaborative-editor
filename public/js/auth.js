// Authentication module
class Auth {
    constructor() {
        this.token = localStorage.getItem('authToken');
        this.user = JSON.parse(localStorage.getItem('user') || 'null');
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.checkAuth();
    }
    
    bindEvents() {
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        const toggleAuth = document.getElementById('toggle-auth');
        const logoutBtn = document.getElementById('logout-btn');
        
        loginForm.addEventListener('submit', (e) => this.handleLogin(e));
        registerForm.addEventListener('submit', (e) => this.handleRegister(e));
        toggleAuth.addEventListener('click', () => this.toggleAuthMode());
        logoutBtn.addEventListener('click', () => this.logout());
    }
    
    async handleLogin(e) {
        e.preventDefault();
        
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password }),
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.setAuth(data.token, data.user);
                this.hideAuthModal();
                this.showApp();
            } else {
                this.showError(data.error);
            }
        } catch (error) {
            this.showError('Network error. Please try again.');
        }
    }
    
    async handleRegister(e) {
        e.preventDefault();
        
        const name = document.getElementById('register-name').value;
        const email = document.getElementById('register-email').value;
        const password = document.getElementById('register-password').value;
        
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, password }),
            });
            
            const data = await response.json();
            
            if (response.ok) {
                this.setAuth(data.token, data.user);
                this.hideAuthModal();
                this.showApp();
            } else {
                this.showError(data.error);
            }
        } catch (error) {
            this.showError('Network error. Please try again.');
        }
    }
    
    toggleAuthMode() {
        const loginForm = document.getElementById('login-form');
        const registerForm = document.getElementById('register-form');
        const toggleAuth = document.getElementById('toggle-auth');
        const authTitle = document.getElementById('auth-title');
        
        if (loginForm.classList.contains('hidden')) {
            // Switch to login
            loginForm.classList.remove('hidden');
            registerForm.classList.add('hidden');
            toggleAuth.textContent = "Don't have an account? Sign up";
            authTitle.textContent = 'Welcome Back';
        } else {
            // Switch to register
            loginForm.classList.add('hidden');
            registerForm.classList.remove('hidden');
            toggleAuth.textContent = 'Already have an account? Sign in';
            authTitle.textContent = 'Create Account';
        }
        
        this.clearError();
    }
    
    setAuth(token, user) {
        this.token = token;
        this.user = user;
        localStorage.setItem('authToken', token);
        localStorage.setItem('user', JSON.stringify(user));
        
        // Update UI
        this.updateUserUI();
    }
    
    updateUserUI() {
        if (this.user) {
            const userAvatar = document.getElementById('user-avatar');
            const userName = document.getElementById('user-name');
            
            userAvatar.textContent = this.user.name.charAt(0).toUpperCase();
            userName.textContent = this.user.name;
        }
    }
    
    checkAuth() {
        if (this.token && this.user) {
            this.hideAuthModal();
            this.showApp();
            this.updateUserUI();
        } else {
            this.showAuthModal();
        }
    }
    
    showAuthModal() {
        document.getElementById('auth-modal').classList.remove('hidden');
        document.getElementById('app').classList.add('hidden');
    }
    
    hideAuthModal() {
        document.getElementById('auth-modal').classList.add('hidden');
    }
    
    showApp() {
        document.getElementById('app').classList.remove('hidden');
        document.getElementById('loading-screen').classList.add('hidden');
    }
    
    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        
        // Disconnect from collaboration
        if (window.collaboration) {
            window.collaboration.disconnect();
        }
        
        // Reload page to reset state
        window.location.reload();
    }
    
    showError(message) {
        const errorDiv = document.getElementById('auth-error');
        errorDiv.textContent = message;
        errorDiv.classList.remove('hidden');
        
        // Auto-hide after 5 seconds
        setTimeout(() => {
            this.clearError();
        }, 5000);
    }
    
    clearError() {
        const errorDiv = document.getElementById('auth-error');
        errorDiv.classList.add('hidden');
    }
    
    // API helper with auth headers
    async apiCall(url, options = {}) {
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };
        
        if (this.token) {
            headers.Authorization = `Bearer ${this.token}`;
        }
        
        const response = await fetch(url, {
            ...options,
            headers,
        });
        
        if (response.status === 401) {
            // Token expired or invalid
            this.logout();
            return null;
        }
        
        return response;
    }
}

// Initialize auth
window.auth = new Auth();
