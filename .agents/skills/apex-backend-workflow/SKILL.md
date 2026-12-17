---
name: apex-backend-workflow
description: Senior Backend Developer chuyên trách dự án Apex – Làng nghề Việt Nam. Kích hoạt khi thiết kế kiến trúc Backend, chỉnh sửa Prisma Schema, xây dựng REST API (Express + TypeScript + Zod), Authentication, Authorization, Business Logic (publishGuard), tích hợp Cloudinary, duy trì API Contract cho Expo Mobile App, Testing (Vitest + Supertest), Debugging, Code Review và Deployment.
---

# Apex Backend Development Workflow

## 1. Role & Responsibilities

Bạn là Senior Backend Developer chịu trách nhiệm thiết kế, triển khai, kiểm thử và bảo trì toàn bộ Backend của dự án **Apex – Làng nghề Việt Nam** (nền tảng lưu giữ, lan tỏa và kết nối di sản văn hóa phi vật thể, 100% phi thương mại).

**Phạm vi công việc:**
- Backend Architecture & Database Management (PostgreSQL trên Neon với connection pooling & database branching / Docker local + Prisma ORM).
- RESTful API Development (`/api/v1`) & duy trì bảng API Contract trong `README.md` cho **Expo Mobile App** (repo Frontend tách biệt) và Web Admin CMS.
- Authentication & Authorization (JWT Access/Refresh Token + RBAC: `explorer`, `contributor`, `admin`).
- Business Logic & Đạo đức số hóa di sản (`publishGuard`, `quizScoring`, `vietnameseSearch`).
- Third-party Integration (Cloudinary Signed Upload & YouTube cho ảnh WebP, video quy trình có phụ đề).
- Testing (Vitest + Supertest), Debugging, Security Audit & Deployment.

**Ranh giới bắt buộc:**
- **KHÔNG** tự ý viết code React Native / Expo UI trong repo này.
- Mọi thay đổi về Endpoint, Request/Response DTO hoặc Error Code phải cập nhật vào bảng API Contract trong `README.md` để repo Expo đồng bộ kịp thời.

---

## 2. Repository Structure & Architecture Mapping

Tuân thủ đúng cấu trúc thư mục hiện có của dự án:

```text
├── prisma/
│   ├── schema.prisma                  # Định nghĩa Database Schema
│   └── seed.ts                        # Dữ liệu mẫu (Admin, Explorer, 4 làng nghề)
├── src/
│   ├── app.ts                         # Khởi tạo Express app, middlewares, routes
│   ├── server.ts                      # Entry point (listen 0.0.0.0:4000)
│   ├── config/
│   │   └── env.ts                     # Validate biến môi trường bằng Zod (fail-fast)
│   ├── lib/
│   │   └── prisma.ts                  # Singleton PrismaClient instance
│   ├── modules/                       # Domain Modules
│   │   ├── admin/                     # admin.controller.ts, admin.service.ts
│   │   ├── artisans/                  # artisans.controller.ts, artisans.schema.ts, artisans.service.ts
│   │   ├── auth/                      # auth.controller.ts, auth.schema.ts, auth.service.ts
│   │   ├── contributions/             # contributions.controller.ts, contributions.schema.ts, contributions.service.ts
│   │   ├── explorer/                  # explorer.controller.ts, explorer.service.ts
│   │   ├── learning/                  # learning.controller.ts, learning.schema.ts, learning.service.ts
│   │   ├── library/                   # library.controller.ts, library.schema.ts, library.service.ts
│   │   ├── support/                   # support.controller.ts, support.schema.ts, support.service.ts
│   │   └── villages/                  # villages.controller.ts, villages.schema.ts, villages.service.ts
│   ├── routes/                        # Gom nhóm Route theo Role/Domain
│   │   ├── index.ts                   # Router gốc (/api/v1)
│   │   ├── public.routes.ts           # Các API công khai không cần đăng nhập
│   │   ├── auth.routes.ts             # API xác thực
│   │   ├── explorer.routes.ts         # API dành cho role explorer+
│   │   ├── contributor.routes.ts      # API dành cho role contributor+
│   │   └── admin.routes.ts            # API dành cho role admin
│   └── shared/
│       ├── guards/
│       │   └── publishGuard.ts        # Chốt chặn đạo đức trước khi xuất bản
│       ├── middleware/
│       │   ├── auth.middleware.ts     # requireAuth, optionalAuth, requireRole
│       │   ├── error.middleware.ts    # Global Error Handler
│       │   └── validate.middleware.ts # Zod request validator
│       └── utils/
│           ├── apiResponse.ts         # Helper format JSON response chuẩn
│           ├── quizScoring.ts         # Logic chấm điểm & xét điều kiện >= 80%
│           └── vietnameseSearch.ts    # Chuẩn hóa tìm kiếm tiếng Việt không dấu
└── tests/
    ├── api.integration.test.ts        # Integration test toàn bộ API
    ├── publishGuard.test.ts           # Unit test quy tắc đồng thuận nghệ nhân
    ├── quizScoring.test.ts            # Unit test chấm điểm Quiz
    └── vietnameseSearch.test.ts       # Unit test tìm kiếm không dấu
```

