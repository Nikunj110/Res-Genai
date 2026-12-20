const dns = require('dns')
const mongoose = require('mongoose')

// Override Node's c-ares DNS servers to avoid local/ISP querySrv ECONNREFUSED errors with mongodb+srv://
dns.setServers(['8.8.8.8', '1.1.1.1'])

async function connectToDB() {
    try {
        await mongoose.connect(process.env.MONGO_URI)
        console.log('Connected to DB')
    } catch (error) {
        console.error(" Error Ocuurs  ", error)
    }


}


module.exports = connectToDB