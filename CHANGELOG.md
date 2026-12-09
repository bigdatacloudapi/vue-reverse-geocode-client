# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-09 (Unreleased)

### Breaking Changes
- **TypeScript types changed**: Made optional API fields properly optional in `LocationData` and `LocalityInfoEntry` interfaces (`postcode`, `plusCode`, `localityLanguageRequested`, `fips`, `csdCode`, `adminLevel`, `isoName`, `isoCode`)

### Fixed
- Fixed source detection: now correctly maps API's `"ip geolocation"` response to `'ip'` source (was incorrectly comparing against `"ip address"`)
- Added proper cleanup on component unmount to prevent memory leaks and pending requests
- Added AbortSignal to fetch requests for proper cancellation on unmount
- Fixed error handling for HTTP 402 (fair-use violation) with clear, actionable error message
- Corrected fair-use policy URL to working endpoint

### Changed
- **Language default changed to `'en'`** (was incorrectly documented as "browser language")
- Removed `reverseGeocode()` function from exports (was not exported, documented only) to enforce fair-use policy
- Enhanced error messages to include API error descriptions when available
- CI workflow now tests on Node 22.x and 24.x (Node 18 and 20 are end of life)
- Release workflow uses Node 24 for npm trusted publishing (OIDC)
- Updated ban wording: HTTP 402 errors result in temporary IP bans that can be reviewed (not permanent)
- Updated package metadata with homepage, bugs, and correct repository URL

### Added
- LICENSE file (MIT)
- Privacy section in README explaining BigDataCloud's data handling policy
- Comprehensive test suite with recorded fixtures
- CI workflow for automated testing on push and pull requests
- Release workflow with npm trusted publishing (OIDC)
- CHANGELOG.md

## [1.0.1] - 2026-03-22

### Changed
- Minor updates and improvements

## [1.0.0] - 2026-03-18

### Added
- Initial public release
- Vue 3 composable for reverse geocoding with GPS and IP fallback
- TypeScript support with full type definitions
- Nuxt 3 compatibility
