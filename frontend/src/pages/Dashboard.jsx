import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    FiHome,
    FiMessageSquare,
    FiUsers,
    FiFile,
    FiSettings,
    FiLogOut,
    FiSearch,
    FiBell,
    FiShield,
    FiPlus,
} from "react-icons/fi";

const Avatar = ({
    name,
    color = "bg-indigo-500",
    online = false,
}) => {

    const initials = name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("");

    return (
        <div className="relative">

            <div
                className={`${color} h-10 w-10 rounded-full flex items-center justify-center text-sm font-semibold text-white`}
            >
                {initials}
            </div>

            {online && (
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-[#111827]" />
            )}

        </div>
    );
};

const SidebarItem = ({
    icon: Icon,
    label,
    active,
    onClick,
}) => (
    <button
        onClick={onClick}
        className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${
            active
                ? "bg-indigo-500/15 text-indigo-300"
                : "text-slate-400 hover:bg-slate-800 hover:text-white"
        }`}
    >
        <Icon size={18} />
        {label}
    </button>
);


export default function Dashboard() {
    const [chats] = useState([]);
const [onlineUsers] = useState([]);


    const [active, setActive] = useState("Dashboard");

    const menu = [
        { label: "Dashboard", icon: FiHome },
        { label: "Chats", icon: FiMessageSquare },
        { label: "Users", icon: FiUsers },
        { label: "Files", icon: FiFile },
        { label: "Settings", icon: FiSettings },
    ];

    const navigate = useNavigate();
    return (

        <div className="flex min-h-screen bg-[#020617] text-slate-200">

            {/* Sidebar */}

            <aside className="w-64 bg-[#0F172A] border-r border-slate-800 flex flex-col">

                <div className="p-6 border-b border-slate-800">

                    <div className="flex items-center gap-3">

                        <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center">

                            <FiShield className="text-white" />

                        </div>

                        <div>

                            <h2 className="font-bold text-white">

                                SecureComm

                            </h2>

                            <p className="text-xs text-slate-500">

                                End-to-End Encryption

                            </p>

                        </div>

                    </div>

                </div>

                <nav className="flex-1 p-4 space-y-2">

                    {menu.map((item) => (

                     <SidebarItem
    key={item.label}
    icon={item.icon}
    label={item.label}
    active={active === item.label}
    onClick={() => {
        setActive(item.label);

        switch (item.label) {
            case "Dashboard":
                navigate("/dashboard");
                break;

            case "Users":
                navigate("/users");
                break;

            case "Chats":
                navigate("/chat");
                break;

            case "Settings":
                navigate("/profile");
                break;

            default:
                break;
        }
    }}
/>

                    ))}

                </nav>

                <div className="border-t border-slate-800 p-4">

                    <SidebarItem
    icon={FiLogOut}
    label="Logout"
    onClick={() => {
        localStorage.clear();
        navigate("/login");
    }}
/>

                </div>

            </aside>

            {/* Main */}

            <main className="flex-1">

                <header className="flex items-center justify-between border-b border-slate-800 p-6">

                    <div>

                        <h1 className="text-3xl font-bold text-white">

                            Dashboard

                        </h1>

                        <p className="mt-1 text-slate-400">

                            Secure messaging and encrypted communication

                        </p>

                    </div>

                    <div className="flex items-center gap-4">

                        <div className="relative">

                            <FiSearch className="absolute left-3 top-3 text-slate-500" />

                            <input
                                placeholder="Search..."
                                className="w-72 rounded-lg border border-slate-700 bg-[#0F172A] py-2 pl-10 pr-4 outline-none focus:border-indigo-500"
                            />

                        </div>

                      <button
    onClick={() => navigate("/users")}
    className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
>

                            <FiPlus />

                            New Chat

                        </button>

                        <button className="rounded-lg bg-[#0F172A] p-2">

                            <FiBell />

                        </button>

                    </div>

                </header>

                <div className="grid gap-6 p-6 lg:grid-cols-3">
                             {/* Recent Conversations */}

                    <div className="lg:col-span-2 rounded-xl border border-slate-800 bg-[#111827]">

                        <div className="border-b border-slate-800 p-5">

                            <h2 className="text-lg font-semibold text-white">
                                Recent Conversations
                            </h2>

                            <p className="mt-1 text-sm text-slate-400">
                                Your latest encrypted chats
                            </p>

                        </div>

                        <div>

                            {chats.map((chat) => (

                                <div
                                    key={chat.name}
                                    className="flex cursor-pointer items-center gap-4 border-b border-slate-800 px-5 py-4 transition hover:bg-slate-800/40"
                                >

                                    <Avatar
                                        name={chat.name}
                                        color={chat.color}
                                        online={chat.online}
                                    />

                                    <div className="flex-1">

                                        <div className="flex items-center justify-between">

                                            <h3 className="font-medium text-white">
                                                {chat.name}
                                            </h3>

                                            <span className="text-xs text-slate-500">
                                                {chat.time}
                                            </span>

                                        </div>

                                        <p className="mt-1 text-sm text-slate-400">
                                            {chat.msg}
                                        </p>

                                    </div>

                                </div>

                            ))}

                        </div>

                    </div>

                    {/* Contacts */}

                    <div className="rounded-xl border border-slate-800 bg-[#111827]">

                        <div className="border-b border-slate-800 p-5">

                            <h2 className="text-lg font-semibold text-white">
                                Available Contacts
                            </h2>

                            <p className="mt-1 text-sm text-slate-400">
                                Users currently online
                            </p>

                        </div>

                        <div className="p-4 space-y-3">

                            {onlineUsers.map((user) => (

                                <div
                                    key={user.name}
                                    className="flex cursor-pointer items-center gap-3 rounded-lg p-2 transition hover:bg-slate-800"
                                >

                                    <Avatar
                                        name={user.name}
                                        color={user.color}
                                        online
                                    />

                                    <div>

                                        <p className="font-medium text-white">
                                            {user.name}
                                        </p>

                                        <p className="text-xs text-emerald-400">
                                            {user.status}
                                        </p>

                                    </div>

                                </div>

                            ))}

                        </div>

                    </div>

                </div>

            </main>

        </div>

    );
}
