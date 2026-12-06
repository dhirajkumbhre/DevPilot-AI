
import { PDFParse } from "pdf-parse";
import DocumentChunk from "../models/documentChunk.model.js";
import { chunkText } from "../utils/ragChunk.utils.js";
import { generateEmbeddings } from "./embedding.service.js";

export { chunkText };

// Extract readable text from an uploaded PDF.
export const extractPdfText = async (buffer) => {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error("A valid PDF file buffer is required");
    }

    const parser = new PDFParse({
        data: buffer,
    });

    try {
        const result = await parser.getText();
        const text = result.text?.trim() || "";

        if (!text) {
            throw new Error("No readable text found in the PDF");
        }

        return text;
    } finally {
        await parser.destroy();
    }
};

// Split a project file, generate embeddings and store the chunks.
export const indexProjectFile = async (
    projectFile,
    { chunkSize = 1200, overlap = 200 } = {}
) => {
    if (!projectFile?._id) {
        throw new Error("A valid project file is required");
    }

    const projectId = projectFile.project?._id ?? projectFile.project;

    if (!projectId) {
        throw new Error("Project reference is required");
    }

    if (typeof projectFile.content !== "string") {
        throw new Error("Project file content must be text");
    }

    const chunks = chunkText(projectFile.content, chunkSize, overlap);
    const projectFileId = projectFile._id;

    if (chunks.length === 0) {
        const result = await DocumentChunk.deleteMany({
            projectFile: projectFileId,
        });

        return {
            projectFileId,
            chunkCount: 0,
            removedCount: result.deletedCount ?? 0,
        };
    }

    // Generate one embedding for every chunk.
    const embeddings = await generateEmbeddings(chunks);

    if (embeddings.length !== chunks.length) {
        throw new Error("Embedding count does not match chunk count");
    }

    const operations = chunks.map((content, chunkIndex) => ({
        updateOne: {
            filter: {
                projectFile: projectFileId,
                chunkIndex,
            },
            update: {
                $set: {
                    project: projectId,
                    projectFile: projectFileId,
                    chunkIndex,
                    content,
                    embedding: embeddings[chunkIndex],
                },
            },
            upsert: true,
        },
    }));

    await DocumentChunk.bulkWrite(operations);

    const cleanupResult = await DocumentChunk.deleteMany({
        projectFile: projectFileId,
        chunkIndex: { $gte: chunks.length },
    });

    return {
        projectFileId,
        chunkCount: chunks.length,
        removedCount: cleanupResult.deletedCount ?? 0,
    };
};
