# Contributing

Use feature branches and PRs; never commit implementation directly to main. Include the problem, behavior, requirement IDs, exact commit, checks and known limitations. Run the README checks after relevant changes. Use deterministic injected fixtures for difficult rules and failure paths; keep fixtures out of production bundles. Do not replace browser tests with assertions of internal implementation.

CEO coordinates independent QA/Architect review and authorized integration. Opening a PR is not delivery. Never self-approve or merge without the required independent authorization. No production deployment or hosting connection is implied by a merge.

Source is separated into pure immutable game rules, disposable browser sessions, app navigation and platform adapters. Keep resource registration within AttemptScope. Every async continuation checks attempt ownership before effects; initialization also checks the shared deadline. Register cleanup before activating resources. Do not put session effects at module scope.
