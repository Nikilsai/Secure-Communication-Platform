import Logo from "../components/Logo";

export default function AuthLayout({ title, subtitle, children }) {
    return (
        <div className="min-h-screen grid lg:grid-cols-2 bg-slate-950">

            {/* Left */}

            <div className="hidden lg:flex flex-col justify-between p-16 border-r border-slate-800">

                <Logo />

                <div>

                    <h2 className="text-6xl font-black leading-tight text-white">
                        Private.
                        <br />
                        Fast.
                        <br />
                        Secure.
                    </h2>

                    <p className="mt-8 max-w-lg text-lg leading-8 text-slate-400">
                        End-to-end encrypted communication
                        built for individuals and teams.
                    </p>

                </div>

                <div className="flex gap-3">

                    <div className="rounded-full bg-indigo-500 h-3 w-3"></div>

                    <div className="rounded-full bg-violet-500 h-3 w-3"></div>

                    <div className="rounded-full bg-cyan-500 h-3 w-3"></div>

                </div>

            </div>

            {/* Right */}

            <div className="flex items-center justify-center p-8">

                <div className="w-full max-w-md">

                    <h2 className="text-4xl font-bold text-white">
                        {title}
                    </h2>

                    <p className="mt-2 mb-10 text-slate-400">
                        {subtitle}
                    </p>

                    {children}

                </div>

            </div>

        </div>
    );
}