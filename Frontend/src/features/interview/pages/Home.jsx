import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../auth/hooks/useAuth.js";
import { useInterview } from "../hooks/useInterview.js";
import "../style/home.scss";

const MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024;
const MAX_JD_CHARS = 5000;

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
                    <h1>
                        Create Your Custom <span className="highlight">Interview Plan</span>
                    </h1>
                    <p>
                        Let our AI analyze the job requirements and your unique profile to build a
                        winning preparation strategy.
                    </p>
                </section>

                <form className="interview-card" onSubmit={handleSubmit}>
                    {error && (
                        <div className="form-error" role="alert">
                            {error}
                        </div>
                    )}

                    <div className="interview-grid">
                        <div className="panel panel-left">
                            <div className="panel-title-row">
                                <div className="panel-title">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                                    </svg>
                                    <label htmlFor="jobDescription">Target Job Description</label>
                                </div>
                                <span className="tag required">REQUIRED</span>
                            </div>

                            <div className="textarea-wrap">
                                <textarea
                                    id="jobDescription"
                                    maxLength={MAX_JD_CHARS}
                                    placeholder={`Paste the full job description here...\ne.g. 'Software Engineer requiring proficiency in Node.js, React, PostgreSQL, and system design...'`}
                                    value={jobDescription}
                                    onChange={(e) => setJobDescription(e.target.value)}
                                />
                                <span className="char-counter">
                                    {jobDescription.length} / {MAX_JD_CHARS} chars
                                </span>
                            </div>
                        </div>

                        <div className="panel panel-right">
                            <div className="panel-title-row">
                                <div className="panel-title">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                        <circle cx="12" cy="7" r="4" />
                                    </svg>
                                    <span>Your Profile</span>
                                </div>
                            </div>

                            <div className="field-group">
                                <div className="field-header">
                                    <label htmlFor="resume">Upload Resume</label>
                                    <span className="tag required">BEST RESULTS</span>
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
                                                strokeWidth="1.9"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            >
                                                <polyline points="16 16 12 12 8 16" />
                                                <line x1="12" y1="12" x2="12" y2="21" />
                                                <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
                                            </svg>
                                            <span className="drop-title">
                                                Click to upload or drag &amp; drop
                                            </span>
                                            <span className="drop-hint">PDF only (Max 3MB)</span>
                                        </>
                                    )}
                                </div>
                            </div>

                            <div className="or-divider">
                                <span>OR</span>
                            </div>

                            <div className="field-group">
                                <div className="field-header">
                                    <label htmlFor="selfDescription">Quick Self-Description</label>
                                </div>
                                <textarea
                                    id="selfDescription"
                                    placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                                    value={selfDescription}
                                    onChange={(e) => setSelfDescription(e.target.value)}
                                />
                            </div>

                            <div className="info-callout">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <circle cx="12" cy="12" r="10" />
                                    <line x1="12" y1="16" x2="12" y2="12" stroke="#0d111a" strokeWidth="2.2" strokeLinecap="round" />
                                    <circle cx="12" cy="8" r="1.2" fill="#0d111a" />
                                </svg>
                                <span>
                                    Either a <strong>Resume</strong> or a{" "}
                                    <strong>Self Description</strong> is required to generate a
                                    personalized plan.
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="card-footer">
                        <span className="footer-note">
                            AI-Powered Strategy Generation &bull; Approx 15–30s
                        </span>
                        <button type="submit" className="generate-btn" disabled={loading}>
                            {loading ? (
                                <span className="spinner spinner-sm" aria-hidden="true" />
                            ) : (
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z" />
                                </svg>
                            )}
                            {loading ? "Generating Strategy..." : "Generate My Interview Strategy"}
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
                                const total = (item.preparationPlan || []).reduce(
                                    (sum, dayItem) => sum + (dayItem.tasks?.length || 0),
                                    0
                                );
                                const done = item.completedTasks?.length || 0;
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
                                                {done}/{total} done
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
