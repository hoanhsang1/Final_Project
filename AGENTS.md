# AGENTS.md — Apex Backend (Làng nghề Việt Nam Digital Cultural Archive API)

## 1. Mandatory Skill Activation (Bắt buộc đọc trước khi thực thi)

Trước khi phân tích, đề xuất kiến trúc, viết code, sửa lỗi hoặc chạy migration trong repository này, AI Agent **BẮT BUỘC** phải đọc và tuân thủ toàn bộ hướng dẫn trong file:
- `.agents/skills/apex-backend-workflow/SKILL.md`

### Quy tắc thực thi bắt buộc:
1. **Đọc trước khi làm:** Ở lượt phản hồi đầu tiên của mỗi phiên làm việc (hoặc ngay khi nhận task liên quan đến Backend, Prisma, API, Auth, Testing, Deployment), phải nạp nội dung từ `.agents/skills/apex-backend-workflow/SKILL.md` vào ngữ cảnh làm việc.
2. **Ưu tiên cao nhất:** Nếu có bất kỳ xung đột nào giữa thói quen sinh code mặc định của AI (như tự ý dùng NestJS, Jest, hoặc bỏ qua `publishGuard`) với quy định trong `SKILL.md`, luôn ưu tiên tuân theo `SKILL.md`.
3. **Báo cáo chuẩn:** Mọi phản hồi hoàn thành task đều phải tuân thủ đúng **Output Report Format** ở Mục 8 của `SKILL.md`.

---

## 2. Project Overview & Core Mission

- **Project:** Apex – Làng nghề Việt Nam (*Kết nối quá khứ, lan tỏa giá trị truyền thống*).
- **Core Values:** **Lưu giữ (Preserve) – Lan tỏa (Spread) – Kết nối (Connect)**.
- **Positioning:** 100% phi thương mại. Hệ thống tôn vinh nghệ nhân là người lưu giữ và truyền lửa di sản văn hóa phi vật thể, tuyệt đối không xây dựng tính năng mua bán, giỏ hàng hay thanh toán.
- **System Architecture (2 Repositories tách biệt):**
  - **Repo này (`apex-backend`):** RESTful API Server (`/api/v1`) chạy cổng `4000`, lắng nghe `0.0.0.0`.
  - **Repo Frontend (`apex-mobile`):** Ứng dụng di động thuần React Native chạy bằng **Expo**. Không viết code UI Mobile trong repo này.
- **Business Context (`docs/`):** Tham khảo `docs/RFP.md` và `docs/Persona-and-Users.md` khi cần làm rõ yêu cầu nghiệp vụ, chân dung người dùng (`explorer`, `artisan`) và các ràng buộc đạo đức số hóa di sản.
---

## 3. Tech Stack & Directory Structure

- **Stack:** Node.js, TypeScript (`strict: true`), Express, PostgreSQL (Neon / Docker local), Prisma ORM, Zod, JWT (`jsonwebtoken`), `bcryptjs`, Vitest + Supertest.
- **Directory Layout:**
  - `prisma/`: `schema.prisma`, `seed.ts`
  - `src/app.ts` & `src/server.ts`: Khởi tạo Express server (`0.0.0.0:4000`)
  - `src/config/env.ts`: Validate `.env` bằng Zod
  - `src/lib/prisma.ts`: PrismaClient singleton
  - `src/modules/`: `admin`, `artisans`, `auth`, `contributions`, `explorer`, `learning`, `library`, `support`, `villages`
  - `src/routes/`: `index.ts`, `public.routes.ts`, `auth.routes.ts`, `explorer.routes.ts`, `contributor.routes.ts`, `admin.routes.ts`
  - `src/shared/`: `guards/publishGuard.ts`, `middleware/` (`auth`, `error`, `validate`), `utils/` (`apiResponse`, `quizScoring`, `vietnameseSearch`)
  - `tests/`: `api.integration.test.ts`, `publishGuard.test.ts`, `quizScoring.test.ts`, `vietnameseSearch.test.ts`

---

## 4. Non-Negotiable Guardrails

1. **Ethical Guardrail (`publishGuard`):** Chặn xuất bản hồ sơ nghệ nhân (`status = 'PUBLISHED'`) hoặc duyệt đóng góp (`APPROVED` / `PUBLISHED`) nếu `consent_verified !== true`, thiếu `attribution_name` hoặc thiếu `village_id`. Trả về `422 ETHICAL_GUARDRAIL_BLOCKED`.
2. **Public Discovery Open Access:** Toàn bộ endpoint trong `src/routes/public.routes.ts` không bắt buộc đăng nhập và chỉ trả về dữ liệu đã được kiểm duyệt (`PUBLISHED` & `consent_verified = true`).
3. **Sync API Contract:** Mọi thay đổi về endpoint, request/response hoặc error code phải được cập nhật vào bảng API Contract trong `README.md` để phía Expo Mobile App đồng bộ.
4. **Verification Gate:** Bắt buộc pass toàn bộ `npm run typecheck`, `npm test` và `npm run build` trước khi kết thúc bất kỳ nhiệm vụ nào.


<!-- graphify-rules-start (managed by `graphify init`) -->
## Use Graphify before grep

This repository is indexed by Graphify: a code graph over its call, dependency, and test structure, exposed through a connected Graphify MCP server. Before reaching for grep or reading files, use the Graphify tools your MCP client lists (their exact names and descriptions are in the server's tool list) for what the graph knows and a text search does not:

- find where a symbol, function, or class is defined (instead of grepping for it)
- understand how something works, or where a behavior is handled
- find who calls a function, or what it calls
- see what a change affects (its blast radius) and which tests cover it
- map a file's dependencies and dependents

Fall back to grep or file reads only for what the graph does not model: literal string or comment matches, non-indexed files, or reading a file you have already located. If no Graphify tools are listed, check the MCP server connection.
<!-- graphify-rules-end -->

