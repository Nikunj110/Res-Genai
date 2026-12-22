const express = require("express");
const authMiddleware = require("../middleware/auth.middleware");
const upload = require("../middleware/file.middleware");
const interviewController = require("../controllers/interview.controller");

const interviewRouter = express.Router();

/**
 * @route POST /api/interview/
 * @description Generate a new interview report from resume PDF, self description, and job description.
 * @access private
 */
interviewRouter.post(
    "/",
    authMiddleware.authUser,
    upload.single("resume"),
    interviewController.generateInterviewReportController
);

/**
 * @route GET /api/interview/
 * @description Fetch all interview reports for the authenticated user.
 * @access private
 */
interviewRouter.get(
    "/",
    authMiddleware.authUser,
    interviewController.getAllInterviewReportsController
);

/**
 * @route GET /api/interview/report/:interviewId
 * @description Fetch a single interview report by ID for the authenticated user.
 * @access private
 */
interviewRouter.get(
    "/report/:interviewId",
    authMiddleware.authUser,
    interviewController.getInterviewReportByIdController
);

/**
 * @route PATCH /api/interview/report/:interviewId/tasks
 * @description Persist completed preparation plan tasks for an interview report.
 * @access private
 */
interviewRouter.patch(
    "/report/:interviewId/tasks",
    authMiddleware.authUser,
    interviewController.updateCompletedTasksController
);

/**
 * @route DELETE /api/interview/report/:interviewId
 * @description Delete an interview report owned by the authenticated user.
 * @access private
 */
interviewRouter.delete(
    "/report/:interviewId",
    authMiddleware.authUser,
    interviewController.deleteInterviewReportController
);

module.exports = interviewRouter;
