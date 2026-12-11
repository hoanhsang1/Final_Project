/**
 * DTO cơ sở vật chất — khớp `RoomRequest/Response`, `EquipmentRequest/Response`,
 * `IssueReportRequest/IssueResponse` của FacilityService.
 *
 * Không dùng `/internal/rooms` hay `/outbox/**`: mọi thao tác đi qua route
 * `/api/departments/{d}/facilities/**` của gateway. Học sinh dùng route riêng
 * `/api/my/facility-issues/**`.
 */

export const ROOM_TYPES = ['classroom', 'computer_room'] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export const ROOM_STATUSES = ['active', 'maintenance', 'closed'] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const EQUIPMENT_STATUSES = [
  'in_use',
  'broken',
  'maintenance',
  'in_storage',
  'retired',
] as const;
export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number];

export const ISSUE_STATUSES = ['open', 'in_progress', 'resolved', 'unresolved'] as const;
export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export interface Room {
  id: string;
  code: string;
  name: string;
  building?: string | null;
  floor?: string | null;
  capacity: number;
  /** BE trả `classroom|computer_room`; FE chỉ hiển thị, không tự lọc. */
  roomType: RoomType | string;
  status: RoomStatus | string;
}

export interface RoomPayload {
  code: string;
  name: string;
  building: string | null;
  floor: string | null;
  capacity: number;
  roomType: RoomType;
  status: RoomStatus;
}

export interface Equipment {
  id: string;
  assetCode: string;
  name: string;
  equipmentType?: string | null;
  roomId?: string | null;
  roomName?: string | null;
  status: EquipmentStatus | string;
  /** `YYYY-MM-DD` (LocalDate của BE). */
  purchaseDate?: string | null;
  /** Có giá trị nghĩa là thiết bị đã được vô hiệu hoá (xoá mềm). */
  deletedAt?: string | null;
}

export interface EquipmentPayload {
  assetCode: string;
  name: string;
  equipmentType: string | null;
  roomId: string | null;
  status: EquipmentStatus;
  purchaseDate: string | null;
}

/** Bộ lọc danh sách thiết bị; bỏ trống nghĩa là không lọc. */
export interface EquipmentQuery {
  departmentId: string;
  q?: string;
  status?: string;
  roomId?: string;
  includeDeleted?: boolean;
}

/** Một lần đổi trạng thái thiết bị, kèm tên người đổi do BE tra sẵn. */
export interface EquipmentHistoryEntry {
  id: string;
  changedBy?: string | null;
  changedByName?: string | null;
  oldStatus?: string | null;
  newStatus?: string | null;
  reason?: string | null;
  changedAt?: string | null;
}

export interface FacilityIssue {
  id: string;
  equipmentId: string;
  equipmentName?: string | null;
  reportedBy?: string | null;
  /** Tên người báo — BE tra từ PeopleService; null khi chưa tra được. */
  reportedByName?: string | null;
  assignedTo?: string | null;
  assignedByName?: string | null;
  assignedAt?: string | null;
  description: string;
  photoUrl?: string | null;
  status: IssueStatus | string;
  resolvedAt?: string | null;
  resolvedBy?: string | null;
  resolvedByName?: string | null;
  createdAt?: string | null;
}

/** Người có thể được phân công xử lý sự cố trong một phòng ban. */
export interface FacilityAssignee {
  userId: string;
  fullName?: string | null;
}

export interface IssueReportPayload {
  equipmentId: string;
  description: string;
  photoUrl: string | null;
}

export interface FacilityIssueQuery {
  departmentId: string;
  status?: string;
  /** `me` = chỉ việc được phân công cho chính mình. */
  assignee?: string;
}
