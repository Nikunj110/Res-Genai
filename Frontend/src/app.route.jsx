import { createBrowserRouter } from 'react-router'
import App from "./App.jsx"
import Login from "./features/auth/pages/Login.jsx"
import Register from "./features/auth/pages/Register.jsx"
import Protected from './features/auth/components/Protected.jsx'

export const router = createBrowserRouter([
    {
        path: '/',
        element: <Protected><h1>Hello You Logged in</h1></Protected>
    }, {
        path: '/login',
        element: <Login />
    }, {
        path: '/register',
        element: <Register />
    }
])