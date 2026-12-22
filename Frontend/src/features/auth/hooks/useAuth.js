import { useContext, useState } from "react";
import { AuthContext } from "../auth.context.jsx";
import { login, register, logout } from "../services/auth.api.js";

export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }

    const { user, setUser, loading, setLoading } = context;
    const [error, setError] = useState("");

    const handleLogin = async ({ email, password }) => {
        setLoading(true);
        setError("");
        try {
            const data = await login({ email, password });
            if (data?.user) {
                setUser(data.user);
            }
            return data;
        } catch (err) {
            const message = err?.response?.data?.message?.trim() || "Login failed. Please check your credentials.";
            setError(message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const handleRegister = async ({ username, email, password }) => {
        setLoading(true);
        setError("");
        try {
            const data = await register({ username, email, password });
            if (data?.user) {
                setUser(data.user);
            }
            return data;
        } catch (err) {
            const message = err?.response?.data?.message?.trim() || "Registration failed. Please try again.";
            setError(message);
            return null;
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await logout();
            setUser(null);
            return data;
        } catch (err) {
            console.error(err);
            setUser(null);
            return null;
        } finally {
            setLoading(false);
        }
    };

    return {
        user,
        loading,
        error,
        handleLogin,
        handleRegister,
        handleLogout,
    };
};
