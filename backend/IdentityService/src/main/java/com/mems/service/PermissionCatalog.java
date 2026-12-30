package com.mems.service;

import java.util.List;
import java.util.Set;

/**
 * Danh mục quyền chuẩn của MEMS — mã dạng {@code <module>.<resource>.<action>}.
 *
 * <p>{@code moduleCode == null}: quyền nhân sự dùng chung, gán được cho chức danh
 * của bất kỳ phòng ban nào (kể cả bundle HR_MANAGEMENT — quy tắc 9). Các quyền
 * còn lại bị chặn theo module mà phòng ban phục vụ (quy tắc 10).</p>
 */
public final class PermissionCatalog {
    private PermissionCatalog() {}

    public static final String SCOPE_ORGANIZATION = "ORGANIZATION";
    public static final String SCOPE_DEPARTMENT = "DEPARTMENT";

    public record PermissionDefinition(String code, String description, String nameVi,
                                       String moduleCode, Set<String> allowedScopes) {
        public PermissionDefinition(String code, String description, String moduleCode) {
            this(code, description, description, moduleCode,
                Set.of(SCOPE_ORGANIZATION, SCOPE_DEPARTMENT));
        }

        public PermissionDefinition(String code, String description, String moduleCode,
                                    Set<String> allowedScopes) {
            this(code, description, description, moduleCode, allowedScopes);
        }
    }

    public record BundleDefinition(String id, String orgId, String code, String name, String description,
                                   Set<String> permissions, Set<String> allowedScopes,
                                   String scopeType, boolean active, boolean system) {
        public BundleDefinition(String code, String name, String description,
                                Set<String> permissions, Set<String> allowedScopes) {
            this(null, null, code, name, description, permissions, allowedScopes,
                allowedScopes != null && allowedScopes.size() == 1 && allowedScopes.contains(SCOPE_ORGANIZATION)
                    ? SCOPE_ORGANIZATION : SCOPE_DEPARTMENT,
                true, true);
        }
    }

    private static PermissionDefinition orgAndDept(String code, String description, String moduleCode) {
        return new PermissionDefinition(code, description, moduleCode,
            Set.of(SCOPE_ORGANIZATION, SCOPE_DEPARTMENT));
    }

    private static PermissionDefinition orgOnly(String code, String description, String moduleCode) {
        return new PermissionDefinition(code, description, moduleCode, Set.of(SCOPE_ORGANIZATION));
    }