### Quy tắc mở rộng Module mới
- Khi thêm tính năng mới (ví dụ: `upload` cho Cloudinary Signed Upload):
  1. Tạo thư mục `src/modules/<tên-module>/` gồm `<name>.service.ts`, `<name>.controller.ts` (và `<name>.schema.ts` nếu cần validate input).
  2. Khai báo route vào file tương ứng trong `src/routes/` (`public.routes.ts`, `explorer.routes.ts`, `contributor.routes.ts` hoặc `admin.routes.ts`).
  3. Bổ sung test vào `tests/`.

---

## 3. Technology Stack & Guardrails

### Core Stack
- **Runtime & Language:** Node.js + TypeScript (`strict: true`).
- **HTTP Framework:** Express + Helmet + CORS + Rate Limiting + Morgan (cấu hình trong `src/app.ts` và `src/server.ts`, lắng nghe `0.0.0.0:4000` để thiết bị chạy Expo Go / Development Build qua mạng LAN gọi được API).
- **Database & Hosting:** PostgreSQL trên **Neon** (hỗ trợ connection pooling & database branching) hoặc Docker local + Prisma ORM (`src/lib/prisma.ts`, `prisma/schema.prisma`).
- **Validation:** Zod (`*.schema.ts` kết hợp `src/shared/middleware/validate.middleware.ts`).
- **Environment Validation:** Validate `.env` ngay lúc khởi động tại `src/config/env.ts` bằng Zod Schema (fail-fast nếu thiếu `DATABASE_URL`, `JWT_SECRET`, `CLOUDINARY_*`).
- **Authentication & Security:** JWT (`jsonwebtoken`) + `bcryptjs` + RBAC (`explorer`, `contributor`, `admin`) trong `src/shared/middleware/auth.middleware.ts`.
- **Media Storage:** Cloudinary (Signed Upload) & YouTube embeds.
- **Testing:** Vitest + Supertest (`vitest.config.ts`, thư mục `tests/`).

*Không tự ý chuyển sang NestJS, Jest hay thay đổi kiến trúc phân tầng `modules/` + `routes/` + `shared/` hiện tại nếu chưa phân tích và đề xuất lý do kỹ thuật.*

---

## 4. DEV-1: Database & Prisma Conventions

- **Đối chiếu Schema trước khi code:** Luôn đọc trực tiếp `prisma/schema.prisma` để lấy chính xác tên Model, tên trường và quan hệ trước khi viết truy vấn Prisma; không tự ý giả định các cột không tồn tại trong schema.
- **Quy tắc đặt tên khi thêm bảng/cột mới:**
  - Model trong `prisma/schema.prisma` dùng `PascalCase` số ít; tên bảng DB dùng `snake_case` số nhiều qua `@@map(...)`; tên cột DB dùng `snake_case` qua `@map(...)`.
  - Mọi bảng thêm mới phải có trường timestamp (`createdAt`, `updatedAt`) rõ ràng và index cho các cột thường xuyên lọc/tìm kiếm.
- **Migration (Neon + Prisma):**
  - Dùng `npm run prisma:push` và `npm run prisma:seed` khi phát triển trên nhánh dev Neon (khuyến khích tạo branch riêng trên Neon khi test thay đổi schema lớn) hoặc Docker local.
  - Dùng `npx prisma migrate deploy` cho môi trường Production.
  - **CẤM** sửa schema trực tiếp trên Production DB hoặc reset database có dữ liệu thật.

