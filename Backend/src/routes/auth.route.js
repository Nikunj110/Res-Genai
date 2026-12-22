const express = require("express");
const { registerUserController, loginUserController, logoutUserController, getMeController } = require("../controllers/auth.controller");
const authMiddeware = require('../middleware/auth.middleware')
const authRouter = express.Router()

authRouter.post("/register", registerUserController)
authRouter.post("/login", loginUserController)
authRouter.get("/logout", logoutUserController)

authRouter.get("/getme", authMiddeware.authUser, getMeController)


module.exports = authRouter;