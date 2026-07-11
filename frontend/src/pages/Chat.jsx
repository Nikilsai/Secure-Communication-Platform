import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";

import {
    getConversations,
    getMessages,
    getPublicKey,
    markConversationRead,
    sendMessage,
} from "../services/chat";
import { connectRealtime } from "../services/realtime";
import { decryptHybrid, encryptHybrid } from "../crypto/hybrid";
import { useAuth } from "../contexts/AuthContext";

export default function Chat() {
    const { conversationId } = useParams();
    const myId = localStorage.getItem("userId");
    const token = localStorage.getItem("token");
    const { onlineUsers } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [typing, setTyping] = useState(false);
    const socketRef = useRef(null);
    const selectedRef = useRef(null);
    const typingTimer = useRef(null);
    const bottomRef = useRef(null);

    useEffect(() => {
        selectedRef.current = selectedConversation;
    }, [selectedConversation]);

    const decryptMessage = useCallback(async (encrypted) => {
        try {
            return { ...encrypted, content: await decryptHybrid(encrypted, myId) };
        } catch {
            return { ...encrypted, content: "[Unable to decrypt]" };
        }
    }, [myId]);

    const loadMessages = useCallback(async (conversation = selectedRef.current) => {
        if (!conversation) return;
        try {
            const { data } = await getMessages(conversation.id);
            const decrypted = await Promise.all(data.map(decryptMessage));
            setMessages(decrypted);
            await markConversationRead(conversation.id);
        } catch {
            setError("Unable to load messages. Please refresh and try again.");
        }
    }, [decryptMessage]);

    const loadConversations = useCallback(async () => {
        try {
            const { data } = await getConversations();
            setConversations(data);
            setSelectedConversation((current) => {
                if (conversationId) return data.find(({ id }) => id === conversationId) || null;
                return current || data[0] || null;
            });
        } catch {
            setError("Unable to load conversations. Please refresh and try again.");
        }
    }, [conversationId]);

    useEffect(() => { loadConversations(); }, [loadConversations]);
    useEffect(() => { loadMessages(); }, [selectedConversation, loadMessages]);
    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

    useEffect(() => {
        if (!token) return undefined;
        let closed = false;
        let socket;
        let reconnectTimer;
        const connect = () => {
        socket = connectRealtime(token, async (event) => {
            if (event.type === "typing" && event.conversation_id === selectedRef.current?.id) {
                setTyping(event.is_typing);
            }
            if (event.type === "message" && event.message.conversation_id === selectedRef.current?.id) {
                const decrypted = await decryptMessage(event.message);
                setMessages((current) => current.some(({ id }) => id === decrypted.id) ? current : [...current, decrypted]);
                if (event.message.receiver_id === myId) markConversationRead(event.message.conversation_id);
            }
            if (event.type === "messages_read" && event.conversation_id === selectedRef.current?.id) {
                setMessages((current) => current.map((item) => (
                    event.message_ids.includes(item.id) ? { ...item, read_at: new Date().toISOString() } : item
                )));
            }
        });
        socketRef.current = socket;
        socket.onclose = () => {
            if (!closed) reconnectTimer = setTimeout(connect, 2000);
        };
        };
        connect();
        return () => {
            closed = true;
            clearTimeout(reconnectTimer);
            socket?.close();
        };
    }, [decryptMessage, myId, token]);

    const sendTyping = (isTyping) => {
        const socket = socketRef.current;
        if (socket?.readyState === WebSocket.OPEN && selectedConversation) {
            socket.send(JSON.stringify({ type: "typing", conversation_id: selectedConversation.id, is_typing: isTyping }));
        }
    };

    const handleChange = (event) => {
        setMessage(event.target.value);
        sendTyping(Boolean(event.target.value));
        clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => sendTyping(false), 1200);
    };

    const handleSend = async (event) => {
        event.preventDefault();
        if (!message.trim() || !selectedConversation) return;
        setError("");
        try {
            const receiverId = selectedConversation.other_user.id;
            const encrypted = await encryptHybrid(message, await getPublicKey(receiverId));
            const { data } = await sendMessage(selectedConversation.id, { receiver_id: receiverId, ...encrypted });
            const decrypted = await decryptMessage(data);
            setMessages((current) => current.some(({ id }) => id === decrypted.id) ? current : [...current, decrypted]);
            setMessage("");
            sendTyping(false);
        } catch (requestError) {
            setError(requestError.response?.status === 404
                ? "This user has not finished setting up secure messaging."
                : "Message could not be sent. Please try again.");
        }
    };

    return (
        <div className="flex h-screen bg-slate-950 text-white">
            <aside className="w-80 overflow-y-auto border-r border-slate-800 bg-slate-900">
                <div className="border-b border-slate-800 p-5"><h2 className="text-xl font-bold">Conversations</h2></div>
                {conversations.length === 0 ? <p className="p-6 text-slate-400">No conversations yet.</p> : conversations.map((conversation) => {
                    const user = conversation.other_user;
                    const online = onlineUsers.has(user.id);
                    return <button key={conversation.id} onClick={() => setSelectedConversation(conversation)} className={`flex w-full items-center gap-3 border-b border-slate-800 p-4 text-left hover:bg-slate-800 ${selectedConversation?.id === conversation.id ? "bg-slate-800" : ""}`}>
                        <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-semibold">{user.username.charAt(0).toUpperCase()}{online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-400" />}</span>
                        <span><span className="block font-medium">{user.username}</span><span className="text-xs text-slate-400">{online ? "Online" : "Offline"}</span></span>
                    </button>;
                })}
            </aside>
            <main className="flex flex-1 flex-col">
                <header className="border-b border-slate-800 p-5"><h2 className="text-xl font-semibold">{selectedConversation ? selectedConversation.other_user.username : "Secure Chat"}</h2>{typing && <p className="mt-1 text-sm text-indigo-300">Typing...</p>}</header>
                <section className="flex-1 space-y-3 overflow-y-auto p-6">
                    {!selectedConversation ? <p className="text-slate-500">Select a conversation.</p> : messages.length === 0 ? <p className="text-slate-500">No messages yet.</p> : messages.map((item) => {
                        const mine = item.sender_id === myId;
                        return <div key={item.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-md rounded-2xl px-4 py-3 ${mine ? "bg-indigo-600" : "bg-slate-800"}`}><p>{item.content}</p><p className="mt-2 text-right text-xs text-slate-300">{new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{mine && item.read_at ? " - Seen" : ""}</p></div></div>;
                    })}<div ref={bottomRef} /></section>
                <form onSubmit={handleSend} className="border-t border-slate-800 p-5">
                    {error && <p className="mb-2 text-sm text-red-400">{error}</p>}
                    <div className="flex gap-3"><input value={message} onChange={handleChange} disabled={!selectedConversation} placeholder="Type a message..." className="flex-1 rounded-lg bg-slate-900 p-3 outline-none disabled:opacity-50" /><button disabled={!selectedConversation} className="rounded-lg bg-indigo-600 px-6 py-3 disabled:opacity-50">Send</button></div>
                </form>
            </main>
        </div>
    );
}
