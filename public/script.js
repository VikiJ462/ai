const authContainer = document.getElementById('auth-container');
const chatContainer = document.getElementById('chat-container');
const authMessage = document.getElementById('auth-message');
const chatBox = document.getElementById('chat-box');

// --- PŘIHLAŠOVÁNÍ ---
async function login() {
    const u = document.getElementById('username').value;
    const p = document.getElementById('password').value;
    
    const res = await fetch('/api/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ username: u, password: p })
    });
    const data = await res.json();
    
    if (data.success) {
        authContainer.style.display = 'none';
        chatContainer.style.display = 'flex';
    } else {
        authMessage.innerText = data.error;
        authMessage.style.color = 'red';
    }
}

async function register() {
    const u = document.getElementById('username').value;
    const p = document.getElementById('password').value;
    
    const res = await fetch('/api/register', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ username: u, password: p })
    });
    const data = await res.json();
    authMessage.innerText = data.message || data.error;
    authMessage.style.color = data.error ? 'red' : 'green';
}

function logout() {
    window.location.reload();
}

// --- CHATOVÁNÍ ---
async function sendMessage() {
    const input = document.getElementById('user-input');
    const message = input.value;
    const model = document.getElementById('ai-model').value;
    
    if (!message) return;

    // Přidat zprávu uživatele do chatu
    addMessage(message, 'user');
    input.value = '';

    // Indikace psaní
    const loadingId = addMessage('AI přemýšlí...', 'ai');

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ message, model })
        });
        const data = await res.json();
        
        // Odstranit loading zprávu a přidat skutečnou
        document.getElementById(loadingId).remove();
        
        if (data.error) {
            addMessage("Chyba: " + data.error, 'ai');
        } else {
            addMessage(data.reply, 'ai');
        }
    } catch (e) {
        document.getElementById(loadingId).remove();
        addMessage("Chyba spojení.", 'ai');
    }
}

function addMessage(text, sender) {
    const div = document.createElement('div');
    const id = Math.random().toString(36).substr(2, 9);
    div.id = id;
    div.className = `message ${sender}`;
    div.innerText = text;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
    return id;
}