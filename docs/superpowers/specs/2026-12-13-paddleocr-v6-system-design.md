# Design Document: Hệ thống OCR với PaddleOCR v6 (Python FastAPI Backend + HTML Frontend)

- **Ngày tạo:** 2026-12-13
- **Tác giả:** AI Assistant & Người dùng
- **Trạng thái:** Chờ duyệt (Pending Approval)

---

## 1. Intent & The Why
Hệ thống được xây dựng nhằm cung cấp giải pháp nhận dạng ký tự quang học (OCR) hiện đại, nhẹ, chính xác cho **văn bản in** (tài liệu hành chính, giấy tờ, sách báo, scan PDF/ảnh). Hệ thống cung cấp API RESTful trả về kết quả JSON chi tiết cho các ứng dụng tích hợp, đi kèm giao diện web HTML tương tác trực quan để người dùng cuối tải lên và kiểm tra trực tiếp.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Backend:**
  - Cung cấp RESTful API viết bằng Python (FastAPI).
  - Tích hợp mô hình **PaddleOCR v6 (PP-OCRv6)** để phát hiện (Detection) và nhận diện chữ (Recognition), hỗ trợ văn bản in tiếng Việt và tiếng Anh.
  - Hỗ trợ phần cứng linh hoạt: tự động nhận diện và kích hoạt **GPU (CUDA)** nếu có, fallback tự động và mượt mà về **CPU** nếu không có GPU.
  - Nhận diện và xử lý linh hoạt các định dạng đầu vào: **JPG, JPEG, PNG, WebP** và **PDF** (nhiều trang).
  - Trả về JSON chuẩn hóa gồm: danh sách trang, văn bản tổng hợp (full text), các khối text (blocks) với nội dung, độ tin cậy (confidence score), tọa độ khung bao (bounding box `[[x1, y1], [x2, y2], [x3, y3], [x4, y4]]`), thời gian xử lý và thông tin thiết bị chạy (CPU/GPU).
  - Cung cấp API Health check `/api/v1/health` báo trạng thái service và cấu hình phần cứng.
- **Frontend:**
  - Giao diện người dùng thuần **HTML5 / CSS3 / Vanilla JavaScript** (không dùng framework nặng hay build tool).
  - Cho phép người dùng kéo thả (drag & drop) hoặc click chọn file PDF/JPG/PNG.
  - Hiển thị bản xem trước ảnh / trang PDF.
  - Vẽ trực quan các bounding box lên trên ảnh tương ứng với từng đoạn text tìm được, hover vào hiện thông tin text + confidence.
  - Khung hiển thị JSON kết quả có định dạng đẹp (syntax highlighted / formatted) kèm nút Copy JSON và Download JSON.
  - Có thanh điều hướng trang (Pagination) khi tài liệu tải lên là PDF nhiều trang.

### Non-Goals
- Nhận dạng chữ viết tay phức tạp (Handwritten OCR chuyên sâu).
- Quản lý tài khoản, xác thực người dùng (Auth/RBAC) hay lưu trữ lâu dài vào cơ sở dữ liệu (đây là AI microservice xử lý stateless).
- Chỉnh sửa trực tiếp file PDF gốc.

### Anti-Goals
- Không cài đặt các dependency nặng nề bên ngoài hệ điều hành như Poppler C++ binary (thay vào đó dùng thư viện Python native `PyMuPDF / fitz`).
- Không làm gián đoạn hoặc xung đột với cấu trúc dự án hiện có (`backend/`, `frontend/` của MEMS), module OCR sẽ được cô lập hoàn toàn trong thư mục `ocr-service/`.

---

## 3. Constraints
- **Môi trường:** Windows / Linux (Python 3.10 - 3.12+).
- **Thư viện OCR:** `paddleocr`, `paddlepaddle` (hoặc `paddlepaddle-gpu` nếu có CUDA).
- **Thư viện PDF:** `PyMuPDF` (`fitz`) để chuyển PDF thành stream ảnh bộ nhớ (in-memory).
- **Frontend:** Không dùng React/Vue/Angular hay Webpack/Vite; chỉ dùng HTML/CSS/JS thuần để có thể mở ngay hoặc serve static.

