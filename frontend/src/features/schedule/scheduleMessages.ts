/** Câu chữ tiếng Việt + mã lỗi của khu vực lịch (Task 4). */

export const MSG_SCHEDULE = {
  TITLE: 'Lịch đào tạo',
  MENU_SCHEDULE: 'Lịch',
  MENU_MY_SCHEDULE: 'Lịch cá nhân',
  IMPACTS_TITLE: 'Buổi bị ảnh hưởng',

  /** Phòng ban lấy từ phiên đăng nhập — người dùng không nhập mã. */
  DEPARTMENT: 'Phòng ban',
  DEPARTMENT_HINT: 'Chưa xác định được phòng ban của bạn',
  DEPARTMENT_MISSING:
    'Tài khoản của bạn chưa thuộc phòng ban nào nên chưa xem được lịch. Liên hệ quản trị viên tổ chức để được xếp vào phòng ban.',
  FROM: 'Từ ngày',
  TO: 'Đến ngày',
  CLASS_ID: 'Mã lớp',
  STATUS: 'Trạng thái',
  SEARCH: 'Tìm',

  CREATE: 'Thêm buổi học',
  EDIT: 'Sửa buổi học',
  CANCEL_SESSION: 'Huỷ buổi',
  /** BR-04: BE xoá mềm buổi (`session.deleted_at`) — khác "Huỷ buổi" (đổi trạng thái). */
  DELETE_SESSION: 'Vô hiệu hoá buổi',
  /** Nhãn nút xác nhận trong `AlertDialog` — ngắn hơn `DELETE_SESSION`. */
  CONFIRM_DELETE_SESSION: 'Vô hiệu hoá',
  SAVE: 'Lưu',
  SAVE_NEW: 'Tạo buổi học',
  CREATED: 'Đã tạo buổi học.',
  UPDATED: 'Đã cập nhật buổi học.',
  CANCELLED: 'Đã huỷ buổi học.',
  DELETED: 'Đã vô hiệu hoá buổi học.',
  DELETE_SESSION_CONFIRM:
    'Buổi học sẽ bị vô hiệu hoá: dữ liệu vẫn còn nhưng buổi không còn tính vào lịch. Bạn có chắc muốn tiếp tục?',

  DATE: 'Ngày học',
  START_CLOCK: 'Bắt đầu',
  END_CLOCK: 'Kết thúc',
  TEACHER: 'Giáo viên',
  TEACHER_PLACEHOLDER: 'Chọn giáo viên',
  TEACHER_NO_PERMISSION:
    'Bạn chưa được xem danh sách giáo viên nên chưa chọn được người dạy. Buổi học vẫn được lưu, có thể phân công giáo viên sau.',
  TEACHER_FROM_ASSIGNABLE: 'Danh sách gồm các giáo viên đang dạy và có thể phân công.',
  SUBJECT: 'Môn học',
  SUBJECT_PLACEHOLDER: 'Chọn môn của lớp',
  SUBJECT_EMPTY: 'Lớp này chưa có môn học nào. Vào màn “Môn của lớp” để thêm môn trước.',
  ROOM: 'Phòng học',
  ROOM_PLACEHOLDER: 'Chọn phòng',
  ROOM_SUGGESTIONS: 'Phòng còn trống',
  ROOM_SUGGESTIONS_HINT: 'Danh sách chỉ gồm phòng còn trống trong khung giờ đã chọn.',
  ROOM_SUGGESTIONS_EMPTY: 'Không có phòng trống trong khung giờ này.',
  ROOM_SUGGESTIONS_ERROR: 'Không tải được danh sách phòng.',
  REQUIRED_CLASS: 'Vui lòng chọn lớp',
  REQUIRED_DATE: 'Vui lòng chọn ngày học',
  REQUIRED_START: 'Vui lòng chọn giờ bắt đầu',
  REQUIRED_END: 'Vui lòng chọn giờ kết thúc',
  INVALID_RANGE: 'Giờ kết thúc phải sau giờ bắt đầu',

  EMPTY: 'Chưa có buổi học nào.',
  MY_EMPTY: 'Chưa có buổi học nào trong khoảng này.',
  IMPACTS_EMPTY: 'Chưa có buổi học nào bị ảnh hưởng.',
  LOAD_ERROR: 'Không tải được lịch đào tạo.',
  MY_LOAD_ERROR: 'Không tải được lịch cá nhân.',
  IMPACTS_LOAD_ERROR: 'Không tải được danh sách buổi bị ảnh hưởng.',
  RETRY: 'Thử lại',

  NETWORK_ERROR: 'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  SAVE_FAILED: 'Không lưu được lịch, vui lòng thử lại.',

  IMPACTS_LINK: 'Buổi bị ảnh hưởng',
  BACK_TO_SCHEDULE: 'Về lịch đào tạo',

  VIEW_HOURLY: 'Theo giờ',
  VIEW_COMPACT: '3 buổi',
  VIEW_MODE_GROUP: 'Chế độ xem lịch',
  CANCELLED_RIBBON: 'Đã hủy',
} as const;

/**
 * Mã lỗi là CHUỖI — BE trả `code: "ROOM_SCHEDULE_CONFLICT"` v.v.
 * `getApiCode()` của Task 1 bỏ qua mã số, nên bảng này không bao giờ so số.
 */
export const SCHEDULE_ERROR_MESSAGES: Readonly<Record<string, string>> = Object.freeze({
  ROOM_SCHEDULE_CONFLICT: 'Phòng học đã được đặt trong khung giờ này.',
  TEACHER_SCHEDULE_CONFLICT: 'Giáo viên đã có buổi học trong khung giờ này.',
  CLASS_SCHEDULE_CONFLICT: 'Lớp học đã có buổi học trong khung giờ này.',
  VALIDATION_ERROR: 'Thông tin xếp lịch chưa hợp lệ. Vui lòng kiểm tra lại.',
  TEACHER_NOT_ASSIGNED:
    'Lớp này chưa được phân công giáo viên. Hãy gán giáo viên cho lớp rồi tạo buổi học.',
  CLASS_NOT_SCHEDULABLE: 'Lớp đang chờ đóng hoặc đã đóng nên không xếp thêm buổi học được.',
  MODULE_NOT_ENABLED: 'Tổ chức chưa bật module Quản lý lịch.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  ROOM_NOT_AVAILABLE: 'Không có phòng phù hợp hoặc phòng đã được sử dụng.',
  ROOM_TYPE_MISMATCH: 'Loại phòng không phù hợp với yêu cầu của môn học.',
  CONFLICT: 'Lịch bị xung đột, vui lòng thử lại.',
});
