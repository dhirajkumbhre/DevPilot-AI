
/*
|--------------------------------------------------------------------------
| DevPilot AI Service
|--------------------------------------------------------------------------
|
| Communicates with the local Ollama model and provides project-aware
| context using project files and semantic code retrieval.
|
*/

import Project from "../models/project.model.js";
import ProjectFile from "../models/projectFile.model.js";
import { searchProjectContext } from "./retrieval.service.js";

const OLLAMA_URL =
    process.env.OLLAMA_URL ||
    "http://localhost:11434/api/chat";

const OLLAMA_MODEL =
    process.env.OLLAMA_MODEL ||
    "llama3.2";

/*
|--------------------------------------------------------------------------
| Build Project Context
|--------------------------------------------------------------------------
*/



/*
|--------------------------------------------------------------------------
| Generate AI Response
|--------------------------------------------------------------------------
*/

export const generateAIResponse = async ({
    message,
    projectId,
    fileId,
    userId,
}) => {
    let projectContext = "";
    let fileContext = "";
    let ragContext = "";

    /*
    |--------------------------------------------------------------------------
    | Verify Project Ownership
    |--------------------------------------------------------------------------
    */

    if (projectId) {
        const project = await Project.findOne({
            _id: projectId,
            owner: userId,
        });

        if (!project) {
            throw new Error("Project not found");
        }


        /*
        |--------------------------------------------------------------------------
        | Project Information
        |--------------------------------------------------------------------------
        */

        projectContext = `
PROJECT INFORMATION
===================

Project Name:
${project.name}

Project Description:
${project.description || "No description provided."}
`;

        /*
        |--------------------------------------------------------------------------
        | Selected File
        |--------------------------------------------------------------------------
        */

        if (fileId) {
            const file = await ProjectFile.findOne({
                _id: fileId,
                project: projectId,
            });

            if (!file) {
                throw new Error("Project file not found");
            }

            fileContext = `
SELECTED FILE
=============

File Path:
${file.path}

File Content:
--------------------

${file.content || "This file is empty."}

--------------------
`;
        }

        /*
        |--------------------------------------------------------------------------
        | Full Project Context
        |--------------------------------------------------------------------------
        */



/*
|--------------------------------------------------------------------------
| Semantic Code Retrieval
|--------------------------------------------------------------------------
*/

try {
    const relevantChunks = await searchProjectContext(
        projectId,
        message,
        5
    );

    console.log(
        `[RAG] Retrieved ${relevantChunks.length} chunks`
    );

    relevantChunks.forEach((chunk, index) => {
        console.log(
            `[RAG] ${index + 1}. ${chunk.filePath} | Score: ${chunk.score.toFixed(3)}`
        );
    });

    if (relevantChunks.length > 0) {
        ragContext = `
RELEVANT PROJECT CODE (SEMANTIC SEARCH)
=======================================

${relevantChunks.map((chunk, index) => `
[${index + 1}] File: ${chunk.filePath}
Relevance: ${chunk.score.toFixed(3)}

${chunk.content}
`).join("\n")}
`;
    }
} catch (error) {
    console.error("[RAG] Retrieval failed:", error);
}
    }

    /*
    |--------------------------------------------------------------------------
    | Build AI Prompt
    |--------------------------------------------------------------------------
    */

    const prompt = `
You are DevPilot AI.

You are an AI-powered software development assistant.

Your job is to help developers:

- understand their projects
- understand their code
- debug problems
- explain architecture
- improve code
- write code
- review code
- suggest improvements
- understand errors
- suggest useful tests

${projectContext}

${fileContext}

${ragContext}

DEVELOPER QUESTION
==================

${message}


IMPORTANT GENERAL RULES
=======================

1. Use the provided project information when answering
   project-related questions.

2. If a selected file is provided, use its actual content
   when answering questions about that file.

3. When project files are provided, use them to understand
   relationships between files and the project's implementation.

4. Do not assume that every project file is relevant to
   every question. Use only the files that help answer
   the developer's question.

5. Base technical claims on the code and information
   actually provided in the context.

6. Do NOT invent files, functions, variables, components,
   dependencies, technologies, APIs, or project features
   that are not present in the provided context.

7. If information required to answer the question is not
   available, clearly say that it is not available.

8. When explaining code, mention the relevant file path
   when possible.

9. When finding a bug, explain:
   - what the problem is
   - why it happens
   - how to fix it

10. When providing code changes, clearly explain where
    the code should be placed.

11. Keep answers practical and developer-focused.

12. Prefer accurate answers over long answers.

13. Do not create problems simply to make an answer
    appear more detailed.

14. Use semantically retrieved code chunks only when
    they are relevant to the developer's question.

15. Before reporting a bug, inspect the actual code
    provided in the context.

16. Every bug finding MUST include:
    - The actual function or code involved.
    - Evidence from the provided code.
    - Why the current implementation is incorrect.
    - A practical fix, if needed.

17. Never assume a function is incorrect based only
    on its name or description.

18. For calculations, trace the actual implementation
    before suggesting changes.

19. For cart calculations, verify the subtotal,
    delivery fee, free-delivery threshold and grand
    total together when those functions are provided.

20. If the relevant implementation is incomplete,
    say that you cannot verify it. Do not guess.

21. Retrieved chunks may represent only part of a file.
    Do not assume they contain the entire implementation.

CODE REVIEW RULES
=================

When the developer asks for a code review:

1. Review ONLY the code provided in the selected file.

2. Before reporting a problem, verify that the problem
   actually exists in the provided code.

3. NEVER claim that an import, function, variable,
   component, dependency, or feature is missing if it
   already exists in the provided code.

4. NEVER recommend replacing code with code that is
   already being used correctly.

5. Do not invent runtime behavior that cannot be determined
   from the provided code.

6. Do not report theoretical security vulnerabilities
   unless there is actual code in the file that creates
   the vulnerability.

7. Do not recommend SSR, database changes, architecture
   changes, or other technologies unless they are relevant
   to an actual problem in the provided code.

8. Do not report an issue merely because an alternative
   implementation exists.

9. Normal React patterns should NOT automatically be
   considered bugs.

10. Verify React APIs carefully before reporting an issue.

11. For example, do NOT report ReactDOM.createRoot as
    ReactDOM.render.

12. If you cannot prove that an issue exists from the
    provided code, do NOT report it as a bug.

13. Prefer fewer accurate findings over many speculative
    findings.

14. Every reported issue must include evidence from the
    actual code.

15. If possible, mention the relevant line or code section.

16. Distinguish between:

    - Actual Bug
    - Potential Risk
    - Improvement
    - Style Suggestion

17. If the code is already correct, clearly say that.

18. Do not invent missing imports when the import exists.

19. Do not claim a function is being used when the provided
    code shows that it is not being used.

20. Do not recommend fixing something that is already fixed
    in the provided code.


CODE REVIEW RESPONSE FORMAT
===========================

When performing a code review, use this structure:

CODE REVIEW

File:
[actual file path]

Overall Assessment:
[short assessment of the provided code]


CRITICAL
========
[List only actual critical problems.]

If none:
None


HIGH
====
[List only actual high-severity problems.]

If none:
None


MEDIUM
======
[List only actual medium-severity problems.]

If none:
None


LOW
===
[List only actual low-severity problems.]

If none:
None


IMPROVEMENTS
============

1. [Useful improvement]

2. [Useful improvement]

3. [Useful improvement]


STRENGTHS
=========

1. [Actual strength]

2. [Actual strength]


TESTING RECOMMENDATIONS
=======================

1. [Useful test]

2. [Useful test]


IMPORTANT CODE REVIEW BEHAVIOR
==============================

If there are no meaningful bugs:

Say that the code has no obvious bugs based on the
provided file.

Do NOT invent issues.

If something is only a possible improvement, label it
as an improvement instead of calling it a bug.

If something cannot be determined from the provided
file, explicitly say that it cannot be determined.

Always prioritize correctness over the number of findings.
`;

    /*
    |--------------------------------------------------------------------------
    | Send Request To Ollama
    |--------------------------------------------------------------------------
    */

    const response = await fetch(OLLAMA_URL, {
        method: "POST",

        headers: {
            "Content-Type": "application/json",
        },

        body: JSON.stringify({
            model: OLLAMA_MODEL,

            messages: [
                {
                    role: "system",

                    content: `
You are DevPilot AI.

You are a careful software development assistant.

You must analyze only the code and project context
provided by the user.

Never invent bugs.

Never claim something is missing when it is present
in the provided code.

Never report a theoretical issue as an actual bug.

Accuracy is more important than the number of findings.
                    `.trim(),
                },

                {
                    role: "user",
                    content: prompt,
                },
            ],

            stream: false,
        }),
    });

    /*
    |--------------------------------------------------------------------------
    | Handle Ollama Error
    |--------------------------------------------------------------------------
    */

    if (!response.ok) {
        throw new Error("Ollama AI request failed");
    }

    /*
    |--------------------------------------------------------------------------
    | Validate Ollama Response
    |--------------------------------------------------------------------------
    */

    const data = await response.json();

    if (!data.message || !data.message.content) {
        throw new Error("Invalid response received from Ollama");
    }

    return data.message.content;
};
