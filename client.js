const socket = io();

// DOM Elements
const loginPage = document.getElementById('login-page');
const chatPage = document.getElementById('chat-page');
const loginBtn = document.getElementById('login-btn');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const loginError = document.getElementById('login-error');
const loggedInUserSpan = document.getElementById('logged-in-user');

const logoutBtn = document.getElementById('logout-btn');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const uploadBtn = document.getElementById('upload-btn');
const imageUpload = document.getElementById('image-upload');
const chatMessages = document.getElementById('chat-messages');
const chatStatus = document.getElementById('chat-status');
const chatInputArea = document.getElementById('chat-input-area');

// State
let myUsername = '';
let isReady = false;

// Helpers
function addMessage(text, type, senderName = '') {
    const div = document.createElement('div');
    if (type === 'system') {
        div.className = 'system-message';
        div.innerText = text;
    } else {
        div.className = `message-bubble ${type === 'mine' ? 'message-mine' : 'message-theirs'}`;
        
        if (type === 'theirs') {
            const nameSpan = document.createElement('div');
            nameSpan.style.fontSize = '0.75rem';
            nameSpan.style.opacity = '0.7';
            nameSpan.style.marginBottom = '4px';
            nameSpan.innerText = senderName;
            div.appendChild(nameSpan);
        }
        
        const textSpan = document.createElement('span');
        textSpan.innerText = text;
        div.appendChild(textSpan);
    }
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addImageMessage(imgSrc, type, senderName = '') {
    const div = document.createElement('div');
    div.className = `message-bubble ${type === 'mine' ? 'message-mine' : 'message-theirs'}`;
    
    if (type === 'theirs') {
        const nameSpan = document.createElement('div');
        nameSpan.style.fontSize = '0.75rem';
        nameSpan.style.opacity = '0.7';
        nameSpan.style.marginBottom = '4px';
        nameSpan.innerText = senderName;
        div.appendChild(nameSpan);
    }
    
    const img = document.createElement('img');
    img.src = imgSrc;
    img.className = 'chat-image';
    div.appendChild(img);
    
    chatMessages.appendChild(div);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function enableChat(statusText) {
    isReady = true;
    chatStatus.innerText = statusText;
    chatStatus.className = 'chat-status connected';
    chatInputArea.classList.remove('disabled');
    messageInput.disabled = false;
    sendBtn.disabled = false;
    uploadBtn.disabled = false;
    messageInput.focus();
}

function disableChat(statusText) {
    isReady = false;
    chatStatus.innerText = statusText;
    chatStatus.className = 'chat-status';
    chatInputArea.classList.add('disabled');
    messageInput.disabled = true;
    sendBtn.disabled = true;
    uploadBtn.disabled = true;
}

// Login logic
loginBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (!username || !password) {
        loginError.innerText = 'Please enter both username and password.';
        loginError.style.display = 'block';
        return;
    }
    
    loginError.style.display = 'none';
    loginBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';
    loginBtn.disabled = true;
    
    socket.emit('login', { username, password });
});

socket.on('login_success', (data) => {
    myUsername = data.username;
    loggedInUserSpan.innerText = myUsername;
    
    loginBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login';
    loginBtn.disabled = false;
    
    loginPage.classList.remove('active');
    chatPage.classList.add('active');
    chatMessages.innerHTML = ''; 
    
    disableChat('Connecting...');
});

socket.on('login_error', (msg) => {
    loginBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket"></i> Login';
    loginBtn.disabled = false;
    loginError.innerText = msg;
    loginError.style.display = 'block';
});

// Chat logic
socket.on('status_update', (data) => {
    if (data.ready) {
        enableChat(data.message);
        addMessage(data.message, 'system');
    } else {
        disableChat(data.message);
        addMessage(data.message, 'system');
    }
});

function sendMessage() {
    const text = messageInput.value.trim();
    if (text && isReady) {
        addMessage(text, 'mine');
        socket.emit('send_message', text);
        messageInput.value = '';
    }
}

sendBtn.addEventListener('click', sendMessage);

messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage();
    }
});

// Image Upload Logic
uploadBtn.addEventListener('click', () => {
    if (isReady) {
        imageUpload.click();
    }
});

imageUpload.addEventListener('change', function() {
    const file = this.files[0];
    if (file) {
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file.');
            return;
        }
        
        // Ensure image is not too large (limit to ~5MB)
        if (file.size > 5 * 1024 * 1024) {
            alert('Image is too large. Please select an image under 5MB.');
            return;
        }

        const reader = new FileReader();
        reader.onload = function(e) {
            const base64Image = e.target.result;
            addImageMessage(base64Image, 'mine');
            socket.emit('send_image', base64Image);
        };
        reader.readAsDataURL(file);
        
        // Clear input to allow uploading the same file again if wanted
        this.value = '';
    }
});

socket.on('receive_message', (data) => {
    addMessage(data.text, 'theirs', data.sender);
});

socket.on('receive_image', (data) => {
    addImageMessage(data.image, 'theirs', data.sender);
});

logoutBtn.addEventListener('click', () => {
    socket.emit('logout');
    chatPage.classList.remove('active');
    loginPage.classList.add('active');
    myUsername = '';
    usernameInput.value = '';
    passwordInput.value = '';
});
