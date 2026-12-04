/** Câu chữ tiếng Việt — Sprint 4 (giáo viên & lớp). */

export const MSG_S4 = {
  TITLE: 'Đào tạo',
  MENU_ARIA: 'Menu đào tạo',
  OPEN_MENU: 'Mở menu đào tạo',
  MENU_TEACHERS: 'Giáo viên',
  MENU_CLASSES: 'Lớp học',

  // Trạng thái chung
  NO_PERMISSION: 'Bạn không có quyền truy cập khu vực này.',
  NO_PERMISSION_HINT: 'Nếu bạn cho rằng đây là nhầm lẫn, hãy liên hệ quản trị viên tổ chức.',
  RETRY: 'Thử lại',
  BACK: 'Quay lại',
  CANCEL: 'Huỷ',
  SAVE: 'Lưu',
  CREATE: 'Tạo mới',
  CONFIRM: 'Xác nhận',
  CLOSE: 'Đóng',
  SEARCH: 'Tìm',
  LOADING: 'Đang tải…',
  COPY: 'Sao chép',
  COPIED: 'Đã sao chép.',

  // Lỗi chung
  NETWORK_ERROR: 'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  NOT_FOUND: 'Không tìm thấy dữ liệu này.',
  SAVE_FAILED: 'Không lưu được, vui lòng thử lại.',
  INTERNAL_ERROR: 'Có lỗi xảy ra, vui lòng thử lại.',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  IDENTITY_UNAVAILABLE: 'Không kiểm tra được quyền, vui lòng thử lại sau.',

  // Optimistic lock (§8.1) — luôn nhắc tải lại, không tự gửi lại version cũ.
  DATA_CHANGED: 'Dữ liệu vừa được thay đổi bởi người khác. Vui lòng tải lại.',
  STATUS_CHANGED: 'Trạng thái lớp vừa được thay đổi bởi người khác. Vui lòng tải lại.',
  CLOSE_STATE_CHANGED: 'Trạng thái đóng lớp vừa được thay đổi bởi người khác. Vui lòng tải lại.',
} as const;

export const MSG_TEACHER = {
  TITLE: 'Giáo viên',
  LIST_LOAD_ERROR: 'Không tải được danh sách giáo viên.',
  DETAIL_LOAD_ERROR: 'Không tải được thông tin giáo viên.',
  EMPTY: 'Chưa có giáo viên nào.',
  EMPTY_FILTERED: 'Không có giáo viên nào khớp bộ lọc.',
  CLEAR_FILTER: 'Xoá bộ lọc',

  CREATE: 'Thêm giáo viên',
  CREATE_HINT: 'Hệ thống tạo tài khoản đăng nhập và trả về mật khẩu tạm sau khi tạo.',
  EDIT: 'Chỉnh sửa',
  CREATED: 'Đã tạo giáo viên.',
  UPDATED: 'Đã cập nhật giáo viên.',
  STAFF_CODE_LOCKED: 'Mã nhân sự chỉ đọc, không thể sửa.',

  // Bộ lọc / danh sách
  SEARCH_LABEL: 'Tìm theo mã nhân sự hoặc họ tên',
  SPECIALTY_ALL: 'Tất cả chuyên môn',
  STATUS_ALL: 'Tất cả trạng thái dạy',
  NO_CLASS: 'Chưa có lớp',
  COL_CLASSES: 'Lớp đang phụ trách',
  /** Tên cho `nav` phân trang — hai landmark cùng tên là lỗi axe. */
  PAGINATION_LABEL: 'Phân trang danh sách giáo viên',

  // Chuyên môn
  MANAGE_SPECIALTIES: 'Quản lý chuyên môn',
  SPECIALTY_ADD: 'Thêm',
  SPECIALTY_PLACEHOLDER: 'Tên chuyên môn mới',
  SPECIALTY_CREATED: 'Đã thêm chuyên môn.',
  SPECIALTY_LOAD_ERROR: 'Không tải được danh sách chuyên môn.',
  SPECIALTY_EMPTY: 'Chưa có chuyên môn nào.',
  SPECIALTY_REQUIRED: 'Vui lòng chọn ít nhất một chuyên môn.',

  // 409 SPECIALTY_MISMATCH (§5.1)
  MISMATCH_TITLE: 'Chuyên môn không còn phù hợp',
  MISMATCH_DESC: 'Chuyên môn mới không còn khớp với môn của các lớp sau:',
  CONFIRM_UPDATE: 'Vẫn lưu',

  // Modal mật khẩu tạm (§4.3)
  TEMP_PASSWORD_TITLE: 'Đã tạo giáo viên',
  TEMP_PASSWORD_LABEL: 'Mật khẩu tạm',
  TEMP_PASSWORD_HINT:
    'Hãy gửi mật khẩu này cho giáo viên. Họ bắt buộc phải đổi mật khẩu ở lần đăng nhập đầu tiên.',
  TEMP_PASSWORD_DONE: 'Tôi đã lưu mật khẩu',

  // Chi tiết
  TAB_INFO: 'Thông tin',
  TAB_CLASSES: 'Lớp phụ trách',
  TAB_HISTORY: 'Lịch sử thay đổi',
  CLASSES_EMPTY: 'Giáo viên chưa phụ trách lớp nào.',
  HISTORY_EMPTY: 'Chưa có lịch sử thay đổi.',
  POSITION_EMPTY_TEACHER: 'Chưa có chức vụ Giáo viên trong tổ chức. Hãy tạo chức vụ giáo viên trước.',
} as const;