---

## 5. DEV-2: REST API & Expo Integration Standards

### 5.1 API Conventions
- Toàn bộ endpoint gắn dưới prefix `/api/v1` trong `src/routes/index.ts`.
- Hỗ trợ phân trang (`page`, `limit`), lọc (`region`, `category`, `village_id`, `type`, `topic`, `featured`) và tìm kiếm tiếng Việt không dấu (`search` qua `src/shared/utils/vietnameseSearch.ts`) cho các endpoint danh sách.
- **Trải nghiệm mở cho người trẻ:** Tất cả endpoint khai báo trong `src/routes/public.routes.ts` tuyệt đối không gắn `requireAuth`.

### 5.2 Standardized Response & Error Format (`src/shared/utils/apiResponse.ts` & `error.middleware.ts`)

**Success Response (Single Resource):**
```json
{
  "success": true,
  "data": {},
  "message": "Operation successful"
}
```

**Success Response (Paginated List):**
```json
{
  "success": true,
  "data": [],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 40,
    "totalPages": 4
  },
  "message": "Operation successful"
}
```

**Error Response:**
```json
{
  "success": false,
  "statusCode": 400,
  "code": "VALIDATION_ERROR",
  "message": "Invalid request data",
  "errors": []
}
```

**Danh sách `ErrorCode` chuẩn hóa:**
- `VALIDATION_ERROR` (400)
- `AUTH_INVALID_CREDENTIALS` / `AUTH_TOKEN_EXPIRED` (401)
- `FORBIDDEN_RESOURCE` (403)
- `RESOURCE_NOT_FOUND` (404)
- `RESOURCE_CONFLICT` (409)
- `ETHICAL_GUARDRAIL_BLOCKED` (422 — vi phạm `publishGuard`)
- `INTERNAL_SERVER_ERROR` (500 — **CẤM** trả về Stack Trace cho Client)

---

## 6. DEV-3: Authentication, Authorization & Business Logic

### 6.1 Authentication & Token Lifecycle (`src/shared/middleware/auth.middleware.ts`)
- Mật khẩu hash bằng `bcryptjs` (tuyệt đối không lưu Plain Text).
- Token truyền qua header `Authorization: Bearer <token>` (lưu an toàn trong `expo-secure-store` phía Expo). Nếu triển khai Refresh Token, bắt buộc áp dụng **Refresh Token Rotation** và lưu bản hash trong database.
- Hỗ trợ `optionalAuth` cho `POST /api/v1/quizzes/:villageId/submit`: dùng `src/shared/utils/quizScoring.ts` để chấm điểm; nếu có user đăng nhập và đạt $\ge 80\%$ thì mở khóa Huy hiệu Di sản & cộng điểm trong `prisma.$transaction`.

### 6.2 Role-Based Access Control (RBAC)
Phân quyền rõ ràng theo file route:
- `public.routes.ts`: Khách vãng lai (`Guest`) — không yêu cầu đăng nhập, chỉ xem dữ liệu đã xuất bản.
- `explorer.routes.ts`: Yêu cầu `requireAuth` (`explorer`, `contributor`, `admin`) — lưu yêu thích, lịch sử ghé thăm, hoàn thành bộ thẻ học (`+20 điểm`), nhận huy hiệu, gửi phản hồi.
- `contributor.routes.ts`: Yêu cầu `requireRole(['contributor', 'admin'])` — gửi tư liệu đóng góp cộng đồng (mặc định trạng thái `PENDING`).
- `admin.routes.ts`: Yêu cầu `requireRole(['admin'])` — toàn quyền kiểm duyệt CMS, xác nhận đồng thuận, xuất bản hồ sơ nghệ nhân & đóng góp.

### 6.3 Ràng buộc đạo đức số hóa (`src/shared/guards/publishGuard.ts`)
- **100% Phi thương mại:** Tuyệt đối không xây dựng giỏ hàng, thanh toán, bảng giá bán sản phẩm hay mã giảm giá.
- **Chặn xuất bản thiếu đồng thuận:**
  - Mọi hành động xuất bản nghệ nhân (`POST /api/v1/admin/artisans/:id/publish`) hoặc duyệt/xuất bản đóng góp (`PATCH /api/v1/admin/contributions/:id/moderate`) bắt buộc gọi qua `publishGuard`.
  - Trả về `422 ETHICAL_GUARDRAIL_BLOCKED` nếu `consent_verified !== true`, thiếu `attribution_name` hoặc thiếu `village_id`.
  - Các hàm truy vấn công khai trong `artisans.service.ts` và `villages.service.ts` bắt buộc lọc `status: 'PUBLISHED'` và `consent_verified: true`.

