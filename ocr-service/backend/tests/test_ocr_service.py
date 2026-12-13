import io
import pytest
from unittest.mock import MagicMock, patch
from PIL import Image

from app.core.ocr_engine import OCREngine
from app.services.ocr_service import OCRService
from app.schemas.ocr_schema import OCRResponse

def test_ocr_engine_device_detection():
    engine = OCREngine()
    device_info = engine.get_device_info()
    assert "device" in device_info
    assert device_info["device"] in ["gpu", "cpu"]
    assert "cuda_available" in device_info
    assert "ocr_version" in device_info

def test_process_document_mapping_with_mock():
    # Mock kết quả trả về từ PaddleOCR: [ [ [box, (text, conf)], ... ] ]
    mock_ocr_result = [
        [
            [
                [[10, 10], [150, 10], [150, 35], [10, 35]],
                ("CỘNG HÒA XÃ HỘI CHỦ NGHĨA", 0.985)
            ],
            [
                [[10, 45], [120, 45], [120, 70], [10, 70]],
                ("Độc lập - Tự do", 0.962)
            ]
        ]
    ]
    
    with patch.object(OCREngine, "predict", return_value=mock_ocr_result):
        service = OCRService()
        
        # Tạo ảnh mẫu
        img = Image.new("RGB", (300, 150), color="white")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        
        response = service.process_document(
            file_bytes=buf.getvalue(),
            filename="document.png",
            lang="vi",
            det=True,
            rec=True,
            cls=True,
            page_range=None,
            include_image=True
        )
        
        assert isinstance(response, OCRResponse)
        assert response.success is True
        assert response.filename == "document.png"
        assert response.file_type == "png"
        assert response.total_pages == 1
        assert len(response.results) == 1
        
        page = response.results[0]
        assert page.page_number == 1
        assert len(page.blocks) == 2
        assert page.blocks[0].id == 1
        assert page.blocks[0].text == "CỘNG HÒA XÃ HỘI CHỦ NGHĨA"
        assert page.blocks[0].confidence == 0.985
        assert page.blocks[0].box == [[10, 10], [150, 10], [150, 35], [10, 35]]
        
        assert "CỘNG HÒA XÃ HỘI CHỦ NGHĨA\nĐộc lập - Tự do" in page.full_text
        assert response.processing_time_ms > 0

def test_process_document_empty_ocr_result():
    # Khi không có chữ nào tìm thấy (PaddleOCR trả về [None] hoặc [[]])
    mock_empty_result = [None]
    
    with patch.object(OCREngine, "predict", return_value=mock_empty_result):
        service = OCRService()
        img = Image.new("RGB", (100, 100), color="white")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        
        response = service.process_document(
            file_bytes=buf.getvalue(),
            filename="blank.png",
            lang="vi"
        )
        assert response.success is True
        assert len(response.results[0].blocks) == 0
        assert response.results[0].full_text == ""