export const MSG_CLASS = {
  TITLE: 'Lớp học',
  LIST_LOAD_ERROR: 'Không tải được danh sách lớp học.',
  DETAIL_LOAD_ERROR: 'Không tải được thông tin lớp học.',
  EMPTY: 'Chưa có lớp học nào.',
  EMPTY_FILTERED: 'Không có lớp nào khớp bộ lọc.',
  /** Trạng thái rỗng khi đang lọc — nút xoá điều kiện lọc. */
  CLEAR_FILTER: 'Xoá bộ lọc',

  ASSIGN: 'Gán giáo viên',
  ASSIGN_TITLE: 'Gán/đổi giáo viên phụ trách',
  CANCEL: 'Huỷ lớp',
  REQUEST_CLOSE: 'Yêu cầu đóng lớp',
  APPROVE_CLOSE: 'Duyệt đóng',
  REJECT_CLOSE: 'Từ chối',
  REOPEN: 'Mở lại lớp',

  TAB_INFO: 'Thông tin',
  TAB_STATUS_LOGS: 'Lịch sử trạng thái',
  TAB_CLOSE_EVENTS: 'Sự kiện đóng',

  ASSIGNED: 'Đã gán giáo viên.',
  CANCELED: 'Đã hủy lớp.',
  CLOSE_REQUESTED: 'Đã gửi yêu cầu đóng lớp.',
  CLOSE_APPROVED: 'Đã duyệt đóng lớp.',
  CLOSE_REJECTED: 'Đã từ chối yêu cầu đóng lớp.',
  REOPENED: 'Đã mở lại lớp.',
  ASSIGNMENT_BLOCKED:
    'Tổ chức đang dùng quy trình phân công của Epic 12 nên không thể gán giáo viên trực tiếp.',

  SEARCH_LABEL: 'Tìm theo mã lớp hoặc tên lớp',
  STATUS_ALL: 'Tất cả trạng thái',
  TEACHER_UNASSIGNED: 'Chưa phân công',
  TEACHER_SECTION: 'Giáo viên phụ trách',
  /** Tên cho `nav` phân trang — hai landmark cùng tên là lỗi axe. */
  PAGINATION_LABEL: 'Phân trang danh sách lớp',

  ASSIGN_SEARCH_LABEL: 'Tìm giáo viên theo mã hoặc họ tên',
  ASSIGN_EMPTY: 'Không có giáo viên phù hợp để gán.',
  ASSIGN_PICK: 'Chọn giáo viên ở danh sách bên dưới.',
  /** Nhãn cho nhóm chọn giáo viên (radio) trong dialog gán. */
  ASSIGN_LIST_LABEL: 'Danh sách giáo viên có thể gán',
  /** Tên cho `nav` phân trang trong dialog gán — khác `PAGINATION_LABEL` để không trùng landmark. */
  ASSIGN_PAGINATION_LABEL: 'Phân trang danh sách giáo viên để gán',

  LOGS_EMPTY: 'Chưa có lịch sử trạng thái.',
  EVENTS_EMPTY: 'Chưa có sự kiện đóng lớp.',
  LOGS_LOAD_ERROR: 'Không tải được lịch sử trạng thái.',
  EVENTS_LOAD_ERROR: 'Không tải được sự kiện đóng lớp.',

  CANCEL_REASON_LABEL: 'Lý do hủy',
  REQUEST_NOTE_LABEL: 'Ghi chú (tùy chọn)',
  REJECT_REASON_LABEL: 'Lý do từ chối',
  REOPEN_REASON_LABEL: 'Lý do mở lại',
  REASON_REQUIRED: 'Vui lòng nhập lý do.',
  REASON_MAX: 'Lý do tối đa 500 ký tự',

  APPROVE_CONFIRM: 'Duyệt yêu cầu đóng lớp này?',
  REOPEN_CONFIRM: 'Mở lại lớp này?',
  REMOVE_STUDENT_CONFIRM_TITLE: 'Gỡ học sinh khỏi lớp?',
  REMOVE_STUDENT_CONFIRM:
    'Học sinh sẽ không còn trong lớp này. Hồ sơ học sinh vẫn được giữ nguyên.',
} as const;

