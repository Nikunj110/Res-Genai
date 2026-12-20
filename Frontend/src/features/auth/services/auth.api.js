
import axios from 'axios'


const API_URL = process.env.BACKEND_URL || 'http://localhost:3000';



export async function registbodyer({ username, email, password }) {

    try {
        const response = await axios.post(`${API_URL}api/auth/register`, {
            username, email, password
        }, {
            withCredentials: true
        })

        return response.data

    } catch (err) {
        console.log(err);
    }

}



export async function login({ username, email, password }) {

    try {
        const response = await axios.post(`${API_URL}api/auth/login`, {
            email, password
        }, {
            withCredentials: true
        })

        return response.data

    } catch (err) {
        console.log(err);
    }

}


export async function logout({ username, email, password }) {

    try {
        const response = await axios.post(`${API_URL}api/auth/login`, {
            email, password
        }, {
            withCredentials: true
        })

        return response.data

    } catch (err) {
        console.log(err);
    }

}   