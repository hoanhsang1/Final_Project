# PaddleOCR v6 OCR System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Xây dựng hệ thống OCR nhận diện văn bản in hoàn chỉnh sử dụng PaddleOCR (PP-OCRv6) trên Python FastAPI Backend, trả về JSON đầy đủ cấu trúc và tích hợp giao diện HTML trực quan hỗ trợ PDF/JPG/PNG/WebP.

**Architecture:** Ứng dụng FastAPI All-in-One: backend cung cấp API RESTful (`/api/v1/ocr`, `/api/v1/health`), tự động phát hiện và chuyển đổi GPU/CPU; module PyMuPDF xử lý PDF in-memory thành ảnh; đồng thời server mount thư mục `frontend/` phục vụ giao diện web tĩnh tương tác (drag & drop, canvas bounding box viewer, formatted JSON viewer) tại root `/`.

**Tech Stack:** Python 3.10+, FastAPI, Uvicorn, PaddleOCR, PaddlePaddle / PaddlePaddle-GPU, PyMuPDF (`fitz`), Pillow, HTML5, CSS3, Vanilla JavaScript.

**Spec:** `docs/superpowers/specs/2026-12-13-paddleocr-v6-system-design.md`

## Global Constraints

- Module OCR được tổ chức độc lập hoàn toàn trong thư mục `ocr-service/`.
- Backend viết bằng Python FastAPI, API trả về JSON chuẩn theo schema trong spec.
- Hỗ trợ GPU (CUDA) và tự động fallback về CPU nếu máy không có GPU/CUDA.
- Frontend là HTML/CSS/JavaScript thuần (không dùng Webpack/Vite/React/Vue, không dùng pdf.js ngoài, vẽ canvas trực tiếp dựa vào `image_data` base64 trả về từ backend).
- Hỗ trợ các định dạng: `.pdf`, `.jpg`, `.jpeg`, `.png`, `.webp`.

## Review Focus

- File upload không phải PDF/JPG/PNG/WebP (ví dụ `.txt`, `.exe`): API phải trả về HTTP 400 và JSON lỗi rõ ràng `INVALID_FILE_TYPE`.
- File PDF nhiều trang vượt quá giới hạn hoặc định dạng `page_range` không hợp lệ (ví dụ `"abc"`): Hệ thống parse an toàn, fallback về mặc định trang đầu hoặc báo lỗi 400 có thông điệp dễ hiểu.
- Ảnh không chứa văn bản (ảnh trắng hoặc ảnh cảnh không có chữ): API trả về `success: true`, mảng `blocks: []`, `full_text: ""` mà không bị crash hay null pointer.
- Bounding box scale trên Frontend: Canvas phải scale tọa độ bounding box tương thích chính xác với kích thước hiển thị thực tế của ảnh trên trình duyệt.
- Xử lý Unicode tiếng Việt có dấu: JSON response và Frontend text viewer phải hiển thị đúng bảng mã UTF-8 chuẩn xác, không lỗi font.

---

### Task 1: Scaffolding, Configuration & Schemas

**Files:**
- Create: `ocr-service/backend/requirements.txt`
- Create: `ocr-service/backend/app/core/config.py`
- Create: `ocr-service/backend/app/schemas/ocr_schema.py`
- Test: `ocr-service/backend/tests/test_config_and_schemas.py`

**Interfaces:**
- Produces:
  - `Settings` in `app.core.config` (cấu hình `OCR_VERSION`, `DEFAULT_LANG`, `USE_GPU`, `MAX_PAGES_PER_REQUEST`, `MAX_FILE_SIZE_MB`).
  - Pydantic models in `app.schemas.ocr_schema`: `TextBlock`, `PageResult`, `OCRResponse`, `HealthResponse`, `ErrorResponse`.

- [ ] **Step 1: Write test for configuration and Pydantic schemas**

```python
# ocr-service/backend/tests/test_config_and_schemas.py
from app.core.config import Settings
from app.schemas.ocr_schema import TextBlock, PageResult, OCRResponse, HealthResponse

def test_settings_defaults():
    settings = Settings()
    assert settings.OCR_VERSION == "PP-OCRv6"
    assert settings.DEFAULT_LANG == "vi"
    assert settings.MAX_PAGES_PER_REQUEST == 10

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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest ocr-service/backend/tests/test_config_and_schemas.py -v`
Expected: FAIL with ModuleNotFoundError.

