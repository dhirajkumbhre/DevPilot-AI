
import { beforeEach, describe, expect, test, vi } from "vitest";

// Mock database operations so these tests don't need a real MongoDB connection.
vi.mock("../src/models/documentChunk.model.js", () => ({
    default: {
        bulkWrite: vi.fn(),
        deleteMany: vi.fn(),
    },
}));

import DocumentChunk from "../src/models/documentChunk.model.js";
import { indexProjectFile } from "../src/services/rag.service.js";

describe("RAG service - indexProjectFile", () => {
    const projectFile = {
        _id: "file-123",
        project: "project-456",
        content: "A".repeat(2500),
    };

    beforeEach(() => {
        vi.clearAllMocks();

        DocumentChunk.bulkWrite.mockResolvedValue({});
        DocumentChunk.deleteMany.mockResolvedValue({
            deletedCount: 0,
        });
    });

    test("splits project file content and saves chunks", async () => {
        const result = await indexProjectFile(projectFile, {
            chunkSize: 1000,
            overlap: 100,
        });

        expect(DocumentChunk.bulkWrite).toHaveBeenCalledTimes(1);

        const operations = DocumentChunk.bulkWrite.mock.calls[0][0];

        expect(operations).toHaveLength(3);

        expect(operations[0].updateOne.update.$set).toEqual({
            project: "project-456",
            projectFile: "file-123",
            chunkIndex: 0,
            content: "A".repeat(1000),
        });

        expect(result.chunkCount).toBe(3);
        expect(result.projectFileId).toBe("file-123");
    });

    test("removes old chunks when the project file is empty", async () => {
        DocumentChunk.deleteMany.mockResolvedValueOnce({
            deletedCount: 3,
        });

        const result = await indexProjectFile({
            ...projectFile,
            content: "",
        });

        expect(DocumentChunk.bulkWrite).not.toHaveBeenCalled();

        expect(DocumentChunk.deleteMany).toHaveBeenCalledWith({
            projectFile: "file-123",
        });

        expect(result).toEqual({
            projectFileId: "file-123",
            chunkCount: 0,
            removedCount: 3,
        });
    });

    
test("removes outdated chunks when the file becomes shorter", async () => {
    DocumentChunk.deleteMany.mockResolvedValueOnce({
        deletedCount: 2,
    });

    const result = await indexProjectFile({
        ...projectFile,
        content: "A".repeat(500),
    }, {
        chunkSize: 200,
        overlap: 50,
    });

    expect(DocumentChunk.bulkWrite).toHaveBeenCalledTimes(1);

    expect(DocumentChunk.deleteMany).toHaveBeenCalledWith({
        projectFile: "file-123",
        chunkIndex: { $gte: 3 },
    });

    expect(result.chunkCount).toBe(3);
    expect(result.removedCount).toBe(2);
});


    test("clears old embeddings when updating chunks", async () => {
        await indexProjectFile({
            ...projectFile,
            content: "Updated project content",
        });

        const operations = DocumentChunk.bulkWrite.mock.calls[0][0];

        expect(operations[0].updateOne.update.$unset).toEqual({
            embedding: "",
        });
    });

    test("rejects a missing project file", async () => {
        await expect(
            indexProjectFile(null)
        ).rejects.toThrow("A valid project file is required");

        expect(DocumentChunk.bulkWrite).not.toHaveBeenCalled();
    });

    test("rejects a project file without a project reference", async () => {
        await expect(
            indexProjectFile({
                _id: "file-123",
                content: "Some content",
            })
        ).rejects.toThrow("Project reference is required");
    });

    test("rejects non-string file content", async () => {
        await expect(
            indexProjectFile({
                ...projectFile,
                content: 123,
            })
        ).rejects.toThrow("Project file content must be text");
    });

    test("supports a populated project reference", async () => {
        const populatedFile = {
            ...projectFile,
            content: "Hello DevPilot",
            project: { _id: "project-456" },
        };

        await indexProjectFile(populatedFile);

        const operations = DocumentChunk.bulkWrite.mock.calls[0][0];

        expect(
            operations[0].updateOne.update.$set.project
        ).toBe("project-456");
    });
});
