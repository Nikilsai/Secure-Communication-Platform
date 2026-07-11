import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { deleteMyAccount } from "../services/auth";
import { deleteUserKeys } from "../crypto/keyStore";
import { useAuth } from "../contexts/AuthContext";

export default function Profile() {
    const navigate = useNavigate();
    const { logout, userId } = useAuth();
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [error, setError] = useState("");
    const [deleting, setDeleting] = useState(false);

    const deleteAccount = async (event) => {
        event.preventDefault();
        if (confirmation !== "DELETE") {
            setError('Type DELETE to confirm account removal.');
            return;
        }
        if (!window.confirm("This permanently deletes your account, chats, encrypted files, and local keys. Continue?")) return;
        setDeleting(true);
        setError("");
        try {
            await deleteMyAccount(password);
            await deleteUserKeys(userId);
            logout();
            navigate("/login", { replace: true });
        } catch (requestError) {
            setError(requestError.response?.data?.detail || "Account could not be deleted.");
            setDeleting(false);
        }
    };

    return <main className="min-h-screen bg-slate-950 p-6 text-white">
        <section className="mx-auto max-w-xl rounded-xl border border-red-900/60 bg-slate-900 p-6">
            <h1 className="text-2xl font-bold">Account settings</h1>
            <div className="mt-8 border-t border-red-900/60 pt-6">
                <h2 className="text-lg font-semibold text-red-300">Delete account</h2>
                <p className="mt-2 text-sm text-slate-400">This permanently removes your account, conversations, messages, encrypted files, and local encryption keys. This cannot be undone.</p>
                <form onSubmit={deleteAccount} className="mt-5 space-y-3">
                    <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Confirm your password" required className="w-full rounded-lg bg-slate-800 p-3 outline-none ring-red-500 focus:ring-1" />
                    <input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} placeholder="Type DELETE to confirm" required className="w-full rounded-lg bg-slate-800 p-3 outline-none ring-red-500 focus:ring-1" />
                    {error && <p className="text-sm text-red-400">{error}</p>}
                    <button disabled={deleting} className="rounded-lg bg-red-700 px-4 py-3 font-medium hover:bg-red-600 disabled:opacity-50">{deleting ? "Deleting account…" : "Permanently delete account"}</button>
                </form>
            </div>
        </section>
    </main>;
}
