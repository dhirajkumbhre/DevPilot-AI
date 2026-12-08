
const OLLAMA_URL =
    process.env.OLLAMA_BASE_URL || "http://localhost:11434";

const EMBEDDING_MODEL =
    process.env.OLLAMA_EMBEDDING_MODEL || "nomic-embed-text";

// Generate embeddings for one or more text inputs.
export const generateEmbeddings = async (texts) => {
    if (!Array.isArray(texts) || texts.length === 0) {
        throw new Error("At least one text input is required");
    }

    if (texts.some((text) => typeof text !== "string" || !text.trim())) {
        throw new Error("All embedding inputs must be non-empty strings");
    }

    let response;

    try {
        response = await fetch(`${OLLAMA_URL}/api/embed`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: EMBEDDING_MODEL,
                input: texts,
            }),
        });
    } catch (error) {
        throw new Error(`Ollama connection failed: ${error.message}`);
    }

    if (!response.ok) {
        const errorText = await response.text();

        throw new Error(
            `Ollama embedding request failed: ${errorText}`
        );
    }

    const data = await response.json();
    const embeddings = data.embeddings;

    if (!Array.isArray(embeddings) || embeddings.length !== texts.length) {
        throw new Error("Ollama returned an invalid embedding response");
    }

    const dimensions = embeddings[0]?.length;

    if (
        !dimensions ||
        embeddings.some(
            (vector) =>
                !Array.isArray(vector) ||
                vector.length !== dimensions ||
                vector.some(
                    (value) => typeof value !== "number" || !Number.isFinite(value)
                )
        )
    ) {
        throw new Error("Ollama returned invalid embedding vectors");
    }

    return embeddings;
};

// Generate an embedding for a single query.
export const generateEmbedding = async (text) => {
    const embeddings = await generateEmbeddings([text]);

    return embeddings[0];
};
