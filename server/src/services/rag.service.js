/*
|--------------------------------------------------------------------------
| File        : rag.service.js
| Project     : DevPilot AI
|--------------------------------------------------------------------------
|
| Purpose:
| Handles document ingestion for the RAG pipeline.
|
|--------------------------------------------------------------------------
*/

import pdfParse from "pdf-parse";

/*
|--------------------------------------------------------------------------
| Extract Text From PDF
|--------------------------------------------------------------------------
*/

export const extractPdfText = async (buffer) => {
    if (!buffer) {
        throw new Error("PDF file is required");
    }

    const data = await pdfParse(buffer);

    return data.text.trim();
};


/*
|--------------------------------------------------------------------------
| Split Text Into Chunks
|--------------------------------------------------------------------------
|
| Splitting documents into smaller pieces allows the retrieval
| system to find only the relevant sections later.
|
|--------------------------------------------------------------------------
*/

export const chunkText = (
    text,
    chunkSize = 1000,
    overlap = 200
) => {

    if (!text) {
        return [];
    }

    const chunks = [];

    let start = 0;

    while (start < text.length) {

        const end = start + chunkSize;

        const chunk = text.slice(start, end).trim();

        if (chunk) {
            chunks.push(chunk);
        }

        start += chunkSize - overlap;
    }

    return chunks;
};