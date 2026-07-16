// avatar_assistant/frontend/static/js/main.js
let avatar, lipSync, wsClient, recognition;

document.addEventListener('DOMContentLoaded', () => {
    avatar = new Avatar('avatar-container');
    lipSync = new LipSync(avatar);

    wsClient = new WebSocketClient('ws://localhost:8765', handleMessage);

    setupSpeechRecognition();
    document.getElementById('talk-btn').addEventListener('click', toggleListen);
});

function handleMessage(data) {
    const statusEl = document.getElementById('status');
    const assistantEl = document.getElementById('assistant-text');
    const userEl = document.getElementById('user-text');

    if (data.type === 'status') {
        statusEl.textContent = `Status: ${data.status}`;
    } else if (data.type === 'response') {
        assistantEl.textContent = data.text;
        avatar.setEmotion(data.emotion);
        lipSync.speak(data.visemes, data.text);
    }
}

function setupSpeechRecognition() {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'en-US';

        recognition.onresult = (e) => {
            const text = e.results[0][0].transcript;
            document.getElementById('user-text').textContent = `You: ${text}`;
            wsClient.send({ type: 'user_input', text });
        };

        recognition.onend = () => {
            document.getElementById('talk-btn').classList.remove('listening');
        };
    }
}

function toggleListen() {
    if (!recognition) return;

    const btn = document.getElementById('talk-btn');
    if (btn.classList.contains('listening')) {
        recognition.stop();
    } else {
        recognition.start();
        btn.classList.add('listening');
    }
}