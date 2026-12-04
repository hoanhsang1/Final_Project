/** Câu chữ tiếng Việt của màn cơ sở vật chất (Task 5). */

export const MSG_FACILITY = {
  TITLE: 'Cơ sở vật chất',
  SUBTITLE: 'Quản lý phòng học, thiết bị và sự cố theo phòng ban.',
  /** Phòng ban lấy từ phiên đăng nhập — người dùng không nhập mã. */
  DEPARTMENT: 'Phòng ban',
  DEPARTMENT_HINT: 'Chưa xác định được phòng ban của bạn',
  DEPARTMENT_MISSING:
    'Tài khoản của bạn chưa thuộc phòng ban nào nên chưa xem được cơ sở vật chất. Liên hệ quản trị viên tổ chức để được xếp vào phòng ban.',
  SEARCH: 'Tìm',
  RETRY: 'Thử lại',
  CANCEL: 'Huỷ',
  /** BR-04: BE xoá mềm phòng/thiết bị (`deleted_at`), nên nút ghi "Vô hiệu hoá". */
  CONFIRM_DELETE: 'Vô hiệu hoá',
  ACTIONS: 'Thao tác',

  ROOM_SECTION: 'Phòng học',
  EQUIPMENT_SECTION: 'Thiết bị',
  PICKER_SECTION: 'Phòng trống theo khung giờ',
  ISSUES_LINK: 'Sự cố thiết bị',

  EMPTY_ROOM: 'Chưa có phòng nào.',
  EMPTY_EQUIPMENT: 'Chưa có thiết bị nào.',
  LOAD_ROOM_ERROR: 'Không tải được danh sách phòng.',
  LOAD_EQUIPMENT_ERROR: 'Không tải được danh sách thiết bị.',

  ADD_ROOM: 'Thêm phòng',
  EDIT_ROOM: 'Sửa phòng',
  CREATE_ROOM: 'Tạo phòng',
  SAVE_ROOM: 'Lưu phòng',
  DELETE_ROOM: 'Vô hiệu hoá phòng',
  ROOM_CODE: 'Mã phòng',
  ROOM_NAME: 'Tên phòng',
  BUILDING: 'Toà nhà',
  FLOOR: 'Tầng',
  CAPACITY: 'Sức chứa',
  ROOM_TYPE: 'Loại phòng',
  ROOM_STATUS: 'Trạng thái phòng',
  ROOM_CREATED: 'Đã tạo phòng.',
  ROOM_UPDATED: 'Đã cập nhật phòng.',
  ROOM_DELETED: 'Đã vô hiệu hoá phòng.',
  DELETE_ROOM_CONFIRM_TITLE: 'Vô hiệu hoá phòng?',
  DELETE_ROOM_CONFIRM: 'Phòng vẫn còn trong danh sách ở trạng thái đã vô hiệu hoá.',

  ADD_EQUIPMENT: 'Thêm thiết bị',
  EDIT_EQUIPMENT: 'Sửa thiết bị',
  CREATE_EQUIPMENT: 'Tạo thiết bị',
  SAVE_EQUIPMENT: 'Lưu thiết bị',
  DELETE_EQUIPMENT: 'Vô hiệu hoá thiết bị',
  ASSET_CODE: 'Mã tài sản',
  EQUIPMENT_NAME: 'Tên thiết bị',
  EQUIPMENT_TYPE: 'Loại thiết bị',
  ROOM_ID: 'Phòng',
  EQUIPMENT_STATUS: 'Trạng thái thiết bị',
  PURCHASE_DATE: 'Ngày mua',
  EQUIPMENT_CREATED: 'Đã tạo thiết bị.',
  EQUIPMENT_UPDATED: 'Đã cập nhật thiết bị.',
  EQUIPMENT_DELETED: 'Đã vô hiệu hoá thiết bị.',
  DELETE_EQUIPMENT_CONFIRM_TITLE: 'Vô hiệu hoá thiết bị?',
  DELETE_EQUIPMENT_CONFIRM: 'Thiết bị vẫn còn trong danh sách ở trạng thái đã vô hiệu hoá.',

  ROOM_SUGGESTIONS: 'Phòng gợi ý',
  ROOM_SUGGESTIONS_HINT: 'Chọn ngày và khung giờ rồi bấm Tìm phòng. FE chỉ hiển thị kết quả từ BE.',
  ROOM_SUGGESTIONS_EMPTY: 'Không có phòng trống trong khung giờ này.',
  ROOM_SUGGESTIONS_ERROR: 'Không tải được danh sách phòng gợi ý.',
  PICKER_DATE: 'Ngày',
  START_TIME: 'Bắt đầu',
  END_TIME: 'Kết thúc',
  FIND_ROOMS: 'Tìm phòng',

  REQUIRED_CODE: 'Vui lòng nhập mã phòng',
  REQUIRED_NAME: 'Vui lòng nhập tên',
  REQUIRED_CAPACITY: 'Vui lòng nhập sức chứa',
  INVALID_CAPACITY: 'Sức chứa phải là số nguyên lớn hơn 0',
  INVALID_ROOM_TYPE: 'Loại phòng chỉ là classroom hoặc computer_room',
  INVALID_ROOM_STATUS: 'Trạng thái phòng chỉ là active, maintenance hoặc closed',
  REQUIRED_ASSET_CODE: 'Vui lòng nhập mã tài sản',
  INVALID_EQUIPMENT_STATUS: 'Trạng thái thiết bị không hợp lệ',

  NETWORK_ERROR: 'Không kết nối được máy chủ. Vui lòng kiểm tra kết nối và thử lại.',
  SESSION_EXPIRED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  SAVE_FAILED: 'Không lưu được dữ liệu cơ sở vật chất, vui lòng thử lại.',
} as const;

