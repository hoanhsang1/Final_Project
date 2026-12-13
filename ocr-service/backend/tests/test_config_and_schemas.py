import pytest
from app.core.config import Settings
from app.schemas.ocr_schema import TextBlock, PageResult, OCRResponse, HealthResponse, ErrorResponse

def test_settings_defaults():
    settings = Settings()
    assert settings.OCR_VERSION in ["PP-OCRv6", "PP-OCRv4"]
    assert settings.DEFAULT_LANG == "vi"
    assert settings.MAX_PAGES_PER_REQUEST == 10
    assert settings.MAX_FILE_SIZE_MB == 25

def test_text_block_schema():
    block = TextBlock(
        id=1,
        text="CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
        confidence=0.985,
        box=[[120, 45], [450, 45], [450, 70], [120, 70]]
    )
    assert block.id == 1
    assert block.text == "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM"
    assert block.confidence == 0.985
    assert len(block.box) == 4

def test_ocr_response_serialization():
    block = TextBlock(
        id=1,
        text="CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
        confidence=0.985,
        box=[[120, 45], [450, 45], [450, 70], [120, 70]]
    )
    page = PageResult(
        page_number=1,
        width=1240,
        height=1754,
        full_text="CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
        blocks=[block],
        image_data="data:image/jpeg;base64,sample"
    )
    resp = OCRResponse(
        success=True,
        filename="test.pdf",
        file_type="pdf",
        total_pages=1,
        device="cpu",
        results=[page],
        processing_time_ms=120.5
    )
    data = resp.model_dump()
    assert data["success"] is True
    assert len(data["results"][0]["blocks"]) == 1
    assert data["results"][0]["blocks"][0]["confidence"] == 0.985
    assert data["total_pages"] == 1

def test_health_response():
    health = HealthResponse(
        status="healthy",
        ocr_version="PP-OCRv6",
        device="cpu",
        cuda_available=False,
        gpu_count=0,
        supported_formats=["jpg", "jpeg", "png", "webp", "pdf"]
    )
    assert health.status == "healthy"
    assert "pdf" in health.supported_formats

def test_error_response():
    err = ErrorResponse(
        success=False,
        error="File format not supported",
        code="INVALID_FILE_TYPE"
    )
    assert err.success is False
    assert err.code == "INVALID_FILE_TYPE"
