import {
    describe,
    expect,
    test,
} from "vitest";

import {
    chunkText,
} from "../src/utils/ragChunk.utils.js";


describe("RAG chunk utility", () => {

    test("returns empty array for empty content", () => {

        expect(
            chunkText("")
        ).toEqual([]);

    });


    test("splits large text into multiple chunks", () => {

        const text =
            "A".repeat(2500);

        const chunks =
            chunkText(text, 1000, 100);

        expect(chunks.length)
            .toBeGreaterThan(1);

    });


    test("preserves all content across chunks", () => {

        const text =
            "The quick brown fox jumps over the lazy dog.";

        const chunks =
            chunkText(text, 20, 5);

        expect(chunks.join(""))
            .toContain("The quick brown fox");

    });


    test("rejects invalid overlap", () => {

        expect(() =>
            chunkText("hello world", 10, 10)
        ).toThrow();

    });

});