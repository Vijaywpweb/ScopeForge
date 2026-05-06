from __future__ import annotations

import os
import time
from datetime import datetime

from openpyxl import Workbook, load_workbook
from openpyxl.styles import Font, PatternFill

from config import MOCK_MODE, TASKSHEETS_DIR
from mocks.mock_tasksheet import mock_tasksheet_writer


def tasksheet_writer_tool(run_id, tasks, update=None) -> str:
    if MOCK_MODE:
        return mock_tasksheet_writer()

    os.makedirs(TASKSHEETS_DIR, exist_ok=True)
    path = os.path.join(TASKSHEETS_DIR, f"{run_id}_tasks.xlsx")
    status_fills = {
        "pending": "FFF2CC",
        "passed": "E2EFDA",
        "failed": "FFE0E0",
        "running": "DBEAFE",
    }

    def _write_workbook() -> None:
        wb = Workbook()
        ws = wb.active
        ws.title = "Tasks"
        headers = ["Task ID", "Title", "Agent", "Status", "Start", "End", "Duration", "Score", "Notes"]
        ws.append(headers)
        navy_fill = PatternFill(start_color="1F4E78", end_color="1F4E78", fill_type="solid")
        for cell in ws[1]:
            cell.fill = navy_fill
            cell.font = Font(color="FFFFFF", bold=True)

        now_iso = datetime.now().isoformat()
        for task in tasks:
            ws.append(
                [
                    task.get("task_id", ""),
                    task.get("title", ""),
                    task.get("agent", ""),
                    task.get("status", "pending"),
                    now_iso,
                    "",
                    "",
                    "",
                    "",
                ]
            )
            row_idx = ws.max_row
            fill = status_fills.get(task.get("status", "pending"))
            if fill:
                ws.cell(row=row_idx, column=4).fill = PatternFill(start_color=fill, end_color=fill, fill_type="solid")
        wb.save(path)

    def _update_workbook() -> None:
        wb = load_workbook(path)
        ws = wb.active
        target_id = update.get("task_id")
        for row in range(2, ws.max_row + 1):
            if ws.cell(row=row, column=1).value == target_id:
                ws.cell(row=row, column=4).value = update.get("status", ws.cell(row=row, column=4).value)
                ws.cell(row=row, column=6).value = update.get("end", datetime.now().isoformat())
                ws.cell(row=row, column=7).value = update.get("duration", "")
                ws.cell(row=row, column=8).value = update.get("score", "")
                ws.cell(row=row, column=9).value = update.get("notes", "")
                fill = status_fills.get(str(ws.cell(row=row, column=4).value).lower())
                if fill:
                    ws.cell(row=row, column=4).fill = PatternFill(start_color=fill, end_color=fill, fill_type="solid")
                break
        wb.save(path)

    if not os.path.exists(path):
        _write_workbook()
        return path

    if update is None:
        return path

    for attempt in range(2):
        try:
            _update_workbook()
            return path
        except PermissionError:
            if attempt == 0:
                time.sleep(0.5)
                continue
            raise

    return path
