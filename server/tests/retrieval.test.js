import { beforeEach, describe, expect, test, vi } from "vitest";

const { findMock, populateMock, leanMock, generateEmbeddingMock } =
    vi.hoisted(() => ({
        findMock: vi.fn(),
        populateMock: vi.fn(),
        leanMock: vi.fn(),
        generateEmbeddingMock: vi.fn(),
    }));

vi.mock("../src/models/documentChunk.model.js", () => ({
    default: {
        find: findMock,
    },
}));

vi.mock("../src/services/embedding.service.js", () => ({
    generateEmbedding: generateEmbeddingMock,
}));

import { searchProjectContext } from "../src/services/retrieval.service.js";

describe("searchProjectContext", () => {
    beforeEach(() => {
        vi.clearAllMocks();

        findMock.mockReturnValue({
            populate: populateMock,
        });

        populateMock.mockReturnValue({
            lean: leanMock,
        });

        generateEmbeddingMock.mockResolvedValue([1, 0]);
    });

    test("returns the most relevant chunks first", async () => {
        leanMock.mockResolvedValue([
            {
                content: "Unrelated database configuration",
                chunkIndex: 0,
                embedding: [0, 1],
                projectFile: { path: "server/config/db.js" },
            },
            {
                content: "User authentication controller",
                chunkIndex: 1,
                embedding: [1, 0],
                projectFile: { path: "server/controllers/auth.js" },
            },
        ]);

        const results = await searchProjectContext(
            "project-123",
            "How does authentication work?"
        );

        expect(results).toHaveLength(2);
        expect(results[0].content).toBe("User authentication controller");
        expect(results[0].filePath).toBe("server/controllers/auth.js");
        expect(results[0].score).toBeCloseTo(1);
    });

    test("limits results to topK", async () => {
        leanMock.mockResolvedValue([
            {
                content: "First chunk",
                chunkIndex: 0,
                embedding: [1, 0],
                projectFile: { path: "file1.js" },
            },
            {
                content: "Second chunk",
                chunkIndex: 1,
                embedding: [0.9, 0.1],
                projectFile: { path: "file2.js" },
            },
        ]);

        const results = await searchProjectContext(
            "project-123",
            "Find relevant code",
            1
        );

        expect(results).toHaveLength(1);
    });

    test("searches only within the requested project", async () => {
        leanMock.mockResolvedValue([]);

        await searchProjectContext("project-123", "Find authentication");

        expect(findMock).toHaveBeenCalledWith({
            project: "project-123",
            embedding: { $exists: true, $ne: [] },
        });
    });

    test("rejects a missing project ID", async () => {
        await expect(
            searchProjectContext(null, "Find authentication")
        ).rejects.toThrow("Project ID is required");
    });

    test("rejects an empty query", async () => {
        await expect(
            searchProjectContext("project-123", "  ")
        ).rejects.toThrow("A valid search query is required");
    });

    test("rejects an invalid topK value", async () => {
        await expect(
            searchProjectContext("project-123", "Find code", 0)
        ).rejects.toThrow("topK must be a positive integer");
    });
});
