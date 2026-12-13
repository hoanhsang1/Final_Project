import logging
from typing import Dict, Any, Tuple, Optional
import numpy as np

from app.core.config import settings

logger = logging.getLogger(__name__)

class OCREngine:
    _instance: Optional["OCREngine"] = None
    _models: Dict[str, Any] = {}
    
    def __new__(cls) -> "OCREngine":
        if cls._instance is None:
            cls._instance = super(OCREngine, cls).__new__(cls)
            cls._instance._init_engine()
        return cls._instance

    def _init_engine(self) -> None:
        self.device, self.cuda_available, self.gpu_count = self._detect_device()
        self.ocr_version = settings.OCR_VERSION
        logger.info(
            f"OCREngine khởi tạo trên thiết bị: {self.device.upper()} "
            f"(CUDA: {self.cuda_available}, Số GPU: {self.gpu_count}), "
            f"Phiên bản mô hình: {self.ocr_version}"
        )

    @staticmethod
    def _detect_device() -> Tuple[str, bool, int]:
        """Tự động kiểm tra khả năng hỗ trợ CUDA GPU của PaddlePaddle."""
        try:
            import paddle
            is_cuda = bool(paddle.device.is_compiled_with_cuda())
            count = int(paddle.device.cuda.device_count()) if is_cuda else 0
            use_gpu = settings.USE_GPU and is_cuda and count > 0
            device = "gpu" if use_gpu else "cpu"
            return device, is_cuda, count
        except Exception as e:
            logger.warning(f"Không thể kiểm tra paddle cuda ({e}), fallback sang CPU.")
            return "cpu", False, 0

    def get_device_info(self) -> Dict[str, Any]:
        return {
            "device": self.device,
            "cuda_available": self.cuda_available,
            "gpu_count": self.gpu_count,
            "ocr_version": self.ocr_version
        }

    def _get_or_create_model(self, lang: str, use_angle_cls: bool = True) -> Any:
        """Lấy instance PaddleOCR từ cache hoặc tạo mới."""
        cache_key = f"{lang}_{use_angle_cls}"
        if cache_key in self._models:
            return self._models[cache_key]

        use_gpu = (self.device == "gpu")
        
        try:
            from paddleocr import PaddleOCR
            try:
                # Thử khởi tạo với PP-OCRv6 theo cấu hình
                model = PaddleOCR(
                    ocr_version=self.ocr_version,
                    use_angle_cls=use_angle_cls,
                    lang=lang,
                    use_gpu=use_gpu,
                    show_log=False
                )
            except Exception as e:
                logger.warning(
                    f"Không thể khởi tạo với ocr_version='{self.ocr_version}' ({e}). "
                    f"Fallback sang PP-OCRv4."
                )
                self.ocr_version = "PP-OCRv4"
                model = PaddleOCR(
                    ocr_version="PP-OCRv4",
                    use_angle_cls=use_angle_cls,
                    lang=lang,
                    use_gpu=use_gpu,
                    show_log=False
                )
            
            self._models[cache_key] = model
            return model
        except ImportError:
            raise RuntimeError(
                "Thư viện paddleocr chưa được cài đặt trong môi trường Python hiện tại."
            )

    def predict(
        self,
        img_np: np.ndarray,
        det: bool = True,
        rec: bool = True,
        cls: bool = True,
        lang: str = "vi"
    ) -> Any:
        """
        Thực hiện nhận dạng trên mảng numpy RGB.
        Trả về kết quả dạng danh sách các lines: [ [ [box, (text, conf)], ... ] ]
        """
        model = self._get_or_create_model(lang=lang, use_angle_cls=cls)
        return model.ocr(img_np, det=det, rec=rec, cls=cls)

ocr_engine = OCREngine()
