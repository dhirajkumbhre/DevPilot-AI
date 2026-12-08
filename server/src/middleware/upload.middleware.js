
import multer from "multer";

/*
|--------------------------------------------------------------------------
| Upload Storage
|--------------------------------------------------------------------------
|
| Keep uploaded files in memory temporarily.
| We will save their contents in MongoDB after validation.
|
|--------------------------------------------------------------------------
*/

const storage = multer.memoryStorage();

/*
|--------------------------------------------------------------------------
| Individual File Upload
|--------------------------------------------------------------------------
|
| Maximum:
| - 25 files per request
| - 2 MB per file
|
|--------------------------------------------------------------------------
*/

export const uploadProjectFiles = multer({

    storage,

    limits: {
        files: 25,
        fileSize: 2 * 1024 * 1024,
    },

}).array("files", 25);


/*
|--------------------------------------------------------------------------
| ZIP Project Upload
|--------------------------------------------------------------------------
|
| Maximum ZIP size: 20 MB
|
|--------------------------------------------------------------------------
*/

export const uploadProjectZip = multer({

    storage,

    limits: {
        files: 1,
        fileSize: 20 * 1024 * 1024,
    },

}).single("file");

