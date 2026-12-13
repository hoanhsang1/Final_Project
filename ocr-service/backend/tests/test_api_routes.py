import io
import pytest
from unittest.mock import patch
from PIL import Image
from fastapi.testclient import TestClient

from app.main import app
from app.core.ocr_engine import OCREngine

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "ocr_version" in data
    assert "device" in data
    assert "cuda_available" in data
    assert "supported_formats" in data
    assert "pdf" in data["supported_formats"]

def test_ocr_invalid_file_extension():
    response = client.post(
        "/api/v1/ocr",
        files={"file": ("danger.exe", b"fake binary executable", "application/octet-stream")}
    )
    assert response.status_code == 400
    data = response.json()
    assert data["success"] is False
    assert data["code"] == "INVALID_FILE_TYPE"
    assert "Định dạng file không được hỗ trợ" in data["error"]

def test_ocr_valid_image_success():
    img = Image.new("RGB", (100, 50), color="white")
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    
    mock_ocr = [[
        [[[0, 0], [50, 0], [50, 20], [0, 20]], ("Test Text", 0.99)]
    ]]
    with patch.object(OCREngine, "predict", return_value=mock_ocr):
        response = client.post(
            "/api/v1/ocr",
            files={"file": ("test.jpg", buf.getvalue(), "image/jpeg")},
            data={"lang": "vi", "det": "true", "rec": "true", "cls": "true", "include_image": "true"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["filename"] == "test.jpg"
        assert data["file_type"] == "jpg"
        assert data["total_pages"] == 1
        assert len(data["results"]) == 1
        assert data["results"][0]["page_number"] == 1
        assert len(data["results"][0]["blocks"]) == 1
        assert data["results"][0]["blocks"][0]["text"] == "Test Text"
        assert data["results"][0]["blocks"][0]["confidence"] == 0.99
        assert data["results"][0]["image_data"] is not None

def test_root_serves_html():
    # Kiểm tra route root / trả về trang HTML (khi có file index.html hoặc message)
    response = client.get("/")
    assert response.status_code == 200
    assert "text/html" in response.headers.get("content-type", "")