export const MSG_STUDENT = {
  TITLE: 'Học sinh',
  DETAIL_TITLE: 'Hồ sơ học sinh',
  EMPTY: 'Chưa có học sinh nào.',
  EMPTY_FILTERED: 'Không có học sinh nào khớp bộ lọc.',
  CLEAR_FILTER: 'Xoá bộ lọc',

  SEARCH: 'Tìm theo mã học sinh hoặc họ tên',
  STATUS_ALL: 'Tất cả trạng thái',
  /** Tên cho `nav` phân trang — hai landmark cùng tên là lỗi axe. */
  PAGINATION_LABEL: 'Phân trang danh sách học sinh',

  CREATE: 'Thêm học sinh',
  EDIT: 'Sửa hồ sơ',
  /** BR-04: BE xoá mềm (`student.deleted_at`), nên chữ là "Vô hiệu hoá", không "Xoá". */
  DELETE: 'Vô hiệu hoá',
  DELETE_CONFIRM:
    'Hồ sơ học sinh vẫn còn trong danh sách nhưng không dùng được nữa; tài khoản đi kèm cũng bị vô hiệu hoá.',

  /** Đơn vị của dòng tổng số — dùng qua `studentTotalLabel(total)`. */
  TOTAL: 'học sinh',
  NO_CLASS: 'Chưa ghi danh lớp',
  NO_ACCOUNT: 'Chưa tạo tài khoản',

  // Hồ sơ
  BACK: 'Về danh sách',
  PROFILE: 'Thông tin hồ sơ',
  CURRENT_CLASS: 'Lớp hiện tại',
  ACCOUNT: 'Tài khoản',
  CREATED_AT: 'Ngày tạo hồ sơ',
  UPDATED_AT: 'Ngày cập nhật hồ sơ',
} as const;

