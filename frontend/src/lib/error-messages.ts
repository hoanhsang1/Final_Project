const MESSAGES: Record<string, string> = {
  // Xác thực & tài khoản
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  ACCOUNT_NOT_ACTIVE: 'Tài khoản chưa được kích hoạt hoặc đã bị khoá.',
  ACCOUNT_LOCKED: 'Tài khoản đang bị tạm khoá do đăng nhập sai nhiều lần. Vui lòng thử lại sau.',
  ORGANIZATION_REQUIRED: 'Tài khoản chưa gắn với tổ chức nào.',
  ORGANIZATION_NOT_FOUND: 'Không tìm thấy tổ chức của tài khoản.',
  ORGANIZATION_INACTIVE: 'Tổ chức đang bị tạm ngưng. Vui lòng liên hệ quản trị hệ thống.',
  INVALID_SUPER_ADMIN: 'Cấu hình tài khoản quản trị hệ thống không hợp lệ.',
  UNAUTHENTICATED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  PASSWORD_CHANGE_REQUIRED: 'Bạn cần đổi mật khẩu tạm trước khi tiếp tục.',
  CURRENT_PASSWORD_INCORRECT: 'Mật khẩu hiện tại không đúng.',
  NEW_PASSWORD_INVALID: 'Mật khẩu mới phải từ 12 đến 72 ký tự.',
  PASSWORD_UNCHANGED: 'Mật khẩu mới trùng với mật khẩu hiện tại.',
  VALIDATION_ERROR: 'Dữ liệu gửi lên chưa hợp lệ. Vui lòng kiểm tra lại.',

  // Tổ chức & module
  ORGANIZATION_ALREADY_REVIEWED: 'Tổ chức này đã được xử lý trước đó.',
  ORGANIZATION_SUSPENDED: 'Tổ chức đang bị tạm ngưng nên không thể thay đổi module.',
  MODULES_EMPTY: 'Cần chọn ít nhất một module.',
  INVALID_MODULE: 'Module không tồn tại hoặc đã ngừng hoạt động.',
  MODULE_NOT_ENABLED: 'Module này chưa được bật cho tổ chức hoặc phòng ban của bạn.',
  MODULE_IS_CORE: 'Đây là module lõi, không thể tắt.',
  MODULE_LOCKED_BY_ADMIN: 'Module đang bị quản trị hệ thống khóa. Chủ tổ chức không thể bật lại.',
  MODULE_ALREADY_IN_STATE: 'Module đã ở trạng thái bạn chọn.',
  MODULES_REQUIRED: 'Cần chọn ít nhất một module khi đăng ký.',
  REGISTER_PASSWORD_TOO_SHORT: 'Mật khẩu phải có ít nhất 12 ký tự.',
  EMAIL_INVALID: 'Email không hợp lệ.',
  ORGANIZATION_TYPE_REQUIRED: 'Cần chọn loại tổ chức.',
  USERNAME_EXISTS: 'Tên đăng nhập đã tồn tại.',
  EMAIL_EXISTS: 'Email đã được sử dụng.',
  ACCOUNT_EXISTS: 'Tên đăng nhập đã tồn tại trong hệ thống.',
  ROLE_NOT_ASSIGNABLE: 'Không thể gán vai trò này cho tài khoản.',
  LICENSE_INVALID: 'License Key không hợp lệ hoặc đã bị chỉnh sửa.',
  LICENSE_EXPIRED: 'License của tổ chức đã hết hạn. Vui lòng liên hệ nhà cung cấp để gia hạn.',
  LICENSE_ORG_MISMATCH: 'License không khớp với tổ chức đang triển khai.',
  LICENSE_NOT_CONFIGURED: 'Hệ thống chưa cấu hình khóa xác thực License.',
  USER_LIMIT_EXCEEDED: 'Đã đạt giới hạn số lượng tài khoản tối đa theo License.',
  INSTALLER_UNAUTHORIZED: 'Thao tác này chỉ dành cho kỹ sư triển khai hệ thống.',
  SETUP_NOT_COMPLETED: 'Hệ thống chưa hoàn tất kích hoạt License. Vui lòng liên hệ kỹ sư triển khai.',

  // Phòng ban & chức vụ
  DEPARTMENT_NOT_FOUND: 'Không tìm thấy phòng ban.',
  DEPARTMENT_NOT_EMPTY: 'Phòng ban vẫn còn nhân sự. Hãy chuyển hoặc gỡ nhân sự trước khi xoá.',
  POSITION_NOT_FOUND: 'Không tìm thấy chức vụ.',
  POSITION_IN_USE: 'Chức vụ đang được gán cho nhân sự, không thể xoá.',
  UNKNOWN_PERMISSION: 'Có quyền không tồn tại trong danh mục.',
  PERMISSION_OUT_OF_MODULE: 'Quyền đã chọn không thuộc module đang bật của phòng ban.',
  STAFF_CODE_EXISTS: 'Mã nhân viên đã tồn tại trong tổ chức.',
  INVALID_POSITION: 'Chức vụ đã chọn không hợp lệ cho nhân sự này.',
  INVALID_SPECIALTY: 'Chuyên môn đã chọn không hợp lệ.',
  SPECIALTY_EXISTS: 'Chuyên môn này đã tồn tại.',
  SELF_ESCALATION_NOT_ALLOWED: 'Bạn không thể cấp quyền vượt quá quyền hiện có của mình.',
  VALIDATION_ERROR_POSITION: 'Danh sách chức vụ chưa hợp lệ.',

  // Nhân sự & duyệt
  MEMBER_NOT_FOUND: 'Không tìm thấy nhân sự trong phòng ban.',
  MEMBER_NOT_ACTIVE: 'Nhân sự không còn ở trạng thái đang làm việc.',
  SELF_APPROVAL_NOT_ALLOWED: 'Bạn không thể tự duyệt yêu cầu của chính mình.',
  TRANSFER_NOT_FOUND: 'Không tìm thấy yêu cầu chuyển phòng.',
  TRANSFER_SAME_DEPARTMENT: 'Phòng ban nguồn và đích phải khác nhau.',
  TRANSFER_HEAD_MISSING:
    'Phòng ban nguồn hoặc đích chưa có nhân sự giữ chức danh Trưởng phòng đang hoạt động. Vui lòng gán Trưởng phòng cho cả hai phòng ban trước khi tạo yêu cầu.',
  TRANSFER_ALREADY_PENDING: 'Nhân sự này đang có một yêu cầu chuyển phòng chờ duyệt.',
  TRANSFER_OWNER_NOT_ALLOWED: 'Chủ tổ chức không thể chuyển phòng ban.',
  TRANSFER_STEP_NOT_ALLOWED: 'Bạn không phải người duyệt của bước này.',
  TRANSFER_CANCEL_NOT_ALLOWED: 'Chỉ người tạo mới huỷ được yêu cầu đang chờ.',
  RESIGNATION_ALREADY_PENDING: 'Nhân sự này đã có yêu cầu nghỉ việc đang chờ.',
  RESIGNATION_NOT_PENDING: 'Yêu cầu nghỉ việc không còn ở trạng thái chờ duyệt.',

  // Uỷ quyền
  DELEGATION_NOT_FOUND: 'Không tìm thấy uỷ quyền.',
  DELEGATION_NOT_ACTIVE: 'Uỷ quyền đã hết hiệu lực hoặc bị thu hồi.',
  DELEGATION_SELF_NOT_ALLOWED: 'Không thể uỷ quyền cho chính mình.',
  DELEGATION_RE_DELEGATION_FORBIDDEN: 'Không được uỷ quyền lại quyền đã nhận.',
  DELEGATION_PERMISSION_NOT_HELD: 'Bạn chỉ có thể uỷ quyền quyền mà mình đang có.',
  DELEGATION_INVALID_WINDOW: 'Thời hạn uỷ quyền không hợp lệ.',
  DELEGATION_SCOPE_NOT_SUPPORTED: 'Phạm vi uỷ quyền này chưa được hỗ trợ.',

  // Lịch học & phòng học
  ROOM_NOT_AVAILABLE: 'Phòng học không khả dụng (đang bảo trì, có thiết bị hỏng hoặc không đủ chỗ).',
  ROOM_TYPE_MISMATCH: 'Môn này cần phòng máy — vui lòng chọn phòng máy tính.',
  TIME_SLOTS_REQUIRED: 'Cần khai báo ít nhất một tiết học.',
  TIME_SLOT_INVALID:
    'Cấu hình tiết học chưa hợp lệ: số tiết phải liên tục từ 1, giờ kết thúc sau giờ bắt đầu và các tiết không chồng lấn.',
  CLASS_SLOT_RULE_INVALID:
    'Quy tắc tiết của lớp chưa hợp lệ: tiết phải nằm trong khung tiết đã cấu hình và không chồng lấn.',
  TEACHER_AVAILABILITY_INVALID:
    'Lịch rảnh của giáo viên chưa hợp lệ: tiết phải nằm trong khung tiết đã cấu hình và không chồng lấn.',
  TEACHER_NOT_FOUND: 'Không tìm thấy giáo viên trong tổ chức.',
  SCHEDULE_CONFIG_MISSING:
    'Chưa cấu hình tiết học của tổ chức. Hãy vào Cấu hình lịch để khai báo khung tiết trước khi xếp lịch.',
  SCHEDULE_DRAFT_NOT_FOUND: 'Không tìm thấy lịch nháp hoặc bạn không có quyền xem.',
  SCHEDULE_DRAFT_NOT_EDITABLE: 'Lịch nháp đã được xác nhận hoặc đã huỷ nên không thể sửa.',
  SCHEDULE_DRAFT_EXPIRED: 'Lịch nháp đã quá hạn xác nhận (7 ngày). Hãy tạo lịch nháp mới.',
  SCHEDULE_DRAFT_ITEM_NOT_FOUND: 'Không tìm thấy buổi học trong lịch nháp.',
  SCHEDULE_DRAFT_ITEM_CONFLICT:
    'Buổi học bị trùng giáo viên, phòng hoặc lớp với lịch hiện có. Vui lòng chọn phương án khác.',
  SCHEDULE_DRAFT_CONFIRM_FAILED:
    'Không xác nhận được lịch nháp vì có buổi bị trùng lịch. Toàn bộ thay đổi đã được hoàn tác.',

  // Giáo viên & môn dạy được
  SUBJECT_MISMATCH:
    'Giáo viên không đủ điều kiện dạy môn này: cần chuyên môn cùng danh mục môn học hoặc ngoại lệ được duyệt, và đang ở trạng thái “Đang dạy”.',
  SPECIALTY_NOT_FOUND: 'Không tìm thấy chuyên môn.',
  SUBJECT_NOT_FOUND: 'Không tìm thấy môn học.',
  SUBJECT_IDS_REQUIRED: 'Cần chọn ít nhất một môn học.',
  SUBJECT_IDS_TOO_MANY: 'Chỉ được chọn tối đa 100 môn học.',

  // Môn học & danh mục
  SUBJECT_CATEGORY_NOT_FOUND: 'Không tìm thấy danh mục môn học.',
  SUBJECT_CATEGORY_EXISTS: 'Tên danh mục môn học đã tồn tại trong tổ chức.',
  SUBJECT_CATEGORY_INVALID: 'Danh mục môn học không hợp lệ hoặc đã ngừng hoạt động.',
  ROOM_REQUIREMENT_INVALID: 'Yêu cầu phòng không hợp lệ. Chỉ chọn "Bất kỳ" hoặc "Phòng máy".',
  SUBJECT_USAGE_CONFIRMATION_REQUIRED:
    'Môn học đang được lớp hoặc chương trình sử dụng. Xác nhận để vẫn lưu thay đổi.',
  PREREQUISITE_CYCLE: 'Môn tiên quyết tạo vòng lặp trong chương trình đào tạo.',
  PREREQUISITE_STAGE_INVALID:
    'Giai đoạn của môn phải sau giai đoạn của các môn tiên quyết.',

  // Dịch vụ nội bộ
  IDENTITY_UNAVAILABLE: 'Dịch vụ tài khoản tạm thời không phản hồi. Vui lòng thử lại.',
  PEOPLE_UNAVAILABLE: 'Dịch vụ nhân sự tạm thời không phản hồi. Vui lòng thử lại.',
  FACILITY_UNAVAILABLE: 'Dịch vụ cơ sở vật chất tạm thời không phản hồi. Vui lòng thử lại.',
  SCHEDULE_UNAVAILABLE: 'Dịch vụ lịch học tạm thời không phản hồi. Vui lòng thử lại.',
  DEPARTMENT_PERMISSIONS_UNAVAILABLE: 'Chưa tải được danh mục quyền của phòng ban.',

  // Cơ sở vật chất, kho & sửa chữa
  ROOM_NOT_FOUND: 'Không tìm thấy phòng học.',
  ROOM_IN_USE: 'Phòng vẫn còn thiết bị đang hoạt động, không thể xoá.',
  EQUIPMENT_NOT_FOUND: 'Không tìm thấy thiết bị.',
  ISSUE_NOT_FOUND: 'Không tìm thấy sự cố.',
  ISSUE_ALREADY_RESOLVED: 'Sự cố đã được xử lý trước đó.',
  INVALID_ROOM_TYPE: 'Loại phòng không hợp lệ.',
  FACILITY_HEAD_REQUIRED: 'Chỉ Trưởng phòng phụ trách cơ sở vật chất mới được thực hiện thao tác này.',
  SERIAL_REQUIRED: 'Số serial là bắt buộc đối với máy tính và linh kiện.',
  SERIAL_DUPLICATE: 'Số serial đã tồn tại trong tổ chức.',
  COMPONENT_NOT_FOUND: 'Không tìm thấy linh kiện.',
  COMPONENT_NOT_IN_STOCK: 'Linh kiện không ở trạng thái sẵn sàng trong kho.',
  STOCK_ITEM_NOT_FOUND: 'Không tìm thấy mặt hàng phụ kiện trong kho.',
  STOCK_ITEM_CODE_DUPLICATE: 'Mã hàng phụ kiện đã tồn tại trong tổ chức.',
  COMPUTER_NOT_FOUND: 'Không tìm thấy máy tính.',
  QUANTITY_INVALID: 'Số lượng phải lớn hơn 0.',
  REPAIR_NOT_FOUND: 'Không tìm thấy phiếu sửa chữa.',
  INVALID_INCIDENT_STATUS: 'Trạng thái sự cố hiện tại không cho phép thực hiện thao tác này.',
  NOT_ASSIGNED_REPAIRER: 'Chỉ người đang được giao sửa chữa mới được thực hiện thao tác này.',
  INVALID_REPAIRER: 'Nhân sự được chọn không có quyền sửa chữa hợp lệ.',
  COMPONENT_NOT_ISSUED_FOR_REPAIR: 'Linh kiện chưa được duyệt xuất cho phiếu sửa chữa này.',
  INSUFFICIENT_STOCK: 'Số lượng tồn kho không đủ.',
  STOCK_ISSUE_REQUEST_NOT_FOUND: 'Không tìm thấy yêu cầu xuất kho.',
  INVALID_STOCK_REQUEST_STATUS: 'Yêu cầu xuất kho không còn ở trạng thái chờ duyệt.',
  REPAIR_COST_NOT_FOUND: 'Không tìm thấy khoản chi phí sửa chữa.',
  INVALID_COST_STATUS: 'Khoản chi phí không còn ở trạng thái chờ duyệt.',
}

