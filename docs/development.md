# Developing JobWin

[Project overview](../README.md) · [Live site](https://www.jobwinglobal.com/) · [Test notes in Chinese](../tests/README.md)

Run the commands below from the repository root. Choose the smallest build that exercises the feature you are changing.

## Build locally

Use Python 3 and Node.js. Even the offline build invokes Node to index interview audio. Netlify uses Node 22 and the regression suite has been exercised with Node 24. Use the pnpm version in [package.json](../package.json) to install the locked dependencies for the server functions.

```sh
pnpm install --frozen-lockfile
```

| Goal | Command | Output |
| --- | --- | --- |
| Try the standalone app | `python3 build.py` | Open `preview.html` in a browser. Progress stays in that browser. |
| Test the hosted interface | `python3 netlify_build.py` | Creates `dist/index.html`, audio and public recruitment tables. This faster build skips translation packs and OCR. |
| Build the release | `python3 netlify_build.py --language-packs` | Adds translation models, WebAssembly and English and Chinese OCR resources. The first build needs network access and `curl` unless all assets are cached. |

The Netlify build recreates `dist/`. Keep hand-edited files elsewhere. Both Netlify commands also generate the standalone preview and account worker used in the tests.

For a local multi-user instance, run the following commands and open [the local server](http://127.0.0.1:8765/).

```sh
python3 build.py
python3 accounts/package.py
python3 accounts/server.py
```

The local service uses SQLite. `JOBWIN_PORT` changes the port and `JOBWIN_DATA` selects the private data directory. The default directory is `.jobwin-private` beside the project. Keep it out of version control and all public builds. See the [local account guide](../accounts/README.md) for backups and configuring `JOBWIN_ORIGIN` behind an HTTPS proxy.

## Verify a change

Use synthetic documents and accounts. The UI tests need `jsdom` (tested with 16.7.0) and some need `@napi-rs/canvas`. Make both available to Node in the test environment. The application dependency manifest does not install these test helpers.

Start with a quick build and the checks for the area you changed.

```sh
python3 netlify_build.py
node tests/integration.cjs
node tests/language.cjs
node tests/netlify.mjs
```

| Area | Additional checks |
| --- | --- |
| Interview content | `node tests/guides.cjs`, `node tests/workbook.cjs`, `node tests/foreign-voice.cjs` |
| Search and location | `node tests/companies.mjs`, `node tests/regional.cjs`, `node tests/location-ui.cjs dist/index.html` |
| Résumés | `node tests/resume-import.mjs`, `node tests/resume-center.cjs`, `node tests/resume-flow.cjs`, `node tests/resume-gpt.mjs` |
| Matching and saved application details | `node tests/quick-match.mjs`, `node tests/apply-profile.mjs`, `node tests/quick-apply.cjs` |
| Employer forms | `node tests/greenhouse-form.mjs`, `node tests/official-apply-server.mjs`, `node tests/official-apply.cjs` |
| Account navigation | `node tests/account-header.cjs` |

The employer tests intercept requests and use fixtures. They send no applications. For changes to document recognition or tailoring, build with `--language-packs` before running `node tests/ocr.mjs`, `node tests/resume-jobs.cjs` and `node tests/resume-impact.cjs`. The OCR test runs the packaged engine locally.

## Deploy the web app and account service

[netlify.toml](../netlify.toml) defines the release build. Publish `dist/` **and** `netlify/functions/` together. Uploading static files alone leaves sign-in and server-backed features unavailable.

The [account function](../netlify/functions/account.mjs) forwards requests to the existing ChatGPT Sites service. That service owns the D1 database and email configuration. Keep its origin available and deploy changes to the account service separately. Each domain has its own login session.

- Run `python3 production/build.py` to generate `production/worker/index.js`. The request handler lives in [production/handler.js](../production/handler.js). The D1 binding is `DB` and the migrations are in [production/drizzle](../production/drizzle/).
- For email verification and password recovery, verify the sending domain in Resend and set a send-only `RESEND_API_KEY` on the account service. The interface hides email actions when delivery is unavailable.
- Run `node tests/netlify.mjs` after the Netlify build to check the proxy against the worker using an in-memory database and simulated email.

## Language and document processing

The interface starts in English and remembers a manual language selection in browser storage. If storage is disabled, switching still works for the current page. Switching preserves filters and edits. Employer text, study material, notes and résumé content retain their original language. Résumé translation has its own controls.

The browser handles résumé import, job matching, document checks and local rewriting. The editor accepts PDF, DOCX, TXT, PNG, JPEG, WebP and pasted text. Review extracted sections before saving. Imported files stay on the device. A signed-in user can save edited content to `resumeDraft` and can opt to include the extracted source text. Guests should download their work before refreshing the hosted page.

| Resource | Build and runtime behaviour |
| --- | --- |
| Translation | The release build verifies files against [the Bergamot manifest](../vendor/bergamot/models.json). Set `JOBWIN_MODEL_DIR` to a local directory containing the original filenames to reuse a download. Models load on demand, around 40 MB per direction. |
| OCR | [ocr_build.py](../ocr_build.py) verifies Tesseract.js, WebAssembly and language files. Set `JOBWIN_OCR_CACHE` to a writable directory to reuse verified downloads. OCR runs in the browser and initially loads about 8 MB. |

PDFs and images have a 10 MB limit per file. PDFs can contain up to 30 pages, with up to five scanned pages recognised per pass. Images have a 20-megapixel limit. The standalone preview omits OCR.

### Optional online rewriting

Local tools work without credentials. Online rewriting is off by default. Before enabling it, review region availability, costs, privacy notices and data retention. Set the following variables only in the production Netlify Functions environment and redeploy.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Server-side credential. Keep it out of source, browser bundles and logs. |
| `JOBWIN_GPT_MODEL` | A model supporting the Responses API and structured outputs. |
| `JOBWIN_GPT_ENABLED` | Set to `1` to enable. Remove the flag and redeploy to disable. |
| `JOBWIN_GPT_COUNTRIES` | Optional comma-separated subset of the regions permitted by [the function](../netlify/functions/resume-gpt.mjs). |

The user needs a verified email and must approve each submission. Opening the tool checks availability. A submitted request includes the selected paragraph, target role, job requirements and editing mode. The text limits are 1,600, 100 and 1,800 characters respectively. The function requests `store: false`. Provider safety logs may still apply. The eight requests per minute per IP and domain include availability checks. Monitor spending separately.

### Optional direct applications

JobWin normally links to the employer. The [Greenhouse form integration](https://docs.greenhouse.io/job-board) retrieves public questions using the board and job identifiers. Fetching questions sends no résumé or answers. If the form is unavailable, has changed or needs unsupported declarations, keep the employer application link.

Direct submission is disabled by default. Enable it only with explicit employer authorisation and a dedicated Job Board API key for that employer. In production Netlify Functions, use `JOBWIN_GH_` followed by the uppercase board identifier from [modules/live.js](../modules/live.js). Redeploy after configuration. To withdraw access, remove the variable, redeploy and have the employer revoke the key.

Submission requires a verified account on the production domain and explicit confirmation of the recipient, PDF and answers. The server rechecks the session, job, current form, required answers and prior applications. Netlify Blobs holds duplicate-prevention markers and success times, without résumés or answers. **Do not retry an uncertain submission automatically.** Check the outcome with the employer first. Use an authorised test vacancy for any live test.

## Maintain job data

### Company feeds

The app starts from `data/companies.json` and `data/regional.json`. Each source carries its collection time. The refresh function at `/jobs/china/:token` uses the [source catalogue](../feeds/catalog.mjs), without receiving the visitor’s search criteria or résumé. Successful responses can be cached for 30 minutes. If a source fails, the interface retains the last usable data.

Run `node feeds/update.mjs` for a general refresh or pass individual source identifiers for a narrower update.

```sh
node feeds/update.mjs xhssocial xhscampus
```

Review changes, check employer links and fill missing Chinese job-title translations. Keep original job titles and string identifiers. For entries marked `snapshotOnly`, verify each listing manually using the official job ID and update the corresponding `asOf` timestamp. The ordinary refresh skips those entries.

For the local state-owned enterprise sources, run the following before rebuilding.

```sh
node feeds/update.mjs gdhjobs gdhcampus bgigjobs bgigcampus zjseaport behcjobs
```

Run `node tests/companies.mjs` and `python3 netlify_build.py` after reviewing the results.

### Regional listings

Use Node 22 or newer, Python 3 and `curl`. Keep intermediate source files outside the site.

```sh
jobs_dir=$(mktemp -d)
node feeds/regional.mjs employers "$jobs_dir/employers.json"
python3 feeds/regionalLocal.py "$jobs_dir/local.json"
python3 feeds/ncss.py "$jobs_dir/cache" "$jobs_dir/ncss.json" --refresh
node feeds/regional.mjs pack "$jobs_dir/regional.json" "$jobs_dir/employers.json" "$jobs_dir/local.json" "$jobs_dir/ncss.json"
```

To reuse a completed local collection, keep the same temporary directory and omit `--refresh`. [The city list](../feeds/ncss-cities.json) controls the areas and page counts. The packer prefers direct employer links and deduplicates by URL and by employer, role and city. Check counts and sample application links before copying `$jobs_dir/regional.json` to `data/regional.json`. If a provider is unavailable or counts change unexpectedly, retain the previous snapshot. Rebuild and run `node tests/regional.cjs`.

### Civil service recruitment

These batches are separate from the company map. Use [the batch index](../data/civil/index.json) for metadata and `FIELDS` in [feeds/civil.py](../feeds/civil.py) for row order.

```sh
python3 feeds/civil.py metadata.json rows.json
```

Convert regional tables to JSON first. Reading a national XLS file requires `xlrd`. Verify the digest, position count, headcount and official dates. The standalone preview embeds the compressed tables. The hosted build loads individual batches on demand.

## Maintain interview materials

Preserve question identifiers and follow-up order so saved drafts, favourites and study records still resolve.

- Store primary questions in `data/foreign.json` and `data/chinese.json`. Keep wording variants under the same question ID. Give each follow-up its own ID.
- In `data/guides/`, keep alternative phrasing and keywords with the corresponding bank. For `kind: quick`, put coaching points in `*-coach.json` and follow-ups in `*-next.json`. Longer questions use `follows.json` for follow-up answers. Link answer frameworks in `frames.json` to entries in `methods.json`.
- For multiple releases on one day, assign the newest group a common `batch` and update `latestSet` in the bank.
- Workbook items in `data/workbook/` derive stable IDs from `number`. The 30 core and 15 short questions each have four phrasings that share progress. Follow-ups are tracked separately.

For changes to spoken English content, see [voice_generate.py](../voice_generate.py) for the offline Kokoro toolchain. [voice_build.py](../voice_build.py) checks the packaged audio against the expected text and voice pairs. Rebuild and run the interview checks before publishing.

For third-party assets, see the repository notes for [maps](../vendor/world/README.md), [PDF.js and fonts](../vendor/pdfjs/README.md) and [Bergamot](../vendor/bergamot/README.md).
