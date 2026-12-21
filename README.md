# ai-api-testing

Automated API regression for the public [Swagger Petstore](https://petstore3.swagger.io/) API
(`https://petstore3.swagger.io/api/v3`, OpenAPI: `https://petstore3.swagger.io/api/v3/openapi.json`).

## What is inside

| Path | Description |
|---|---|
| `collections/petstore-collection.json` | Postman collection (v2.1) with the CRUD scenario |
| `results/` | Newman JSON results (not committed) |
| `reports/` | HTML reports (not committed) |
| `.github/workflows/newman.yml` | GitHub Actions workflow «API regression (Newman)» |

## CRUD scenario

1. **Create pet** — `POST /pet` (unique `petId` is generated in the pre-request script)
2. **Get pet** — `GET /pet/{petId}`
3. **Update pet** — `PUT /pet`
4. **Get updated pet** — `GET /pet/{petId}`
5. **Delete pet** — `DELETE /pet/{petId}` (the collection cleans up the created record)
6. **Verify deletion** — `GET /pet/{petId}` → `404`

Each request checks the documented status code; responses with a body are also checked
against the `Pet` schema from the OpenAPI spec and for data consistency.

## Run locally

```bash
npm install -g newman
newman run collections/petstore-collection.json
```

Or import the collection into Postman and run it with **Collection Runner**.

> Petstore is a shared public demo server, so its data can change at any time.
> That is why `petId` is generated for every run.

## CI: GitHub Actions

Workflow **API regression (Newman)** runs the collection:

- on push to `main` when the collection or the workflow changes — without the issues gate;
- manually: **Actions → API regression (Newman) → Run workflow** — without the gate by default;
  tick **issues_gate** to test the weekly logic;
- weekly, every Monday at 07:00 UTC — only when there are open GitHub Issues with the labels
  `api-testing` **and** `ready-for-qa` (our «Ready for QA» status).

### Issues gate

The `issues-gate` job runs before Newman on the weekly run (and on a manual run with `issues_gate`):

1. checks access to the GitHub API and fails with an explicit error if it does not work;
2. searches open issues with both labels and lists them with links in the run summary;
3. if nothing is found, the regression and the report publishing are skipped.

It uses the built-in `GITHUB_TOKEN`, no secrets are needed.
To queue a regression for the next Monday, add the `ready-for-qa` label to an `api-testing` issue.

Results:

- the Newman summary (requests / test-scripts / assertions) is in the job log;
- artifacts of every run: `newman-json-report` (JSON) and `newman-html-report` (HTML, newman-reporter-htmlextra);
- on `main` the HTML report is published to GitHub Pages when Newman ran (also when assertions fail):
  **https://kulshvai.github.io/ai-api-testing/**

## Pop-up scripts regression

`popup-regression/` holds JS scripts that close pop-ups (cookie consent etc.) on domains.
The scripts are generated with AI (Claude + Claude in Chrome) and reviewed by QA.
Sites change, so the scripts break; the workflow `.github/workflows/popup-regression.yml` checks them:

- runs every Monday at 06:00 UTC, on changes in `popup-regression/` and manually (Run workflow);
- for each domain in `domains.json` opens the page in headless Chromium (Playwright),
  checks that the pop-up is visible, runs the script and checks that the pop-up is gone;
- statuses: `PASS` - closed, `FAIL` - still visible (regenerate the script with AI), `SKIP` - the pop-up was not shown
  (GitHub runners are in the US: OneTrust geolocation is mocked as Poland so the EU banner is shown);
- the table is in the run summary, the HTML report with screenshots is the `popup-regression-report` artifact.

Loop: AI writes the script -> CI catches a broken script -> AI fixes it.
