import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useAuth } from "../../auth/hooks/useAuth.js";
import { useInterview } from "../hooks/useInterview.js";
import "../style/interview.scss";

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getScoreTier(score) {
    if (score >= 75) return { key: "high", label: "Strong match for this role" };
    if (score >= 50) return { key: "mid", label: "Good match — room to sharpen" };
    return { key: "low", label: "Needs focused preparation" };
}

function getTaskKey(day, taskIndex) {
    return `day-${day}-task-${taskIndex}`;
}

function buildMarkdownReport(report) {
    const lines = [
        `# Interview Preparation Report`,
        ``,
        `- **Match Score:** ${report.matchScore ?? 0}%`,
        `- **Generated:** ${report.createdAt ? new Date(report.createdAt).toLocaleString() : "N/A"}`,
        ``,
        `## Skill Gaps`,
        ...(report.skillGaps || []).map((gap) => `- **${gap.skill}** (${gap.severity})`),
        ``,
        `## Technical Questions`,
        ...(report.technicalQuestions || []).flatMap((item, i) => [
            `### Q${i + 1}. ${item.question}`,
            `**Interviewer Intention:** ${item.intention}`,
            ``,
            `**How to Answer:** ${item.answer}`,
            ``,
        ]),
        `## Behavioral Questions`,
        ...(report.behavioralQuestions || []).flatMap((item, i) => [
            `### Q${i + 1}. ${item.question}`,
            `**Interviewer Intention:** ${item.intention}`,
            ``,
            `**How to Answer:** ${item.answer}`,
            ``,
        ]),
        `## Preparation Road Map`,
        ...(report.preparationPlan || []).flatMap((dayItem) => [
            `### Day ${dayItem.day}: ${dayItem.focus}`,
            ...(dayItem.tasks || []).map((task, tIdx) => {
                const done = (report.completedTasks || []).includes(getTaskKey(dayItem.day, tIdx));
                return `- [${done ? "x" : " "}] ${task}`;
            }),
            ``,
        ]),
        `## Target Job Description`,
        report.jobDescription || "",
    ];
    return lines.join("\n");
}

