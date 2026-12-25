# API Automation Template (Newman / Postman, Node)

A reusable framework for running Postman collections with Newman across multiple workspaces and environments, with optional Xray Cloud result reporting, HTML reports and a test coverage dashboard.

**Tested with Node versions:** 18.x, 22.x

## Using this template

1. **Create your repo** from this template (or copy the folder) and run `npm install` inside `src/com/domain/systems`, then `npx playwright install chromium`.
2. **Rename the package path if desired.** The code lives in `src/com/domain/systems`. If you rename `domain`, update `testCoverageDashboard.cjs` (`SERVICES_BASE`) and the paths in `.github/workflows/*.yml`.
3. **Define your workspaces.** Each workspace is a folder under `src/com/domain/systems/services/<Workspace>/` with `postman-Collections/`, `environment/`, `data/<MFA|MFB|MFD>/` and `exe_priority_set/`. `Application2` contains a working sample; the other folders are empty skeletons (`.gitkeep`). Rename, add or remove workspaces as needed, and add a matching `<Workspace>.bat` and entry in `testCoverageDashboard.cjs` (`SERVICES`).
4. **Add environment files.** For each workspace copy `src/com/domain/systems/env/<Workspace>/.env.<ENV>.example` to `.env.<ENV>` and fill in `URL`, `IDP`, `User`, `Password`, `stickysessioncookieName`. Real `.env.*` files are gitignored.
5. **Add your Postman collections and environments.** Export them into `postman-Collections/` and `environment/`. Use placeholders for anything secret and keep real values out of git (inject them at run time).
6. **Describe the run in `exe_priority_set/<ENV>.xlsx`.** One sheet per run type (e.g. `Regression`). Header row, then one row per collection folder with columns: `apiname` (collection folder name), `jsonPath`, `dataPath`, `envPath`, `globalEnvPath`, `Run` (`YES` to execute), `ticketId` (Xray Test Execution key). Paths are relative to `src/com/domain/systems`. See `services/Application2/exe_priority_set/SAMPLEQA.xlsx`.
7. **Tag assertions with test keys.** Name each `pm.test` as `"<description> || PROJ-123"`; the part after `||` is the Xray test key reported by the runner.
8. **Configure secrets** (see below) and run locally or via GitHub Actions.

### Running the sample

```bash
cd src/com/domain/systems
node ./utility/createToken.js Application2 SAMPLEQA Regression
node ./runner/report-postman-results.js Application2
```
`createToken.js` logs into the app with Playwright, captures the access token into `global_environment/workspace.postman_globals_cookie.json` and then launches `runner/execution.js` while the session is still open. The sample points at `*.example.invalid` hosts, so you must replace them with real values first.

## Naming convention

Workspaces are generic placeholders `Application1` ... `Application7`. Rename them to your real applications. The name appears in these places, which must stay in sync:

| Where | Item |
|---|---|
| `src/com/domain/systems/<ApplicationN>.bat` | launcher that passes the name to `createToken.js` and `report-postman-results.js` |
| `src/com/domain/systems/env/<ApplicationN>/` | `.env.<ENV>.example` login details |
| `src/com/domain/systems/services/<ApplicationN>/` | `data/`, `environment/`, `exe_priority_set/`, `postman-Collections/` |
| `.github/workflows/manual-run.yml` | `Workspace` input options and default |
| `.github/workflows/scheduled-run.yml` | `matrix.include` entries |
| `testCoverageDashboard.cjs` | `SERVICES` keys, names and descriptions |
| `exe_priority_set/<ENV>.xlsx` | path columns (`jsonPath`, `dataPath`, `envPath`) reference `services/<ApplicationN>/...` |

### Adding a new application

1. Copy `services/Application1/` to `services/<NewApp>/` and `env/Application1/` to `env/<NewApp>/`.
2. Copy `Application1.bat` to `<NewApp>.bat` and replace the name in both `node` lines.
3. Add the name to the workflow inputs/matrix and to `SERVICES` in `testCoverageDashboard.cjs`.
4. Add collections, environments and data, then update the paths in `exe_priority_set/<ENV>.xlsx`.
5. Create `env/<NewApp>/.env.<ENV>` from the `.example` files.

## Folder structure

- `utility/` - `createToken.js` (login and token capture, then runs the collection) and `createSessionCookie.js` (session cookie variant).
- `global_environment/` - Postman globals file updated at run time with the token / cookies.
- `env/<Workspace>/` - per-environment login details (`.env.<ENV>`; only `.example` files are committed).
- `runner/` - `execution.js` (runs the collections with Newman, reports to Xray) and `report-postman-results.js` (consolidated HTML report), plus report templates.
- `custom-reporters/` - local Newman reporter that reloads the globals file between requests.
- `services/<Workspace>/` - `data/`, `environment/`, `postman-Collections/`, `exe_priority_set/`.
- `.github/workflows/` - `manual-run.yml`, `scheduled-run.yml`, `test-coverage-dashboard.yml`.

## Secrets

Local runs load Xray Cloud credentials from `.env.local` at the repo root:

```bash
cp .env.local.example .env.local
```
```
XRAY_CLIENT_ID=<your-xray-client-id>
XRAY_CLIENT_SECRET=<your-xray-client-secret>
```

| Variable | Purpose |
|---|---|
| `XRAY_CLIENT_ID` | Xray Cloud API client ID |
| `XRAY_CLIENT_SECRET` | Xray Cloud API client secret |

Never commit `.env.local` or real `.env.<ENV>` files.

For GitHub Actions define repository secrets `XRAY_CLIENT_ID`, `XRAY_CLIENT_SECRET`, `MAIL_USERNAME`, `MAIL_PASSWORD` and repository variables `MAIL_SERVER`, `NOTIFY_TO`, `NOTIFY_FROM`. The workflows target a self-hosted Windows runner (`runs-on: [self-hosted, windows]`); adjust as needed.

## Workflows

- `manual-run.yml` - run one workspace/environment on demand.
- `scheduled-run.yml` - daily matrix run; edit the `matrix.include` list.
- `test-coverage-dashboard.yml` - weekly coverage dashboard generation.

## Test coverage dashboard

`node testCoverageDashboard.cjs` scans collections, data files and environments for the workspaces listed in `SERVICES` and writes `reports/coverage/dashboard.html` and `coverage-summary.json`.

## Execution commands

```bash
node ./utility/createToken.js <Workspace> <ENV> Regression
node ./runner/execution.js <Workspace> <ENV> Regression
node ./runner/report-postman-results.js <Workspace>
```
`<Workspace>` is the folder under `services/` and `env/`; `<ENV>` is both the `.env.<ENV>` suffix and the `exe_priority_set/<ENV>.xlsx` file name; the third argument is the sheet name. See `Application2.bat` for an example wrapper.
