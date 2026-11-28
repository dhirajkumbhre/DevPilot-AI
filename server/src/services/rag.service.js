
import pdfParse from "pdf-parse";
import DocumentChunk from "../models/documentChunk.model.js";
import { chunkText } from "../utils/ragChunk.utils.js";

// Keep the existing chunking utility as the single source of truth.
export { chunkText };

// Extract readable text from an uploaded PDF.
export const extractPdfText = async (buffer) => {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error("A valid PDF file buffer is required");
    }

    const data = await pdfParse(buffer);
    const text = data.text?.trim() || "";

    if (!text) {
        throw new Error("No readable text found in the PDF");
    }

    return text;
};

// Split a project's file content and save the chunks in MongoDB.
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

    // If the file is now empty, remove any chunks from its previous version.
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
                },
                // Old embeddings are no longer valid after the content changes.
                $unset: {
                    embedding: "",
                },
            },
            upsert: true,
        },
    }));

    // Update existing chunks or insert new ones.
    await DocumentChunk.bulkWrite(operations);

    // Remove chunks left over if the file became shorter.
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
