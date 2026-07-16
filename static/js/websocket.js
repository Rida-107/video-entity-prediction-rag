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