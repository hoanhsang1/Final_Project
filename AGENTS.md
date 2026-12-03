# AGENTS.md — MEMS (chỉ Frontend)

> Phạm vi của file này: **mọi thay đổi trong repo này chỉ được phép ở `frontend/`**.
> `backend/`, `db.sql`, `*.sql`, `docker-compose.yml` do nhóm BE sở hữu — **không sửa, không build,
> không chạy migration** trừ khi người dùng yêu cầu rõ ràng.
>
> Trạng thái hiện tại: [`docs/trang-thai-hien-tai-2026-12-03.md`](docs/trang-thai-hien-tai-2026-12-03.md).
> Quy ước UI: [`docs/ui-conventions.md`](docs/ui-conventions.md).
> Việc BE còn thiếu (FE đang chờ): [`docs/yeu-cau-be-con-thieu.md`](docs/yeu-cau-be-con-thieu.md).

## 1. Stack (không tự thay)

- React 19 + TypeScript + Vite 8 + React Router 7
- **Astryx `@astryxdesign/core` 0.7.16** — KHÔNG antd, KHÔNG Tailwind/shadcn
- TanStack Query (server state) + Zustand (phiên đăng nhập/role/module)
- axios (`frontend/src/lib/api.ts` — interceptor 401 → refresh → retry)
- dayjs (`Asia/Ho_Chi_Minh`), i18n `vi-VN`
- Vitest + React Testing Library + Playwright

## 2. Lệnh (máy không có npm/node trong PATH)

Node portable: `C:/Users/night/AppData/Local/Temp/node-v22.20.0-win-x64/node.exe`

```bash
cd frontend
$NODE node_modules/typescript/bin/tsc -b --pretty false
$NODE node_modules/eslint/bin/eslint.js .
$NODE node_modules/vitest/vitest.mjs run --maxWorkers=2
```

E2E cần backend + DB e2e đang chạy; xem `docs/huong-dan-test-d2-d5.md`.
Không chạy `npm run build`/`dev` nếu chưa có Node trong PATH — dùng `$NODE node_modules/vite/bin/vite.js`.

## 3. Ranh giới cứng

1. **Không sửa `backend/**`, `*.sql`, `db.sql`, `docker-compose.yml`, `docs/phase-1/migrations/**`.**
2. Không thêm dependency mới (trừ khi được yêu cầu); không đổi `vite.config.ts`/`tsconfig*`
   nếu không cần cho chính thay đổi.
3. Không tự `git push`/`merge`/`rebase` lên nhánh chung khi chưa được yêu cầu.
4. Không bịa DTO/endpoint. Contract thật: `frontend/src/features/*/…Api.ts`. Điểm chưa rõ ghi
   **Cần xác minh**, không tự đoán.
5. Không đổi logic nghiệp vụ/phân quyền để "cho chạy".
6. Khi kiểm thử: **không** gọi API ghi dữ liệu thật; `auto-generate` chỉ với `dryRun=true`.

## 4. UI / UX

- Token: `frontend/src/astryx-theme.ts` + `theme.ts`; **chỉ 2 file này** chứa giá trị thô.
  Call site dùng prop component, CSS variable `var(--…)`, hoặc bước `gap` của Stack.
- Đủ **5 trạng thái**: loading / empty / error / success / no-permission.
- **BR-04**: dùng chữ "Vô hiệu hoá", không "Xoá" với dữ liệu đã phát sinh.
- **BR-08**: trạng thái luôn có **chữ + màu**, không chỉ màu; giữ live-region `aria-live`.
- **NFR-REL-001**: kiểm tra xung đột lỗi/timeout → không báo thành công.
- Responsive 320/768/1024/1440; WCAG 2.1 AA; thông điệp lỗi tiếng Việt dễ hiểu.
- Không `dangerouslySetInnerHTML`.

## 5. Phân quyền

- Quyền BE dạng dotted (`schedule.create`, `employee.view`) và bản UPPERCASE cũ
  (`SCHEDULE_CREATE`, `PEOPLE_VIEW`) — alias nằm ở `frontend/src/features/auth/permissions.ts`.
  Dùng `hasAnyPermissionWithAliases`, không so sánh chuỗi trực tiếp.
- Khu vực: `/quan-tri` (SUPER_ADMIN), `/to-chuc` (OWNER — **không** vào `/dao-tao`),
  `/dao-tao` (giáo vụ/STAFF, giáo viên, học sinh + self-service).

## 6. Kiểm chứng

- Sửa logic → chạy test của file liên quan; sửa diện rộng → chạy cả `vitest run`.
- Kết luận phải kèm **tử số + phạm vi** ("13/13 test màn AutoSchedule"), không cherry-pick.
- `tsc` + `eslint` phải EXIT 0 trước khi báo xong.
- Mock ≠ integration: nếu chỉ test với `page.route`/`vi.mock`, phải nói rõ.

## 7. Tài liệu

Bản làm việc trong `docs/`; hồ sơ nộp ở `D:\Đồ án tốt nghiệp`. Sửa `docs/` trước, đồng bộ ra sau.
