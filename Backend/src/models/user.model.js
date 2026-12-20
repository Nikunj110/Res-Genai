const mongoose = require("mongoose")

// const userSchema  
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: [true, "Username Already taken"],
        required: true
    },
    email: {
        type: String,
        unique: [true, "Account  Already exist with this "],
        required: true

    },
    password: {
        type: String,
        required: true
    }
})

const userModel = mongoose.model("users", userSchema)
module.exports = userModel