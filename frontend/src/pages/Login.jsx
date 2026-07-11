import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Card from "../components/Card";
import Input from "../components/Input";
import Button from "../components/Button";

import {
    login,
    getMyKey,
    uploadPublicKey,
} from "../services/auth";

import {
    generateRSAKeys,
    getMyPrivateKey,
} from "../crypto/rsa";
import {
    createKeyBackup,
    restoreKeyBackup,
} from "../crypto/keyBackup";

import { useAuth } from "../contexts/AuthContext";

export default function Login() {

    const navigate = useNavigate();

    const { loginUser } = useAuth();

    const [email, setEmail] = useState("");

    const [password, setPassword] = useState("");

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");

    async function handleSubmit(e) {

        e.preventDefault();

        setError("");

        try {

            setLoading(true);

            const res = await login({

                email,
                password,

            });

            loginUser({

                token: res.data.access_token,
                userId: res.data.user_id,

            });

            const userId = res.data.user_id;
            const privateKey = await getMyPrivateKey(userId);

            if (!privateKey) {
                const keyResponse = await getMyKey();
                if (keyResponse.data) {
                    await restoreKeyBackup(
                        userId,
                        password,
                        keyResponse.data,
                    );
                } else {
                    const publicKey = await generateRSAKeys(userId);
                    const keyBackup = await createKeyBackup(
                        userId,
                        password,
                        publicKey,
                    );
                    await uploadPublicKey(keyBackup);
                }
            }
            navigate("/dashboard");

        } catch (err) {

            setError(

                err.response?.data?.detail ||

                "Login failed"

            );

        } finally {

            setLoading(false);

        }

    }

    return (

        <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">

            <Card>

                <h1 className="mb-2 text-center text-3xl font-bold text-white">

                    Login

                </h1>

                <p className="mb-8 text-center text-slate-400">

                    Sign in to your account

                </p>

                <form
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >

                    <Input
                        label="Email"
                        type="email"
                        placeholder="Enter email"
                        value={email}
                        onChange={(e) =>
                            setEmail(e.target.value)
                        }
                    />

                    <Input
                        label="Password"
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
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

                        {loading
                            ? "Signing In..."
                            : "Sign In"}

                    </Button>

                </form>

                <p className="mt-6 text-center text-sm text-slate-400">

                    Don't have an account?{" "}

                    <Link
                        to="/register"
                        className="text-indigo-400 hover:text-indigo-300"
                    >

                        Register

                    </Link>

                </p>

            </Card>

        </div>

    );

}
