**English** · [简体中文](README.zh-CN.md)

# JobWin 职得

JobWin is a bilingual workspace for job seekers. Start with a vacancy, tailor a résumé to the role, keep track of the version you submitted and practise the interview in English or Chinese.

**[Open JobWin](https://www.jobwinglobal.com/)** · [Explore jobs](https://www.jobwinglobal.com/#recruitment) · [Build a résumé](https://www.jobwinglobal.com/#resume) · [Practise interviews](https://www.jobwinglobal.com/#workbook)

[![JobWin homepage showing interview practice for global and Chinese companies and tools for job seekers](docs/images/home-en.jpg)](https://www.jobwinglobal.com/)

## From a vacancy to an interview

| Step | What you can do |
| --- | --- |
| Find a role | Filter the job map by country and city, or match a saved résumé to openings using your experience and skills. |
| Tailor a résumé | Import a document, review the extracted text and compare edits against the original. Export the version you want as PDF or Word. |
| Track an application | Link the role to the résumé you used. Record the application date, status and notes so you can pick up where you left off. |
| Rehearse the interview | Listen to different ways of asking the same question. Try timed rounds with follow-ups and flag answers to revisit. |

JobWin opens in English on your first visit. The language switch keeps your place and remembers your choice in the current browser. Changing the interface language leaves your résumé and the employer’s original text intact.

## Try it locally

With Python 3 and Node.js 22 or 24 installed, run the following from the repository root.

```sh
python3 build.py
```

Open the generated `preview.html` in your browser. The standalone preview stores progress locally. Use the [hosted app](https://www.jobwinglobal.com/) for account sync, scanned document recognition and full translation packs.

## How it works

- **Browser.** JavaScript modules handle job search, matching, résumé editing and interview practice. The hosted app can recognise text in scanned documents and translate résumés on the device.
- **Data.** Python assembles the app and checks the bundled content. Job listings include dated snapshots and refreshable feeds. Confirm availability and deadlines on the employer’s site.
- **Services.** Netlify Functions connect the hosted interface to the account service and optional integrations. Opening a job listing does not submit an application.

Imported files stay on your device. Signing in lets you save edited résumé content to your account. Optional online rewriting requires a separate confirmation for each request.

## Developer resources

[Development and deployment guide](docs/development.md) · [Regression tests (中文)](tests/README.md) · [Local accounts (中文)](accounts/README.md)

See the source and licence notes for [map data](vendor/world/README.md), [PDF.js and fonts](vendor/pdfjs/README.md) and [Bergamot translation](vendor/bergamot/README.md). Check the terms of the original job boards and data providers before reusing their listings.
