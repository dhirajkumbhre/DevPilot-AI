import { describe, expect, test } from "vitest";
import { cosineSimilarity } from "../src/utils/cosineSimilarity.utils.js";

describe("cosineSimilarity", () => {
    test("returns 1 for identical vectors", () => {
        expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1);
    });

    test("returns 0 for perpendicular vectors", () => {
        expect(cosineSimilarity([1, 0], [0, 1])).toBe(0);
    });

    test("returns -1 for opposite vectors", () => {
        expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1);
    });

    test("returns 0 when either vector has zero magnitude", () => {
        expect(cosineSimilarity([0, 0], [1, 2])).toBe(0);
    });

    test("rejects vectors with different lengths", () => {
        expect(() => cosineSimilarity([1, 2], [1])).toThrow();
    });

    test("rejects invalid vector values", () => {
        expect(() => cosineSimilarity([1, NaN], [1, 2])).toThrow();
    });
});