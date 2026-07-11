import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getUsers, createConversation } from "../services/chat";

export default function Users() {
    const navigate = useNavigate();

    const [users, setUsers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadUsers();
    }, []);

    async function loadUsers() {
        try {
            const res = await getUsers();
            setUsers(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function handleMessage(userId) {
        try {
            const res = await createConversation(userId);
            navigate(`/chat/${res.data.id}`);
        } catch (err) {
            console.error(err);
        }
    }

    const filteredUsers = users.filter(
        (user) =>
            user.username.toLowerCase().includes(search.toLowerCase()) ||
            user.email.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="min-h-screen bg-slate-950 p-8 text-white">
            <div className="mx-auto max-w-5xl">

                <h1 className="mb-6 text-3xl font-bold">
                    Users
                </h1>

                <input
                    type="text"
                    placeholder="Search users..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="mb-6 w-full rounded-lg border border-slate-700 bg-slate-900 p-3 outline-none"
                />

                {loading ? (
                    <p>Loading...</p>
                ) : filteredUsers.length === 0 ? (
                    <p className="text-slate-400">
                        No users found.
                    </p>
                ) : (
                    <div className="space-y-3">

                        {filteredUsers.map((user) => (

                            <div
                                key={user.id}
                                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900 p-4"
                            >

                                <div>
                                    <h2 className="font-semibold">
                                        {user.username}
                                    </h2>

                                    <p className="text-sm text-slate-400">
                                        {user.email}
                                    </p>
                                </div>

                                <button
                                    onClick={() => handleMessage(user.id)}
                                    className="rounded-lg bg-indigo-600 px-4 py-2 hover:bg-indigo-500"
                                >
                                    Message
                                </button>

                            </div>

                        ))}

                    </div>
                )}

            </div>
        </div>
    );
}