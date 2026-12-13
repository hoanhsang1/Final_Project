from pydantic import BaseModel, Field
from typing import List, Optional

class TextBlock(BaseModel):
    id: int = Field(..., description="Mã thứ tự của khối chữ trong trang")
    text: str = Field(..., description="Nội dung văn bản nhận diện được")
    confidence: float = Field(..., description="Độ tin cậy của mô hình từ 0.0 đến 1.0")
    box: List[List[int]] = Field(..., description="Tọa độ 4 điểm khung bao: [[x1, y1], [x2, y2], [x3, y3], [x4, y4]]")

class PageResult(BaseModel):
    page_number: int = Field(..., description="Số thứ tự trang (bắt đầu từ 1)")
    width: int = Field(..., description="Chiều rộng trang (pixel)")
    height: int = Field(..., description="Chiều cao trang (pixel)")
    full_text: str = Field(..., description="Toàn bộ văn bản ghép lại của trang")
    blocks: List[TextBlock] = Field(default_factory=list, description="Danh sách các khối chữ")
    image_data: Optional[str] = Field(None, description="Data URL Base64 của ảnh trang để vẽ canvas")

class OCRResponse(BaseModel):
    success: bool = True
    filename: str = Field(..., description="Tên file gốc tải lên")
    file_type: str = Field(..., description="Loại file: pdf, jpg, png, webp")
    total_pages: int = Field(..., description="Tổng số trang xử lý")
    device: str = Field(..., description="Thiết bị thực thi: gpu hoặc cpu")
    results: List[PageResult] = Field(default_factory=list, description="Kết quả chi tiết từng trang")
    processing_time_ms: float = Field(..., description="Thời gian xử lý tính bằng mili-giây")

class HealthResponse(BaseModel):
    status: str = "healthy"
    ocr_version: str
    device: str
    cuda_available: bool
    gpu_count: int
    supported_formats: List[str]

class ErrorResponse(BaseModel):
    success: bool = False
    error: str = Field(..., description="Thông báo lỗi chi tiết")
    code: str = Field(..., description="Mã lỗi hệ thống")
