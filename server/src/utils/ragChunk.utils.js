/*
|--------------------------------------------------------------------------
| RAG Chunk Utility
|--------------------------------------------------------------------------
|
| Breaks project files into smaller pieces before they are embedded.
|
| Keeping chunks reasonably small makes retrieval more useful because
| the AI can work with the relevant part of a file instead of the
| entire file every time.
|
|--------------------------------------------------------------------------
*/

export const chunkText = (
    text,
    chunkSize = 1200,
    overlap = 200
) => {

    if (!text || !text.trim()) {
        return [];
    }

    if (chunkSize <= 0) {
        throw new Error("chunkSize must be greater than 0");
    }

    if (overlap < 0 || overlap >= chunkSize) {
        throw new Error(
            "overlap must be smaller than chunkSize"
        );
    }

    const chunks = [];

    let start = 0;

    while (start < text.length) {

        const end = Math.min(
            start + chunkSize,
            text.length
        );

        const chunk = text
            .slice(start, end)
            .trim();

        if (chunk) {
            chunks.push(chunk);
        }

        if (end >= text.length) {
            break;
        }

        start = end - overlap;
    }

    return chunks;
};