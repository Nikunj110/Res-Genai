const userModel = require("../models/user.model")
const bcrypt = require("bcrypt")
const jwt = require('jsonwebtoken')
const tokenBlacklistModel = require('../models/blacklist.model')

async function registerUserController(req, res) {
    const { username, email, password } = req.body || {};

    if (!username || !email || !password) {
        return res.status(400).json({
            message: "Please Provide Username Email and Password"
        })
    }

    const isUserAlreadyExist = await userModel.findOne({
        $or: [{ username }, { email }]
    })

    if (isUserAlreadyExist) {
        return res.status(400).json({
            message: "Account Already exists with this email address or username    "
        })
    }

    const hash = await bcrypt.hash(password, 10)

    const user = await userModel.create({
        username,
        email,
        password: hash
    });

    const token = await jwt.sign({
        id: user._id,
        username: user.username
    }, process.env.JWT_SECRET, { expiresIn: "1d" })

    res.cookie("token", token);

    res.status(201).json({
        message: "user registered Sucessfulley",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}


async function loginUserController(req, res) {
    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({
            message: "Please Provide Username Email and Password"
        })
    }

    const user = await userModel.findOne({ email });
    if (!user) {
        return res.status(400).json({
            message: "Account Not exists with this email address or username    "
        })
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
        return res.status(400).json({
            message: "Invalid Password"
        })
    }

    const token = await jwt.sign({
        id: user._id,
        username: user.username
    }, process.env.JWT_SECRET, { expiresIn: "1d" })

    res.cookie("token", token);

    res.status(200).json({
        message: "user logged in Sucessfulley",
        user: {
            id: user._id,
            username: user.username,
            email: user.email
        }
    })

}

async function logoutUserController(req, res) {
    const token = req.cookies?.token

    if (token) {
        await tokenBlacklistModel.create({ token })


    }
    res.clearCookie("token")

    res.status(200).json({
        message: "User logged out SuccessFully"
    })
}

async function getMeController(req, res) {
    try {
        const user = await userModel.findById(req.user.id)

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            })
        }

        res.status(200).json({
            message: "User Details fetched successfulley",
            user: {
                id: user._id,
                username: user.username,
                email: user.email
            }
        })
    } catch (error) {
        res.status(500).json({
            message: "Errorred while fetching User Dataccues"
        })
    }
}

module.exports = {
    registerUserController,
    loginUserController,
    logoutUserController,
    getMeController
}