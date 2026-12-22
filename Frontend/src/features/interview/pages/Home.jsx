import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../auth/hooks/useAuth.js";
import { useInterview } from "../hooks/useInterview.js";
import "../style/home.scss";

const MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024;

function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getScoreTier(score) {
    if (score >= 75) return "high";
    if (score >= 50) return "mid";
    return "low";
}

function getJobTitle(jobDescription = "") {
    const firstLine = jobDescription.split("\n").find((line) => line.trim());
    return firstLine ? firstLine.replace(/^Role:\s*/i, "").trim() : "Interview Report";
}

const Home = () => {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);
    const { user, handleLogout } = useAuth();
    const { loading, reports, error, setError, generateReport, getReports } = useInterview();

    const [jobDescription, setJobDescription] = useState("");
    const [selfDescription, setSelfDescription] = useState("");
    const [resumeFile, setResumeFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        getReports();
    }, [getReports]);

    const validateAndSetFile = (file) => {
        if (!file) return;
        if (file.type !== "application/pdf") {
            setError("Only PDF files are supported for resume upload.");
            return;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
            setError("Resume PDF must be 3 MB or smaller.");
            return;
        }
        setError("");
        setResumeFile(file);
    };

    const handleFileChange = (e) => {
        validateAndSetFile(e.target.files?.[0]);
        e.target.value = "";
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        validateAndSetFile(e.dataTransfer.files?.[0]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!jobDescription.trim()) {
            setError("Please paste the target job description.");
            return;
        }

        if (!resumeFile && !selfDescription.trim()) {
            setError("Please upload a resume PDF or write a brief self description.");
            return;
        }

        const created = await generateReport({
            jobDescription: jobDescription.trim(),
            selfDescription: selfDescription.trim(),
            resumeFile,
        });

        if (created?._id) {
            navigate(`/interview/${created._id}`);
        }
    };

    const onLogout = async () => {
        await handleLogout();
        navigate("/login");
    };

    return (
        <div className="home-page">
            <header className="topbar">
                <a className="brand" href="/">
                    <span className="brand-dot" aria-hidden="true">R</span>
                    <span>ResGen AI</span>
                </a>
                <div className="topbar-actions">
                    {user?.username && <span className="user-pill">{user.username}</span>}
                    <button type="button" className="logout-btn" onClick={onLogout}>
                        Logout
                    </button>
                </div>
            </header>

            <main className="home-container">
                <section className="hero">
                    <span className="badge">AI Interview Prep</span>
                    <h1>
                        Turn your resume into a{" "}
                        <span className="highlight">personalized interview plan</span>
                    </h1>
                    <p>
                        Paste the job description, upload your PDF resume, and get a tailored match
                        score, technical &amp; behavioral questions, skill gaps, and a day-by-day
                        prep roadmap.
                    </p>
                </section>

                <form className="interview-card" onSubmit={handleSubmit}>
                    {error && (
                        <div className="form-error" role="alert">
                            {error}
                        </div>
                    )}

                    <div className="interview-grid">
                        <div className="panel">
                            <div className="field-group jd-field grow">
                                <div className="field-header">
                                    <label htmlFor="jobDescription">Target Job Description</label>
                                    <span className="tag required">Required</span>
                                </div>
                                <textarea
                                    id="jobDescription"
                                    placeholder="Paste the role, responsibilities, and required skills here..."
                                    value={jobDescription}
                                    onChange={(e) => setJobDescription(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="panel">
                            <div className="field-group">
                                <div className="field-header">
                                    <label htmlFor="resume">Upload Resume (PDF)</label>
                                    <span className="tag">Max 3 MB</span>
                                </div>
                                <input
                                    ref={fileInputRef}
                                    id="resume"
                                    type="file"
                                    accept="application/pdf"
                                    hidden
                                    onChange={handleFileChange}
                                />
                                <div
                                    className={`dropzone ${isDragging ? "dragging" : ""} ${
                                        resumeFile ? "has-file" : ""
                                    }`}
                                    role={resumeFile ? undefined : "button"}
                                    tabIndex={resumeFile ? undefined : 0}
                                    onClick={() => {
                                        if (!resumeFile) fileInputRef.current?.click();
                                    }}
                                    onKeyDown={(e) => {
                                        if (!resumeFile && (e.key === "Enter" || e.key === " ")) {
                                            e.preventDefault();
                                            fileInputRef.current?.click();
                                        }
                                    }}
                                    onDragOver={(e) => {
                                        e.preventDefault();
                                        setIsDragging(true);
                                    }}
                                    onDragLeave={() => setIsDragging(false)}
                                    onDrop={handleDrop}
                                >
                                    {resumeFile ? (
                                        <div className="file-preview">
                                            <div className="file-info">
                                                <span className="pdf-badge">PDF</span>
                                                <div className="file-meta">
                                                    <div className="file-name">{resumeFile.name}</div>
                                                    <div className="file-size">
                                                        {formatFileSize(resumeFile.size)}
                                                    </div>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                className="remove-file"
                                                onClick={() => setResumeFile(null)}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ) : (
                                        <>
                                            <svg
                                                className="upload-icon"
                                                width="28"
                                                height="28"
                                                viewBox="0 0 24 24"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="1.8"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                                <polyline points="17 8 12 3 7 8" />
                                                <line x1="12" y1="3" x2="12" y2="15" />
                                            </svg>
                                            <span className="drop-title">
                                                Click to upload or drag &amp; drop PDF
                                            </span>
                                            <span className="drop-hint">
                                                PDF format only &bull; up to 3 MB
                                            </span>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="field-group grow">
                                <div className="field-header">
                                    <label htmlFor="selfDescription">Quick Self Description</label>
                                    <span className="tag">Optional with PDF</span>
                                </div>
                                <textarea
                                    id="selfDescription"
                                    placeholder="Briefly summarize your experience, projects, and the role you're targeting..."
                                    value={selfDescription}
                                    onChange={(e) => setSelfDescription(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="card-footer">
                        <span className="footer-note">
                            Powered by Gemini &bull; Your reports are saved to your account.
                        </span>
                        <button type="submit" className="generate-btn" disabled={loading}>
                            {loading && <span className="spinner spinner-sm" aria-hidden="true" />}
                            {loading ? "Generating report..." : "Generate Interview Plan"}
                        </button>
                    </div>
                </form>

                {reports.length > 0 && (
                    <section className="recent-section">
                        <div className="section-header">
                            <h2>Recent Interview Reports</h2>
                            <span className="count">{reports.length} saved</span>
                        </div>

                        <div className="reports-grid">
                            {reports.map((item) => {
                                const tier = getScoreTier(item.matchScore ?? 0);
                                const dateLabel = item.createdAt
                                    ? new Date(item.createdAt).toLocaleDateString()
                                    : "";
                                return (
                                    <button
                                        key={item._id}
                                        type="button"
                                        className="report-tile"
                                        onClick={() => navigate(`/interview/${item._id}`)}
                                    >
                                        <div className="tile-top">
                                            <span className={`score-pill ${tier}`}>
                                                {item.matchScore ?? 0}% match
                                            </span>
                                            <span className="tile-date">{dateLabel}</span>
                                        </div>
                                        <div className="tile-title">
                                            {getJobTitle(item.jobDescription)}
                                        </div>
                                        <div className="tile-meta">
                                            <span>
                                                {item.technicalQuestions?.length || 0} tech Qs
                                            </span>
                                            <span>
                                                {item.skillGaps?.length || 0} skill gaps
                                            </span>
                                            <span>
                                                {item.preparationPlan?.length || 0}-day plan
                                            </span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                )}
            </main>
        </div>
    );
};

export default Home;