---

## 4. Approaches & Tradeoffs

| Phương án | Mô tả | Ưu điểm | Nhược điểm | Quyết định |
| :--- | :--- | :--- | :--- | :--- |
| **Phương án 1: FastAPI All-in-One (Khuyến nghị)** | FastAPI phục vụ cả REST API (`/api/v1/ocr`) và mount thư mục `frontend/` tĩnh phục vụ giao diện tại root `/`. Bật đồng thời CORS. | Khởi động chỉ 1 lệnh (`uvicorn`), không lỗi CORS, dễ test & triển khai, cấu trúc gọn gàng. | Backend và UI phục vụ từ cùng 1 host. | **ĐÃ CHỌN** |
| **Phương án 2: Decoupled Standalone UI & API** | Backend API chạy cổng 8000, Frontend HTML chạy riêng biệt qua browser file hoặc web server khác. | Tách biệt hoàn toàn code UI và server. | Người dùng phải mở 2 nơi, cần cấu hình URL API động, dễ lỗi CORS. | Bị loại |
| **Phương án 3: Asynchronous Worker (Celery/Redis)** | File upload vào hàng đợi Celery, client polling kết quả qua task ID. | Xử lý tốt tài liệu hàng trăm trang không timeout HTTP. | Quá cồng kềnh, cần cài thêm Redis broker, không phù hợp cho demo và tương tác trực tiếp. | Bị loại |

---

## 5. Detailed Architecture & Design Decisions

### 5.1 Cấu trúc thư mục dự án (`ocr-service/`)
```text
ocr-service/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py              # Khởi tạo FastAPI, CORS, mount routes & static UI
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   ├── config.py        # Cấu hình môi trường (USE_GPU, OCR_VERSION, PORT...)
│   │   │   └── ocr_engine.py    # Wrapper quản lý PaddleOCR instance, GPU/CPU detection
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── pdf_service.py   # Chuyển đổi PDF sang ảnh (PyMuPDF)
│   │   │   └── ocr_service.py   # Pipeline tiền xử lý, OCR và định dạng JSON
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── ocr_schema.py    # Pydantic models cho response & request
│   │   └── api/
│   │       ├── __init__.py
│   │       └── routes.py        # Endpoints: POST /api/v1/ocr, GET /api/v1/health
│   ├── requirements.txt         # Danh sách dependencies
│   └── README.md                # Hướng dẫn cài đặt & chạy
├── frontend/
│   ├── index.html               # Trang giao diện chính
│   ├── css/
│   │   └── style.css            # Giao diện hiện đại, responsive, hỗ trợ dark/light
│   └── js/
│       └── app.js               # Kéo thả file, gọi API, vẽ bounding box, render JSON
└── run.py                       # Entrypoint chạy nhanh service
```

### 5.2 API Contract

#### Endpoint 1: `GET /api/v1/health`
- **Mô tả:** Trả về trạng thái hoạt động của OCR Engine và thiết bị phần cứng.
- **Response 200 OK:**
  ```json
  {
    "status": "healthy",
    "ocr_version": "PP-OCRv6",
    "device": "gpu",
    "cuda_available": true,
    "gpu_count": 1,
    "supported_formats": ["jpg", "jpeg", "png", "webp", "pdf"]
  }
  ```

#### Endpoint 2: `POST /api/v1/ocr`
- **Content-Type:** `multipart/form-data`
- **Request Parameters:**
  - `file`: File upload (`UploadFile`, định dạng PDF/JPG/JPEG/PNG/WebP, tối đa 25MB).
  - `lang`: Chuỗi ngôn ngữ nhận dạng (Query/Form, mặc định `vi`, hỗ trợ `en`, `ch`, v.v.).
  - `det`: boolean (mặc định `true` - có chạy text detection hay không).
  - `rec`: boolean (mặc định `true` - có chạy text recognition hay không).
  - `cls`: boolean (mặc định `true` - tự động xoay hướng văn bản góc nghiêng/ngược).
  - `page_range`: string tùy chọn (ví dụ: `"1-5"` hoặc `"1,3,5"`). Mặc định nếu không truyền sẽ xử lý tối đa 10 trang đầu để tránh nghẽn luồng đồng bộ.
  - `include_image`: boolean (mặc định `true` - trả về ảnh base64 của trang để Frontend vẽ trực tiếp canvas bounding box mà không cần cài thêm thư viện PDF phía client).
