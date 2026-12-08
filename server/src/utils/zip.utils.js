
import yauzl from "yauzl";

/*
|--------------------------------------------------------------------------
| ZIP Upload Limits
|--------------------------------------------------------------------------
*/

const MAX_FILES = 500;
const MAX_FILE_SIZE = 2 * 1024 * 1024;
const MAX_TOTAL_SIZE = 20 * 1024 * 1024;

/*
|--------------------------------------------------------------------------
| Folders That Should Not Be Uploaded
|--------------------------------------------------------------------------
|
| These folders contain dependencies, generated files,
| or version-control data rather than useful source code.
|
|--------------------------------------------------------------------------
*/

const IGNORED_FOLDERS = new Set([
    "node_modules",
    ".git",
    "dist",
    "build",
    "coverage",
    ".next",
    ".nuxt",
    ".venv",
    "venv",
    "__pycache__",
    "vendor",
]);

/*
|--------------------------------------------------------------------------
| Sensitive Files That Should Not Be Uploaded
|--------------------------------------------------------------------------
*/

const isSensitiveFile = (filePath) => {
    const fileName = filePath.split("/").pop().toLowerCase();

    return (
        fileName === ".env" ||
        fileName.startsWith(".env.") ||
        fileName.endsWith(".pem") ||
        fileName.endsWith(".key") ||
        fileName.includes("credentials") ||
        fileName.includes("secrets")
    );
};

/*
|--------------------------------------------------------------------------
| Validate ZIP File Path
|--------------------------------------------------------------------------
|
| Prevents unsafe paths such as:
| ../../outside.txt
| C:/Windows/file.txt
| /root/file.txt
|
|--------------------------------------------------------------------------
*/

const validateFilePath = (filePath) => {

    if (
        !filePath ||
        filePath.includes("\0") ||
        filePath.includes("\\") ||
        filePath.startsWith("/") ||
        /^[a-zA-Z]:/.test(filePath)
    ) {
        return false;
    }

    const parts = filePath.split("/");

    return parts.every(
        (part) =>
            part !== "" &&
            part !== "." &&
            part !== ".."
    );
};

/*
|--------------------------------------------------------------------------
| Check Whether a Folder Should Be Ignored
|--------------------------------------------------------------------------
*/

const shouldIgnoreFile = (filePath) => {

    const parts = filePath.split("/");

    return parts.some(
        (part) => IGNORED_FOLDERS.has(part)
    ) || isSensitiveFile(filePath);
};

/*
|--------------------------------------------------------------------------
| Read ZIP Entry Content
|--------------------------------------------------------------------------
*/

const readEntryContent = (zipFile, entry) => {

    return new Promise((resolve, reject) => {

        zipFile.openReadStream(
            entry,
            (error, stream) => {

                if (error) {
                    reject(error);
                    return;
                }

                const chunks = [];
                let totalSize = 0;

                stream.on("data", (chunk) => {

                    totalSize += chunk.length;

                    if (totalSize > MAX_FILE_SIZE) {
                        stream.destroy(
                            new Error("File exceeds the allowed size")
                        );
                        return;
                    }

                    chunks.push(chunk);

                });

                stream.on("error", reject);

                stream.on("end", () => {

                    const buffer = Buffer.concat(chunks);

                    // Skip binary files containing null bytes.
                    if (buffer.includes(0)) {
                        resolve(null);
                        return;
                    }

                    const content = buffer.toString("utf8");

                    // Avoid storing files that are not valid UTF-8 text.
                    if (content.includes("\uFFFD")) {
                        resolve(null);
                        return;
                    }

                    resolve(content);

                });

            }
        );

    });

};

/*
|--------------------------------------------------------------------------
| Extract Project Files From ZIP Buffer
|--------------------------------------------------------------------------
|
| Returns:
|
| [
|   {
|     path: "src/App.jsx",
|     content: "..."
|   }
| ]
|
|--------------------------------------------------------------------------
*/

export const extractProjectZip = async (buffer) => {

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new Error("A valid ZIP file is required");
    }

    return new Promise((resolve, reject) => {

        yauzl.fromBuffer(
            buffer,
            {
                lazyEntries: true,
                validateEntrySizes: true,
                strictFileNames: true,
            },
            (error, zipFile) => {

                if (error) {
                    reject(new Error("Invalid or unreadable ZIP file"));
                    return;
                }

                const files = [];

                let totalSize = 0;
                let entryCount = 0;
                let settled = false;

                const fail = (message) => {

                    if (settled) return;

                    settled = true;
                    zipFile.close();

                    reject(new Error(message));

                };

                zipFile.on("error", () => {
                    fail("Failed to read ZIP file");
                });

                zipFile.on("end", () => {

                    if (settled) return;

                    settled = true;

                    resolve(files);

                });

                zipFile.on("entry", async (entry) => {

                    if (settled) return;

                    try {

                        entryCount++;

                        if (entryCount > MAX_FILES * 2) {
                            fail("ZIP contains too many entries");
                            return;
                        }

                        const filePath = entry.fileName;

                        // Skip directory entries.
                        if (filePath.endsWith("/")) {
                            zipFile.readEntry();
                            return;
                        }

                        if (!validateFilePath(filePath)) {
                            fail("ZIP contains an unsafe file path");
                            return;
                        }

                        if (shouldIgnoreFile(filePath)) {
                            zipFile.readEntry();
                            return;
                        }

                        if (entry.uncompressedSize > MAX_FILE_SIZE) {
                            fail("A ZIP file entry exceeds the 2 MB limit");
                            return;
                        }

                        totalSize += entry.uncompressedSize;

                        if (totalSize > MAX_TOTAL_SIZE) {
                            fail("Extracted project exceeds the 20 MB limit");
                            return;
                        }

                        if (files.length >= MAX_FILES) {
                            fail("Project contains too many files");
                            return;
                        }

                        const content = await readEntryContent(
                            zipFile,
                            entry
                        );

                        if (content !== null) {

                            files.push({
                                path: filePath,
                                content,
                            });

                        }

                        zipFile.readEntry();

                    } catch (error) {

                        fail(
                            error.message ||
                            "Failed to extract ZIP entry"
                        );

                    }

                });

                zipFile.readEntry();

            }
        );

    });

};
