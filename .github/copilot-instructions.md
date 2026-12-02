# Copilot Instructions: Create and Vary a Licence

## Repository Overview

**Purpose**: User interface service for creating and varying licences for people leaving prison. This is a UK Ministry of Justice HMPPS (Her Majesty's Prison & Probation Service) application.

**Tech Stack**: Node.js 26, TypeScript, Express.js, Nunjucks templates, Jest, Cypress, Docker, GitHub Actions
**Size**: ~1000+ TypeScript files across server, integration tests, and Cypress tests
**Architecture**: MVC pattern with RESTful API clients connecting to multiple backend services

## Critical Build Information

### Prerequisites
- **Node.js**: Version 26.x (specified in package.json engines)
- **npm**: Version 12.x (specified in package.json engines)
- Use `nvm install --latest-npm` to ensure correct versions

### Build Commands (ALWAYS RUN IN THIS ORDER)

1. **Install dependencies**: `npm run setup` (NOT `npm install`)
   - This runs `npm ci`
   - The GitHub Actions pipeline uses this command
   - NEVER use `npm install` in CI or production builds

2. **Build the application**: `npm run build`
   - Removes `dist/` folder
   - Compiles SASS to CSS via `./bin/build-css.sh`
   - Compiles TypeScript to JavaScript
   - Copies Nunjucks views to `dist/server/views/`
   - **Always run this before testing or starting the app**

3. **Type checking**: `npm run typecheck` (runs `tsc` without emitting files)

4. **Linting**: `npm run lint`
   - Uses ESLint with `@ministryofjustice/eslint-config-hmpps`
   - Caches results, max 0 warnings allowed
   - **Lint check runs AFTER build in CI** (integration tests depend on compiled TypeScript)

### Test Commands

**Unit Tests (Jest)**:
- `npm run test` - Runs all Jest unit tests (maxWorkers=50%)
- `npm run test:ci` - CI version (maxWorkers=2, with coverage), only runs `/server/.*` tests
- Tests output to `test_results/jest/` and `test_results/unit-test-reports.html`
- Coverage reports to `coverage/coverage-final.json`

**Integration Tests (Cypress)**:

Prerequisites - start Docker services FIRST:
```bash
docker compose -f docker-compose-test.yml pull
docker compose -f docker-compose-test.yml up -d
```

This starts: redis, wiremock (port 9091), gotenberg (port 3002)

Then:
```bash
npm run build  # REQUIRED before integration tests
npm run start-feature  # Starts app with feature.env settings, uses wiremock
npm run int-test  # Runs Cypress headless
# OR
npm run int-test-ui  # Opens Cypress UI
```

**Gotenberg Integration Test**:
```bash
docker compose up -d  # Starts local redis & gotenberg only
npm run integrationTest  # Runs gotenbergIntegration.test.ts
```
Note: This test is NOT run in CI currently.

### Running Locally

**Local Development** (requires VPN):
1. Start required containers: `docker compose up -d` (redis, gotenberg)
2. Create `.env` file: Run `./create-env-file.sh` (fetches secrets from k8s dev namespace)
3. Start dev server: `npm run start:dev`
   - Runs concurrent watch processes for views, TypeScript, Node, and SASS
   - Uses `.env` file, connects to DEV environment APIs

**Feature Testing** (for integration tests):
- Uses `feature.env` file with wiremock endpoints
- Start with: `npm run start-feature` or `npm run start-feature:dev`

## Project Structure

### Root Files
- `server.ts` - Application entry point, initializes app insights, starts Express server
- `logger.ts` - Bunyan logger configuration
- `package.json` - Dependencies and npm scripts
- `tsconfig.json` - TypeScript config extending @tsconfig/node26
- `eslint.config.mjs` - ESLint configuration
- `jest.setup.ts` - Jest setup (imports reflect-metadata)
- `cypress.config.ts` - Cypress E2E test configuration
- `docker-compose.yml` - Local dev containers (redis, gotenberg)
- `docker-compose-test.yml` - Integration test containers (redis, wiremock, gotenberg)
- `Dockerfile` - Multi-stage build for deployment

### Shell Scripts
- `bin/build-css.sh` - Compiles SASS with load paths for govuk-frontend, MOJ frontend, and DPR frontend
- `create-env-file.sh` - Fetches secrets from kubernetes dev namespace for local development
- `generate-api-types.sh` - Regenerate TypeScript types from OpenAPI specs (targets: licence, delius, prison, prison-register, prisoner-offender-search, all)

### Server Directory (`server/`)

**Core Files**:
- `app.ts` - Express app factory, sets up middleware, routes, error handling
- `index.ts` - Exports app factory
- `config.ts` - Environment variable configuration with production requirement checks
- `errorHandler.ts` - Express error handling middleware
- `applicationInfo.ts` - Build and git info for health endpoints

**Key Subdirectories**:
- `@types/` - Generated TypeScript definitions from external API OpenAPI specs
- `authentication/` - OAuth2 passport strategy
- `config/` - Feature flags and environment-specific configuration
- `data/` - API clients (licenceApiClient, prisonApiClient, deliusClient, manageUsersApiClient, etc.), Redis client
- `enumeration/` - Enums for licence types, status codes, roles
- `licences/` - Core licence domain logic
- `middleware/` - Express middleware (auth, session, security, CSRF, health checks)
- `routes/` - Route handlers organized by feature (creatingLicences, varyingLicences, approvingLicences, etc.)
- `services/` - Business logic services (licenceService, prisonerService, conditionService, etc.)
- `utils/` - Utilities (PDF renderer via Gotenberg, Nunjucks setup, Azure App Insights)
- `validators/` - Request validation using class-validator
- `views/` - Nunjucks templates (layout.njk, pages/, partials/, customComponents/)

### Test Directories
- `integration_tests/` - Cypress integration tests and wiremock mocks
  - `integration/` - Cypress test specs
  - `mockApis/` - Wiremock stub configurations
  - `pages/` - Cypress page objects
- `test_results/` - Test output (Jest HTML reports, Cypress screenshots/videos)

### Deployment
- `helm_deploy/` - Kubernetes helm charts for dev, preprod, prod, test1, test2 environments

## CI/CD Pipeline (GitHub Actions)

**Configuration**: `.github/workflows/pipeline.yml` (reusable workflows from `ministryofjustice/hmpps-github-actions`)

**Workflow**: pipeline
1. `node_build`: runs `npm run setup`, then builds and lints
2. `node_unit_tests`: runs the unit tests
3. `node_integration_tests` (`integration_tests.yml`):
   - Starts redis (and wiremock) and runs `npm run start-feature` in the background
   - Runs `npm run int-test`
4. `helm_lint`: lints the helm charts for dev, preprod and prod
5. Docker build and deployment: deploy to dev, then preprod and prod (approval required)

Security scans (CodeQL, Snyk, Veracode, npm dependency audit) run in separate workflows.

**Important**: The pipeline does NOT run the Gotenberg integration test.

## Key Dependencies & External Services

**Backend Services** (configured in `server/config.ts`):
- hmpps-auth - Authentication/authorization
- create-and-vary-a-licence-api - Licence data API
- prison-api - Prison data
- prisoner-offender-search - Prisoner search
- create-and-vary-a-licence-and-delius - Delius (probation) data
- manage-users-api - User details
- token-verification-api - Token verification
- prison-register - Prison information
- gotenberg - HTML to PDF conversion

**Frontend Libraries**:
- govuk-frontend 6.6.0
- @ministryofjustice/frontend 11.1.0
- @ministryofjustice/hmpps-digital-prison-reporting-frontend 9.14.2

## Common Gotchas & Workarounds

1. **Always run `npm run setup` not `npm install`**: The setup script runs additional security checks.

2. **Build before integration tests**: Integration test code depends on compiled TypeScript from dist/.

3. **Linting runs after build**: This is intentional - integration test code references compiled types.

4. **Wiremock port**: Integration tests use port 9091 for wiremock (configured in docker-compose-test.yml).

5. **Gotenberg host resolution**:
   - Mac/Windows: Uses `host.docker.internal` automatically
   - Linux: Requires `extra_hosts` in docker-compose.yml (already configured)

6. **Generated API types**: Run `./generate-api-types.sh <target>` (hey-api; `--local` is licence only). ESLint `--fix` runs automatically. If lint still fails, manually:
   - Add `eslint-disable camelcase` for non-camelCase properties
   - Remove or ignore empty interfaces

7. **Redis required**: Redis is required even for local dev (session store and token caching).

8. **VPN required for local dev**: Connecting to DEV environment APIs requires VPN access.

9. **Environment files**:
    - `.env` for local dev (created by `create-env-file.sh`)
    - `feature.env` for integration tests (already in repo)

## Validation Checklist

Before submitting code changes:
1. ✅ Run `npm run typecheck` - Must pass with no errors
2. ✅ Run `npm run lint` - Must pass with 0 warnings
3. ✅ Run `npm run build` - Must complete successfully
4. ✅ Run `npm run test` - All unit tests must pass
5. ✅ Run integration tests if modifying routes/views:
   - Start `docker compose -f docker-compose-test.yml up -d`
   - Run `npm run build && npm run start-feature` in one terminal
   - Run `npm run int-test` in another terminal
6. ✅ Check that no new TODO/FIXME comments are added without explanation

## Trust These Instructions

These instructions are comprehensive and validated. Only search for additional information if:
- You encounter an error not documented here
- You need to understand implementation details of a specific module
- The instructions appear outdated (check file modification dates)

For most tasks, these instructions contain everything you need to successfully build, test, and validate changes to this repository.
