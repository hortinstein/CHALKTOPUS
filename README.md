# Chalktopus

## Indoor bouldering recap

From the repository root with Python 3.11 and the dependencies in `requirements.txt` installed, run

```sh
python -m uvicorn api:app --port 8000
```

Open the root page on port 8000. The existing Streamlit app also launches the API on that port when a session opens. Run just one API server at a time.

- Switch between **Main** and **Alexis** in the header. The link `?climber=alexis` opens Alexis’s own recap. Each log has separate years, charts, comparisons and downloads. The progress count uses V3+ for Main and V1+ for Alexis.
- Pick a year to see the logged date range, session totals, sends, hardest grade, climbing calendar, gym visits and personal highlights. Download saves a PNG for the selected year.
- Choose **Compare years** to compare any pair. **Match dates** limits both reports to the overlap between their first and last logged month/day, inclusive. The year-by-year table always covers the complete log.
- A session is one dated row. A send is one completed climb. Attempts are excluded. Weekly streaks use Monday through Sunday within the selected year. Percentage changes compare against the other year's count.

The site reads `static_cleaner/extended_exponential.json` or `alexis/sessions.json` from the daily export workflow and automatically includes new years. No JavaScript build or Google Sheets connection is needed to view it. The older fallback CSV has fewer sessions, so check sheet access before regenerating the tracked export. The export includes session comments; keep that in mind before publishing.

Run the recap calculation tests with Node.js 20 or newer using `node --test tests/recap.test.mjs`.

## Alexis worksheet

Run `python -m alexis.export` from the repository root to refresh only `alexis/sessions.json`. The daily export also runs this step. If that refresh fails, the workflow warns and keeps the previous Alexis export while updating the main log. The cleaner reads the named Alexis tab from the XLSX workbook to preserve mixed text and number cells and the years behind formatted dates. It keeps only the gym, date and completed counts. V Intro maps to VB. For example, `3 tried 1` counts as three sends and `tried 1` counts as zero.

Use full dates on new rows. A text date without a year can be resolved only if the surrounding dated rows determine a single year. The export rejects ambiguous dates and skips empty gym-only rows. It never substitutes the main log for Alexis’s data. Run the cleaner tests with `python -m unittest discover -s tests`.

## GitHub Pages

Choose **GitHub Actions** as the Pages source. The Pages workflow tests and builds pull requests. It deploys from `master` after a push or a successful run of **Export Static Cleaned Data**. To redeploy manually, run **Bouldering recap on GitHub Pages** on `master`.

The Pages upload contains the recap and a filtered export with dates, gym names and completed climbs by grade. Session comments, raw CSVs and attempts stay out of the Pages upload. The original files remain in the repository.
