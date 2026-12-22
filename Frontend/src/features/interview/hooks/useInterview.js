import { useCallback, useContext } from "react";
import { InterviewContext } from "../interview.context.jsx";
import {
    generateInterviewReport,
    getAllInterviewReports,
    getInterviewReportById,
    updateCompletedTasks,
    deleteInterviewReport,
} from "../services/interview.api.js";

export const useInterview = () => {
    const context = useContext(InterviewContext);

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider");
    }

    const { loading, setLoading, report, setReport, reports, setReports, error, setError } = context;

    const generateReport = useCallback(
        async ({ jobDescription, selfDescription, resumeFile }) => {
            setLoading(true);
            setError("");
            try {
                const data = await generateInterviewReport({
                    jobDescription,
                    selfDescription,
                    resumeFile,
                });
                if (data?.interviewReport) {
                    setReport(data.interviewReport);
                    setReports((prev) => [
                        data.interviewReport,
                        ...prev.filter((item) => item._id !== data.interviewReport._id),
                    ]);
                }
                return data?.interviewReport || null;
            } catch (err) {
                const message =
                    err?.response?.data?.message?.trim() ||
                    "Failed to generate interview report. Please try again.";
                setError(message);
                return null;
            } finally {
                setLoading(false);
            }
        },
        [setError, setLoading, setReport, setReports]
    );

    const getReports = useCallback(async () => {
        setError("");
        try {
            const data = await getAllInterviewReports();
            if (Array.isArray(data?.interviewReports)) {
                setReports(data.interviewReports);
            }
            return data?.interviewReports || [];
        } catch (err) {
            console.error(err);
            return [];
        }
    }, [setError, setReports]);

    const getReportById = useCallback(
        async (interviewId) => {
            setLoading(true);
            setError("");
            try {
                const data = await getInterviewReportById(interviewId);
                if (data?.interviewReport) {
                    setReport(data.interviewReport);
                }
                return data?.interviewReport || null;
            } catch (err) {
                const message =
                    err?.response?.data?.message?.trim() || "Unable to load interview report.";
                setError(message);
                setReport(null);
                return null;
            } finally {
                setLoading(false);
            }
        },
        [setError, setLoading, setReport]
    );

    const saveCompletedTasks = useCallback(
        async (interviewId, completedTasks) => {
            let previousTasks = null;
            setReport((prev) => {
                if (!prev || prev._id !== interviewId) return prev;
                previousTasks = prev.completedTasks || [];
                return { ...prev, completedTasks };
            });

            try {
                const data = await updateCompletedTasks(interviewId, completedTasks);
                if (data?.interviewReport) {
                    setReport(data.interviewReport);
                    setReports((prev) =>
                        prev.map((item) =>
                            item._id === interviewId
                                ? { ...item, completedTasks: data.completedTasks }
                                : item
                        )
                    );
                }
                return true;
            } catch (err) {
                console.error(err);
                if (previousTasks !== null) {
                    setReport((prev) =>
                        prev && prev._id === interviewId
                            ? { ...prev, completedTasks: previousTasks }
                            : prev
                    );
                }
                return false;
            }
        },
        [setReport, setReports]
    );

    const deleteReport = useCallback(
        async (interviewId) => {
            setError("");
            try {
                await deleteInterviewReport(interviewId);
                setReports((prev) => prev.filter((item) => item._id !== interviewId));
                setReport((prev) => (prev && prev._id === interviewId ? null : prev));
                return true;
            } catch (err) {
                const message =
                    err?.response?.data?.message?.trim() || "Failed to delete interview report.";
                setError(message);
                return false;
            }
        },
        [setError, setReport, setReports]
    );

    return {
        loading,
        report,
        reports,
        error,
        setError,
        generateReport,
        getReports,
        getReportById,
        saveCompletedTasks,
        deleteReport,
    };
};
