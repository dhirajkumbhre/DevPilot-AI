import DocumentChunk from "../models/documentChunk.model.js";
import { generateEmbedding } from "./embedding.service.js";
import { cosineSimilarity } from "../utils/cosineSimilarity.utils.js";

export const searchProjectContext = async (
    projectId,
    query,
    topK = 5
) => {
    if (!projectId) {
        throw new Error("Project ID is required");
    }

    if (typeof query !== "string" || !query.trim()) {
        throw new Error("A valid search query is required");
    }

    if (!Number.isInteger(topK) || topK <= 0) {
        throw new Error("topK must be a positive integer");
    }

    // Convert the developer's question into an embedding.
    const queryEmbedding = await generateEmbedding(query.trim());

    // Retrieve only embedded chunks belonging to this project.
    const chunks = await DocumentChunk.find({
        project: projectId,
        embedding: { $exists: true, $ne: [] },
    })
        .populate("projectFile", "path")
        .lean();

    const results = chunks
        .map((chunk) => ({
            content: chunk.content,
            filePath: chunk.projectFile?.path ?? "Unknown file",
            chunkIndex: chunk.chunkIndex,
            score: cosineSimilarity(queryEmbedding, chunk.embedding),
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);

    return results;
};