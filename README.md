<p align="center"><img src="build/icon.png" width="96" alt=""></p>

# QA Forge

**A free Windows desktop app that takes you from complete beginner to job-ready QA engineer.**

It combines a *roadmap* (what to learn, in what order, with free resources) with *hands-on tracks* (135 exercises from Beginner to Advanced that unlock one by one, each checked by real tests) and *real-world projects* (5 products you test end to end), and everything runs locally on your PC:

| Track | What you practise |
|---|---|
| Testing Fundamentals | QA basics, SDLC/STLC, test design techniques, bug reports, an ISTQB-style mock exam |
| Reading Specs Like a QA | Read BRDs, user stories, wireframes, API contracts, data dictionaries, compliance and security rules, restate them in plain words, turn them into tests |
| Python for QA | Python basics, then pytest-style tests graded by **mutation testing** |
| JavaScript for QA | JS basics, async, Jest-style tests |
| TypeScript for QA | Types for testers, typed test code |
| SQL with PostgreSQL | Real PostgreSQL 17 built in: SELECT → JOIN → data-quality checks |
| NoSQL with MongoDB | Real MongoDB 7 built in: find, operators, aggregation |
| Playwright | UI & API automation (JS / TS / Python) against a built-in demo shop with hidden bugs |
| QA in the Real World | HTTP and APIs, auth and security, CI and flaky tests, performance, accessibility, interview practice |

### Projects

Five guided projects follow the real QA workflow, **Plan → Design → Execute → Report**. You read the product's source documents, build a test plan, design test cases, run them against the app and both databases (PostgreSQL and MongoDB), log the bugs you find and write the summary report, and the project page draws it all as you go.

| Project | Type | What you test |
|---|---|---|
| ShopEasy | Web UI | The built-in shop: login, cart and checkout with Playwright, order and review data |
| PocketBank | Mobile UI | A banking app: devices and OS coverage, fees with banker's rounding, ledgers, sessions, crash logs |
| GovImage | API service | A government photo API: validation, roles and permissions, privacy masking, audit trail |
| StayWell | Web + API | Hotel booking: life cycle states, dates and time zones, refunds, double bookings |
| CareClinic | Data & backend | A patient-record migration from PostgreSQL to MongoDB: reconciliation and data quality |

## Install

1. Download **`QA-Forge-Setup-x.y.z.exe`** from the [website](https://simnew1228-dot.github.io/qa-forge/) or [Releases](https://github.com/simnew1228-dot/qa-forge/releases).
2. Run it. Windows SmartScreen may say *"Windows protected your PC"* because the app is not code-signed: click **More info → Run anyway**.
3. The setup wizard prepares PostgreSQL, MongoDB, Python (optional) and the browser. Every step can be retried or skipped.

The installer can be shared directly (e.g. via Telegram). Updates install from inside the app: **Settings → Check for updates → Download → Restart & install**. Progress and databases are kept.

### Requirements
- Windows 10/11 64-bit
- ~600 MB free disk space
- Microsoft Edge (pre-installed on Windows) for Playwright exercises
- Python 3.9+ only for the Python track (the wizard can install it with `winget`)

## Develop

```powershell
npm install
npm start            # run from source
npm run check        # validate the learning content
npm run selftest     # start services and run every reference solution
npm run dist         # build the installer into dist/
```

## Release a new version

1. Bump `version` in `package.json` (e.g. `1.0.1`).
2. Commit, then tag and push: `git tag v1.0.1; git push origin main --tags`.
3. GitHub Actions builds the installer and publishes the release with `latest.yml`. Installed apps find it via **Check for updates**, and the website lists it automatically.

## How it works
- **Electron** app; learner code runs in separate child processes with timeouts, so a bad loop never freezes the app.
- **PostgreSQL** via `embedded-postgres`, **MongoDB** via a bundled `mongod.exe`; data lives in `%APPDATA%\QA Forge`.
- **Updates** via `electron-updater` + GitHub Releases (NSIS installer, per-user, no admin rights).
- Write-tests exercises are graded by **mutation testing**: your tests must pass on the correct code and fail on several secretly broken versions.

UI inspired by Exercism (tracks/editor) and roadmap.sh (roadmap). Icons: Lucide (ISC), logos: Devicon (MIT), fonts: OFL.

MIT License.
