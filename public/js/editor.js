// Editor module with ProseMirror and Yjs integration
class Editor {
    constructor() {
        this.currentDocument = null;
        this.editorView = null;
        this.ydoc = null;
        this.ytext = null;
        this.provider = null;
        this.binding = null;
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.loadDocuments();
    }
    
    bindEvents() {
        const documentTitle = document.getElementById('document-title');
        documentTitle.addEventListener('blur', () => this.saveDocumentTitle());
        documentTitle.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                documentTitle.blur();
            }
        });
    }
    
    async loadDocuments() {
        // For demo, create a default document
        await this.createNewDocument();
    }
    
    async createNewDocument() {
        try {
            const response = await window.auth.apiCall('/api/documents', {
                method: 'POST',
                body: JSON.stringify({ title: 'Untitled Document' }),
            });
            
            if (response && response.ok) {
                const document = await response.json();
                this.loadDocument(document);
            } else {
                // Fallback to demo mode
                this.loadDemoDocument();
            }
        } catch (error) {
            console.warn('Failed to create document, loading demo mode:', error);
            this.loadDemoDocument();
        }
    }
    
    loadDemoDocument() {
        const demoDoc = {
            _id: 'demo-doc',
            title: 'Demo Document',
            content: '<h1>Welcome to the Collaborative Editor!</h1><p>This is a demo document. Start typing to see real-time collaboration in action.</p><p>Select text to see AI suggestions and add comments.</p>',
            owner: window.auth.user,
            collaborators: []
        };
        
        this.loadDocument(demoDoc);
    }
    
    async loadDocument(document) {
        this.currentDocument = document;
        
        // Update UI
        document.getElementById('document-title').value = document.title;
        
        // Initialize Yjs document
        this.ydoc = new Y.Doc();
        this.ytext = this.ydoc.getText('prosemirror');
        
        // Connect to WebSocket provider for real-time sync
        try {
            this.provider = new WebsocketProvider(
                'ws://localhost:1234', // Yjs WebSocket server
                document._id,
                this.ydoc
            );
            
            this.provider.on('status', (event) => {
                console.log('Yjs provider status:', event.status);
            });
        } catch (error) {
            console.warn('WebSocket provider failed, using local mode:', error);
        }
        
        // Create ProseMirror schema
        const schema = new ProseMirror.Schema({
            nodes: {
                doc: {
                    content: "block+"
                },
                paragraph: {
                    content: "inline*",
                    group: "block",
                    parseDOM: [{tag: "p"}],
                    toDOM() { return ["p", 0] }
                },
                heading: {
                    attrs: {level: {default: 1}},
                    content: "inline*",
                    group: "block",
                    defining: true,
                    parseDOM: [
                        {tag: "h1", attrs: {level: 1}},
                        {tag: "h2", attrs: {level: 2}},
                        {tag: "h3", attrs: {level: 3}},
                        {tag: "h4", attrs: {level: 4}},
                        {tag: "h5", attrs: {level: 5}},
                        {tag: "h6", attrs: {level: 6}}
                    ],
                    toDOM(node) { return ["h" + node.attrs.level, 0] }
                },
                blockquote: {
                    content: "block+",
                    group: "block",
                    parseDOM: [{tag: "blockquote"}],
                    toDOM() { return ["blockquote", 0] }
                },
                code_block: {
                    content: "text*",
                    marks: "",
                    group: "block",
                    code: true,
                    defining: true,
                    parseDOM: [{tag: "pre", preserveWhitespace: "full"}],
                    toDOM() { return ["pre", ["code", 0]] }
                },
                text: {
                    group: "inline"
                },
                hard_break: {
                    inline: true,
                    group: "inline",
                    selectable: false,
                    parseDOM: [{tag: "br"}],
                    toDOM() { return ["br"] }
                }
            },
            marks: {
                em: {
                    parseDOM: [{tag: "i"}, {tag: "em"}, {style: "font-style=italic"}],
                    toDOM() { return ["em", 0] }
                },
                strong: {
                    parseDOM: [{tag: "strong"}, {tag: "b"}, {style: "font-weight"}],
                    toDOM() { return ["strong", 0] }
                },
                code: {
                    parseDOM: [{tag: "code"}],
                    toDOM() { return ["code", 0] }
                },
                link: {
                    attrs: {
                        href: {},
                        title: {default: null}
                    },
                    inclusive: false,
                    parseDOM: [{tag: "a[href]", getAttrs(dom) {
                        return {href: dom.getAttribute("href"), title: dom.getAttribute("title")}
                    }}],
                    toDOM(node) { let {href, title} = node.attrs; return ["a", {href, title}, 0] }
                }
            }
        });
        
        // Create initial state
        let state;
        
        if (document.content && document.content.trim()) {
            // Parse existing content
            const div = document.createElement('div');
            div.innerHTML = document.content;
            const doc = ProseMirror.DOMParser.fromSchema(schema).parse(div);
            state = ProseMirror.EditorState.create({ 
                doc, 
                schema,
                plugins: this.getPlugins(schema)
            });
        } else {
            // Create empty document
            state = ProseMirror.EditorState.create({ 
                schema,
                plugins: this.getPlugins(schema)
            });
        }
        
        // Create editor view
        const editorElement = document.getElementById('editor');
        editorElement.innerHTML = '';
        
        this.editorView = new ProseMirror.EditorView(editorElement, {
            state,
            dispatchTransaction: (tr) => {
                const newState = this.editorView.state.apply(tr);
                this.editorView.updateState(newState);
                
                // Handle selection changes for comments and AI
                if (tr.selectionSet && !tr.selection.empty) {
                    this.handleTextSelection(tr.selection);
                }
                
                // Auto-save after changes
                if (tr.docChanged) {
                    this.autoSave();
                }
            }
        });
        
        // Initialize Yjs binding if provider is available
        if (this.provider) {
            try {
                this.binding = new YProseMirror.yjsBinding(this.ytext, this.editorView);
                
                // Set initial content if it's a new document
                if (!this.ytext.toString() && document.content) {
                    const doc = ProseMirror.DOMParser.fromSchema(schema).parse(
                        document.createElement('div')
                    );
                    this.ytext.insertWithAttributes(0, doc.textContent);
                }
            } catch (error) {
                console.warn('Yjs binding failed:', error);
            }
        }
        
        // Initialize collaboration
        if (window.collaboration) {
            window.collaboration.joinDocument(document._id);
        }
        
        // Focus the editor
        this.editorView.focus();
    }
    
    getPlugins(schema) {
        const plugins = [];
        
        // Basic keymap
        const baseKeymap = {
            "Mod-b": ProseMirror.toggleMark(schema.marks.strong),
            "Mod-i": ProseMirror.toggleMark(schema.marks.em),
            "Mod-`": ProseMirror.toggleMark(schema.marks.code),
            "Shift-Ctrl-1": ProseMirror.setBlockType(schema.nodes.heading, {level: 1}),
            "Shift-Ctrl-2": ProseMirror.setBlockType(schema.nodes.heading, {level: 2}),
            "Shift-Ctrl-3": ProseMirror.setBlockType(schema.nodes.heading, {level: 3}),
            "Shift-Ctrl-0": ProseMirror.setBlockType(schema.nodes.paragraph),
            "Shift-Ctrl-\\": ProseMirror.setBlockType(schema.nodes.code_block),
            "Ctrl->": ProseMirror.wrapIn(schema.nodes.blockquote),
            "Enter": ProseMirror.splitBlock,
            "Mod-Enter": ProseMirror.exitCode,
            "Shift-Enter": ProseMirror.chainCommands(ProseMirror.exitCode, (state, dispatch) => {
                if (dispatch) dispatch(state.tr.replaceSelectionWith(schema.nodes.hard_break.create()).scrollIntoView());
                return true;
            }),
            "Backspace": ProseMirror.chainCommands(ProseMirror.deleteSelection, ProseMirror.joinBackward, ProseMirror.selectNodeBackward),
            "Delete": ProseMirror.chainCommands(ProseMirror.deleteSelection, ProseMirror.joinForward, ProseMirror.selectNodeForward),
            "Mod-a": ProseMirror.selectAll
        };
        
        plugins.push(ProseMirror.keymap(baseKeymap));
        
        // History plugin
        plugins.push(ProseMirror.history());
        plugins.push(ProseMirror.keymap({
            "Mod-z": ProseMirror.undo,
            "Mod-y": ProseMirror.redo,
            "Shift-Mod-z": ProseMirror.redo
        }));
        
        return plugins;
    }
    
    handleTextSelection(selection) {
        if (selection.empty) return;
        
        const { from, to } = selection;
        const text = this.editorView.state.doc.textBetween(from, to);
        
        // Store selection for comments and AI
        this.currentSelection = { from, to, text };
        
        // Show AI suggestions if text is selected
        if (window.ai && text.trim().length > 0) {
            window.ai.showSelectionActions(text);
        }
    }
    
    async autoSave() {
        if (!this.currentDocument || !this.editorView) return;
        
        // Debounce auto-save
        if (this.autoSaveTimeout) {
            clearTimeout(this.autoSaveTimeout);
        }
        
        this.autoSaveTimeout = setTimeout(async () => {
            try {
                const content = this.getEditorHTML();
                
                const response = await window.auth.apiCall(`/api/documents/${this.currentDocument._id}`, {
                    method: 'PUT',
                    body: JSON.stringify({ content }),
                });
                
                if (response && response.ok) {
                    console.log('Document auto-saved');
                }
            } catch (error) {
                console.warn('Auto-save failed:', error);
            }
        }, 2000);
    }
    
    async saveDocumentTitle() {
        if (!this.currentDocument) return;
        
        const title = document.getElementById('document-title').value.trim();
        if (!title || title === this.currentDocument.title) return;
        
        try {
            const response = await window.auth.apiCall(`/api/documents/${this.currentDocument._id}`, {
                method: 'PUT',
                body: JSON.stringify({ title }),
            });
            
            if (response && response.ok) {
                this.currentDocument.title = title;
                console.log('Document title saved');
            }
        } catch (error) {
            console.warn('Failed to save title:', error);
        }
    }
    
    getEditorHTML() {
        if (!this.editorView) return '';
        
        const fragment = ProseMirror.DOMSerializer
            .fromSchema(this.editorView.state.schema)
            .serializeFragment(this.editorView.state.doc.content);
        
        const div = document.createElement('div');
        div.appendChild(fragment);
        return div.innerHTML;
    }
    
    insertText(text) {
        if (!this.editorView) return;
        
        const { state, dispatch } = this.editorView;
        const tr = state.tr.insertText(text);
        dispatch(tr);
    }
    
    replaceSelection(text) {
        if (!this.editorView || !this.currentSelection) return;
        
        const { state, dispatch } = this.editorView;
        const { from, to } = this.currentSelection;
        const tr = state.tr.replaceWith(from, to, state.schema.text(text));
        dispatch(tr);
        
        // Clear selection
        this.currentSelection = null;
    }
    
    getCurrentSelection() {
        return this.currentSelection;
    }
}

// Initialize editor when auth is ready
document.addEventListener('DOMContentLoaded', () => {
    // Wait for auth to be ready
    const checkAuth = () => {
        if (window.auth && window.auth.user) {
            window.editor = new Editor();
        } else {
            setTimeout(checkAuth, 100);
        }
    };
    checkAuth();
});
