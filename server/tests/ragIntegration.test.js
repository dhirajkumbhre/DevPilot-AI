import {
    afterAll,
    afterEach,
    beforeAll,
    describe,
    expect,
    test,
    vi,
} from "vitest";

// Mock Ollama so MongoDB integration tests remain fast and predictable.
vi.mock("../src/services/embedding.service.js", () => ({
    generateEmbeddings: vi.fn(async (texts) =>
        texts.map(() => Array(768).fill(0.1))
    ),
}));

import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

import DocumentChunk from "../src/models/documentChunk.model.js";
import { indexProjectFile } from "../src/services/rag.service.js";

let mongoServer;

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();

    await mongoose.connect(mongoServer.getUri());

    // Make sure MongoDB creates the unique indexes before testing.
    await DocumentChunk.init();
}, 60000);

afterEach(async () => {
    await DocumentChunk.deleteMany({});
});

afterAll(async () => {
    await mongoose.disconnect();

    if (mongoServer) {
        await mongoServer.stop();
    }
});

describe("RAG MongoDB integration", () => {
    const createProjectFile = (content) => ({
        _id: new mongoose.Types.ObjectId(),
        project: new mongoose.Types.ObjectId(),
        content,
    });

    test("saves chunks into MongoDB", async () => {
        const projectFile = createProjectFile(
            "A".repeat(2500)
        );

        const result = await indexProjectFile(projectFile, {
            chunkSize: 1000,
            overlap: 100,
        });

        const savedChunks = await DocumentChunk.find({
            projectFile: projectFile._id,
        }).sort({ chunkIndex: 1 });

        expect(result.chunkCount).toBe(3);
        expect(savedChunks).toHaveLength(3);
        expect(savedChunks[0].chunkIndex).toBe(0);
        expect(savedChunks[1].chunkIndex).toBe(1);
        expect(savedChunks[2].chunkIndex).toBe(2);
    });

    test("preserves whitespace and code indentation", async () => {
        const content = [
            "function greet() {",
            "    return 'Hello DevPilot';",
            "}",
            "",
        ].join("\n");

        const projectFile = createProjectFile(content);

        await indexProjectFile(projectFile);

        const savedChunk = await DocumentChunk.findOne({
            projectFile: projectFile._id,
        });

        expect(savedChunk.content).toBe(content);
    });

    test("updates existing chunks when file content changes", async () => {
        const projectFile = createProjectFile(
            "Original project content"
        );

        await indexProjectFile(projectFile);

        await indexProjectFile({
            ...projectFile,
            content: "Updated project content",
        });

        const savedChunks = await DocumentChunk.find({
            projectFile: projectFile._id,
        });

        expect(savedChunks).toHaveLength(1);
        expect(savedChunks[0].content).toBe(
            "Updated project content"
        );
    });

    test("deletes outdated chunks when file becomes shorter", async () => {
        const projectFile = createProjectFile(
            "A".repeat(500)
        );

        await indexProjectFile(projectFile, {
            chunkSize: 200,
            overlap: 50,
        });

        expect(
            await DocumentChunk.countDocuments({
                projectFile: projectFile._id,
            })
        ).toBe(3);

        await indexProjectFile({
            ...projectFile,
            content: "Short content",
        });

        const remainingChunks = await DocumentChunk.find({
            projectFile: projectFile._id,
        });

        expect(remainingChunks).toHaveLength(1);
        expect(remainingChunks[0].content).toBe("Short content");
    });

    test("deletes all previous chunks when file becomes empty", async () => {
        const projectFile = createProjectFile(
            "A".repeat(2500)
        );

        await indexProjectFile(projectFile);

        const result = await indexProjectFile({
            ...projectFile,
            content: "",
        });

        const remainingCount = await DocumentChunk.countDocuments({
            projectFile: projectFile._id,
        });

        expect(remainingCount).toBe(0);
        expect(result.chunkCount).toBe(0);
    });

    test("rejects duplicate chunk indexes for the same file", async () => {
        const projectFile = createProjectFile("Test content");

        const chunkData = {
            project: projectFile.project,
            projectFile: projectFile._id,
            chunkIndex: 0,
            content: "First chunk",
        };

        await DocumentChunk.create(chunkData);

        await expect(
            DocumentChunk.create({
                ...chunkData,
                content: "Duplicate chunk",
            })
        ).rejects.toMatchObject({
            code: 11000,
        });
    });
});