- **Response 200 OK:**
  ```json
  {
    "success": true,
    "filename": "document.pdf",
    "file_type": "pdf",
    "total_pages": 1,
    "device": "gpu",
    "results": [
      {
        "page_number": 1,
        "width": 1240,
        "height": 1754,
        "image_data": "data:image/jpeg;base64,...",
        "full_text": "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc",
        "blocks": [
          {
            "id": 1,
            "text": "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
            "confidence": 0.985,
            "box": [[120, 45], [450, 45], [450, 70], [120, 70]]
          }
        ]
      }
    ],
    "processing_time_ms": 235.4
  }
  ```
- **Error Response (400/500):**
  ```json
  {
    "success": false,
    "error": "Định dạng file không được hỗ trợ. Chỉ chấp nhận PDF, JPG, PNG, WebP.",
    "code": "INVALID_FILE_TYPE"
  }
  ```

### 5.3 Xử lý PDF & Image In-Memory
- File gửi lên được đọc dưới dạng byte stream.
- Nếu là PDF: Sử dụng `fitz.open(stream=bytes, filetype="pdf")`, lọc theo `page_range` (mặc định tối đa 10 trang), duyệt từng trang và render ra pixmap PNG/RGB numpy array với DPI tiêu chuẩn (150 DPI). Khi `include_image=True`, trang được nén thành JPEG base64 gọn nhẹ trả về cho UI.
- Nếu là ảnh: Dùng `PIL.Image.open` hoặc `cv2.imdecode` chuyển đổi sang mảng numpy RGB tương thích với PaddleOCR. Khi `include_image=True`, trả về data URL của ảnh để canvas vẽ bounding box.

### 5.4 Quản lý PaddleOCR & GPU Fallback
- Khi ứng dụng khởi động, singleton `OCREngine` được nạp sẵn vào bộ nhớ (tránh độ trễ nạp model ở mỗi request).
- Kiểm tra `paddle.device.is_compiled_with_cuda()`:
  - Nếu `True` và có GPU: `use_gpu=True`.
  - Nếu `False` hoặc gặp ngoại lệ: Ghi log cảnh báo và fallback sang `use_gpu=False`.
- Khởi tạo với `ocr_version="PP-OCRv6"` (hoặc tự động dùng PP-OCRv4 nếu bản wheel cài đặt chưa có v6).

### 5.5 Giao diện Frontend
- Layout chia 2 cột (Desktop) hoặc 1 cột (Mobile):
  - **Cột trái:** Vùng kéo thả file, thông tin file, nút gửi OCR, bộ lọc cấu hình (ngôn ngữ, xoay chữ), và khung hiển thị ảnh/PDF kèm các khung chữ (bounding boxes canvas overlay).
  - **Cột phải:** Tab văn bản trích xuất (Plain text) và Tab JSON Raw kèm tính năng Copy/Download JSON.
- Bộ điều khiển trang: Nếu là PDF nhiều trang, có thanh bấm chuyển giữa các trang (Trang 1, Trang 2,...) để xem tương ứng.

---

## 6. What's Left to the Builder
- Thiết lập chi tiết file `requirements.txt` với các phiên bản tương thích (FastAPI, uvicorn, PyMuPDF, paddleocr, Pillow, python-multipart).
- Tinh chỉnh CSS hiện đại (bóng đổ, bo góc, hiệu ứng hover, màu sắc hài hòa dễ nhìn).
- Xử lý các edge cases: file rỗng, file PDF bị hỏng, ảnh không tìm thấy chữ nào.