- [ ] **Step 3: Implement `requirements.txt`, `config.py`, and `ocr_schema.py`**

Create `ocr-service/backend/requirements.txt` with: `fastapi`, `uvicorn[standard]`, `pydantic`, `pydantic-settings`, `python-multipart`, `PyMuPDF`, `Pillow`, `paddleocr`, `paddlepaddle`.
Implement `Settings` with pydantic-settings and models `TextBlock`, `PageResult`, `OCRResponse`, `HealthResponse`, `ErrorResponse`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest ocr-service/backend/tests/test_config_and_schemas.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add ocr-service/backend/
git commit -m "feat(ocr): add scaffolding, configuration and pydantic schemas"
```

---

### Task 2: In-Memory PDF & Image Processing Services

**Files:**
- Create: `ocr-service/backend/app/services/file_service.py`
- Test: `ocr-service/backend/tests/test_file_service.py`

**Interfaces:**
- Consumes:
  - `Settings` from `app.core.config`
- Produces:
  - `ParsedDocument`: dataclass/model chứa danh sách các trang đã render thành mảng numpy RGB, kèm kích thước (width, height) và base64 data URL nếu `include_image=True`.
  - `parse_uploaded_file(file_bytes: bytes, filename: str, page_range: Optional[str] = None, include_image: bool = True) -> ParsedDocument`
  - `validate_file_extension(filename: str) -> str`

- [ ] **Step 1: Write test for file processing and validation**

```python
# ocr-service/backend/tests/test_file_service.py
import pytest
import io
from PIL import Image
import fitz
from app.services.file_service import parse_uploaded_file, validate_file_extension, parse_page_range

def test_validate_file_extension():
    assert validate_file_extension("doc.PDF") == "pdf"
    assert validate_file_extension("photo.PNG") == "png"
    assert validate_file_extension("photo.jpg") == "jpg"
    with pytest.raises(ValueError):
        validate_file_extension("script.exe")

def test_parse_page_range():
    assert parse_page_range("1-3", max_pages=10, total_pages=5) == [0, 1, 2]
    assert parse_page_range("1,3", max_pages=10, total_pages=5) == [0, 2]
    assert parse_page_range(None, max_pages=3, total_pages=5) == [0, 1, 2]

