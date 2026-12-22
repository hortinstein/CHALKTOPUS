import unittest
from datetime import datetime

from alexis.export import clean_sessions


class AlexisExportTest(unittest.TestCase):
    headers = ("location ", "date", "v intro", "v0", "v1", "v2", "v3", "comments")

    def test_workbook_rows_and_unformatted_dates(self):
        sessions = clean_sessions([
            self.headers,
            ("movement,va", datetime(2025, 8, 31), "1 tried 2 other", 2),
            ("movement va", "7 Sept", "3 tried 1", "tried 1", None, "1 tried 1", "tried v4", "private"),
            ("movement, va ", "14 Sept", None, "2 tried "),
            ("movement va",),
            ("Movement, VA", datetime(2025, 10, 11), 3.0),
            ("Movement, MD", "2026-05-20", 2),
            ("Movement, MD", "25'may", 1),
            ("Movement, MD", "2026-06-01", 3),
        ])
        self.assertEqual(len(sessions), 7)
        self.assertEqual(sessions[0]["vb_completed"], 1)
        self.assertEqual(sessions[1], {
            "Location": "MOVEMENT, VA", "Dates": "2025-09-07",
            "vb_completed": 3, "v0_completed": 0, "v1_completed": 0,
            "v2_completed": 1, "v3_completed": 0,
        })
        self.assertEqual(sessions[2]["v0_completed"], 2)
        self.assertEqual(sessions[5]["Dates"], "2026-05-25")

    def test_reject_unresolved_dates_or_wrong_sheet(self):
        for rows in [
            [self.headers, ("Gym", "7 Sept", 3)],
            [self.headers, ("Gym", None, 3)],
            [self.headers, ("Gym",)],
            [("Location", "Dates", "vb", "v0"), ("Gym", "2026-01-01", 2, 2)],
        ]:
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                clean_sessions(rows)