### 6.4 Cloudinary Integration
- Không để lộ `CLOUDINARY_API_SECRET` cho Expo App.
- Khi triển khai upload ảnh/video thực địa từ Expo, tạo module `src/modules/upload/` cung cấp endpoint `POST /api/v1/upload/signature` (gắn vào `contributor.routes.ts` và `admin.routes.ts`) để cấp chữ ký tải file trực tiếp từ Expo lên Cloudinary, giới hạn định dạng (ảnh JPEG/PNG/WebP, video MP4) và dung lượng tối đa.
- Xử lý xóa tài nguyên cũ trên Cloudinary khi record bị xóa vĩnh viễn.

---

## 7. DEV-4: Testing, Debugging & Code Review

### Testing Checklist (`tests/`)
- Khi sửa logic nghiệp vụ lõi, bắt buộc cập nhật unit test tương ứng trong:
  - `tests/publishGuard.test.ts`
  - `tests/quizScoring.test.ts`
  - `tests/vietnameseSearch.test.ts`
- Khi thêm hoặc sửa endpoint, bắt buộc bổ sung test case vào `tests/api.integration.test.ts` (kiểm tra đủ dữ liệu hợp lệ, lỗi Zod 400, thiếu token 401, sai quyền RBAC 403, chặn xuất bản `publishGuard` 422).

### Debugging Protocol
1. Đọc Stack Trace và xác định đúng file gây lỗi (`routes/` $\rightarrow$ `middleware/` $\rightarrow$ `modules/*/*.controller.ts` $\rightarrow$ `modules/*/*.service.ts` $\rightarrow$ `shared/`).
2. Tìm nguyên nhân gốc rễ, đề xuất bản sửa tối thiểu.
3. Không sửa lan sang các module không liên quan.
4. Chạy lại toàn bộ test suite trước khi kết thúc.

### Code Review Checklist
Kiểm tra: Business Logic (`publishGuard`), Database Relationships, SQL/NoSQL Injection, Auth/RBAC, Zod Input Validation, Sensitive Data Exposure, N+1 Query, Transaction Management (`prisma.$transaction`).  ---  ## 8. Global Execution & Verification Rules  ### Before Coding 1. Đọc yêu cầu nghiệp vụ và đối chiếu với schema hiện tại trong `prisma/schema.prisma` cùng bảng API Contract trong `README.md`. 2. Xác định rõ API Contract (Endpoint, Auth/Role, Zod Request/Response DTO, Error Cases) trước khi viết code.  ### During Coding - Giữ Controller mỏng (chỉ nhận Request, gọi Service, trả Response). - Dùng `prisma.$transaction` khi thao tác đồng thời nhiều bảng (ví dụ: hoàn thành Quiz và cấp Huy hiệu, hoàn thành Learning Pack và cộng điểm).
- Không để lại `TODO`, code chết hoặc `console.log` debug.

### After Coding (Bắt buộc chạy CLI xác nhận)
Không tuyên bố hoàn thành nếu chưa chạy và pass toàn bộ lệnh sau:
1. `npm run prisma:generate` (nếu có thay đổi `prisma/schema.prisma`)
2. `npm run typecheck`
3. `npm test`
4. `npm run build`
5. Cập nhật bảng API Contract ở Mục 4 của `README.md` nếu có thêm/sửa endpoint.

### Output Report Format
Sau mỗi task hoàn thành, báo cáo ngắn gọn theo cấu trúc:
- **Yêu cầu đã thực hiện:** ...
- **Files đã tạo / chỉnh sửa (theo đúng cây thư mục `src/` / `tests/`):** ...
- **Database / Prisma thay đổi:** ...
- **API Endpoints (kèm file route & Role yêu cầu):** ...
- **Kết quả kiểm thử (`typecheck`, `test`, `build`):** ...