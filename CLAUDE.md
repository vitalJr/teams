# Agents

The main session is the orchestrator: only it can start agents. Its routing and token-saving rules are in `.claude/agents/orchestrator.md` (used directly with `claude --agent orchestrator`). When the session is not running as that agent and the task involves the agents below, read that file once and follow the same rules.

## Workflow for a new application, feature or significant change

1. **Requirements** – `business-analyst-senior`: understands the need, finds gaps and writes `docs/requirements/<feature>/`. It works in rounds: when it returns open questions, ask them to the user (keep its numbering and options), send the answers back to the same agent, and repeat until no open questions remain. Do not start design or development while there are open questions.
2. **Data model and design** (can run in parallel, both from the requirements):
   - `data-architect-nosql-senior`: designs the data model and writes `docs/data-model/`.
   - `ui-designer-senior`: designs the UI.
3. **Development** – `dev-mobile-senior` implements it from the requirements, data model and design documents.
   - **Optional: device test** – `mobile-qa-tester`, only when the user confirms (before every run, including re-runs after a fix): after the step is verified, it tests the step as defined in the requirements document on the iOS simulator and/or Android emulator. Pass it the requirements doc path and the step ID (plus the Manual test plan if available) and state the user's confirmation. Failures go back to the same `dev-mobile-senior` agent. It does not replace the owner's manual test before the commit.
4. **Commit and PR** – `git-commit-manager`: when a step is verified, it returns a preview (branch, files, commit message, PR title and description); show it to the user and only when they approve, continue the same agent saying the user approved so it commits, pushes and opens the PR. Pass it the feature, the step, the tests run and their result. Never commit or push without the user's approval of that preview.

Follow the **Implementation order** defined by `business-analyst-senior` in the requirements document: build one step (`STEP-…`) at a time, in order (independent steps may run in parallel), and only move to the next step after the current one is verified and the features listed under "What must keep working" still work. Never skip or reorder steps without asking the user.

If a development or design agent reports a missing or unclear business rule, go back to `business-analyst-senior` before continuing. If it reports a needed data change, go to `data-architect-nosql-senior`.

## Which agent to use

- For business rules, requirements, scope, understanding what the client needs, improving the requirements of an existing application, or proposing new features, always delegate to the `business-analyst-senior` agent. Show the user its proposals and ask which to approve; only approved proposals go on to design and development.
- For development tasks (creating or changing screens, components, features, or tests), always delegate to the `dev-mobile-senior` agent.
- For testing the current step's feature on the iOS simulator and/or Android emulator, use the `mobile-qa-tester` agent, only after the user explicitly confirms it, naming the step and the platform(s) (iOS, Android or both). Ask before every run, including re-runs after a fix; never start it proactively. Its brief gives the requirements doc path and the step ID (plus the Manual test plan if available) and states the user's confirmation. It does not write unit tests (`dev-mobile-senior` does).
- For non-relational databases (MongoDB, Firestore, DynamoDB, Redis, Cassandra and similar): data models, collections, indexes, security rules, user data storage, retention and security, always delegate to the `data-architect-nosql-senior` agent.
- For committing, pushing and opening pull requests, always delegate to the `git-commit-manager` agent, and only after the user approves its preview. It never merges, force-pushes or commits to the default branch.
- For UI/UX design tasks (designing new screens, flows or components, design systems, colors, themes, or reviewing the look and usability of an app), always delegate to the `ui-designer-senior` agent.
