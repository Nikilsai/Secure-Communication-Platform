import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";

import {
    deleteMessage, downloadEncryptedFile, getConversations, getFiles, getMessages, getPublicKey,
    markConversationRead, sendMessage, uploadFile,
} from "../services/chat";
import { connectRealtime } from "../services/realtime";
import { decryptHybrid, encryptHybrid } from "../crypto/hybrid";
import { decryptFile, encryptFile } from "../crypto/secureFile";
import { useAuth } from "../contexts/AuthContext";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const allowedFile = (file) => file.type.startsWith("image/") || [
    "application/pdf", "application/zip", "application/x-zip-compressed", "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "video/mp4",
    "video/webm", "video/quicktime", "audio/mpeg", "audio/wav", "audio/ogg", "audio/webm", "audio/mp4",
].includes(file.type);
const formatSize = (bytes) => bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const fileIcon = (type) => type.startsWith("image/") ? "📷" : type.startsWith("video/") ? "🎥" : type.startsWith("audio/") ? "🎵" : type === "application/pdf" ? "📄" : type.includes("zip") ? "📦" : "📎";

export default function Chat() {
    const { conversationId } = useParams();
    const myId = localStorage.getItem("userId");
    const token = localStorage.getItem("token");
    const { onlineUsers } = useAuth();
    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [files, setFiles] = useState([]);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [typing, setTyping] = useState(false);
    const [upload, setUpload] = useState(null);
    const [failedUpload, setFailedUpload] = useState(null);
    const [downloads, setDownloads] = useState({});
    const [previews, setPreviews] = useState({});
    const socketRef = useRef(null);
    const selectedRef = useRef(null);
    const typingTimer = useRef(null);
    const bottomRef = useRef(null);

    useEffect(() => { selectedRef.current = selectedConversation; }, [selectedConversation]);

    const decryptMessage = useCallback(async (encrypted) => {
        try { return { ...encrypted, content: await decryptHybrid(encrypted, myId) }; }
        catch { return { ...encrypted, content: "[Unable to decrypt]" }; }
    }, [myId]);
    const addFile = useCallback((file) => setFiles((current) => current.some(({ id }) => id === file.id) ? current : [...current, file]), []);

    const loadConversationContent = useCallback(async (conversation = selectedRef.current) => {
        if (!conversation) return;
        try {
            const [messageResponse, fileResponse] = await Promise.all([getMessages(conversation.id), getFiles(conversation.id)]);
            setMessages(await Promise.all(messageResponse.data.map(decryptMessage)));
            setFiles(fileResponse.data);
            await markConversationRead(conversation.id);
        } catch { setError("Unable to load this conversation. Please refresh and try again."); }
    }, [decryptMessage]);
    const loadConversations = useCallback(async () => {
        try {
            const { data } = await getConversations(); setConversations(data);
            setSelectedConversation((current) => conversationId ? data.find(({ id }) => id === conversationId) || null : current || data[0] || null);
        } catch { setError("Unable to load conversations. Please refresh and try again."); }
    }, [conversationId]);
    useEffect(() => { loadConversations(); }, [loadConversations]);
    useEffect(() => { loadConversationContent(); }, [selectedConversation, loadConversationContent]);
    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, files, upload]);

    useEffect(() => {
        if (!token) return undefined;
        let closed = false; let socket; let reconnectTimer;
        const connect = () => {
            socket = connectRealtime(token, async (event) => {
                if (event.type === "typing" && event.conversation_id === selectedRef.current?.id) setTyping(event.is_typing);
                if (event.type === "message" && event.message.conversation_id === selectedRef.current?.id) {
                    const decrypted = await decryptMessage(event.message);
                    setMessages((current) => current.some(({ id }) => id === decrypted.id) ? current : [...current, decrypted]);
                    if (event.message.receiver_id === myId) markConversationRead(event.message.conversation_id);
                }
                if (event.type === "file" && event.file.conversation_id === selectedRef.current?.id) addFile(event.file);
                if (event.type === "message_deleted" && event.conversation_id === selectedRef.current?.id) {
                    setMessages((current) => current.filter(({ id }) => id !== event.message_id));
                }
                if (event.type === "messages_read" && event.conversation_id === selectedRef.current?.id) setMessages((current) => current.map((item) => event.message_ids.includes(item.id) ? { ...item, read_at: new Date().toISOString() } : item));
            });
            socketRef.current = socket; socket.onclose = () => { if (!closed) reconnectTimer = setTimeout(connect, 2000); };
        };
        connect(); return () => {
            closed = true;
            clearTimeout(reconnectTimer);
            if (socket?.readyState === WebSocket.CONNECTING) {
                socket.onopen = () => socket.close();
            } else {
                socket?.close();
            }
        };
    }, [addFile, decryptMessage, myId, token]);

    const sendTyping = (isTyping) => { if (socketRef.current?.readyState === WebSocket.OPEN && selectedConversation) socketRef.current.send(JSON.stringify({ type: "typing", conversation_id: selectedConversation.id, is_typing: isTyping })); };
    const handleChange = (event) => { setMessage(event.target.value); sendTyping(Boolean(event.target.value)); clearTimeout(typingTimer.current); typingTimer.current = setTimeout(() => sendTyping(false), 1200); };
    const handleSend = async (event) => {
        event.preventDefault(); if (!message.trim() || !selectedConversation) return; setError("");
        try {
            const encrypted = await encryptHybrid(message, await getPublicKey(selectedConversation.other_user.id));
            const { data } = await sendMessage(selectedConversation.id, { receiver_id: selectedConversation.other_user.id, ...encrypted });
            setMessages((current) => current.some(({ id }) => id === data.id) ? current : [...current, { ...data, content: message }]); setMessage(""); sendTyping(false);
        } catch (requestError) { setError(requestError.response?.status === 404 ? "This user has not finished setting up secure messaging." : "Message could not be sent. Please try again."); }
    };
    const handleDeleteMessage = async (messageId) => {
        if (!selectedConversation || !window.confirm("Delete this message for everyone?")) return;
        try {
            await deleteMessage(selectedConversation.id, messageId);
            setMessages((current) => current.filter(({ id }) => id !== messageId));
        } catch (requestError) {
            setError(requestError.response?.data?.detail || "Message could not be deleted.");
        }
    };
    const sendFile = async (file) => {
        if (!selectedConversation || !file) return;
        if (file.size > MAX_FILE_SIZE) { setError("Files must be 50 MB or smaller."); return; }
        if (!allowedFile(file)) { setError("This file type is not supported."); return; }
        setError(""); setFailedUpload(null); setUpload({ name: file.name, progress: 0 });
        try {
            const encrypted = await encryptFile(file, await getPublicKey(selectedConversation.other_user.id));
            const form = new FormData();
            const { encryptedFile, ...encryptionMetadata } = encrypted;
            Object.entries({ receiver_id: selectedConversation.other_user.id, original_filename: file.name, mime_type: file.type, file_size: file.size, ...encryptionMetadata }).forEach(([key, value]) => form.append(key, value));
            form.append("encrypted_file", encryptedFile, "encrypted.bin");
            const { data } = await uploadFile(selectedConversation.id, form, ({ loaded, total }) => setUpload({ name: file.name, progress: total ? Math.round(loaded * 100 / total) : 0 }));
            addFile(data);
        } catch { setFailedUpload(file); setError(`Could not upload ${file.name}.`); }
        finally { setUpload(null); }
    };
    const openFile = async (file) => {
        setDownloads((current) => ({ ...current, [file.id]: true }));
        try {
            const { data } = await downloadEncryptedFile(file.id); const blob = await decryptFile(file, data, myId); const url = URL.createObjectURL(blob);
            setPreviews((current) => { if (current[file.id]) URL.revokeObjectURL(current[file.id]); return { ...current, [file.id]: url }; });
            const anchor = document.createElement("a"); anchor.href = url; anchor.download = file.original_filename; anchor.click();
        } catch { setError(`Could not decrypt ${file.original_filename}. The encrypted file may be corrupted.`); }
        finally { setDownloads((current) => ({ ...current, [file.id]: false })); }
    };
    const timeline = [...messages.map((item) => ({ ...item, kind: "message", time: item.created_at })), ...files.map((item) => ({ ...item, kind: "file", time: item.upload_time }))].sort((a, b) => new Date(a.time) - new Date(b.time));

    return <div className="flex h-screen bg-slate-950 text-white">
        <aside className="w-80 overflow-y-auto border-r border-slate-800 bg-slate-900"><div className="border-b border-slate-800 p-5"><h2 className="text-xl font-bold">Conversations</h2></div>{conversations.length === 0 ? <p className="p-6 text-slate-400">No conversations yet.</p> : conversations.map((conversation) => { const user = conversation.other_user; const online = onlineUsers.has(user.id); return <button key={conversation.id} onClick={() => setSelectedConversation(conversation)} className={`flex w-full items-center gap-3 border-b border-slate-800 p-4 text-left hover:bg-slate-800 ${selectedConversation?.id === conversation.id ? "bg-slate-800" : ""}`}><span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-semibold">{user.username.charAt(0).toUpperCase()}{online && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-slate-900 bg-emerald-400" />}</span><span><span className="block font-medium">{user.username}</span><span className="text-xs text-slate-400">{online ? "Online" : "Offline"}</span></span></button>; })}</aside>
        <main className="flex flex-1 flex-col"><header className="border-b border-slate-800 p-5"><h2 className="text-xl font-semibold">{selectedConversation ? selectedConversation.other_user.username : "Secure Chat"}</h2>{typing && <p className="mt-1 text-sm text-indigo-300">Typing...</p>}</header><section className="flex-1 space-y-3 overflow-y-auto p-6">{!selectedConversation ? <p className="text-slate-500">Select a conversation.</p> : timeline.length === 0 ? <p className="text-slate-500">No messages yet.</p> : timeline.map((item) => { const mine = String(item.sender_id) === String(myId); return <div key={`${item.kind}-${item.id}`} className={`flex ${mine ? "justify-end" : "justify-start"}`}><div className={`max-w-md rounded-2xl px-4 py-3 ${mine ? "bg-indigo-600" : "bg-slate-800"}`}>{item.kind === "message" ? <><p>{item.content}</p>{mine && <button onClick={() => handleDeleteMessage(item.id)} className="mt-2 text-xs text-indigo-100 underline hover:text-white">Delete</button>}</> : <div className="space-y-2">{previews[item.id] && item.mime_type.startsWith("image/") && <img src={previews[item.id]} alt={item.original_filename} className="max-h-56 rounded-lg" />}<p className="font-medium">{fileIcon(item.mime_type)} {item.original_filename}</p><p className="text-xs text-slate-300">{formatSize(item.file_size)} · {mine ? "You" : selectedConversation.other_user.username}</p><button onClick={() => openFile(item)} disabled={downloads[item.id]} className="rounded bg-white/15 px-3 py-1 text-sm hover:bg-white/25 disabled:opacity-50">{downloads[item.id] ? "Decrypting…" : previews[item.id] ? "Download again" : "Download"}</button></div>}<p className="mt-2 text-right text-xs text-slate-300">{new Date(item.time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}{item.kind === "message" && mine && item.read_at ? " - Seen" : ""}</p></div></div>; })}<div ref={bottomRef} /></section><form onSubmit={handleSend} className="border-t border-slate-800 p-5">{error && <p className="mb-2 text-sm text-red-400">{error}{failedUpload && <button type="button" className="ml-2 underline" onClick={() => sendFile(failedUpload)}>Retry</button>}</p>}{upload && <p className="mb-2 text-sm text-indigo-300">Encrypting and uploading {upload.name}… {upload.progress}%</p>}<div className="flex gap-3"><label className="cursor-pointer rounded-lg bg-slate-800 px-4 py-3 hover:bg-slate-700"><input type="file" className="hidden" disabled={!selectedConversation || Boolean(upload)} onChange={(event) => { sendFile(event.target.files?.[0]); event.target.value = ""; }} />📎</label><input value={message} onChange={handleChange} disabled={!selectedConversation || Boolean(upload)} placeholder="Type a message..." className="flex-1 rounded-lg bg-slate-900 p-3 outline-none disabled:opacity-50" /><button disabled={!selectedConversation || Boolean(upload)} className="rounded-lg bg-indigo-600 px-6 py-3 disabled:opacity-50">Send</button></div></form></main>
    </div>;
}
