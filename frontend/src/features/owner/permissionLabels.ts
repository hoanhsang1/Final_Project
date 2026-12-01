/**
 * Nhãn tiếng Việt cho quyền trên màn hình Chức vụ.
 *
 * Nguồn mã: `IdentityService/service/PermissionCatalog.java`. Mã quyền chỉ dùng
 * bên trong; người dùng thấy tên việc cần làm, không thấy `employee.view` hay
 * mô tả tiếng Anh do BE trả về.
 *
 * Mã lạ (BE thêm quyền mới mà FE chưa kịp đặt tên) vẫn có nhãn chung chung,
 * không đổ nguyên mã ra giao diện.
 */
export const UNKNOWN_PERMISSION_LABEL = 'Quyền cần đặt tên';

const PERMISSION_LABELS: Record<string, string> = {
  // Nhân sự
  'employee.view': 'Xem danh sách nhân viên',
  'employee.create': 'Thêm nhân viên',
  'employee.edit': 'Sửa hồ sơ nhân viên',
  'employee.delete': 'Xoá nhân viên',
  'employee.reset_password': 'Đặt lại mật khẩu nhân viên',
  'employee.assign_position': 'Bổ nhiệm chức vụ cho nhân viên',
  'employee.view_detail': 'Xem thông tin chi tiết nhân viên',
  'employee.resign': 'Gửi yêu cầu nghỉ việc',
  'employee.approve_resignation': 'Duyệt hoặc từ chối nghỉ việc',
  'employee.transfer': 'Gửi yêu cầu chuyển phòng ban',
  'employee.approve_transfer': 'Duyệt chuyển phòng ban',
  'teacher.change_status': 'Đổi trạng thái giảng dạy',
  'position.view': 'Xem chức vụ',
  'position.manage': 'Quản lý chức vụ',
  'department.view': 'Xem phòng ban',
  'department.manage': 'Quản lý phòng ban',

  // Học sinh, lớp học và danh mục đào tạo
  'student.view': 'Xem hồ sơ học sinh',
  'student.create': 'Thêm học sinh',
  'student.edit': 'Sửa hồ sơ học sinh',
  'student.delete': 'Xoá học sinh',
  'student.create_account': 'Tạo tài khoản cho học sinh',
  'class.view': 'Xem lớp học',
  'class.create': 'Tạo lớp học',
  'class.edit': 'Sửa lớp học',
  'class.delete': 'Xoá lớp học',
  'class.assign_teacher': 'Phân công giáo viên cho lớp',
  'class.teacher.reassign': 'Đổi giáo viên phụ trách lớp',
  'class.cancel': 'Huỷ lớp học',
  'class.request_close': 'Gửi yêu cầu đóng lớp',
  'class.approve_close': 'Duyệt hoặc từ chối đóng lớp',
  'class.reopen': 'Mở lại lớp đã đóng',
  'subject.view': 'Xem môn học',
  'subject.manage': 'Quản lý môn học',
  'curriculum.view': 'Xem chương trình đào tạo',
  'curriculum.manage': 'Quản lý chương trình đào tạo',

  // Dữ liệu của chính người dùng
  'student.self_view': 'Xem hồ sơ của mình',
  'class.self_view': 'Xem lớp của mình',
  'schedule.self_view': 'Xem lịch của mình',

  // Lịch đào tạo
  'schedule.view': 'Xem lịch đào tạo',
  'schedule.create': 'Tạo buổi học',
  'schedule.edit': 'Sửa buổi học (cách cũ)',
  'schedule.update': 'Sửa buổi học',
  'schedule.cancel_session': 'Huỷ buổi học',
  'schedule.delete': 'Xoá buổi học',
  'schedule.config': 'Cấu hình lịch học',

  // Cơ sở vật chất
  'facility.view': 'Xem cơ sở vật chất',
  'facility.manage': 'Quản lý cơ sở vật chất',
  'facility.room.view': 'Xem phòng học',
  'facility.room.create': 'Thêm phòng học',
  'facility.room.update': 'Sửa phòng học',
  'facility.room.delete': 'Xoá phòng học',
  'facility.equipment.view': 'Xem thiết bị',
  'facility.equipment.create': 'Thêm thiết bị',
  'facility.equipment.update': 'Sửa thiết bị',
  'facility.equipment.delete': 'Xoá thiết bị',
  'facility.issue.report': 'Báo cáo sự cố',
  'facility.issue.resolve': 'Xử lý sự cố',

  // Nhật ký
  'org.audit.view': 'Xem nhật ký tổ chức',
};

export function permissionLabel(code: string): string {
  return PERMISSION_LABELS[code] ?? UNKNOWN_PERMISSION_LABEL;
}
