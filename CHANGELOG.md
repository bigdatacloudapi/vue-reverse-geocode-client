# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.2] - 2026-12-09 (Unreleased)

### Fixed
- Fixed source detection: now correctly maps API's `"ip geolocation"` response to `'ip'` source (was incorrectly comparing against `"ip address"`)
- Added proper cleanup on component unmount to prevent memory leaks and pending requests
- Fixed error handling for HTTP 402 (fair-use violation) with clear, actionable error message
- Made optional API fields properly optional in TypeScript types (`postcode`, `plusCode`, `localityLanguageRequested`, `fips`, `csdCode`, `adminLevel`, `isoName`, `isoCode`)

### Changed
- Removed `reverseGeocode()` function from exports (was not exported, documented only) to enforce fair-use policy
- Enhanced error messages to include API error descriptions when available
- CI workflow now tests on Node 20.x and 22.x only (Vitest requires Node 20+)

### Added
- LICENSE file (MIT)
- Privacy section in README explaining BigDataCloud's data handling policy
- Comprehensive test suite with recorded fixtures
- CI workflow for automated testing on push and pull requests
- Release workflow with npm trusted publishing (OIDC)
- CHANGELOG.md

## [1.0.1] - 2026-12-08

### Added
- Initial public release
- Vue 3 composable for reverse geocoding with GPS and IP fallback
- TypeScript support with full type definitions
- Nuxt 3 compatibility
