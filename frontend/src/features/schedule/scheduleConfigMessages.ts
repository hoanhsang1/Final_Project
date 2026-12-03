/**
 * Câu chữ cho màn Cấu hình lịch (`/dao-tao/cau-hinh-lich`).
 */
export const MSG_SCHEDULE_CONFIG = {
  TITLE: 'Cấu hình tiết học',
  DESCRIPTION:
    'Lưới tiết dùng chung cho cả tổ chức. Xếp lịch tự động chỉ dùng các tiết đang bật và coi mỗi tiết là 45 phút.',
  BREADCRUMB_SCHEDULE: 'Lịch đào tạo',
  LOADING: 'Đang tải cấu hình tiết học…',
  LOAD_ERROR: 'Không tải được cấu hình tiết học.',
  RETRY: 'Thử lại',
  EMPTY: 'Chưa có tiết nào. Thêm tiết đầu tiên để bắt đầu xếp lịch.',
  NO_PERMISSION: 'Bạn không có quyền xem cấu hình lịch của tổ chức.',

  COL_PERIOD: 'Tiết',
  COL_NAME: 'Tên tiết',
  COL_START: 'Bắt đầu',
  COL_END: 'Kết thúc',
  COL_JOINS: 'Nối tiết sau',
  COL_ACTIVE: 'Đang dùng',
  COL_ACTIONS: 'Thao tác',

  ADD_SLOT: 'Thêm tiết',
  REMOVE_SLOT: 'Bỏ tiết',
  SAVE: 'Lưu cấu hình',
  SAVED: 'Đã lưu cấu hình tiết học.',
  CANCEL: 'Huỷ',

  NAME_PLACEHOLDER: 'Ví dụ: Tiết 1',
  JOINS_ON: 'Có',
  JOINS_OFF: 'Không',
  ACTIVE_ON: 'Bật',
  ACTIVE_OFF: 'Tắt',

  INVALID_TIME: 'Giờ phải theo dạng HH:mm (ví dụ 07:30).',
  END_BEFORE_START: 'Giờ kết thúc phải sau giờ bắt đầu.',
  INVALID_PERIOD: 'Số tiết phải lớn hơn 0.',
  DUPLICATE_PERIOD: 'Số tiết bị trùng.',
  EMPTY_SLOTS: 'Cần ít nhất một tiết.',
  SAVE_ERROR: 'Không lưu được cấu hình tiết học.',
} as const;

export const SCHEDULE_CONFIG_ERROR_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Dữ liệu tiết học chưa hợp lệ. Vui lòng kiểm tra lại giờ và số tiết.',
  MODULE_NOT_ENABLED: 'Module quản lý lịch chưa được bật cho tổ chức.',
  FORBIDDEN: 'Bạn không có quyền thay đổi cấu hình lịch.',
};
