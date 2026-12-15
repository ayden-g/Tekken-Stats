import mongoose from "mongoose"
import dotenv from "dotenv"

export const connectDB = async () => {
    try{
        await mongoose.connect(process.env.MONGODB_URI);
        console.log("Connection Successful")
    } catch (error) {
        console.error("Connection Failed", error);
        process.exit(1)

    }
}