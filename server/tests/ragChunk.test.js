
import { describe, expect, test } from "vitest";
import { chunkText } from "../src/utils/ragChunk.utils.js";

describe("RAG chunk utility", () => {
    test("returns an empty array for empty content", () => {
        expect(chunkText("")).toEqual([]);
    });

    test("returns an empty array for whitespace-only content", () => {
        expect(chunkText("   \n  ")).toEqual([]);
    });

    test("returns one chunk when text is smaller than chunk size", () => {
        const chunks = chunkText("Hello DevPilot", 100, 10);

        expect(chunks).toEqual(["Hello DevPilot"]);
    });

    test("splits large text into multiple chunks", () => {
        const text = "A".repeat(2500);
        const chunks = chunkText(text, 1000, 100);

        expect(chunks).toHaveLength(3);
        expect(chunks.every(chunk => chunk.length <= 1000)).toBe(true);
    });

    test("maintains the expected overlap between chunks", () => {
        const chunks = chunkText("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 10, 3);

        expect(chunks).toEqual([
            "ABCDEFGHIJ",
            "HIJKLMNOPQ",
            "OPQRSTUVWX",
            "VWXYZ"
        ]);
    });

    test("preserves the original content when overlap is removed", () => {
        const text = "The quick brown fox jumps over the lazy dog.";
        const chunks = chunkText(text, 20, 5);

        const reconstructed = chunks.reduce((result, chunk, index) => {
            return index === 0
                ? chunk
                : result + chunk.slice(5);
        }, "");

        expect(reconstructed).toBe(text);
    });

    test("rejects zero or negative chunk sizes", () => {
        expect(() => chunkText("hello", 0, 0)).toThrow();
        expect(() => chunkText("hello", -10, 0)).toThrow();
    });

    test("rejects non-integer chunk sizes", () => {
        expect(() => chunkText("hello", 2.5, 0)).toThrow();
    });

    test("rejects negative overlap", () => {
        expect(() => chunkText("hello", 10, -1)).toThrow();
    });

    test("rejects overlap equal to or greater than chunk size", () => {
        expect(() => chunkText("hello", 10, 10)).toThrow();
        expect(() => chunkText("hello", 10, 12)).toThrow();
    });

    test("rejects non-string input", () => {
        expect(() => chunkText(null)).toThrow();
        expect(() => chunkText(123)).toThrow();
    });
});