export const MSG_FACILITY_ISSUES = {
  TITLE: 'Sự cố thiết bị',
  SUBTITLE: 'Báo cáo và xử lý sự cố theo phòng ban.',
  BACK_TO_FACILITY: 'Về cơ sở vật chất',
  DEPARTMENT: 'Phòng ban',
  DEPARTMENT_HINT: 'Chưa xác định được phòng ban của bạn',
  DEPARTMENT_MISSING:
    'Tài khoản của bạn chưa thuộc phòng ban nào nên chưa xem được sự cố. Liên hệ quản trị viên tổ chức để được xếp vào phòng ban.',
  STATUS: 'Trạng thái',
  SEARCH: 'Tìm',
  RETRY: 'Thử lại',
  CANCEL: 'Huỷ',
  ACTIONS: 'Thao tác',
  EMPTY: 'Chưa có sự cố nào.',
  LOAD_ERROR: 'Không tải được danh sách sự cố.',
  LOAD_EQUIPMENT_ERROR: 'Không tải được danh sách thiết bị.',
  ADD: 'Báo sự cố',
  SUBMIT: 'Gửi báo cáo',
  EQUIPMENT: 'Thiết bị',
  DESCRIPTION: 'Mô tả sự cố',
  DESCRIPTION_HINT: 'Mô tả càng cụ thể càng tốt: thiết bị ở đâu, đang gặp hiện tượng gì.',
  RESOLVE: 'Đánh dấu đã xử lý',
  REPORTED: 'Đã báo sự cố.',
  RESOLVED: 'Đã xử lý sự cố.',
  REPORT_FAILED: 'Không gửi được báo cáo sự cố.',
  RESOLVE_FAILED: 'Không xử lý được sự cố.',
  LOADING_EQUIPMENT: 'Đang tải danh sách thiết bị…',
  NO_EQUIPMENT: 'Chưa có thiết bị nào để báo sự cố. Hãy thêm thiết bị trong mục Cơ sở vật chất trước.',
  REQUIRED_EQUIPMENT: 'Vui lòng chọn thiết bị',
  REQUIRED_DESCRIPTION: 'Vui lòng nhập mô tả sự cố',
} as const;

/**
 * Mã lỗi là CHUỖI — `getApiCode()` bỏ qua mã số (vd 1133) của BE.
 * `ROOM_IN_USE` là mã chuỗi duy nhất mà màn phòng phải dịch riêng.
 */
/** Nhãn hiển thị cho enum của CSVC — không in mã kỹ thuật ra UI. */
export const ROOM_TYPE_LABEL: Readonly<Record<string, string>> = Object.freeze({
  classroom: 'Phòng học',
  computer_room: 'Phòng máy tính',
});

export const ROOM_STATUS_LABEL: Readonly<Record<string, string>> = Object.freeze({
  active: 'Đang dùng',
  maintenance: 'Bảo trì',
  closed: 'Đã đóng',
});

export const EQUIPMENT_STATUS_LABEL: Readonly<Record<string, string>> = Object.freeze({
  in_use: 'Đang dùng',
  broken: 'Hỏng',
  maintenance: 'Bảo trì',
  in_storage: 'Trong kho',
  retired: 'Đã thanh lý',
});

export const ISSUE_STATUS_LABEL: Readonly<Record<string, string>> = Object.freeze({
  open: 'Chờ xử lý',
  in_progress: 'Đang xử lý',
  resolved: 'Đã xử lý',
  unresolved: 'Chưa xử lý',
});

export const FACILITY_ERROR_MESSAGES: Readonly<Record<string, string>> = Object.freeze({
  ROOM_IN_USE: 'Không thể vô hiệu hoá phòng vì vẫn còn thiết bị đang hoạt động trong phòng.',
  ROOM_NOT_FOUND: 'Không tìm thấy phòng này.',
  EQUIPMENT_NOT_FOUND: 'Không tìm thấy thiết bị này.',
  ISSUE_NOT_FOUND: 'Không tìm thấy sự cố này.',
  ISSUE_ALREADY_RESOLVED: 'Sự cố này đã được xử lý.',
  INVALID_ROOM_TYPE: 'Loại phòng không hợp lệ.',
});
