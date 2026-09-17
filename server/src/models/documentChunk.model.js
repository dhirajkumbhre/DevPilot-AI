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
            trim: true,
        },

        // This stays empty until we add the embedding step.
        embedding: {
            type: [Number],
            default: undefined,
        },
    },
    {
        timestamps: true,
    }
);


// A file should not accidentally contain two chunks with the same index.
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