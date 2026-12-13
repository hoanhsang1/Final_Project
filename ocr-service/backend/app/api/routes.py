import logging
from typing import Optional
from fastapi import APIRouter, File, UploadFile, Form, HTTPException, status
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.ocr_engine import ocr_engine
from app.services.ocr_service import ocr_service
from app.schemas.ocr_schema import HealthResponse, OCRResponse, ErrorResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1", tags=["OCR API"])

@router.get("/health", response_model=HealthResponse, summary="Kiểm tra trạng thái hệ thống OCR")
async def health_check():
    """Trả về thông tin phiên bản OCR và thiết bị tính toán (GPU / CPU)."""
    device_info = ocr_engine.get_device_info()
    return HealthResponse(
        status="healthy",
        ocr_version=device_info["ocr_version"],
        device=device_info["device"],
        cuda_available=device_info["cuda_available"],
        gpu_count=device_info["gpu_count"],
        supported_formats=settings.SUPPORTED_EXTENSIONS
    )

@router.post(
    "/ocr",
    response_model=OCRResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Lỗi định dạng file hoặc dữ liệu không hợp lệ"},
        500: {"model": ErrorResponse, "description": "Lỗi nội bộ server"}
    },
    summary="Nhận diện ký tự quang học từ PDF hoặc ảnh"
)
async def perform_ocr(
    file: UploadFile = File(..., description="File tài liệu PDF hoặc ảnh (JPG, PNG, WebP)"),
    lang: str = Form(default=settings.DEFAULT_LANG, description="Mã ngôn ngữ nhận diện (vd: vi, en, ch)"),
    det: bool = Form(default=True, description="Kích hoạt phát hiện vị trí văn bản (Detection)"),
    rec: bool = Form(default=True, description="Kích hoạt nhận dạng ký tự (Recognition)"),
    cls: bool = Form(default=True, description="Kích hoạt tự động xoay hướng văn bản góc nghiêng"),
    page_range: Optional[str] = Form(default=None, description="Dải trang cần xử lý nếu là PDF (vd: '1-3', '1,3,5')"),
    include_image: bool = Form(default=True, description="Trả về ảnh base64 của từng trang để vẽ canvas trên Frontend")
):
    # 1. Đọc nội dung file
    try:
        content = await file.read()
    except Exception as e:
        logger.error(f"Không thể đọc file upload: {e}")
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content=ErrorResponse(
                success=False,
                error=f"Không thể đọc file tải lên: {str(e)}",
                code="FILE_READ_ERROR"
            ).model_dump()
        )

    # 2. Kiểm tra dung lượng file
    max_bytes = settings.MAX_FILE_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content=ErrorResponse(
                success=False,
                error=f"Dung lượng file vượt quá giới hạn cho phép ({settings.MAX_FILE_SIZE_MB}MB).",
                code="FILE_TOO_LARGE"
            ).model_dump()
        )

    # 3. Thực hiện OCR
    filename = file.filename or "uploaded_file"
    try:
        response: OCRResponse = ocr_service.process_document(
            file_bytes=content,
            filename=filename,
            lang=lang,
            det=det,
            rec=rec,
            cls=cls,
            page_range=page_range,
            include_image=include_image
        )
        return response
    except ValueError as val_err:
        logger.warning(f"Lỗi xác thực file '{filename}': {val_err}")
        return JSONResponse(
            status_code=status.HTTP_400_BAD_REQUEST,
            content=ErrorResponse(
                success=False,
                error=str(val_err),
                code="INVALID_FILE_TYPE"
            ).model_dump()
        )
    except Exception as exc:
        logger.error(f"Lỗi xử lý OCR cho file '{filename}': {exc}", exc_info=True)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=ErrorResponse(
                success=False,
                error=f"Lỗi xử lý nội bộ hệ thống OCR: {str(exc)}",
                code="OCR_PROCESSING_ERROR"
            ).model_dump()
        )
