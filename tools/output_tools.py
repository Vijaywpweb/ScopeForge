from __future__ import annotations

import os
from collections import Counter

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity as sklearn_cosine_similarity


def cosine_similarity(a, b) -> float:
    if not a or not b:
        return 0.0
    try:
        vec = TfidfVectorizer().fit_transform([a, b])
        return float(sklearn_cosine_similarity(vec[0:1], vec[1:2])[0][0])
    except Exception:
        return 0.0


def keyword_coverage(req, sow) -> tuple:
    stopwords = {
        "the",
        "and",
        "or",
        "for",
        "to",
        "of",
        "in",
        "on",
        "with",
        "a",
        "an",
        "is",
        "are",
        "be",
        "this",
        "that",
    }
    req_words = [w.strip(".,:;!?()[]{}\"'").lower() for w in str(req).split()]
    req_keywords = [w for w in req_words if w and w not in stopwords and len(w) > 2]
    if not req_keywords:
        return 0.0, [], 0, 0

    req_counter = Counter(req_keywords)
    sow_text = str(sow).lower()
    found = [kw for kw in req_counter if kw in sow_text]
    missing = [kw for kw in req_counter if kw not in sow_text]
    coverage = len(found) / max(len(req_counter), 1)
    return float(coverage), missing, len(found), len(req_counter)


def xlsx_builder(requirement, attempts_data, final_sow, score, kw_cov, missing, task_log, dfd_mermaid, run_id) -> str:
    os.makedirs("output", exist_ok=True)
    path = os.path.join("output", f"{run_id}_sow.xlsx")
    wb = Workbook()

    header_fill = PatternFill(start_color="1F3864", end_color="1F3864", fill_type="solid")
    alt_fill = PatternFill(start_color="F2F2F2", end_color="F2F2F2", fill_type="solid")
    red_fill = PatternFill(start_color="FFE0E0", end_color="FFE0E0", fill_type="solid")
    green_fill = PatternFill(start_color="E2EFDA", end_color="E2EFDA", fill_type="solid")
    default_font = Font(name="Arial")
    header_font = Font(name="Arial", color="FFFFFF", bold=True)

    def style_sheet(ws):
        ws.freeze_panes = "A2"
        for cell in ws[1]:
            cell.fill = header_fill
            cell.font = header_font
        for row in ws.iter_rows(min_row=2, max_row=ws.max_row):
            for cell in row:
                cell.font = default_font
            if row[0].row % 2 == 0:
                for cell in row:
                    cell.fill = alt_fill

    # 1) SOW Output
    ws1 = wb.active
    ws1.title = "SOW Output"
    ws1.append(["Section", "Content"])
    ws1.append(["Final SOW", final_sow])
    ws1.append(["DFD Mermaid", ""])
    ws1.append(["Raw", dfd_mermaid])
    style_sheet(ws1)

    # 2) Requirements Map
    ws2 = wb.create_sheet("Requirements Map")
    ws2.append(["Requirement", "Coverage", "Missing Keywords"])
    ws2.append([str(requirement), kw_cov, ", ".join(missing)])
    style_sheet(ws2)

    # 3) Validation Log
    ws3 = wb.create_sheet("Validation Log")
    ws3.append(["Check", "Status", "Detail"])
    ws3.append(["Keyword Coverage", "PASS" if kw_cov >= 0.8 else "FAIL", f"{kw_cov:.2f}"])
    ws3.append(["Missing Sections", "FAIL" if missing else "PASS", ", ".join(missing) if missing else "None"])
    style_sheet(ws3)
    if missing:
        ws3["A3"].fill = red_fill
        ws3["B3"].fill = red_fill
        ws3["C3"].fill = red_fill

    # 4) Score Detail
    ws4 = wb.create_sheet("Score Detail")
    ws4.append(["Metric", "Value", "Status"])
    ws4.append(["Overall Score", score, "PASS" if score >= 0.8 else "FAIL"])
    ws4.append(["Keyword Coverage", kw_cov, "PASS" if kw_cov >= 0.8 else "FAIL"])
    style_sheet(ws4)
    for r in [2, 3]:
        fill = green_fill if ws4.cell(row=r, column=3).value == "PASS" else red_fill
        ws4.cell(row=r, column=1).fill = fill
        ws4.cell(row=r, column=2).fill = fill
        ws4.cell(row=r, column=3).fill = fill

    # 5) All Drafts
    ws5 = wb.create_sheet("All Drafts")
    ws5.append(["Attempt", "Draft Text"])
    for i, draft in enumerate(attempts_data, start=1):
        if isinstance(draft, dict):
            text = draft.get("sow_text") or draft.get("text") or str(draft)
        else:
            text = str(draft)
        ws5.append([i, text])
    style_sheet(ws5)

    # 6) Agent Flow
    ws6 = wb.create_sheet("Agent Flow")
    ws6.append(["Step", "Entry"])
    for i, item in enumerate(task_log, start=1):
        ws6.append([i, str(item)])
    style_sheet(ws6)

    # 7) DFD
    ws7 = wb.create_sheet("DFD")
    ws7.append(["Field", "Value"])
    ws7.append(["Mermaid", dfd_mermaid])
    style_sheet(ws7)
    ws7["B2"].font = Font(name="Courier New")

    wb.save(path)
    return path