    public static final List<PermissionDefinition> ENTRIES = List.of(
        // Quản lý nhân sự
        orgAndDept("employee.view", "Xem danh sách nhân sự", null),
        orgAndDept("employee.create", "Thêm nhân sự mới", null),
        orgAndDept("employee.edit", "Chỉnh sửa hồ sơ nhân sự", null),
        orgAndDept("employee.delete", "Xóa hoặc vô hiệu hóa nhân sự", null),
        orgAndDept("employee.reset_password", "Đặt lại mật khẩu nhân sự", null),
        orgAndDept("employee.assign_position", "Gán hoặc thay đổi chức vụ cho nhân sự", null),
        orgAndDept("employee.view_detail", "Xem thông tin chi tiết nhạy cảm của nhân sự", null),
        orgAndDept("employee.resign", "Tạo yêu cầu nghỉ việc", null),
        orgAndDept("employee.approve_resignation", "Duyệt hoặc từ chối yêu cầu nghỉ việc", null),
        orgAndDept("employee.transfer", "Tạo yêu cầu điều chuyển phòng ban", null),
        orgAndDept("employee.approve_transfer", "Duyệt điều chuyển phòng ban (bước nhân sự)", null),
        orgAndDept("teacher.change_status", "Thay đổi trạng thái giảng dạy của giáo viên", null),
        orgOnly("teacher.constraint.manage", "Cấu hình định mức số tiết mặc định và ghi đè theo từng giáo viên", null),
        orgAndDept("position.view", "Xem danh sách chức vụ", null),
        orgAndDept("position.manage", "Tạo, cập nhật và xóa chức vụ", null),
        orgAndDept("department.view", "Xem danh sách phòng ban", null),
        orgOnly("department.manage", "Tạo, cập nhật và xóa phòng ban", null),
        // Quản lý đào tạo học sinh / lớp — tài nguyên cấp tổ chức.
        // `class.view` cho phép phạm vi DEPARTMENT để trưởng phòng/HR phòng xem được
        // lớp trong phòng; PeopleService lọc dữ liệu theo department của người tạo/lớp.
        orgOnly("student.view", "Xem danh sách học sinh/sinh viên", "STUDENT_MANAGEMENT"),
        orgOnly("student.create", "Thêm hồ sơ học sinh/sinh viên", "STUDENT_MANAGEMENT"),
        orgOnly("student.edit", "Chỉnh sửa hồ sơ học sinh/sinh viên", "STUDENT_MANAGEMENT"),
        orgOnly("student.delete", "Xóa hồ sơ học sinh/sinh viên", "STUDENT_MANAGEMENT"),
        orgOnly("student.create_account", "Cấp tài khoản đăng nhập cho học sinh/sinh viên", "STUDENT_MANAGEMENT"),
        orgAndDept("class.view", "Xem danh sách lớp học", "STUDENT_MANAGEMENT"),
        orgOnly("class.create", "Tạo lớp học mới", "STUDENT_MANAGEMENT"),
        orgOnly("class.edit", "Chỉnh sửa thông tin lớp học", "STUDENT_MANAGEMENT"),
        orgOnly("class.delete", "Xóa lớp học", "STUDENT_MANAGEMENT"),
        orgOnly("class.assign_teacher", "Phân công giáo viên phụ trách lớp", "STUDENT_MANAGEMENT"),
        orgOnly("class.teacher.reassign", "Chuyển giao lớp học cho giáo viên khác", "STUDENT_MANAGEMENT"),
        orgOnly("class.cancel", "Hủy lớp học", "STUDENT_MANAGEMENT"),
        orgOnly("class.request_close", "Gửi yêu cầu đóng lớp học", "STUDENT_MANAGEMENT"),
        orgOnly("class.approve_close", "Duyệt hoặc từ chối đóng lớp học", "STUDENT_MANAGEMENT"),
        orgAndDept("class.reopen", "Mở lại lớp học đã đóng", "STUDENT_MANAGEMENT"),
        // Danh mục môn học — tài nguyên cấp tổ chức, dùng khi tạo/sửa lớp.
        orgOnly("subject.view", "Xem danh mục môn học", "STUDENT_MANAGEMENT"),
        orgOnly("subject.manage", "Tạo, cập nhật và bật/tắt môn học", "STUDENT_MANAGEMENT"),
        orgAndDept("curriculum.view", "Xem chương trình đào tạo", "STUDENT_MANAGEMENT"),
        orgOnly("curriculum.manage", "Tạo, cập nhật và quản lý chương trình đào tạo", "STUDENT_MANAGEMENT"),
        orgAndDept("semester.confirm_completion", "Xác nhận hoàn thành học kỳ và đề nghị chuyển học kỳ tiếp theo", "STUDENT_MANAGEMENT"),
        // Quyền SELF (chỉ dữ liệu của chính người dùng) — không gắn module/phòng ban.
        // Cho phép cả DEPARTMENT vì giáo viên/trưởng phòng giữ chức vụ DEPARTMENT
        // vẫn cần xem lớp/lịch của chính mình.
        orgAndDept("student.self_view", "Xem hồ sơ sinh viên của chính mình", null),
        orgAndDept("class.self_view", "Xem lớp học của chính mình", null),
        orgAndDept("schedule.self_view", "Xem lịch học của chính mình", null),
        orgAndDept("schedule.availability.self", "Giáo viên tự đăng ký và xem lịch bận cố định/đột xuất của chính mình", null),
        // Lịch học
        orgAndDept("schedule.view", "Xem lịch học phòng ban", "SCHEDULE_MANAGEMENT"),
        orgAndDept("schedule.create", "Tạo buổi học mới", "SCHEDULE_MANAGEMENT"),
        // `schedule.edit` giữ lại cho dữ liệu cũ; `schedule.update` là mã chuẩn Phần 7.
        orgAndDept("schedule.edit", "Chỉnh sửa lịch học (cũ)", "SCHEDULE_MANAGEMENT"),
        orgAndDept("schedule.update", "Cập nhật thông tin buổi học", "SCHEDULE_MANAGEMENT"),
        orgAndDept("schedule.cancel_session", "Hủy buổi học", "SCHEDULE_MANAGEMENT"),
        orgAndDept("schedule.delete", "Xóa buổi học", "SCHEDULE_MANAGEMENT"),
        // Cấu hình lịch là tài nguyên cấp tổ chức (tiết học, quy tắc lớp, lịch rảnh).
        orgOnly("schedule.config", "Cấu hình khung giờ và quy tắc xếp lịch toàn tổ chức", "SCHEDULE_MANAGEMENT"),
        orgOnly("schedule.availability.approve", "Duyệt, từ chối hoặc quản lý trực tiếp lịch bận của giáo viên", "SCHEDULE_MANAGEMENT"),
        orgAndDept("schedule.faculty_review", "Kiểm tra, duyệt hoặc yêu cầu chỉnh sửa bản nháp lịch học theo Khoa", "SCHEDULE_MANAGEMENT"),
        orgOnly("schedule.publish", "Công bố lịch học chính thức", "SCHEDULE_MANAGEMENT"),
        // Cơ sở vật chất
        orgAndDept("facility.view", "Xem cơ sở vật chất phòng ban", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.manage", "Quản lý toàn bộ cơ sở vật chất phòng ban", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.room.view", "Xem danh sách phòng học", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.room.create", "Thêm phòng học mới", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.room.update", "Cập nhật thông tin và trạng thái phòng học", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.room.delete", "Xóa phòng học", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.equipment.view", "Xem danh sách trang thiết bị", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.equipment.create", "Thêm trang thiết bị mới", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.equipment.update", "Cập nhật thông tin và tình trạng thiết bị", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.equipment.delete", "Xóa trang thiết bị", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.issue.report", "Báo cáo sự cố cơ sở vật chất và thiết bị", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.issue.resolve", "Xử lý và đóng sự cố cơ sở vật chất", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.computer.manage", "Quản lý máy tính và linh kiện có serial", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.computer.repair", "Tiếp nhận và thực hiện sửa chữa máy tính", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.stock.view", "Xem kho linh kiện, số lượng tồn và lịch sử xuất/nhập", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.stock.manage", "Nhập kho, xuất kho và duyệt phiếu xuất linh kiện", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.repair.assign", "Phân công công việc sửa chữa thủ công", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.repair.approve_cost", "Duyệt chi phí sửa chữa thiết bị", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.repair.settings", "Cấu hình quy tắc cảnh báo leo thang sửa chữa", "FACILITY_MANAGEMENT"),
        orgAndDept("facility.report.view", "Xem báo cáo và thống kê cơ sở vật chất", "FACILITY_MANAGEMENT"),
        // Nhật ký tổ chức & quản trị gói quyền
        orgOnly("org.audit.view", "Xem nhật ký hoạt động toàn tổ chức", null),
        orgOnly("permission_package.manage", "Tạo, sửa, nhân bản và ngừng sử dụng gói quyền", null)
    );

