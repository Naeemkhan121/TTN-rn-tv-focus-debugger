# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.1.0] - 2026-08-16

### Added

- Initial release of `rn-tv-focus-debugger`
- Dev-only focus transition monitoring with throttled logging
- Misconfiguration validators (broken/circular `nextFocus*` chains, missing initial focus, duplicate refs)
- `FocusDebugProvider`, `useTVFocusDebug`, and `withTVFocusDebug` React integrations
- Lite mode for low-end TV QA (warnings only)
- Platform-aware AI prompt templates (`FOCUS_NAVIGATION_DEBUGGER_PROMPT`, `buildFocusDebugPrompt`)
- Unit tests and rapid-key benchmark suite
- GitHub Actions CI for lint and test

[0.1.0]: https://github.com/your-org/rn-tv-focus-debugger/releases/tag/v0.1.0
