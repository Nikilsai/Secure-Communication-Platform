import { HiShieldCheck } from "react-icons/hi2";

export default function Logo() {
    return (
        <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-cyan-500 shadow-lg">
                <HiShieldCheck className="text-2xl text-white" />
            </div>

            <div>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                    SecureComm
                </h1>

                <p className="text-sm text-slate-400">
                    Secure Communication Platform
                </p>
            </div>
        </div>
    );
}