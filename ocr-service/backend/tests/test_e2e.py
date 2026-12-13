import io
import pytest
from unittest.mock import patch
from PIL import Image, ImageDraw
import fitz
from fastapi.testclient import TestClient

from app.main import app
from app.core.ocr_engine import OCREngine

client = TestClient(app)

def create_sample_image_bytes():
    img = Image.new("RGB", (200, 100), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    draw.text((10, 10), "Test Image", fill=(0, 0, 0))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()

def create_sample_pdf_bytes():
    doc = fitz.open()
    page1 = doc.new_page(width=300, height=400)
    page1.insert_text((50, 50), "Page 1 Document")
    page2 = doc.new_page(width=300, height=400)
    page2.insert_text((50, 50), "Page 2 Document")
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes

def test_health_check_e2e():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "ocr_version" in data
    assert "device" in data
    assert "cuda_available" in data
    assert "supported_formats" in data

def test_ocr_single_image_e2e():
    mock_ocr = [[
        [[[10, 10], [100, 10], [100, 40], [10, 40]], ("Test Image Text", 0.98)]
    ]]
    img_bytes = create_sample_image_bytes()
    with patch.object(OCREngine, "predict", return_value=mock_ocr):
        response = client.post(
            "/api/v1/ocr",
            files={"file": ("sample.png", img_bytes, "image/png")},
            data={"lang": "vi", "include_image": "true"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["total_pages"] == 1
        assert len(data["results"]) == 1
        assert data["results"][0]["page_number"] == 1
        assert "Test Image Text" in data["results"][0]["full_text"]
        assert data["results"][0]["blocks"][0]["confidence"] == 0.98
        assert data["results"][0]["image_data"].startswith("data:image/")

def test_ocr_multi_page_pdf_e2e():
    mock_ocr = [[
        [[[50, 50], [200, 50], [200, 80], [50, 80]], ("Sample Page Content", 0.95)]
    ]]
    pdf_bytes = create_sample_pdf_bytes()
    with patch.object(OCREngine, "predict", return_value=mock_ocr):
        response = client.post(
            "/api/v1/ocr",
            files={"file": ("document.pdf", pdf_bytes, "application/pdf")},
            data={"lang": "vi", "page_range": "1,2", "include_image": "true"}
        )

        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["total_pages"] == 2
        assert len(data["results"]) == 2
        assert data["results"][0]["page_number"] == 1
        assert data["results"][1]["page_number"] == 2
        assert data["results"][0]["blocks"][0]["text"] == "Sample Page Content"
        assert data["results"][1]["blocks"][0]["text"] == "Sample Page Content"

def test_frontend_serving_e2e():
    root_res = client.get("/")
    assert root_res.status_code == 200
    assert "<!DOCTYPE html>" in root_res.text
    assert "Hệ thống OCR - PaddleOCR v6" in root_res.text

    css_res = client.get("/static/css/style.css")
    assert css_res.status_code == 200

    js_res = client.get("/static/js/app.js")
    assert js_res.status_code == 200
    assert "DOMContentLoaded" in js_res.text
