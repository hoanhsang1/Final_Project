# Capability map: backlog 28/11 (D2–D5)

> Người dùng đã chốt 6 mặc định trong `../../scope-backlog-2026-11-28.md` và bảo “làm hết đi” → các đặc tả dưới được coi là đã duyệt; không hỏi lại từng điểm nghiệp vụ.
> Mỗi module có spec riêng; build order đi theo dependency, không theo mức độ thú vị.

| Module id | Spec | Trách nhiệm | Phụ thuộc |
|---|---|---|---|
| `auto-schedule-default` | `SPEC-auto-schedule-default.md` | Đổi mặc định `dryRun`/auto-generate thành an toàn (D5) | — |
| `academic-catalog` | `SPEC-academic-catalog.md` | UI môn học + chương trình đào tạo (D2) | — |
| `enrollment` | `SPEC-enrollment.md` | UI ghi danh / chuyển lớp / xoá khỏi lớp (D3) | `academic-catalog` (cùng file menu/router/messages) |
| `notifications` | `SPEC-notifications.md` | Hộp thông báo in-app + nguồn thông báo duyệt tổ chức/reset mật khẩu (D4) | — |

Build order: `auto-schedule-default` → `academic-catalog` → `enrollment` → `notifications`.

**Boundary chung:** web desktop, không mobile; không push; không đụng `origin/main`; không chạy BE/DB thật; auto-schedule chỉ với `dryRun=true`; không bấm “Xác nhận xếp lịch”; không thêm dependency; không tạo worktree.
