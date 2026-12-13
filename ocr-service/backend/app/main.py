from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse, HTMLResponse

from app.core.config import settings
from app.api.routes import router

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="RESTful API cho hệ thống nhận diện văn bản in sử dụng PaddleOCR v6 (PP-OCRv6) hỗ trợ PDF/JPG/PNG."
)

# Cấu hình CORS để frontend độc lập có thể gọi thoải mái
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include các API routes
app.include_router(router)

# Đường dẫn đến thư mục frontend tĩnh
# app/main.py -> backend/app -> backend -> ocr-service -> frontend
frontend_dir = Path(__file__).resolve().parent.parent.parent / "frontend"

if frontend_dir.exists():
    app.mount("/static", StaticFiles(directory=str(frontend_dir)), name="static")

@app.get("/", summary="Trang chủ giao diện OCR Web")
async def serve_index():
    index_file = frontend_dir / "index.html"
    if index_file.exists():
        return FileResponse(str(index_file))
    return HTMLResponse(
        """
        <!DOCTYPE html>
        <html>
        <head><title>PaddleOCR v6 API Service</title></head>
        <body style="font-family: sans-serif; padding: 40px; text-align: center;">
            <h1>Hệ thống OCR - PaddleOCR v6</h1>
            <p>Backend API đang hoạt động bình thường!</p>
            <p><a href="/docs" style="color: #4F46E5; font-weight: bold;">Xem tài liệu Swagger API (/docs)</a></p>
        </body>
        </html>
        """
    )
