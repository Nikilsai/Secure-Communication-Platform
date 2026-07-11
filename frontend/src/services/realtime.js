import api from "./api";

export function connectRealtime(token, onEvent) {
    const baseUrl = api.defaults.baseURL.replace(/^http/, "ws");
    const socket = new WebSocket(
        `${baseUrl}/ws?token=${encodeURIComponent(token)}`,
    );
    socket.onmessage = ({ data }) => {
        try {
            onEvent(JSON.parse(data));
        } catch {
            // Ignore malformed real-time events.
        }
    };
    return socket;
}