const STATUS_FALLBACK: Record<number, string> = {
  400: 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại các trường được đánh dấu.',
  401: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy dữ liệu yêu cầu.',
  409: 'Dữ liệu đã thay đổi hoặc xung đột. Vui lòng tải lại và thử lại.',
  422: 'Dữ liệu chưa hợp lệ. Vui lòng kiểm tra lại.',
  429: 'Bạn thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
  500: 'Máy chủ gặp sự cố. Vui lòng thử lại sau.',
  503: 'Dịch vụ tạm thời không sẵn sàng. Vui lòng thử lại sau.',
}

/**
 * Dịch lỗi từ backend sang tiếng Việt. Backend trả message tiếng Anh —
 * không bao giờ hiển thị nguyên văn.
 */
export function translateError(input: {
  code?: string | null
  status?: number | null
  message?: string | null
}): string {
  const code = input.code?.trim()
  if (code && MESSAGES[code]) return MESSAGES[code]!
  if (code && code.startsWith('TEACHER')) {
    return 'Không thể gán giáo viên: giáo viên phải đang ở trạng thái “Đang dạy”.'
  }
  if (input.status && STATUS_FALLBACK[input.status]) return STATUS_FALLBACK[input.status]!
  if (!input.status) return 'Không kết nối được tới máy chủ. Kiểm tra đường truyền và thử lại.'
  return 'Đã xảy ra lỗi không mong muốn. Vui lòng thử lại.'
}
