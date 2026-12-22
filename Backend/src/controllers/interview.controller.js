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
                const parsedPdf = await parser.getText();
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

module.exports = {
    generateInterviewReportController
};
