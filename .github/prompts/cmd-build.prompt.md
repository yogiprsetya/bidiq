---
name: cmd-build
description: Implement tasks incrementally — build, test, verify, write commit message.
---

Invoke the incremental-implementation skill alongside test-driven-development.

Pick the next pending task from the plan. Then:

1. Read the task's acceptance criteria (print task number)
2. Load relevant context (existing code, patterns, types)
3. Write a failing test for the expected behavior (RED)
4. Implement the minimum code to pass the test (GREEN)
5. Run the full test suite to check for regressions
6. Run the build to verify compilation
7. Write a descriptive commit message
8. Mark the task complete and stop

Additional skill (pick if relate only):

- Frontend related task -> `anti-slop`
- Backend related task -> `api-and-interface-design`
- API integration -> `swr`

If any step fails, follow the debugging-and-error-recovery skill.
Always run code-simplification skill if all step success.

Task file `.docs/todo.md` (Ignore line 5-59) and `.docs/plan.md` (Ignore line 20-56).
