import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { createConversation, getUserByEmail } from "../services/chat";

export default function Users() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const startChat = async (event) => {
        event.preventDefault();
        setError("");
        setLoading(true);
        try {
            const { data: user } = await getUserByEmail(email.trim());
            const { data: conversation } = await createConversation(user.id);
            navigate(`/chat/${conversation.id}`);
        } catch (requestError) {
            setError(requestError.response?.status === 404
                ? "No user found with that email address."
                : "Unable to start a chat. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return <main className="min-h-screen bg-slate-950 p-8 text-white">
        <section className="mx-auto max-w-xl rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h1 className="text-3xl font-bold">Start a new chat</h1>
            <p className="mt-2 text-slate-400">Enter the person’s exact registered Gmail address to begin a secure conversation.</p>
            <form onSubmit={startChat} className="mt-6 space-y-3">
                <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@gmail.com" required className="w-full rounded-lg border border-slate-700 bg-slate-950 p-3 outline-none focus:border-indigo-500" />
                {error && <p className="text-sm text-red-400">{error}</p>}
                <button disabled={loading} className="rounded-lg bg-indigo-600 px-5 py-3 font-medium hover:bg-indigo-500 disabled:opacity-50">{loading ? "Checking…" : "Start chat"}</button>
            </form>
        </section>
    </main>;
}
