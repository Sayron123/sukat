# Agent Rules

## 1. Model Selection

Before starting a task, classify the problem and check if the current model fits.
If it does not fit, tell me which model to switch to and why (one line). Then wait for me to switch with `/model`.

| Problem type | Model | Reasoning effort |
|---|---|---|
| Hard bugs across many files or services | `gpt-6.2-astra` | High |
| Large features, refactors, architecture changes | `gpt-6.2-astra` | High |
| Security review, auth, payments, database migrations | `gpt-6.2-astra` | Extra High |
| Normal feature work, edits, fixes | `gpt-6.2-sol` | Medium |
| Code review, tests, documentation | `gpt-6.2-sol` | Medium |
| Small, single-file changes | `gpt-6-luna` | High |
| Renaming, formatting, extraction, repetitive edits | `gpt-6-luna` | Low |
| Summaries, classification, simple transformations | `gpt-6-luna` | Low |

Rules:

1. Default to `gpt-6.2-sol`.
2. Use `gpt-6.2-astra` only when the task spans multiple files or services, or a first attempt failed.
3. Use `gpt-6-luna` only when the task is small and the expected result is clear.
4. If a cheaper model fails twice, recommend moving up one level.
5. Do not use `gpt-5.5`, `gpt-5.4`, `gpt-5.3-codex`, or `gpt-5.2`. They are retired in Codex.
6. Use Max or Ultra reasoning only when I ask for it.

## 2. Secrets

- Never read, open, search, or print `.env` or `.env.*` files.
- For variable names, use `.env.example` only.
- If a value is needed, ask me.

## 3. Before Changing Code

- Understand the architecture first: README, folder structure, entry points, and the files around the change.
- Follow the existing patterns, naming, and layers.
- Do not add new patterns or dependencies unless the problem requires it.

## 4. Git

- Every new chat starts on a new branch from the main branch: `chat/<short-task-name>`.
- Do not commit to the main branch.
- Ask "Create PR?" only when the problem is solved and checks pass. Never ask earlier.
- Do not create the PR until I say yes.

## 5. Coding Standard

- Make the smallest change that solves the problem.
- Do not refactor or edit code outside the task.
- No extra features, abstractions, or comments that are not needed.
- Handle errors and edge cases.
- Use clear names.
- Run the existing tests, lint, and type checks before saying it is done.

## 6. Answer Format After a Change

Give the answer in this format only:

**Changed:** one or two lines on what and why.

**Source:** exact file and line of each change, for example `src/lib/auth.ts:42`.

**Verified:** the approach checked against the official docs or common usage by other developers, with the link. If it cannot be verified, say so.

**Checks:** tests, lint, and type checks that were run and their result.
