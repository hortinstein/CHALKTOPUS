# Chalktopus

## Indoor bouldering recap

From the repository root with Python 3.11 and the dependencies in `requirements.txt` installed, run

```sh
python -m uvicorn api:app --port 8000
```

Open the root page on port 8000. The existing Streamlit app also launches the API on that port when a session opens. Run just one API server at a time.

- Pick a year to see the logged date range, session totals, sends, hardest grade, climbing calendar, gym visits and personal highlights. Download saves a PNG for the selected year.
- Choose **Compare years** to compare any pair. **Match dates** limits both reports to the overlap between their first and last logged month/day, inclusive. The year-by-year table always covers the complete log.
- A session is one dated row. A send is one completed climb. Attempts are excluded. Weekly streaks use Monday through Sunday within the selected year. Percentage changes compare against the other year's count.

The site reads `static_cleaner/extended_exponential.json` from the daily export workflow and automatically includes new years. No JavaScript build or Google Sheets connection is needed to view it. The older fallback CSV has fewer sessions, so check sheet access before regenerating the tracked export. The export includes session comments; keep that in mind before publishing.

Run the recap calculation tests with Node.js 20 or newer using `node --test tests/recap.test.mjs`.

## GitHub Pages

Choose **GitHub Actions** as the Pages source. The Pages workflow tests and builds pull requests. It deploys from `master` after a push or a successful run of **Export Static Cleaned Data**. To redeploy manually, run **Bouldering recap on GitHub Pages** on `master`.

The Pages upload contains the recap and a filtered export with dates, gym names and completed climbs by grade. Session comments, raw CSVs and attempts stay out of the Pages upload. The original files remain in the repository.
