import mongoose from "mongoose";

const noteSchema =  new mongoose.Schema({
    title: {
        type:String,
        required: true
    },
    content:{
        type: String,
        required: true
    },
},
    { timestamps: true} // createdAt, updatedAt
);

// Every note will have a title, content and timestamped. This is the schema being created here
const Note = mongoose.model("Note", noteSchema)

export default Note