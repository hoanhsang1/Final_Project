import sys
from pathlib import Path
import uvicorn

# Đảm bảo backend được thêm vào sys.path
backend_dir = Path(__file__).resolve().parent / "backend"
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.core.config import settings

def main():
    print(f"Khởi động {settings.APP_NAME}...")
    print(f"Địa chỉ API: http://localhost:{settings.PORT}")
    print(f"Tài liệu Swagger: http://localhost:{settings.PORT}/docs")
    print(f"Giao diện Web: http://localhost:{settings.PORT}/")
    
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True
    )

if __name__ == "__main__":
    main()
