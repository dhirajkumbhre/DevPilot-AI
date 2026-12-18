
export const chunkText = (
    text,
    chunkSize = 1200,
    overlap = 200
) => {
    if (typeof text !== "string") {
        throw new Error("Text must be a string");
    }

    if (!Number.isInteger(chunkSize) || chunkSize <= 0) {
        throw new Error("chunkSize must be a positive integer");
    }

    if (
        !Number.isInteger(overlap) ||
        overlap < 0 ||
        overlap >= chunkSize
    ) {
        throw new Error(
            "overlap must be a non-negative integer smaller than chunkSize"
        );
    }

    if (!text.trim()) {
        return [];
    }

    const chunks = [];
    let start = 0;

    while (start < text.length) {
        const end = Math.min(start + chunkSize, text.length);

        // Preserve whitespace so the original content can be reconstructed.
        const chunk = text.slice(start, end);

        if (chunk.trim()) {
            chunks.push(chunk);
        }

        if (end >= text.length) {
            break;
        }

        start = end - overlap;
    }

    return chunks;
};
