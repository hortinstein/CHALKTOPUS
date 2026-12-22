"""Export only the recap fields from the Alexis worksheet."""

from datetime import date, datetime
from io import BytesIO
import json
from pathlib import Path
import re
from urllib.request import urlopen

from openpyxl import load_workbook

from api import GRADES, SHEET_ID, normalize_location, parse_grade_value

WORKBOOK = f"https://docs.google.com/spreadsheets/d/{SHEET_ID}/export?format=xlsx"
OUTPUT = Path(__file__).with_name("sessions.json")


def parse_date(value):
    """Keep yearless text dates unresolved until we know the adjacent dates."""
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    text = str(value).strip().lower().replace("'", " ")
    text = re.sub(r"\bsept\b", "sep", text)
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%d %b %Y", "%d %B %Y"):
        try:
            return datetime.strptime(text, fmt).date()
        except ValueError:
            pass
    for fmt in ("%d %b %Y", "%d %B %Y"):
        try:
            parsed = datetime.strptime(text + " 2000", fmt)
            return parsed.month, parsed.day
        except ValueError:
            pass
    raise ValueError(f"Unrecognized Alexis date: {value!r}")


def resolve_dates(dates):
    for i, value in enumerate(dates):
        if isinstance(value, date):
            continue
        before = dates[i - 1] if i else None
        after = next((d for d in dates[i + 1:] if isinstance(d, date)), None)
        candidates = []
        if before and after:
            for year in range(before.year, after.year + 1):
                try:
                    candidate = date(year, *value)
                except ValueError:
                    continue
                if before <= candidate <= after:
                    candidates.append(candidate)
        if len(candidates) != 1:
            raise ValueError(f"Add an explicit year to Alexis date {value}")
        dates[i] = candidates[0]


def clean_sessions(rows):
    rows = iter(rows)
    headers = [str(h).strip().lower() for h in next(rows)]
    if not {"location", "date", "v intro", "v0"} <= set(headers):
        raise ValueError("Unexpected Alexis worksheet headers")
    columns = {g: "v intro" if g == "vb" else g for g in GRADES}
    sessions, dates = [], []
    for number, row in enumerate(rows, 2):
        fields = dict(zip(headers, row))
        if not fields.get("date"):
            if any(fields.get(col) is not None for col in columns.values()):
                raise ValueError(f"Missing date in Alexis row {number}")
            continue
        dates.append(parse_date(fields["date"]))
        gym = normalize_location(fields.get("location") or "UNKNOWN")
        gym = re.sub(r"^MOVEMENT (VA|MD)$", r"MOVEMENT, \1", gym)
        session = {"Location": gym}
        for grade, column in columns.items():
            if column not in headers:
                continue
            value = fields.get(column)
            if isinstance(value, str):
                value = value.strip().lower()
            completed, _ = parse_grade_value(value)
            session[f"{grade}_completed"] = completed
        sessions.append(session)
    if not sessions:
        raise ValueError("No dated sessions in the Alexis worksheet")
    resolve_dates(dates)
    for session, day in zip(sessions, dates):
        session["Dates"] = day.isoformat()
    return sorted(sessions, key=lambda session: session["Dates"])


def export():
    # The Sheets visualization CSV drops mixed numeric/text grade cells and years.
    with urlopen(WORKBOOK, timeout=30) as response:
        workbook = load_workbook(BytesIO(response.read()), read_only=True, data_only=True)
    try:
        sessions = clean_sessions(workbook["Alexis"].values)
    finally:
        workbook.close()
    OUTPUT.write_text(json.dumps({"sessions": sessions}, indent=2) + "\n", encoding="utf-8")
    print(f"Exported {len(sessions)} Alexis sessions")


if __name__ == "__main__":
    export()
