---
name: mems-security-guardrails
description: Quy tắc bảo mật, bản quyền Ed25519, RBAC động và toàn vẹn dữ liệu bắt buộc cho dự án MEMS. Kích hoạt mỗi khi thiết kế API, chỉnh sửa quyền, License, Migration hoặc Auto-Schedule.
---

# MEMS Security & Data Integrity Guardrails

1. **License Ed25519:** Private Key tuyệt đối không nằm trong backend/frontend (chỉ dùng qua `scripts/license-tool.mjs`). Bản quyền hiện tại vĩnh viễn, không giới hạn `maxUsers` hay `expiresAt`; `OWNER` chỉ xem chỉ đọc.
2. **Chống leo thang quyền & IDOR:** Luôn kiểm tra đồng thời `OrganizationModuleGuard`, permission code trong danh mục quyền và phạm vi `org_id`/`department_id`. Không dùng `@Roles` thô thay cho permission + scope.
3. **Toàn vẹn dữ liệu:** Dùng `@Transactional` + `FOR UPDATE` khi xuất kho/duyệt phiếu/confirm lịch. Không reset DB hoặc ghi đè lịch `CONFIRMED` trái quy trình.