const QuestionAccordion = ({ questions = [] }) => {
    const [openSet, setOpenSet] = useState(() => new Set(questions.length > 0 ? [0] : []));
    const [copiedIdx, setCopiedIdx] = useState(-1);

    if (questions.length === 0) {
        return <p className="empty-copy">No questions generated for this section.</p>;
    }

    const allOpen = openSet.size === questions.length;

    const toggleIndex = (idx) => {
        setOpenSet((prev) => {
            const next = new Set(prev);
            if (next.has(idx)) {
                next.delete(idx);
            } else {
                next.add(idx);
            }
            return next;
        });
    };

    const toggleAll = () => {
        if (allOpen) {
            setOpenSet(new Set());
        } else {
            setOpenSet(new Set(questions.map((_, i) => i)));
        }
    };

    const handleCopy = async (idx, item) => {
        const text = `Q: ${item.question}\n\nIntention: ${item.intention}\n\nAnswer: ${item.answer}`;
        try {
            await navigator.clipboard.writeText(text);
            setCopiedIdx(idx);
            setTimeout(() => setCopiedIdx((curr) => (curr === idx ? -1 : curr)), 1600);
        } catch (err) {
            console.error("Clipboard copy failed:", err);
        }
    };

    return (
        <div className="questions-wrapper">
            <div className="toolbar-row">
                <span className="toolbar-meta">
                    {openSet.size} of {questions.length} expanded
                </span>
                <button type="button" className="ghost-btn" onClick={toggleAll}>
                    {allOpen ? "Collapse all" : "Expand all"}
                </button>
            </div>
            <div className="questions-list">
                {questions.map((item, idx) => {
                    const isOpen = openSet.has(idx);
                    return (
                        <div
                            key={`${item.question}-${idx}`}
                            className={`q-card ${isOpen ? "open" : ""}`}
                        >
                            <button
                                type="button"
                                className="q-trigger"
                                aria-expanded={isOpen}
                                onClick={() => toggleIndex(idx)}
                            >
                                <div className="q-title-wrap">
                                    <span className="q-index">Q{idx + 1}</span>
                                    <span className="q-text">{item.question}</span>
                                </div>
                                <span
                                    className={`chevron ${isOpen ? "rotated" : ""}`}
                                    aria-hidden="true"
                                >
                                    &#9662;
                                </span>
                            </button>
                            {isOpen && (
                                <div className="q-body">
                                    <div className="info-block intention">
                                        <span className="block-label">Interviewer Intention</span>
                                        <p>{item.intention}</p>
                                    </div>
                                    <div className="info-block answer">
                                        <div className="answer-head">
                                            <span className="block-label">How to Answer</span>
                                            <button
                                                type="button"
                                                className="copy-btn"
                                                onClick={() => handleCopy(idx, item)}
                                            >
                                                {copiedIdx === idx ? "Copied!" : "Copy Q&A"}
                                            </button>
                                        </div>
                                        <p>{item.answer}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

const CopyBlock = ({ title, content, emptyText }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!content) return;
        try {
            await navigator.clipboard.writeText(content);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch (err) {
            console.error("Clipboard copy failed:", err);
        }
    };

    return (
        <div className="doc-card">
            <div className="doc-head">
                <h3>{title}</h3>
                {content && (
                    <button type="button" className="copy-btn" onClick={handleCopy}>
                        {copied ? "Copied!" : "Copy"}
                    </button>
                )}
            </div>
            {content ? (
                <pre className="doc-content">{content}</pre>
            ) : (
                <p className="empty-copy">{emptyText}</p>
            )}
        </div>
    );
};

const Interview = () => {
    const { interviewId } = useParams();
    const navigate = useNavigate();
    const { handleLogout } = useAuth();
    const { loading, report, error, getReportById, saveCompletedTasks, deleteReport } =
        useInterview();

    const [activeTab, setActiveTab] = useState("roadmap");
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId);
        }
    }, [getReportById, interviewId]);

    const preparationPlan = useMemo(() => report?.preparationPlan || [], [report]);
    const completedTasks = useMemo(() => report?.completedTasks || [], [report]);

    const totalTasks = useMemo(
        () => preparationPlan.reduce((sum, dayItem) => sum + (dayItem.tasks?.length || 0), 0),
        [preparationPlan]
    );
    const completedCount = useMemo(() => {
        const validKeys = new Set();
        preparationPlan.forEach((dayItem) => {
            (dayItem.tasks || []).forEach((_, tIdx) => {
                validKeys.add(getTaskKey(dayItem.day, tIdx));
            });
        });
        return completedTasks.filter((key) => validKeys.has(key)).length;
    }, [completedTasks, preparationPlan]);
    const progressPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

    const handleToggleTask = (taskKey) => {
        if (!report?._id) return;
        const exists = completedTasks.includes(taskKey);
        const nextTasks = exists
            ? completedTasks.filter((k) => k !== taskKey)
            : [...completedTasks, taskKey];
        saveCompletedTasks(report._id, nextTasks);
    };

    const handleExportMarkdown = () => {
        if (!report) return;
        const markdown = buildMarkdownReport(report);
        const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `interview-report-${report._id.slice(-6)}.md`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const handleDelete = async () => {
        if (!report?._id) return;
        setDeleting(true);
        const ok = await deleteReport(report._id);
        setDeleting(false);
        if (ok) {
            navigate("/");
        }
    };

    const onLogout = async () => {
        await handleLogout();
        navigate("/login");
    };

    if (loading && !report) {
        return (
            <main className="page-loader">
                <div className="spinner" aria-hidden="true" />
                <p>Loading interview report...</p>
            </main>
        );
    }

    if (error && !report) {
        return (
            <div className="interview-page">
                <header className="topbar">
                    <Link to="/" className="back-link">
                        &larr; Dashboard
                    </Link>
                </header>
                <div className="error-state">
                    <h2>Report unavailable</h2>
                    <p>{error}</p>
                    <Link to="/" className="primary-link">
                        Back to Dashboard
                    </Link>
                </div>
            </div>
        );
    }

    if (!report) {
        return (
            <div className="interview-page">
                <header className="topbar">
                    <Link to="/" className="back-link">
                        &larr; Dashboard
                    </Link>
                </header>
                <div className="error-state">
                    <h2>Report not found</h2>
                    <p>We could not find this interview report.</p>
                    <Link to="/" className="primary-link">
                        Back to Dashboard
                    </Link>
                </div>
            </div>
        );
    }

    const score = Math.max(0, Math.min(100, report.matchScore ?? 0));
    const tier = getScoreTier(score);
    const strokeOffset = RING_CIRCUMFERENCE - (score / 100) * RING_CIRCUMFERENCE;
    const technicalQuestions = report.technicalQuestions || [];
    const behavioralQuestions = report.behavioralQuestions || [];
    const skillGaps = report.skillGaps || [];
    const createdDate = report.createdAt ? new Date(report.createdAt).toLocaleDateString() : "";

    return (
        <div className="interview-page">
            <header className="topbar">
                <Link to="/" className="back-link">
                    &larr; Back to Dashboard
                </Link>
                <div className="topbar-actions">
                    {createdDate && <span className="report-date">Generated {createdDate}</span>}
                    <button type="button" className="action-btn" onClick={handleExportMarkdown}>
                        Export .md
                    </button>
                    {confirmDelete ? (
                        <div className="confirm-group">
                            <button
                                type="button"
                                className="danger-btn"
                                disabled={deleting}
                                onClick={handleDelete}
                            >
                                {deleting ? "Deleting..." : "Confirm delete"}
                            </button>
                            <button
                                type="button"
                                className="action-btn"
                                disabled={deleting}
                                onClick={() => setConfirmDelete(false)}
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            className="action-btn danger-outline"
                            onClick={() => setConfirmDelete(true)}
                        >
                            Delete
                        </button>
                    )}
                    <button type="button" className="logout-btn" onClick={onLogout}>
                        Logout
                    </button>
                </div>
            </header>

            {error && (
                <div className="banner-wrap">
                    <div className="form-error" role="alert">
                        {error}
                    </div>
                </div>
            )}

            <main className="report-shell">
                <aside className="nav-pane">
                    <span className="pane-label">Sections</span>
                    <nav className="nav-list" aria-label="Interview report sections">
                        <button
                            type="button"
                            className={`nav-btn ${activeTab === "technical" ? "active" : ""}`}
                            onClick={() => setActiveTab("technical")}
                        >
                            <span className="nav-left">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="16 18 22 12 16 6" />
                                    <polyline points="8 6 2 12 8 18" />
                                </svg>
                                <span>Technical Questions</span>
                            </span>
                            <span className="nav-count">{technicalQuestions.length}</span>
                        </button>

                        <button
                            type="button"
                            className={`nav-btn ${activeTab === "behavioral" ? "active" : ""}`}
                            onClick={() => setActiveTab("behavioral")}
                        >
                            <span className="nav-left">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                                </svg>
                                <span>Behavioral Questions</span>
                            </span>
                            <span className="nav-count">{behavioralQuestions.length}</span>
                        </button>

                        <button
                            type="button"
                            className={`nav-btn ${activeTab === "roadmap" ? "active" : ""}`}
                            onClick={() => setActiveTab("roadmap")}
                        >
                            <span className="nav-left">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <polygon points="3 11 22 2 13 21 11 13 3 11" />
                                </svg>
                                <span>Road Map</span>
                            </span>
                            <span className="nav-count">
                                {completedCount}/{totalTasks}
                            </span>
                        </button>

                        <button
                            type="button"
                            className={`nav-btn ${activeTab === "context" ? "active" : ""}`}
                            onClick={() => setActiveTab("context")}
                        >
                            <span className="nav-left">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14 2 14 8 20 8" />
                                    <line x1="16" y1="13" x2="8" y2="13" />
                                    <line x1="16" y1="17" x2="8" y2="17" />
                                </svg>
                                <span>Job &amp; Resume</span>
                            </span>
                            <span className="nav-count">Docs</span>
                        </button>
                    </nav>
                </aside>

                <section className="main-pane">
                    {activeTab === "technical" && (
                        <>
                            <div className="panel-header">
                                <div className="title-row">
                                    <h1>Technical Questions</h1>
                                    <span className="meta-pill">
                                        {technicalQuestions.length} questions
                                    </span>
                                </div>
                                <p>
                                    Role-specific technical questions with interviewer intent and
                                    suggested talking points.
                                </p>
                            </div>
                            <QuestionAccordion key="technical" questions={technicalQuestions} />
                        </>
                    )}

                    {activeTab === "behavioral" && (
                        <>
                            <div className="panel-header">
                                <div className="title-row">
                                    <h1>Behavioral Questions</h1>
                                    <span className="meta-pill">
                                        {behavioralQuestions.length} questions
                                    </span>
                                </div>
                                <p>
                                    Experience and collaboration prompts tailored to your past
                                    projects and background.
                                </p>
                            </div>
                            <QuestionAccordion key="behavioral" questions={behavioralQuestions} />
                        </>
                    )}

                    {activeTab === "roadmap" && (
                        <>
                            <div className="panel-header">
                                <div className="title-row">
                                    <h1>Preparation Road Map</h1>
                                    <span className="meta-pill">
                                        {preparationPlan.length}-day plan
                                    </span>
                                </div>
                                <p>
                                    Check off tasks as you finish them — your progress saves
                                    automatically to your account.
                                </p>
                            </div>

                            <div className="progress-banner">
                                <div className="progress-meta">
                                    <span>
                                        {completedCount} of {totalTasks} tasks completed
                                    </span>
                                    <strong>{progressPct}%</strong>
                                </div>
                                <div className="progress-track">
                                    <div
                                        className="progress-fill"
                                        style={{ width: `${progressPct}%` }}
                                    />
                                </div>
                            </div>

                            <div className="timeline">
                                {preparationPlan.map((dayItem, idx) => {
                                    const tasks = dayItem.tasks || [];
                                    const dayDoneCount = tasks.filter((_, tIdx) =>
                                        completedTasks.includes(getTaskKey(dayItem.day, tIdx))
                                    ).length;
                                    const isDayComplete =
                                        tasks.length > 0 && dayDoneCount === tasks.length;

                                    return (
                                        <div
                                            key={dayItem._id || `day-${idx}`}
                                            className={`timeline-item ${
                                                isDayComplete ? "complete" : ""
                                            }`}
                                        >
                                            <span className="timeline-node" aria-hidden="true">
                                                {isDayComplete && (
                                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                                                        <polyline points="20 6 9 17 4 12" />
                                                    </svg>
                                                )}
                                            </span>
                                            <div className="timeline-content">
                                                <div className="day-head">
                                                    <span className="day-pill">
                                                        Day {dayItem.day}
                                                    </span>
                                                    <h3>{dayItem.focus}</h3>
                                                    <span className="day-fraction">
                                                        {dayDoneCount}/{tasks.length}
                                                    </span>
                                                </div>
                                                <ul className="timeline-tasks">
                                                    {tasks.map((task, tIdx) => {
                                                        const taskKey = getTaskKey(
                                                            dayItem.day,
                                                            tIdx
                                                        );
                                                        const isDone =
                                                            completedTasks.includes(taskKey);
                                                        return (
                                                            <li
                                                                key={taskKey}
                                                                className={isDone ? "done" : ""}
                                                            >
                                                                <label className="task-label">
                                                                    <input
                                                                        type="checkbox"
                                                                        checked={isDone}
                                                                        onChange={() =>
                                                                            handleToggleTask(
                                                                                taskKey
                                                                            )
                                                                        }
                                                                    />
                                                                    <span>{task}</span>
                                                                </label>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </>
                    )}

                    {activeTab === "context" && (
                        <>
                            <div className="panel-header">
                                <div className="title-row">
                                    <h1>Job &amp; Resume</h1>
                                    <span className="meta-pill">Source docs</span>
                                </div>
                                <p>
                                    Reference the exact job description, self description, and
                                    extracted resume text used to generate this report.
                                </p>
                            </div>
                            <div className="docs-stack">
                                <CopyBlock
                                    title="Target Job Description"
                                    content={report.jobDescription}
                                    emptyText="No job description stored."
                                />
                                <CopyBlock
                                    title="Self Description"
                                    content={report.selfDescription}
                                    emptyText="No self description was provided for this report."
                                />
                                <CopyBlock
                                    title="Extracted Resume Text"
                                    content={report.resume}
                                    emptyText="No resume PDF was uploaded for this report."
                                />
                            </div>
                        </>
                    )}
                </section>

                <aside className="score-pane">
                    <div className="score-block">
                        <span className="pane-label">Match Score</span>
                        <div className="score-ring">
                            <svg viewBox="0 0 120 120">
                                <circle className="ring-bg" cx="60" cy="60" r={RING_RADIUS} />
                                <circle
                                    className={`ring-progress ${tier.key}`}
                                    cx="60"
                                    cy="60"
                                    r={RING_RADIUS}
                                    strokeDasharray={RING_CIRCUMFERENCE}
                                    strokeDashoffset={strokeOffset}
                                />
                            </svg>
                            <div className="score-value">
                                <strong>{score}</strong>
                                <span>%</span>
                            </div>
                        </div>
                        <span className={`score-label ${tier.key}`}>{tier.label}</span>
                    </div>

                    <div className="pane-divider" />

                    <div className="side-progress">
                        <div className="progress-meta">
                            <span className="pane-label">Prep Progress</span>
                            <span className="pct-text">{progressPct}%</span>
                        </div>
                        <div className="progress-track">
                            <div
                                className="progress-fill"
                                style={{ width: `${progressPct}%` }}
                            />
                        </div>
                    </div>

                    <div className="pane-divider" />

                    <div className="gaps-section">
                        <span className="pane-label">Skill Gaps</span>
                        {skillGaps.length === 0 ? (
                            <p className="empty-copy">No major gaps identified.</p>
                        ) : (
                            <div className="gaps-list">
                                {skillGaps.map((gap, idx) => (
                                    <div
                                        key={`${gap.skill}-${idx}`}
                                        className={`gap-pill ${gap.severity}`}
                                        title={`Severity: ${gap.severity}`}
                                    >
                                        <span>{gap.skill}</span>
                                        <span className="gap-sev">{gap.severity}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </aside>
            </main>
        </div>
    );
};

export default Interview;
