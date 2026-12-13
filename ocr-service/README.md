# Hệ Thống Nhận Diện Ký Tự (OCR Service) - PaddleOCR v6

Hệ thống OCR toàn diện dành cho văn bản in:
- **Backend:** Python + FastAPI + PaddleOCR v6 (PP-OCRv6) hỗ trợ GPU (CUDA) và tự động fallback về CPU.
- **APIs:** RESTful API chuẩn OpenAPI / Swagger với định dạng dữ liệu trả về JSON đầy đủ (tọa độ bounding box 4 điểm, điểm tin cậy `confidence`, toàn bộ text, thời gian xử lý...).
- **Frontend:** HTML5 / CSS3 / JavaScript thuần (Vanilla JS), không phụ thuộc framework hay CDN bên ngoài, cho phép kéo thả và tải tệp PDF / JPG / PNG, hiển thị bounding box tương tác trên Canvas HTML5.

---

## 1. Cấu Trúc Thư Mục

```
ocr-service/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes.py         # Định nghĩa các endpoints /api/v1/health & /api/v1/ocr
│   │   ├── core/
│   │   │   ├── config.py         # Cấu hình môi trường & tham số OCR
│   │   │   └── ocr_engine.py     # Singleton Wrapper cho PaddleOCR v6 (GPU/CPU fallback)
│   │   ├── schemas/
│   │   │   └── ocr_schema.py     # Pydantic Schemas cho Request/Response JSON
│   │   ├── services/
│   │   │   ├── file_service.py   # Xử lý PDF in-memory (PyMuPDF) và ảnh (Pillow)
│   │   │   └── ocr_service.py    # Pipeline điều phối nhận diện văn bản
│   │   └── main.py               # Ứng dụng FastAPI, middleware CORS & static mount
│   ├── tests/
│   │   ├── test_config_and_schemas.py
│   │   ├── test_file_service.py
│   │   ├── test_ocr_service.py
│   │   ├── test_api_routes.py
│   │   └── test_e2e.py
│   └── requirements.txt
├── frontend/
│   ├── css/
│   │   └── style.css             # Giao diện hiện đại, responsive, dark/light accents
│   ├── js/
│   │   └── app.js                # Vanilla JS: Canvas rendering, Bounding Box hover tooltip, Tabs
│   └── index.html                # Single-page Application thuần HTML
├── run.py                        # Script khởi chạy server 1 lệnh
└── README.md
```

---

## 2. Yêu Cầu & Cài Đặt Môi Trường

### Cài đặt thư viện Python
Yêu cầu Python >= 3.9 (đã kiểm thử tương thích hoàn toàn trên Python 3.10 - 3.14):

```bash
# Cài đặt các thư viện lõi
pip install fastapi uvicorn[standard] python-multipart pydantic-settings PyMuPDF Pillow pytest httpx
```

### Hỗ trợ GPU (NVIDIA CUDA)
Nếu máy có GPU NVIDIA và đã cài đặt CUDA/cuDNN:
```bash
# Cài đặt paddlepaddle-gpu phù hợp với phiên bản CUDA của bạn:
# Ví dụ CUDA 11.8:
pip install paddlepaddle-gpu -i https://www.paddlepaddle.org.cn/packages/stable/cu118/
pip install paddleocr>=2.7.0
```

> **Lưu ý:** Hệ thống được tích hợp cơ chế **tự động kiểm tra GPU**: Nếu chưa cài `paddlepaddle-gpu` hoặc máy tính không có card đồ họa CUDA, hệ thống sẽ tự động fallback sang CPU mà không gây crash server.

---

## 3. Khởi Động Server

Từ thư mục gốc dự án:
```bash
python ocr-service/run.py
```
Hoặc:
```bash
python -m uvicorn app.main:app --app-dir ocr-service/backend --host 0.0.0.0 --port 8000 --reload
```

Truy cập:
- **Giao diện Web:** `http://localhost:8000`
- **Tài liệu Swagger API:** `http://localhost:8000/docs`
- **Tài liệu Redoc API:** `http://localhost:8000/redoc`

---

## 4. Tài Liệu REST APIs

### 4.1. Kiểm Tra Trạng Thái Hệ Thống
- **Endpoint:** `GET /api/v1/health`
- **Mô tả:** Trả về thông tin trạng thái hoạt động, phiên bản OCR, thiết bị đang sử dụng (`gpu` hoặc `cpu`), số lượng GPU khả dụng.
- **Ví dụ phản hồi JSON:**
```json
{
  "status": "healthy",
  "ocr_version": "PP-OCRv6",
  "device": "cpu",
  "cuda_available": false,
  "gpu_count": 0,
  "supported_formats": ["pdf", "jpg", "jpeg", "png", "webp"]
}
```

### 4.2. Nhận Diện Ký Tự (OCR)
- **Endpoint:** `POST /api/v1/ocr`
- **Content-Type:** `multipart/form-data`
- **Tham số Form:**
  - `file` (bắt buộc): Tệp tài liệu cần OCR (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.webp`).
  - `lang` (tùy chọn, mặc định `vi`): Mã ngôn ngữ (`vi`, `en`, `ch`, `korean`, `japan`, `latin`...).
  - `det` (tùy chọn, boolean, mặc định `true`): Bật/tắt phát hiện vị trí văn bản.
  - `rec` (tùy chọn, boolean, mặc định `true`): Bật/tắt nhận diện ký tự.
  - `cls` (tùy chọn, boolean, mặc định `true`): Bật/tắt tự động xoay hướng văn bản góc 90°/180°/270°.
  - `page_range` (tùy chọn, chỉ áp dụng cho PDF): Các trang cần xử lý, ví dụ: `1,2,5-10` hoặc `1-3`. Nếu bỏ trống, hệ thống sẽ OCR toàn bộ tài liệu.
  - `include_image` (tùy chọn, boolean, mặc định `true`): Trả về base64 ảnh của từng trang trong JSON để frontend vẽ bounding box lên Canvas.

- **Ví dụ phản hồi JSON:**
```json
{
  "success": true,
  "filename": "sample_contract.pdf",
  "file_type": "pdf",
  "total_pages": 1,
  "device": "cpu",
  "processing_time_ms": 328.5,
  "results": [
    {
      "page_number": 1,
      "width": 1240,
      "height": 1754,
      "full_text": "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc",
      "blocks": [
        {
          "id": 1,
          "text": "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
          "confidence": 0.985,
          "box": [[340, 85], [900, 85], [900, 115], [340, 115]]
        },
        {
          "id": 2,
          "text": "Độc lập - Tự do - Hạnh phúc",
          "confidence": 0.991,
          "box": [[410, 130], [830, 130], [830, 160], [410, 160]]
        }
      ],
      "image_data": "data:image/jpeg;base64,/9j/4AAQSkZJRg..."
    }
  ]
}
```

---

## 5. Chạy Kiểm Thử Tự Động (Tests)

Toàn bộ backend được bao phủ bởi 20 bài unit tests & E2E tests:
```bash
python -m pytest ocr-service/backend/tests/ -v
```
Kết quả kiểm thử:
- `test_config_and_schemas.py`: 5 tests
- `test_file_service.py`: 4 tests
- `test_ocr_service.py`: 3 tests
- `test_api_routes.py`: 4 tests
- `test_e2e.py`: 4 tests
- **Tổng cộng: 20/20 PASSED.**
