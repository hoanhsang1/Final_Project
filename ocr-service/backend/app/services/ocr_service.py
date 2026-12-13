import time
import logging
from typing import Optional, List

from app.core.ocr_engine import ocr_engine
from app.services.file_service import parse_uploaded_file, ParsedDocument
from app.schemas.ocr_schema import OCRResponse, PageResult, TextBlock

logger = logging.getLogger(__name__)

class OCRService:
    def __init__(self) -> None:
        self.engine = ocr_engine

    def process_document(
        self,
        file_bytes: bytes,
        filename: str,
        lang: str = "vi",
        det: bool = True,
        rec: bool = True,
        cls: bool = True,
        page_range: Optional[str] = None,
        include_image: bool = True
    ) -> OCRResponse:
        start_time = time.perf_counter()
        
        # 1. Tiền xử lý file in-memory
        doc: ParsedDocument = parse_uploaded_file(
            file_bytes=file_bytes,
            filename=filename,
            page_range=page_range,
            include_image=include_image
        )
        
        results: List[PageResult] = []
        
        # 2. Chạy OCR tuần tự cho từng trang
        for page in doc.pages:
            raw_result = self.engine.predict(
                img_np=page.image_np,
                det=det,
                rec=rec,
                cls=cls,
                lang=lang
            )
            
            blocks: List[TextBlock] = []
            block_texts: List[str] = []
            block_id = 1
            
            # PaddleOCR trả về danh sách các trang; trang đầu tiên là raw_result[0]
            if raw_result and isinstance(raw_result, list) and len(raw_result) > 0 and raw_result[0] is not None:
                lines = raw_result[0]
                for line in lines:
                    try:
                        box_points, (text, confidence) = line
                        # Chuẩn hóa tọa độ 4 điểm sang số nguyên
                        box = [[int(round(pt[0])), int(round(pt[1]))] for pt in box_points]
                        clean_text = str(text).strip()
                        conf = round(float(confidence), 4)
                        
                        blocks.append(
                            TextBlock(
                                id=block_id,
                                text=clean_text,
                                confidence=conf,
                                box=box
                            )
                        )
                        block_texts.append(clean_text)
                        block_id += 1
                    except Exception as e:
                        logger.warning(f"Bỏ qua dòng OCR không đúng định dạng: {line}, lỗi: {e}")
            
            full_text = "\n".join(block_texts)
            
            results.append(
                PageResult(
                    page_number=page.page_number,
                    width=page.width,
                    height=page.height,
                    full_text=full_text,
                    blocks=blocks,
                    image_data=page.image_data
                )
            )
            
        elapsed_ms = round((time.perf_counter() - start_time) * 1000, 2)
        device_info = self.engine.get_device_info()
        
        return OCRResponse(
            success=True,
            filename=doc.filename,
            file_type=doc.file_type,
            total_pages=len(results),
            device=device_info["device"],
            results=results,
            processing_time_ms=elapsed_ms
        )

ocr_service = OCRService()
