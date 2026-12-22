const mongoose = require("mongoose");
const { PDFParse } = require("pdf-parse");
const generateInterviewReport = require("../services/ai.service");
const interviewReportModel = require("../models/interviewReport.model");

async function generateInterviewReportController(req, res) {
    try {
        const { selfDescription, jobDescription } = req.body || {};

        if (!jobDescription) {
            return res.status(400).json({
                message: "Job description is required"
            });
        }

        if (!req.file && !selfDescription) {
            return res.status(400).json({
                message: "Please provide a resume PDF or a self description"
            });
        }

        let resumeContent = "";
        if (req.file) {
            const parser = new PDFParse({ data: req.file.buffer });
            try {
                const parsedPdf = await parser.getText({ pageJoiner: "" });
                resumeContent = parsedPdf.text;
            } finally {
                await parser.destroy();
            }
        }

        const interviewReportByAi = await generateInterviewReport({
            resume: resumeContent,
            selfDescription: selfDescription || "",
            jobDescription
        });

        const interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeContent,
            selfDescription: selfDescription || "",
            jobDescription,
            ...interviewReportByAi
        });

        return res.status(201).json({
            message: "Interview report generated successfully",
            interviewReport
        });
    } catch (error) {
        console.error("Error generating interview report:", error);
        return res.status(500).json({
            message: "Failed to generate interview report",
            error: error.message
        });
    }
}

async function getAllInterviewReportsController(req, res) {
    try {
        const interviewReports = await interviewReportModel
            .find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .select("-resume -selfDescription");

        return res.status(200).json({
            message: "Interview reports fetched successfully",
            interviewReports
        });
    } catch (error) {
        console.error("Error fetching interview reports:", error);
        return res.status(500).json({
            message: "Failed to fetch interview reports",
            error: error.message
        });
    }
}

async function getInterviewReportByIdController(req, res) {
    try {
        const { interviewId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID"
            });
        }

        const interviewReport = await interviewReportModel.findOne({
            _id: interviewId,
            user: req.user.id
        });

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found"
            });
        }

        return res.status(200).json({
            message: "Interview report fetched successfully",
            interviewReport
        });
    } catch (error) {
        console.error("Error fetching interview report:", error);
        return res.status(500).json({
            message: "Failed to fetch interview report",
            error: error.message
        });
    }
}

async function updateCompletedTasksController(req, res) {
    try {
        const { interviewId } = req.params;
        const { completedTasks } = req.body || {};

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID"
            });
        }

        if (!Array.isArray(completedTasks) || !completedTasks.every((item) => typeof item === "string")) {
            return res.status(400).json({
                message: "completedTasks must be an array of strings"
            });
        }

        const uniqueTasks = [...new Set(completedTasks)];

        const interviewReport = await interviewReportModel.findOneAndUpdate(
            { _id: interviewId, user: req.user.id },
            { $set: { completedTasks: uniqueTasks } },
            { returnDocument: "after" }
        );

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found"
            });
        }

        return res.status(200).json({
            message: "Preparation progress updated successfully",
            completedTasks: interviewReport.completedTasks,
            interviewReport
        });
    } catch (error) {
        console.error("Error updating preparation progress:", error);
        return res.status(500).json({
            message: "Failed to update preparation progress",
            error: error.message
        });
    }
}

async function deleteInterviewReportController(req, res) {
    try {
        const { interviewId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID"
            });
        }

        const deleted = await interviewReportModel.findOneAndDelete({
            _id: interviewId,
            user: req.user.id
        });

        if (!deleted) {
            return res.status(404).json({
                message: "Interview report not found"
            });
        }

        return res.status(200).json({
            message: "Interview report deleted successfully",
            interviewId: deleted._id
        });
    } catch (error) {
        console.error("Error deleting interview report:", error);
        return res.status(500).json({
            message: "Failed to delete interview report",
            error: error.message
        });
    }
}

module.exports = {
    generateInterviewReportController,
    getAllInterviewReportsController,
    getInterviewReportByIdController,
    updateCompletedTasksController,
    deleteInterviewReportController
};
