
import mongoose from "mongoose";

const documentChunkSchema = new mongoose.Schema(
    {
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Project",
            required: true,
            index: true,
        },

        projectFile: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ProjectFile",
            required: true,
            index: true,
        },

        chunkIndex: {
            type: Number,
            required: true,
            min: 0,
        },

        content: {
            type: String,
            required: true,
        },

        embedding: {
            type: [Number],
            default: undefined,
        },
    },
    {
        timestamps: true,
    }
);

documentChunkSchema.index(
    {
        projectFile: 1,
        chunkIndex: 1,
    },
    {
        unique: true,
    }
);

const DocumentChunk = mongoose.model(
    "DocumentChunk",
    documentChunkSchema
);

export default DocumentChunk;
