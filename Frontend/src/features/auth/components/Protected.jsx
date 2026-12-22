import { Navigate } from "react-router";
import { useAuth } from "../hooks/useAuth.js";

const Protected = ({ children }) => {
    const { loading, user } = useAuth();

    if (loading) {
        return (
            <main className="page-loader">
                <div className="spinner" aria-hidden="true" />
                <p>Checking session...</p>
            </main>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return children;
};

export default Protected;
