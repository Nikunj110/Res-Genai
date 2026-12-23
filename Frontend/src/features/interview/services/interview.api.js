import axios from "axios";

const API_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
});

export async function generateInterviewReport({ jobDescription, selfDescription, resumeFile }) {
    const formData = new FormData();
    formData.append("jobDescription", jobDescription);
    if (selfDescription) {
        formData.append("selfDescription", selfDescription);
    }
    if (resumeFile) {
        formData.append("resume", resumeFile);
    }

    const response = await api.post("/api/interview/", formData);
    return response.data;
}

export async function getAllInterviewReports() {
    const response = await api.get("/api/interview/");
    return response.data;
}

export async function getInterviewReportById(interviewId) {
    const response = await api.get(`/api/interview/report/${interviewId}`);
    return response.data;
}

export async function updateCompletedTasks(interviewId, completedTasks) {
    const response = await api.patch(`/api/interview/report/${interviewId}/tasks`, {
        completedTasks,
    });
    return response.data;
}

export async function deleteInterviewReport(interviewId) {
    const response = await api.delete(`/api/interview/report/${interviewId}`);
    return response.data;
}
