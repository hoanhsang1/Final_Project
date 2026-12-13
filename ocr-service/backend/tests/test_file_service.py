import pytest
import io
from PIL import Image
from app.services.file_service import (
    parse_uploaded_file,
    validate_file_extension,
    parse_page_range,
    ParsedDocument,
    ParsedPage
)

def test_validate_file_extension():
    assert validate_file_extension("document.PDF") == "pdf"
    assert validate_file_extension("photo.PNG") == "png"
    assert validate_file_extension("scan.jpg") == "jpg"
    assert validate_file_extension("scan.JPEG") == "jpeg"
    assert validate_file_extension("web.webp") == "webp"
    with pytest.raises(ValueError) as exc:
        validate_file_extension("malware.exe")
    assert "Định dạng file không được hỗ trợ" in str(exc.value)

def test_parse_page_range():
    assert parse_page_range("1-3", max_pages=10, total_pages=5) == [0, 1, 2]
    assert parse_page_range("1,3", max_pages=10, total_pages=5) == [0, 2]
    assert parse_page_range("2", max_pages=10, total_pages=5) == [1]
    assert parse_page_range(None, max_pages=3, total_pages=5) == [0, 1, 2]
    # Out of bounds gracefully handled
    assert parse_page_range("10-20", max_pages=10, total_pages=3) == []
    # Invalid format falls back to default first pages
    assert parse_page_range("abc", max_pages=2, total_pages=5) == [0, 1]

def test_parse_image_file():
    img = Image.new("RGB", (240, 120), color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    
    doc = parse_uploaded_file(buf.getvalue(), "invoice.png", include_image=True)
    assert isinstance(doc, ParsedDocument)
    assert doc.file_type == "png"
    assert doc.total_pages == 1
    assert len(doc.pages) == 1
    
    page = doc.pages[0]
    assert isinstance(page, ParsedPage)
    assert page.page_number == 1
    assert page.width == 240
    assert page.height == 120
    assert page.image_data.startswith("data:image/jpeg;base64,")
    assert page.image_np is not None
    assert page.image_np.shape == (120, 240, 3)

def test_parse_pdf_file_mock(monkeypatch):
    import sys
    from unittest.mock import MagicMock
    
    # Tạo mock fitz
    mock_fitz = MagicMock()
    mock_doc = MagicMock()
    mock_doc.__len__.return_value = 2
    
    mock_page = MagicMock()
    mock_pix = MagicMock()
    mock_pix.width = 300
    mock_pix.height = 400
    # 300 * 400 * 3 = 360000 bytes
    mock_pix.samples = bytes([255] * (300 * 400 * 3))
    mock_page.get_pixmap.return_value = mock_pix
    
    mock_doc.__getitem__.return_value = mock_page
    mock_fitz.open.return_value = mock_doc
    mock_fitz.Matrix.return_value = MagicMock()
    
    monkeypatch.setitem(sys.modules, "fitz", mock_fitz)
    
    doc = parse_uploaded_file(b"%PDF-1.4...", "sample.pdf", page_range="1", include_image=True)
    assert doc.file_type == "pdf"
    assert doc.total_pages == 1
    assert doc.pages[0].page_number == 1
    assert doc.pages[0].width == 300
    assert doc.pages[0].height == 400
    assert doc.pages[0].image_data.startswith("data:image/jpeg;base64,")