    public static final List<BundleDefinition> BUNDLES = List.of(
        new BundleDefinition("HR_MANAGEMENT", "Quản lý nhân sự",
            "Quản lý nhân sự phạm vi tổ chức hoặc phòng ban",
            Set.of("employee.view", "employee.create", "employee.edit", "employee.delete",
                "employee.reset_password", "employee.assign_position", "employee.view_detail",
                "employee.resign", "employee.approve_resignation", "employee.transfer",
                "employee.approve_transfer", "teacher.change_status",
                "position.view", "position.manage", "department.view"),
            Set.of(SCOPE_ORGANIZATION, SCOPE_DEPARTMENT)),
        new BundleDefinition("ACADEMIC_MANAGEMENT", "Quản lý đào tạo học sinh",
            "Quản lý học sinh và lớp học",
            Set.of("student.view", "student.create", "student.edit", "student.delete",
                "student.create_account", "class.view", "class.create", "class.edit",
                "class.delete", "class.assign_teacher", "class.teacher.reassign",
                "class.cancel", "class.request_close", "class.reopen",
                "subject.view", "subject.manage", "curriculum.view", "curriculum.manage"),
            Set.of(SCOPE_ORGANIZATION)),
        new BundleDefinition("SCHEDULE_MANAGEMENT", "Quản lý lịch học",
            "Quản lý lịch học của phòng ban",
            Set.of("schedule.view", "schedule.create", "schedule.edit", "schedule.update",
                "schedule.cancel_session", "schedule.delete"),
            Set.of(SCOPE_ORGANIZATION, SCOPE_DEPARTMENT)),
        new BundleDefinition("FACILITY_MANAGEMENT", "Quản lý cơ sở vật chất",
            "Quản lý phòng học và thiết bị",
            Set.of("facility.view", "facility.manage",
                "facility.room.view", "facility.room.create", "facility.room.update",
                "facility.room.delete", "facility.equipment.view", "facility.equipment.create",
                "facility.equipment.update", "facility.equipment.delete",
                "facility.issue.report", "facility.issue.resolve",
                "facility.computer.manage", "facility.computer.repair",
                "facility.stock.view", "facility.report.view"),
            Set.of(SCOPE_ORGANIZATION, SCOPE_DEPARTMENT))
    );
}
