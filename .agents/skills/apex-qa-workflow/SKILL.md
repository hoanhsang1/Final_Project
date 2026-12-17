---
name: apex-qa-workflow
description: Kỹ năng QA Engineer (QA-1 đến QA-3) trên Google Antigravity cho dự án Làng nghề Việt Nam (Apex). Kích hoạt khi viết Test Cases, tạo Test Data tiếng Việt, viết Unit/Integration/E2E Tests, phân tích Defect Log hoặc lập Regression Checklist (Gates 4–5).
---

# QA Engineer Workflow – Apex

## QA-1: Test Case, Test Data & Automated Tests (Tuần 4 – Gate 4)
1. Từ mỗi User Story (`F01`–`F10`), sinh bảng **Test Cases** chuẩn gồm các cột:
   - `Test ID` | `Scenario Title` | `Test Type (Positive / Negative / Boundary)` | `Preconditions` | `Test Steps` | `Test Data` | `Expected Result`
2. Bắt buộc có dữ liệu thử nghiệm tiếng Việt có dấu & không dấu thực tế (ví dụ: tìm `"Gốm Thanh Hà"` vs `"gom thanh ha"`, chuỗi rỗng `""`, ký tự đặc biệt `<script>`).
3. Kiểm thử bắt buộc các quy tắc sống còn của Apex:
   - Người dùng chưa đăng nhập vẫn xem được bản đồ, thư viện và làm thử Quiz.
   - Admin CMS **không thể** chuyển hồ sơ nghệ nhân sang `PUBLISHED` khi `consent_verified = false` hoặc trống `attribution_name`.
   - Hoàn thành Quiz đạt `>= 80%` tự động mở khóa đúng Huy hiệu Di sản tương ứng; `< 80%` không cấp huy hiệu nhưng hiển thị giải thích và cho phép làm lại.
4. Sinh code Unit/Integration test (Vitest/Jest) và E2E test (Playwright) chạy được ngay trên repo.

## QA-2: Test Execution Report & Defect Analysis (Tuần 5 – Gate 5)
1. Chuẩn hóa mọi lỗi phát hiện vào **Defect Log**:
   - `Bug ID` | `Severity (Critical / Major / Minor)` | `Priority` | `Environment (Browser/OS/Build)` | `Steps to Reproduce` | `Actual Result` | `Expected Result`
2. Đề xuất **2 giả thuyết nguyên nhân kỹ thuật khả dĩ nhất** để giúp Developer khoanh vùng lỗi nhanh hơn.

## QA-3: Regression Testing Checklist (Tuần 5 – Gate 5)
1. Phân tích các file/module vừa thay đổi sau khi Dev sửa bug để xác định vùng ảnh hưởng (blast radius).
2. Xuất danh sách **Regression Checklist** ưu tiên theo luồng người dùng cốt lõi (Bản đồ -> Chi tiết làng nghề -> Hồ sơ nghệ nhân -> Quiz & Huy hiệu -> Admin CMS) phải pass 100% trước khi trình Mentor duyệt **Gate 5 – Release Candidate**.