/** Câu chữ cho các trang self-service của giáo viên / học sinh. */
export const MSG_SELF = {
  TITLE_HOME: 'Trang cá nhân',
  HOME_HINT: 'Xem hồ sơ và lớp học của bạn tại đây.',
  MY_PROFILE: 'Hồ sơ của tôi',
  MY_CLASSES: 'Lớp của tôi',
  CLASS_STUDENTS: 'Học sinh trong lớp',
  PROFILE_TEACHER: 'Hồ sơ giáo viên của tôi',
  PROFILE_STUDENT: 'Hồ sơ học sinh của tôi',
  CLASS_DETAIL_TITLE: 'Chi tiết lớp của tôi',
  CLASS_DETAILS: 'Thông tin lớp',
  CLASS_DETAIL_EMPTY: 'Không tìm thấy lớp này trong danh sách lớp của bạn.',

  TEACHER_LOAD_ERROR: 'Không tải được hồ sơ giáo viên.',
  TEACHER_CLASSES_LOAD_ERROR: 'Không tải được danh sách lớp bạn phụ trách.',
  CLASS_STUDENTS_LOAD_ERROR: 'Không tải được danh sách học sinh trong lớp.',
  STUDENT_LOAD_ERROR: 'Không tải được hồ sơ học sinh.',
  STUDENT_CLASSES_LOAD_ERROR: 'Không tải được danh sách lớp của bạn.',

  TEACHER_CLASSES_EMPTY: 'Bạn chưa được phân công phụ trách lớp nào.',
  STUDENT_CLASSES_EMPTY: 'Bạn chưa được ghi danh vào lớp nào.',
  CLASS_STUDENTS_EMPTY: 'Lớp này chưa có học sinh nào.',

  BACK_TO_CLASSES: 'Về danh sách lớp',
  MY_PROFILE_HINT: 'Xem thông tin hồ sơ của bạn.',
  MY_CLASSES_HINT: 'Xem các lớp bạn đang phụ trách hoặc đang học.',
  /** Học sinh không "phụ trách" lớp — câu riêng cho từng vai trò. */
  MY_CLASSES_HINT_STUDENT: 'Xem các lớp bạn đang học.',
  MY_CLASSES_HINT_TEACHER: 'Xem các lớp bạn đang phụ trách.',
  CLASS_STUDENTS_HINT: 'Danh sách học sinh đang học trong lớp này.',
  OPEN_PROFILE: 'Xem hồ sơ của tôi',
  OPEN_CLASSES: 'Xem lớp của tôi',
  OPEN_SCHEDULE: 'Xem lịch học',
  VIEW_STUDENTS: 'Xem học sinh',
  RETRY: MSG_S4.RETRY,

  // Nhãn trên các màn self (dùng chung, không hardcode trong page).
  PROFILE_DETAILS: 'Thông tin hồ sơ',
  MY_CLASSES_SECTION: 'Các lớp bạn phụ trách',
  TEACHER_PROFILE_EMPTY:
    'Chưa có hồ sơ giáo viên cho tài khoản này. Vui lòng liên hệ quản trị viên tổ chức.',
  STUDENT_PROFILE_EMPTY:
    'Chưa có hồ sơ học sinh cho tài khoản này. Vui lòng liên hệ quản trị viên tổ chức.',
  STUDENT_CLASSES_SECTION: 'Các lớp bạn đang học',
  STAFF_CODE: 'Mã nhân sự',
  FULL_NAME: 'Họ tên',
  EMAIL: 'Email',
  PHONE: 'Số điện thoại',
  UNIT: 'Đơn vị',
  SPECIALTY: 'Chuyên môn',
  CONTRACT_TYPE: 'Loại hợp đồng',
  TEACHING_STATUS: 'Trạng thái dạy',
  CLASS_COUNT: 'Số lớp',
  CREATED_AT: 'Ngày tạo',
  UPDATED_AT: 'Cập nhật gần nhất',
  CLASS_CODE: 'Mã lớp',
  CLASS_NAME: 'Tên lớp',
  ACADEMIC_YEAR: 'Năm học',
  PERIOD: 'Thời gian',
  STATUS: 'Trạng thái',
  TEACHER: 'Giáo viên',
  SUBJECT: 'Môn học',
  CLOSE_STATE: 'Đóng lớp',
  NEEDS_REASSIGNMENT: 'Cần phân công lại',
  STUDENT_CODE: 'Mã học sinh',
  DATE_OF_BIRTH: 'Ngày sinh',
  CURRENT_CLASS: 'Lớp hiện tại',
  ACCOUNT: 'Tài khoản',
  CLASS: 'Lớp',
  STUDENT_ACTIVE: 'Đang học',
  STUDENT_INACTIVE: 'Ngừng học',
  STUDENT_SUSPENDED: 'Đình chỉ',
} as const;

/**
 * Dòng tổng số phía trên bảng học sinh — "12 học sinh".
 *
 * Cùng lý do như `classTotalLabel`: số này là `total` của BE, không phải số
 * dòng đang hiện trên một trang.
 */
export function studentTotalLabel(total: number): string {
  return `${total} ${MSG_STUDENT.TOTAL}`;
}

/**
 * Dòng tổng số phía trên bảng — "12 lớp".
 *
 * Tách khỏi `MSG_CLASS` vì `MSG_CLASS` chỉ chứa chuỗi tĩnh (`as const`); câu này
 * cần nội suy số, và số đó phải khớp `total` BE trả về chứ không phải số dòng
 * đang hiện trên trang.
 */
export function classTotalLabel(total: number): string {
  return `${total} lớp`;
}

/**
 * Dòng tổng số phía trên bảng giáo viên — "12 giáo viên".
 *
 * Cùng lý do như `classTotalLabel`: số này là `total` của BE, không phải số
 * dòng đang hiện trên một trang.
 */
export function teacherTotalLabel(total: number): string {
  return `${total} giáo viên`;
}
