"""
utils/extract_text.py
----------------------
Pulls plain text out of pdf / txt / docx / image files.
"""

import pdfplumber
from docx import Document
from PIL import Image
import pytesseract


def extract_from_pdf(file_path: str) -> str:
    """Reads every page of a PDF and joins the text together."""
    text_parts = []
    with pdfplumber.open(file_path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text_parts.append(page_text)
    return "\n".join(text_parts)


def extract_from_txt(file_path: str) -> str:
    """Reads a plain .txt file."""
    with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
        return f.read()


def extract_from_docx(file_path: str) -> str:
    """Reads a Word .docx file paragraph by paragraph."""
    doc = Document(file_path)
    return "\n".join(p.text for p in doc.paragraphs if p.text.strip())


def extract_from_image(file_path: str) -> str:
    """
    Uses OCR (Optical Character Recognition) to read text out of an image
    - e.g. a photo of a whiteboard, a printed page, or a slide screenshot.
    """
    image = Image.open(file_path)
    return pytesseract.image_to_string(image).strip()


def extract_text(file_path: str, file_type: str) -> str:
    """
    Dispatcher: picks the right extractor based on file_type
    ("pdf", "text", or "image").
    """
    if file_type == "pdf":
        return extract_from_pdf(file_path)

    if file_type == "text":
        if file_path.lower().endswith(".docx"):
            return extract_from_docx(file_path)
        return extract_from_txt(file_path)

    if file_type == "image":
        return extract_from_image(file_path)

    raise ValueError(f"extract_text() does not support file_type='{file_type}'")