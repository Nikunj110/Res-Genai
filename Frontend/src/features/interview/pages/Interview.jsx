import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useAuth } from "../../auth/hooks/useAuth.js";
import { useInterview } from "../hooks/useInterview.js";
import "../style/interview.scss";

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function getScoreTier(score) {
    if (score >= 75) return { key: "high", label: "Strong Match" };
    if (score >= 50) return { key: "mid", label: "Good Match" };
    return { key: "low", label: "Needs Preparation" };
}

const QuestionAccordion = ({ questions = [] }) => {
    const [openIndex, setOpenIndex] = useState(0);

    if (questions.length === 0) {
        return <p style={{ color: "#9ca3af" }}>No questions generated for this section.</p>;
    }

    return (
        <div className="questions-list">
            {questions.map((item, idx) => {
                const isOpen = openIndex === idx;
                return (
                    <div key={`${item.question}-${idx}`} className={`q-card ${isOpen ? "open" : ""}`}>
                        <button
                            type="button"
                            className="q-trigger"
                            aria-expanded={isOpen}
                            onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                        >
                            <div className="q-title-wrap">
                                <span className="q-index">Q{idx + 1}</span>
                                <span className="q-text">{item.question}</span>
                            </div>
                            <span className={`chevron ${isOpen ? "rotated" : ""}`} aria-hidden="true">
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
                                    <span className="block-label">How to Answer</span>
                                    <p>{item.answer}</p>
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

const Interview = () => {
    const { interviewId } = useParams();
    const navigate = useNavigate();
    const { handleLogout } = useAuth();
    const { loading, report, error, getReportById } = useInterview();
    const [activeTab, setActiveTab] = useState("technical");

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId);
        }
    }, [getReportById, interviewId]);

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

    if (error || !report) {
        return (
            <div className="interview-page">
                <header className="topbar">
                    <Link to="/" className="back-link">
                        &larr; Dashboard
                    </Link>
                </header>
                <div className="error-state">
                    <h2>Report unavailable</h2>
                    <p>{error || "We could not find this interview report."}</p>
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
    const preparationPlan = report.preparationPlan || [];
    const createdDate = report.createdAt ? new Date(report.createdAt).toLocaleDateString() : "";

    return (
        <div className="interview-page">
            <header className="topbar">
                <Link to="/" className="back-link">
                    &larr; Back to Dashboard
                </Link>
                <div className="topbar-actions">
                    {createdDate && <span className="report-date">Generated {createdDate}</span>}
                    <button type="button" className="logout-btn" onClick={onLogout}>
                        Logout
                    </button>
                </div>
            </header>

            <main className="report-layout">
                <aside className="side-card nav-card">
                    <span className="nav-label">Report Sections</span>
                    <nav className="nav-list" aria-label="Interview report sections">
                        <button
                            type="button"
                            className={`nav-btn ${activeTab === "technical" ? "active" : ""}`}
                            onClick={() => setActiveTab("technical")}
                        >
                            <span>Technical Questions</span>
                            <span className="nav-count">{technicalQuestions.length}</span>
                        </button>
                        <button
                            type="button"
                            className={`nav-btn ${activeTab === "behavioral" ? "active" : ""}`}
                            onClick={() => setActiveTab("behavioral")}
                        >
                            <span>Behavioral Questions</span>
                            <span className="nav-count">{behavioralQuestions.length}</span>
                        </button>
                        <button
                            type="button"
                            className={`nav-btn ${activeTab === "roadmap" ? "active" : ""}`}
                            onClick={() => setActiveTab("roadmap")}
                        >
                            <span>Preparation Plan</span>
                            <span className="nav-count">{preparationPlan.length}</span>
                        </button>
                    </nav>
                </aside>

                <section className="main-panel">
                    {activeTab === "technical" && (
                        <>
                            <div className="panel-header">
                                <h1>Technical Questions</h1>
                                <p>
                                    Role-specific technical questions with interviewer intent and
                                    suggested talking points.
                                </p>
                            </div>
                            <QuestionAccordion
                                key="technical"
                                questions={technicalQuestions}
                            />
                        </>
                    )}

                    {activeTab === "behavioral" && (
                        <>
                            <div className="panel-header">
                                <h1>Behavioral Questions</h1>
                                <p>
                                    Experience and collaboration prompts tailored to your past
                                    projects and background.
                                </p>
                            </div>
                            <QuestionAccordion
                                key="behavioral"
                                questions={behavioralQuestions}
                            />
                        </>
                    )}

                    {activeTab === "roadmap" && (
                        <>
                            <div className="panel-header">
                                <h1>Preparation Plan</h1>
                                <p>A focused day-by-day checklist to close your key skill gaps.</p>
                            </div>
                            <div className="roadmap-list">
                                {preparationPlan.map((dayItem, idx) => (
                                    <div key={dayItem._id || `day-${idx}`} className="day-card">
                                        <div className="day-header">
                                            <span className="day-pill">Day {dayItem.day}</span>
                                            <h3>{dayItem.focus}</h3>
                                        </div>
                                        <ul className="task-list">
                                            {(dayItem.tasks || []).map((task, tIdx) => (
                                                <li key={`${task}-${tIdx}`}>{task}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </section>

                <aside className="side-card score-card">
                    <span className="card-title">Match Score</span>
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
                            <strong>{score}%</strong>
                            <span>match</span>
                        </div>
                    </div>
                    <span className={`score-label ${tier.key}`}>{tier.label}</span>

                    <div className="gaps-section">
                        <span className="card-title">Skill Gaps ({skillGaps.length})</span>
                        {skillGaps.length === 0 ? (
                            <p style={{ fontSize: "0.84rem", color: "#9ca3af" }}>
                                No major gaps identified.
                            </p>
                        ) : (
                            <div className="gaps-list">
                                {skillGaps.map((gap, idx) => (
                                    <div key={`${gap.skill}-${idx}`} className="gap-item">
                                        <span className="gap-skill">{gap.skill}</span>
                                        <span className={`severity ${gap.severity}`}>
                                            {gap.severity}
                                        </span>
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
