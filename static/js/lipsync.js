class LipSync {
    constructor(avatar) {
        this.avatar = avatar;
        this.isSpeaking = false;
    }
    
    async speak(visemes, text) {
        if (!visemes || visemes.length === 0) return;
        
        this.isSpeaking = true;
        
        for (let i = 0; i < visemes.length && this.isSpeaking; i++) {
            const viseme = visemes[i];
            this.updateMouth(viseme);
            await this.wait(150);
        }
        
        this.isSpeaking = false;
    }
    
    updateMouth(viseme) {
        if (!this.avatar || !this.avatar.avatar) return;
        
        // Simple scale animation for mouth
        const scales = {
            'Ah': 1.3,
            'Ee': 1.1,
            'Oh': 1.2,
            'Rest': 1.0
        };
        
        const scale = scales[viseme] || 1.0;
        this.avatar.avatar.scale.set(scale, 1, 1);
    }
    
    wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// avatar_assistant/frontend/static/js/websocket.js
class WebSocketClient {
    constructor(url, onMessage) {
        this.url = url;
        this.onMessage = onMessage;
        this.ws = null;
        
        this.connect();
    }
    
    connect() {
        this.ws = new WebSocket(this.url);
        
        this.ws.onopen = () => {
            this.onMessage({ type: 'status', status: 'connected' });
        };
        
        this.ws.onmessage = (event) => {
            this.onMessage(JSON.parse(event.data));
        };
        
        this.ws.onclose = () => {
            this.onMessage({ type: 'status', status: 'disconnected' });
        };
    }
    
    send(data) {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(data));
        }
    }
}