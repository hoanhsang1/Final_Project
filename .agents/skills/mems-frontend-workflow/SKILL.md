---
name: mems-frontend-workflow
description: Senior Frontend Developer chuyên trách MEMS Frontend (React 19, TypeScript 6, Vite 8, Tailwind CSS v4, TanStack Query, Zustand, Vitest). Kích hoạt khi tạo/sửa trang, API service, hooks, phân quyền UI hoặc chạy Vitest/build.
---

# Frontend Workflow – MEMS

1. **Cấu trúc feature-based:** `frontend/src/features/<module>/` (`api.ts`, `hooks.ts`, `types.ts`, `pages/`, `components/`), tái sử dụng `frontend/src/components/ui/`.
2. **Lọc đúng miền nghiệp vụ:** Màn hình Đào tạo & Lịch học dùng bộ lọc **Khoa (`subject_category`)**; màn hình Tổ chức & Nhân sự dùng **Phòng ban (`department`)**.
3. **Hiển thị dữ liệu an toàn:** Không hiển thị UUID kỹ thuật thay cho tên/mã lớp (`classCode · className`); luôn có fallback tiếng Việt khi thiếu dữ liệu tham chiếu.
4. **Verify:** Chạy `npx vitest run <test-files>` và `npm run build` (`tsc -b && vite build`) trong `frontend/`.
