import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
    getConversations,
    getMessages,
    sendMessage,
    getPublicKey,
} from "../services/chat";

import {
    encryptHybrid,
    decryptHybrid,
} from "../crypto/hybrid";

export default function Chat() {

    const { conversationId } = useParams();

    const [conversations, setConversations] = useState([]);
    const [selectedConversation, setSelectedConversation] = useState(null);

    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const bottomRef = useRef(null);

    const myId = localStorage.getItem(
    "userId"
);

    const loadConversations = useCallback(async () => {
        try {
            const res = await getConversations();
            setConversations(res.data);
            setSelectedConversation((current) => {
                if (conversationId) {
                    return res.data.find(({ id }) => id === conversationId) || null;
                }
                return current || res.data[0] || null;
            });
        } catch (err) {
            console.error(err);
        }
    }, [conversationId]);

    const loadMessages = useCallback(async () => {

        if (!selectedConversation) return;

    try {

        const res = await getMessages(
            selectedConversation.id,
        );

        const decrypted = await Promise.all(

            res.data.map(async (msg) => {

                try {

                    const content =
                        await decryptHybrid(
                            msg,
                            myId,
                        );

                    return {
                        ...msg,
                        content,
                    };

                } catch (e) {

                    console.error(
                        "Decrypt failed",
                        e,
                    );

                    return {
                        ...msg,
                        content:
                            "[Unable to decrypt]",
                    };

                }

            })

        );

        setMessages(decrypted);

    } catch (err) {

        console.error(err);

    }

}, [myId, selectedConversation]);

    useEffect(() => {
        loadConversations();
    }, [loadConversations]);

    useEffect(() => {
        if (!selectedConversation) return;

        loadMessages();
        const interval = setInterval(loadMessages, 2000);
        return () => clearInterval(interval);
    }, [selectedConversation, loadMessages]);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

 async function handleSend(e) {

    e.preventDefault();

    if (!message.trim()) return;

    setError("");

    try {

        const receiverId =
            selectedConversation.other_user.id;

        const receiverPublicKey =
            await getPublicKey(
                receiverId,
            );

        const encrypted =
            await encryptHybrid(
                message,
                receiverPublicKey,
            );

        await sendMessage(
            selectedConversation.id,
            {
                receiver_id: receiverId,
                encrypted_message:
                    encrypted.encrypted_message,
                sender_encrypted_key:
                    encrypted.sender_encrypted_key,
                receiver_encrypted_key:
                    encrypted.receiver_encrypted_key,
                iv:
                    encrypted.iv,
            }
        );

        setMessage("");

        await loadMessages();

    } catch (err) {

        console.error(err);
        setError(
            err.response?.status === 404
                ? "This user has not finished setting up secure messaging."
                : "Message could not be sent. Please try again.",
        );

    }

}

    return (

        <div className="flex h-screen bg-slate-950 text-white">

            {/* Sidebar */}

            <div className="w-80 border-r border-slate-800 bg-slate-900">

                <div className="p-5 border-b border-slate-800">

                    <h2 className="text-xl font-bold">

                        Conversations

                    </h2>

                </div>

                <div>

                    {conversations.length === 0 ? (

                        <div className="p-6 text-slate-400">

                            No conversations yet.

                        </div>

                    ) : (

                        conversations.map((conversation) => (

                            <div
                                key={conversation.id}
                                onClick={() =>
                                    setSelectedConversation(
                                        conversation
                                    )
                                }
                                className={`cursor-pointer border-b border-slate-800 p-4 hover:bg-slate-800 ${
                                    selectedConversation?.id === conversation.id
                                        ? "bg-slate-800"
                                        : ""
                                }`}
                            >

                             <div className="flex items-center gap-3">

    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-semibold">

        {conversation.other_user.username
            .charAt(0)
            .toUpperCase()}

    </div>

    <p className="font-medium">

        {conversation.other_user.username}

    </p>

</div>


                            </div>

                        ))

                    )}

                </div>

            </div>

            {/* Chat */}

            <div className="flex flex-1 flex-col">

                <div className="border-b border-slate-800 p-5">

                    <h2 className="text-xl font-semibold">

                        Secure Chat

                    </h2>

                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-3">

                    {selectedConversation == null ? (

                        <p className="text-slate-500">

                            Select a conversation.

                        </p>

                    ) : messages.length === 0 ? (

                        <p className="text-slate-500">

                            No messages yet.

                        </p>

                    ) : (

                       messages.map((msg) => {

    const mine =
        msg.sender_id === myId;

    return (

        <div
            key={msg.id}
            className={`flex ${
                mine
                    ? "justify-end"
                    : "justify-start"
            }`}
        >

            <div
                className={`max-w-md rounded-2xl px-4 py-3 ${
                    mine
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-800 text-white"
                }`}
            >

                <p>{msg.content}</p>

                <p className="mt-2 text-right text-xs text-slate-300">

                    {new Date(
                        msg.created_at
                    ).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                    })}

                </p>

            </div>

        </div>

    );

})
                    )}

                    <div ref={bottomRef}></div>

                </div>

                <form
                    onSubmit={handleSend}
                    className="flex gap-3 border-t border-slate-800 p-5"
                >

                    {error && (
                        <p className="self-center text-sm text-red-400">{error}</p>
                    )}

                    <input
                        value={message}
                        onChange={(e) =>
                            setMessage(e.target.value)
                        }
                        placeholder="Type a message..."
                        className="flex-1 rounded-lg bg-slate-900 p-3 outline-none"
                    />

                    <button
                        className="rounded-lg bg-indigo-600 px-6 py-3"
                    >

                        Send

                    </button>

                </form>

            </div>

        </div>

    );

}
