import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";

import { register, uploadPublicKey } from "../services/auth";
import { generateRSAKeys } from "../crypto/rsa";
import { createKeyBackup } from "../crypto/keyBackup";
import { useAuth } from "../contexts/AuthContext";

export default function Register() {
    const navigate = useNavigate();
    const { loginUser } = useAuth();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(e) {
        e.preventDefault();

        setError("");

        try {
            setLoading(true);

            const res = await register({
                username,
                email,
                password,
            });

            const userId = res.data.user_id;
            loginUser({ token: res.data.access_token, userId });

            const publicKey = await generateRSAKeys(userId);
            const keyBackup = await createKeyBackup(
                userId,
                password,
                publicKey,
            );
            await uploadPublicKey(keyBackup);

            navigate("/dashboard");

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Registration failed"
            );

        } finally {

            setLoading(false);

        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4">

            <Card>

                <h1 className="mb-2 text-center text-3xl font-bold text-white">
                    Register
                </h1>

                <p className="mb-8 text-center text-slate-400">
                    Create your account
                </p>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    <Input
                        label="Username"
                        placeholder="Enter username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                    />

                    <Input
                        label="Email"
                        type="email"
                        placeholder="Enter email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />

                    <Input
                        label="Password"
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />

                    {error && (
                        <p className="text-sm text-red-400">
                            {error}
                        </p>
                    )}

                    <Button
                        type="submit"
                        disabled={loading}
                    >
                        {loading ? "Creating..." : "Create Account"}
                    </Button>

                </form>

                <p className="mt-6 text-center text-sm text-slate-400">

                    Already have an account?{" "}

                    <Link
                        to="/login"
                        className="text-indigo-400 hover:text-indigo-300"
                    >
                        Login
                    </Link>

                </p>

            </Card>

        </div>
    );
}
