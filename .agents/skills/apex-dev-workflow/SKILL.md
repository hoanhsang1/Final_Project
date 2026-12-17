---
name: apex-dev-workflow
description: Kỹ năng Developer Full-stack (DEV-1 đến DEV-6) trên Google Antigravity cho dự án Làng nghề Việt Nam (Apex). Kích hoạt khi thiết kế kiến trúc, Database ERD, REST API, sinh code Next.js/TypeScript/PostgreSQL, debug, review PR hoặc chuẩn bị deploy (Gates 2–5).
---

# Developer Full-Stack Workflow – Apex

## Tech Stack chuẩn MVP
- **Frontend:** Next.js (App Router, React, TypeScript) + Tailwind CSS
- **Bản đồ tương tác:** Leaflet + OpenStreetMap (nhẹ, miễn phí, không giới hạn thẻ thanh toán)
- **Backend & Database:** Next.js API Routes / NestJS + PostgreSQL (Supabase / Neon) + Prisma hoặc Drizzle ORM
- **Media:** Cloudinary (ảnh WebP) + YouTube/Vimeo embed cho video phỏng vấn có phụ đề

## DEV-1: Solution Architecture & Database Design (Tuần 2 – Gate 2)
1. Vẽ sơ đồ kiến trúc bằng Mermaid.js thể hiện luồng dữ liệu Frontend <-> API <-> PostgreSQL <-> Cloudinary/Leaflet.
2. Thiết kế đủ 6 nhóm bảng cốt lõi kèm khóa ngoại & index:
   - `villages` (id, slug, name, region, craft_type, lat, lng, history_timeline, sources, status)
   - `craft_steps` (id, village_id, step_order, title, description, media_url)
   - `glossary_terms` (id, village_id, term, definition)
   - `artisans` (id, village_id, attribution_name, bio, years_of_craft, video_url, consent_verified, status)
   - `quizzes` & `quiz_questions` (id, village_id, question, options, correct_index, explanation)
   - `users` & `user_badges` (id, user_id, village_id, badge_name, score, earned_at)
3. Định nghĩa rõ RESTful API Contract (Method, Path, Auth/RBAC, Request Payload, Response JSON).

## DEV-2 & DEV-5: Code Generation & Feature Integration (Tuần 3–4)
- Sinh code hoàn chỉnh, chạy được ngay, **không để lại comment `// TODO`** hay hàm rỗng.
- Validate toàn bộ dữ liệu đầu vào (Zod) và kiểm tra ràng buộc nghiệp vụ: chặn xuất bản hồ sơ nghệ nhân nếu `consent_verified !== true`.
- Xử lý đủ 4 trạng thái UI (`Loading`, `Success`, `Empty`, `Error`) khi gọi API.

## DEV-3: Systematic Debugging (Tuần 3–4)
1. Đọc kỹ stack trace và giải thích chính xác nguyên nhân gốc rễ.
2. Đưa ra bản vá tối thiểu, an toàn nhất (không sửa lan sang module không liên quan).
3. Đề xuất bước kiểm tra xác nhận lỗi đã triệt tiêu và không tái phát.

## DEV-4: Code Review & Security Audit (Tuần 3–5)
Kiểm tra mọi Pull Request trên 4 tiêu chí:
1. **Logic & Edge cases:** null/undefined, lỗi mạng, trạng thái rỗng.
2. **Bảo mật:** SQL Injection, XSS, lộ biến môi trường `.env`, thiếu kiểm tra phân quyền Admin cho route `/api/admin/*`.
3. **Clean Code:** Đặt tên rõ nghĩa, tách component gọn, không lặp code.
4. **Hiệu năng:** Tránh N+1 query, nén ảnh lazy-load cho bản đồ và thư viện.

## DEV-6: Deployment Assistant & Release Docs (Tuần 5 – Gate 5)
- Kiểm tra Pre-deployment Checklist: biến môi trường production, CORS, database migration/backup, SSL/HTTPS, tắt debug log.
- Soạn **Release Notes** và **Product Usage Guide** ngắn gọn cho người kiểm thử UAT.
