import { createContext, useContext, useEffect, useRef, useState } from "react";

import { connectRealtime } from "../services/realtime";

const AuthContext = createContext();

export function AuthProvider({ children }) {

    const [token, setToken] = useState(
        localStorage.getItem("token")
    );

    const [userId, setUserId] = useState(
        localStorage.getItem("userId")
    );
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const reconnectTimer = useRef(null);

    const loginUser = ({
        token,
        userId,
    }) => {

        localStorage.setItem(
            "token",
            token,
        );

        localStorage.setItem(
            "userId",
            userId,
        );

        setToken(token);
        setUserId(userId);

    };

    const logout = () => {

        localStorage.clear();

        setToken(null);
        setUserId(null);
        setOnlineUsers(new Set());

    };

    useEffect(() => {
        if (!token) return undefined;

        let closed = false;
        let socket;
        const connect = () => {
            socket = connectRealtime(token, (event) => {
                if (event.type === "presence_snapshot") {
                    setOnlineUsers(new Set(event.user_ids));
                } else if (event.type === "presence") {
                    setOnlineUsers((users) => {
                        const next = new Set(users);
                        if (event.online) next.add(event.user_id);
                        else next.delete(event.user_id);
                        return next;
                    });
                }
            });
            socket.onclose = () => {
                if (!closed) reconnectTimer.current = setTimeout(connect, 2000);
            };
        };
        connect();

        return () => {
            closed = true;
            clearTimeout(reconnectTimer.current);
            if (socket?.readyState === WebSocket.CONNECTING) {
                socket.onopen = () => socket.close();
            } else {
                socket?.close();
            }
        };
    }, [token]);

    return (

        <AuthContext.Provider
            value={{
                token,
                userId,
                onlineUsers,
                loginUser,
                logout,
            }}
        >

            {children}

        </AuthContext.Provider>

    );

}

export const useAuth = () =>
    useContext(AuthContext);
