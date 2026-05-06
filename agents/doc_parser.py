from __future__ import annotations

import io

import openpyxl
import pdfplumber
import pytesseract
import whisper
from docx import Document
from PIL import Image

from config import MAX_TEXT_CHARS, MOCK_MODE
from run_context import RunContext


class DocParserAgent:
    def run(self, file_bytes, file_type, rc: RunContext) -> tuple[str, RunContext]:
        if MOCK_MODE:
            text = "Mock requirements: Build a fintech SOW pipeline with validation, retries, and provider routing."
            rc.plan["requirements_text"] = text
            return text, rc

        text = ""
        if file_type == "pdf":
            try:
                with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
                    text = "\n".join([(p.extract_text() or "") for p in pdf.pages])
            except Exception:
                try:
                    image = Image.open(io.BytesIO(file_bytes))
                    text = pytesseract.image_to_string(image)
                except Exception:
                    text = ""
        elif file_type == "docx":
            doc = Document(io.BytesIO(file_bytes))
            text = "\n".join([p.text for p in doc.paragraphs])
        elif file_type == "xlsx":
            wb = openpyxl.load_workbook(io.BytesIO(file_bytes), data_only=True)
            rows = []
            for sheet in wb.worksheets:
                for row in sheet.iter_rows(values_only=True):
                    rows.append(" | ".join([str(c) if c is not None else "" for c in row]))
            text = "\n".join(rows)
        elif file_type == "image":
            image = Image.open(io.BytesIO(file_bytes))
            text = pytesseract.image_to_string(image)
        elif file_type == "audio":
            text = "Audio transcription unavailable for byte-stream input"
            try:
                _ = whisper.load_model("tiny")
            except Exception:
                pass
        else:
            text = file_bytes.decode("utf-8", errors="ignore")

        text = (text or "")[:MAX_TEXT_CHARS]
        rc.plan["requirements_text"] = text
        return text, rc
