import io
import base64
from pathlib import Path
from typing import List, Optional, Tuple
from dataclasses import dataclass
import numpy as np
from PIL import Image

from app.core.config import settings

@dataclass
class ParsedPage:
    page_number: int
    width: int
    height: int
    image_np: np.ndarray
    image_data: Optional[str] = None

@dataclass
class ParsedDocument:
    filename: str
    file_type: str
    total_pages: int
    pages: List[ParsedPage]

def validate_file_extension(filename: str) -> str:
    """Xác thực đuôi file hợp lệ và trả về loại file chuẩn hóa (chữ thường)."""
    ext = Path(filename).suffix.lower().lstrip(".")
    if ext not in settings.SUPPORTED_EXTENSIONS:
        supported = ", ".join(settings.SUPPORTED_EXTENSIONS).upper()
        raise ValueError(
            f"Định dạng file không được hỗ trợ: '{ext}'. Chỉ chấp nhận: {supported}"
        )
    return ext

def parse_page_range(page_range: Optional[str], max_pages: int, total_pages: int) -> List[int]:
    """
    Phân tích chuỗi dải trang (vd: '1-3', '1,3,5') thành danh sách 0-indexed indices.
    Nếu không truyền hoặc không hợp lệ, trả về mặc định từ 0 đến min(max_pages, total_pages) - 1.
    """
    default_indices = list(range(min(max_pages, total_pages)))
    if not page_range or not isinstance(page_range, str):
        return default_indices

    cleaned = page_range.strip()
    if not cleaned:
        return default_indices

    indices = set()
    try:
        parts = cleaned.split(",")
        for part in parts:
            part = part.strip()
            if "-" in part:
                sub_parts = part.split("-")
                if len(sub_parts) == 2:
                    start = int(sub_parts[0].strip()) - 1
                    end = int(sub_parts[1].strip()) - 1
                    for idx in range(max(0, start), min(total_pages, end + 1)):
                        indices.add(idx)
            else:
                idx = int(part) - 1
                if 0 <= idx < total_pages:
                    indices.add(idx)
        
        sorted_indices = sorted(list(indices))
        return sorted_indices[:max_pages] if sorted_indices else []
    except Exception:
        # Fallback về mặc định an toàn
        return default_indices

def _pil_image_to_base64_jpeg(img: Image.Image, quality: int = 80) -> str:
    """Chuyển đổi PIL Image thành base64 data URL JPEG nhẹ."""
    buf = io.BytesIO()
    if img.mode != "RGB":
        img = img.convert("RGB")
    img.save(buf, format="JPEG", quality=quality, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("utf-8")
    return f"data:image/jpeg;base64,{b64}"

def _parse_image(file_bytes: bytes, filename: str, file_type: str, include_image: bool) -> ParsedDocument:
    """Xử lý các định dạng ảnh đơn trang (JPG, PNG, WebP)."""
    pil_img = Image.open(io.BytesIO(file_bytes))
    if pil_img.mode != "RGB":
        pil_img = pil_img.convert("RGB")
    
    width, height = pil_img.size
    img_np = np.array(pil_img)
    image_data = _pil_image_to_base64_jpeg(pil_img) if include_image else None
    
    page = ParsedPage(
        page_number=1,
        width=width,
        height=height,
        image_np=img_np,
        image_data=image_data
    )
    return ParsedDocument(
        filename=filename,
        file_type=file_type,
        total_pages=1,
        pages=[page]
    )

def _parse_pdf(file_bytes: bytes, filename: str, page_range: Optional[str], include_image: bool) -> ParsedDocument:
    """Xử lý file tài liệu PDF in-memory sử dụng PyMuPDF."""
    try:
        import fitz
    except ImportError:
        raise RuntimeError("PyMuPDF (fitz) chưa được cài đặt để xử lý PDF.")
        
    doc = fitz.open(stream=file_bytes, filetype="pdf")
    total_pages = len(doc)
    selected_indices = parse_page_range(
        page_range, 
        max_pages=settings.MAX_PAGES_PER_REQUEST, 
        total_pages=total_pages
    )
    
    parsed_pages = []
    # DPI 150: matrix zoom = 150 / 72 = ~2.083
    zoom = 150.0 / 72.0
    mat = fitz.Matrix(zoom, zoom)
    
    for idx in selected_indices:
        pdf_page = doc[idx]
        pix = pdf_page.get_pixmap(matrix=mat, alpha=False)
        width, height = pix.width, pix.height
        
        # Chuyển đổi pixmap sang mảng numpy RGB
        img_np = np.frombuffer(pix.samples, dtype=np.uint8).reshape((height, width, 3))
        
        image_data = None
        if include_image:
            pil_img = Image.frombytes("RGB", [width, height], pix.samples)
            image_data = _pil_image_to_base64_jpeg(pil_img)
            
        parsed_pages.append(
            ParsedPage(
                page_number=idx + 1,
                width=width,
                height=height,
                image_np=img_np,
                image_data=image_data
            )
        )
        
    return ParsedDocument(
        filename=filename,
        file_type="pdf",
        total_pages=len(parsed_pages),
        pages=parsed_pages
    )

def parse_uploaded_file(
    file_bytes: bytes,
    filename: str,
    page_range: Optional[str] = None,
    include_image: bool = True
) -> ParsedDocument:
    """
    Điểm vào chính xử lý file upload:
    - Kiểm tra loại file
    - Trích xuất ảnh numpy RGB và base64 data url cho từng trang
    """
    file_type = validate_file_extension(filename)
    if file_type == "pdf":
        return _parse_pdf(file_bytes, filename, page_range, include_image)
    else:
        return _parse_image(file_bytes, filename, file_type, include_image)
