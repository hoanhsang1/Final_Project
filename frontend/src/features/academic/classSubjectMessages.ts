/**
 * Câu chữ cho màn "Môn học của lớp" (`/dao-tao/lop-hoc/:id/mon-hoc`).
 * Tách khỏi `academicCatalogMessages.ts` để không phình file danh mục.
 */
export const MSG_CLASS_SUBJECT = {
  TITLE: 'Môn học của lớp',
  DESCRIPTION:
    'Danh sách môn của lớp kèm số buổi/tuần và giai đoạn — đây là dữ liệu đầu vào của xếp lịch tự động.',
  BREADCRUMB_CLASS: 'Chi tiết lớp học',
  LOADING: 'Đang tải môn học của lớp…',
  LOAD_ERROR: 'Không tải được môn học của lớp.',
  RETRY: 'Thử lại',
  EMPTY: 'Lớp chưa có môn học nào. Thêm môn hoặc áp chương trình đào tạo để bắt đầu.',

  NO_PERMISSION: 'Bạn không có quyền xem môn học của lớp này.',

  COL_SUBJECT: 'Môn học',
  COL_SOURCE: 'Nguồn',
  COL_SESSIONS_WEEK: 'Buổi/tuần',
  COL_MINUTES: 'Phút/buổi',
  COL_STAGE: 'Giai đoạn',
  COL_ROOM: 'Phòng',
  COL_ACTIONS: 'Thao tác',

  SOURCE_CURRICULUM: 'Từ chương trình',
  SOURCE_MANUAL: 'Nhập tay',
  SOURCE_LEGACY: 'Dữ liệu cũ',
  ROOM_ANY: 'Phòng thường',
  ROOM_COMPUTER: 'Phòng máy',
  NOT_SET: '—',

  ADD: 'Thêm môn',
  EDIT: 'Sửa',
  EDIT_SUBJECT: 'Sửa môn của lớp',
  REMOVE: 'Bỏ môn',
  REMOVE_TITLE: 'Bỏ môn khỏi lớp?',
  REMOVE_BODY:
    'Môn sẽ không còn trong danh sách của lớp và không được xếp lịch. Thao tác này không xoá môn khỏi danh mục.',
  REMOVE_CONFIRM: 'Bỏ môn',
  APPLY_CURRICULUM: 'Áp chương trình',
  APPLY_TITLE: 'Áp chương trình đào tạo',
  APPLY_BODY:
    'Hệ thống giữ các môn nhập tay và chỉ thêm những môn còn thiếu từ chương trình đã chọn.',
  APPLY_CURRICULUM_LABEL: 'Chương trình đào tạo',
  APPLY_CONFIRM: 'Áp dụng cho lớp',
  CURRICULUM_NOT_SELECTED: 'Vui lòng chọn chương trình đào tạo.',

  SUBJECT_LABEL: 'Môn học',
  PLANNED_SESSIONS: 'Số buổi dự kiến',
  MINUTES: 'Số phút/buổi',
  SESSIONS_WEEK: 'Số buổi/tuần',
  STAGE: 'Giai đoạn',

  REQUIRED_SUBJECT: 'Vui lòng chọn môn học.',
  REQUIRED_PLANNED: 'Số buổi dự kiến phải lớn hơn 0.',
  REQUIRED_MINUTES: 'Số phút/buổi phải lớn hơn 0.',
  INVALID_SESSIONS_WEEK: 'Số buổi/tuần phải lớn hơn 0.',
  INVALID_STAGE: 'Giai đoạn phải lớn hơn 0.',

  SAVED: 'Đã lưu môn học của lớp.',
  REMOVED: 'Đã bỏ môn khỏi lớp.',
  APPLIED: 'Đã áp chương trình đào tạo cho lớp.',
  CANCEL: 'Huỷ',
  SAVE: 'Lưu',
  SAVING: 'Đang lưu…',
} as const;

/** Mã lỗi BE → câu tiếng Việt (giữ nguyên chuỗi, xem `classSubjectsApi`). */
export const CLASS_SUBJECT_ERROR_MESSAGES: Record<string, string> = {
  VERSION_REQUIRED: 'Dữ liệu lớp đã thay đổi. Vui lòng tải lại trang rồi thử lại.',
  VERSION_CONFLICT: 'Dữ liệu lớp đã thay đổi ở nơi khác. Vui lòng tải lại trang.',
  CLASS_NOT_FOUND: 'Không tìm thấy lớp học.',
  SUBJECT_NOT_FOUND: 'Không tìm thấy môn học.',
  SUBJECT_ALREADY_IN_CLASS: 'Môn học này đã có trong lớp.',
  CURRICULUM_NOT_FOUND: 'Không tìm thấy chương trình đào tạo.',
  CURRICULUM_EMPTY: 'Chương trình đào tạo chưa có môn nào để áp.',
  MODULE_NOT_ENABLED: 'Module quản lý lịch chưa được bật cho tổ chức.',
  FORBIDDEN: 'Bạn không có quyền thay đổi môn học của lớp.',
};
