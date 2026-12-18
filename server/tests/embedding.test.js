
import { afterEach, describe, expect, test, vi } from "vitest";

import {
    generateEmbedding,
} from "../src/services/embedding.service.js";

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("Ollama embedding service", () => {
    test("generates a 768-dimensional embedding", async () => {
        const mockEmbedding = Array.from(
            { length: 768 },
            (_, index) => index / 768
        );

        const mockFetch = vi.fn().mockResolvedValue({
            ok: true,
            json: async () => ({
                embeddings: [mockEmbedding],
            }),
        });

        vi.stubGlobal("fetch", mockFetch);

        const embedding = await generateEmbedding(
            "DevPilot AI helps developers understand project code"
        );

        expect(embedding).toHaveLength(768);

        expect(
            embedding.every(
                (value) =>
                    typeof value === "number" &&
                    Number.isFinite(value)
            )
        ).toBe(true);

        expect(mockFetch).toHaveBeenCalledTimes(1);
    });
});