def test_parse_image_file():
    img = Image.new("RGB", (200, 100), color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    doc = parse_uploaded_file(buf.getvalue(), "test.png", include_image=True)
    assert doc.file_type == "png"
    assert doc.total_pages == 1
    assert len(doc.pages) == 1
    assert doc.pages[0].width == 200
    assert doc.pages[0].height == 100
    assert doc.pages[0].image_data.startswith("data:image/jpeg;base64,")

def test_parse_pdf_file():
    pdf = fitz.open()
    page = pdf.new_page(width=300, height=400)
    page.draw_rect(fitz.Rect(50, 50, 250, 200), color=(0, 0, 0), fill=(1, 1, 1))
    buf = pdf.tobytes()
    doc = parse_uploaded_file(buf, "sample.pdf", include_image=True)
    assert doc.file_type == "pdf"
    assert doc.total_pages == 1
    assert doc.pages[0].width > 0
    assert doc.pages[0].height > 0
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest ocr-service/backend/tests/test_file_service.py -v`
Expected: FAIL with ModuleNotFoundError.

- [ ] **Step 3: Implement `file_service.py`**

Implement `validate_file_extension`, `parse_page_range`, và `parse_uploaded_file` sử dụng PyMuPDF (`fitz`) cho PDF và `Pillow` (`PIL.Image`) cho ảnh. Nén ảnh trả về sang JPEG base64 khi `include_image=True`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest ocr-service/backend/tests/test_file_service.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add ocr-service/backend/app/services/file_service.py ocr-service/backend/tests/test_file_service.py
git commit -m "feat(ocr): implement file validation and in-memory PDF/image parsing service"
```

---

### Task 3: OCREngine & OcrService with GPU/CPU Detection

**Files:**
- Create: `ocr-service/backend/app/core/ocr_engine.py`
- Create: `ocr-service/backend/app/services/ocr_service.py`
- Test: `ocr-service/backend/tests/test_ocr_service.py`

**Interfaces:**
- Consumes:
  - `Settings` from `app.core.config`
  - `ParsedDocument` from `app.services.file_service`
  - `OCRResponse`, `PageResult`, `TextBlock` from `app.schemas.ocr_schema`
- Produces:
  - `OCREngine`: Singleton quản lý đối tượng `PaddleOCR`, cache theo ngôn ngữ, tự động phát hiện GPU/CPU.
  - `OCRService.process_document(file_bytes: bytes, filename: str, lang: str, det: bool, rec: bool, cls: bool, page_range: Optional[str], include_image: bool) -> OCRResponse`

- [ ] **Step 1: Write test for OCR Engine and OCR Service**

```python
# ocr-service/backend/tests/test_ocr_service.py
import pytest
from unittest.mock import MagicMock, patch
from app.services.ocr_service import OCRService
from app.core.ocr_engine import OCREngine

def test_ocr_engine_device_detection():
    engine = OCREngine()
    device_info = engine.get_device_info()
    assert "device" in device_info
    assert device_info["device"] in ["gpu", "cpu"]

def test_process_document_mapping():
    # Mock PaddleOCR output format: [ [ [box, (text, conf)], ... ] ]
    mock_ocr_result = [
        [
            [
                [[10, 10], [100, 10], [100, 30], [10, 30]],
                ("HÓA ĐƠN BÁN LẺ", 0.98)
            ],
            [
                [[10, 40], [80, 40], [80, 60], [10, 60]],
                ("Tổng tiền", 0.95)
            ]
        ]
    ]
    with patch.object(OCREngine, "predict", return_value=mock_ocr_result):
        service = OCRService()
        from PIL import Image
        import io
        img = Image.new("RGB", (200, 100), color="white")
        buf = io.BytesIO()
        img.save(buf, format="PNG")
        
        response = service.process_document(
            file_bytes=buf.getvalue(),
            filename="invoice.png",
            lang="vi"
        )
        assert response.success is True
        assert response.total_pages == 1
        assert len(response.results[0].blocks) == 2
        assert response.results[0].blocks[0].text == "HÓA ĐƠN BÁN LẺ"
        assert response.results[0].blocks[0].confidence == 0.98
        assert "HÓA ĐƠN BÁN LẺ\nTổng tiền" in response.results[0].full_text
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest ocr-service/backend/tests/test_ocr_service.py -v`
Expected: FAIL with ModuleNotFoundError.

- [ ] **Step 3: Implement `ocr_engine.py` and `ocr_service.py`**

- `ocr_engine.py`: Bọc khởi tạo `PaddleOCR(ocr_version="PP-OCRv6", use_gpu=..., lang=...)`. Nếu lỗi v6 do package version, fallback nhẹ nhàng về v4. Cache instance theo `lang`.
- `ocr_service.py`: Đo thời gian thực hiện (`time.perf_counter()`), gọi `file_service` để parse document, duyệt từng trang qua `engine.predict`, format tọa độ box nguyên vẹn, sinh `full_text` và build `OCRResponse`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest ocr-service/backend/tests/test_ocr_service.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add ocr-service/backend/app/core/ocr_engine.py ocr-service/backend/app/services/ocr_service.py ocr-service/backend/tests/test_ocr_service.py
git commit -m "feat(ocr): implement OCR engine with GPU fallback and OCR processing service"
```

---

### Task 4: FastAPI Routes, Application Entrypoint & Health API

**Files:**
- Create: `ocr-service/backend/app/api/routes.py`
- Create: `ocr-service/backend/app/main.py`
- Create: `ocr-service/run.py`
- Test: `ocr-service/backend/tests/test_api_routes.py`

**Interfaces:**
- Consumes:
  - `OCRService` from `app.services.ocr_service`
  - `OCREngine` from `app.core.ocr_engine`
  - `Settings` from `app.core.config`
- Produces:
  - Endpoints: `GET /api/v1/health`, `POST /api/v1/ocr`.
  - Static mount for `/` pointing to `ocr-service/frontend`.

- [ ] **Step 1: Write integration tests for API endpoints**

```python
# ocr-service/backend/tests/test_api_routes.py
from fastapi.testclient import TestClient
from unittest.mock import patch
from app.main import app
from app.core.ocr_engine import OCREngine

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert "device" in data
    assert "supported_formats" in data

def test_ocr_invalid_file_extension():
    response = client.post(
        "/api/v1/ocr",
        files={"file": ("virus.exe", b"binary content", "application/octet-stream")}
    )
    assert response.status_code == 400
    data = response.json()
    assert data["success"] is False
    assert data["code"] == "INVALID_FILE_TYPE"

def test_ocr_valid_image_success():
    from PIL import Image
    import io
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
            data={"lang": "vi"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert data["filename"] == "test.jpg"
        assert len(data["results"][0]["blocks"]) == 1
        assert data["results"][0]["blocks"][0]["text"] == "Test Text"
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest ocr-service/backend/tests/test_api_routes.py -v`
Expected: FAIL with ModuleNotFoundError.

- [ ] **Step 3: Implement `routes.py`, `main.py`, and `run.py`**

- `routes.py`: Định nghĩa route `/api/v1/health` và `/api/v1/ocr`.
- `main.py`: Khởi tạo FastAPI, CORS Middleware (`allow_origins=["*"]`), include API router, mount static directory `frontend/` tại `/`.
- `run.py`: Script khởi động nhanh server: `uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest ocr-service/backend/tests/test_api_routes.py -v`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add ocr-service/backend/app/api/ ocr-service/backend/app/main.py ocr-service/run.py ocr-service/backend/tests/test_api_routes.py
git commit -m "feat(ocr): implement FastAPI endpoints, static file mounting, and server runner"
```

---

### Task 5: Frontend Single-Page Interface (HTML / CSS / JS)

**Files:**
- Create: `ocr-service/frontend/index.html`
- Create: `ocr-service/frontend/css/style.css`
- Create: `ocr-service/frontend/js/app.js`

**Interfaces:**
- Consumes:
  - `POST /api/v1/ocr` và `GET /api/v1/health` từ backend
- Produces:
  - Giao diện trực quan cho phép drag & drop PDF/JPG/PNG/WebP.
  - Bộ điều khiển trang (Pagination) khi file là PDF nhiều trang.
  - Bounding Box Canvas Overlay tương tác: tự động scale tọa độ, hover hiện text + confidence score.
  - Tab Text trích xuất (có nút Copy text) và Tab JSON Raw (có nút Copy JSON & Download JSON).
  - Badge trạng thái phần cứng (GPU/CPU) nạp động từ `/api/v1/health`.

- [ ] **Step 1: Implement `index.html`**

Cấu trúc semantic HTML:
- Header: Logo, tiêu đề "Hệ thống OCR - PaddleOCR v6", Badge phần cứng (CPU/GPU status).
- Main Content 2 cột:
  - Cột trái: Dropzone tải file (hỗ trợ kéo thả & nút chọn file), Tùy chọn cấu hình (Ngôn ngữ: Tiếng Việt, Tiếng Anh, Đa ngôn ngữ; Xoay chữ CLS; Dải trang), Nút "Bắt đầu nhận diện OCR".
  - Khung Preview: Thanh pagination (nếu nhiều trang), Canvas tương tác vẽ ảnh và bounding box kèm Tooltip.
  - Cột phải: Tabs chuyển đổi giữa "Văn bản trích xuất" và "Dữ liệu JSON", nút "Sao chép", nút "Tải JSON", thanh thời gian xử lý (`processing_time_ms`).

- [ ] **Step 2: Implement `style.css`**

Thiết kế hiện đại, sạch sẽ:
- CSS variables cho màu sắc (Primary: Indigo `#4F46E5`, Success: Emerald `#10B981`, Background: `#F8FAFC`, Surface: `#FFFFFF`).
- Dropzone hiệu ứng viền đứt nét, hover đổi màu mượt mà.
- Canvas overlay căn giữa, responsive theo chiều rộng khung chứa.
- Bounding box styling: viền xanh ngọc trong suốt, hover sáng rực kèm tooltip thông tin chữ và tỷ lệ chính xác %.
- Code block JSON có scroll, font Monospace, dễ đọc.

- [ ] **Step 3: Implement `app.js`**

Logic xử lý client:
- Kiểm tra `/api/v1/health` khi tải trang để cập nhật trạng thái thiết bị (GPU/CPU).
- Xử lý Drag & Drop file vào dropzone và kiểm tra file extension.
- Gửi `FormData` lên `POST /api/v1/ocr`, hiển thị loading spinner và disable nút khi đang xử lý.
- Khi nhận JSON response:
  - Nếu là PDF nhiều trang: sinh danh sách nút trang `[1, 2, ...]`.
  - Vẽ trang hiện tại lên `<canvas>`: nạp `page.image_data` (base64 data URL), vẽ ảnh lên canvas theo đúng tỷ lệ, sau đó vẽ các polygon/rectangles của `blocks`.
  - Bắt sự kiện `mousemove` trên canvas: tính toán vị trí chuột, tìm block tương ứng và hiển thị tooltip nổi (text + confidence %).
  - Render plain text vào textarea / pre block.
  - Render formatted JSON với nút Copy và Download file `.json`.

- [ ] **Step 4: Verify Frontend visually and functionally**

Run command: khởi động server và gọi curl/test client kiểm tra static route `/` trả về HTML đầy đủ mã HTTP 200.

- [ ] **Step 5: Commit**

```bash
git add ocr-service/frontend/
git commit -m "feat(ocr): build responsive HTML/CSS/JS frontend with canvas bounding boxes and JSON viewer"
```

---

### Task 6: End-to-End System Verification & Documentation

**Files:**
- Create: `ocr-service/README.md`
- Create: `ocr-service/backend/tests/test_e2e.py`

**Interfaces:**
- Verifies:
  - Luồng trọn vẹn từ file thực tế (ảnh và PDF) qua API, trả về JSON chính xác.
  - Hướng dẫn cài đặt và lệnh chạy rõ ràng trong README.

- [ ] **Step 1: Write End-to-End test**

```python
# ocr-service/backend/tests/test_e2e.py
from fastapi.testclient import TestClient
from app.main import app
import fitz

client = TestClient(app)

def test_e2e_health_and_frontend():
    # 1. Frontend serves index.html
    fe_resp = client.get("/")
    assert fe_resp.status_code == 200
    assert "PaddleOCR" in fe_resp.text
    
    # 2. Health check
    health_resp = client.get("/api/v1/health")
    assert health_resp.status_code == 200
    assert health_resp.json()["status"] == "healthy"

def test_e2e_pdf_ocr_flow():
    # Create simple in-memory PDF
    pdf = fitz.open()
    page = pdf.new_page(width=400, height=200)
    page.insert_text((50, 100), "TEST DOCUMENT OCR", fontsize=20)
    pdf_bytes = pdf.tobytes()
    
    response = client.post(
        "/api/v1/ocr",
        files={"file": ("invoice.pdf", pdf_bytes, "application/pdf")},
        data={"lang": "vi", "include_image": "true"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["file_type"] == "pdf"
    assert data["total_pages"] == 1
    assert "results" in data
    assert len(data["results"]) == 1
    assert data["results"][0]["page_number"] == 1
```

- [ ] **Step 2: Run End-to-End test**

Run: `pytest ocr-service/backend/tests/test_e2e.py -v`
Expected: PASS

- [ ] **Step 3: Create `ocr-service/README.md`**

Viết tài liệu hướng dẫn chi tiết:
- Giới thiệu tổng quan và cấu trúc thư mục.
- Hướng dẫn cài đặt môi trường ảo (virtual environment) và dependencies.
- Hướng dẫn cài đặt PaddlePaddle cho CPU hoặc GPU (CUDA).
- Lệnh chạy server (`python run.py`).
- Tài liệu API endpoints và curl mẫu.
- Hướng dẫn sử dụng giao diện web trực quan.

- [ ] **Step 4: Commit**

```bash
git add ocr-service/README.md ocr-service/backend/tests/test_e2e.py
git commit -m "docs(ocr): add system documentation and end-to-end verification tests"
```
