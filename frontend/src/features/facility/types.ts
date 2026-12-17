export interface PageResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
}

export interface Room {
  id: string
  code: string
  name: string
  building: string | null
  floor: string | null
  capacity: number
  roomType: string | null
  status: string
  computerCount?: number
}

export interface RoomInput {
  code: string
  name: string
  building?: string
  floor?: string
  capacity: number
  roomType?: string
  status?: string
}

export interface Equipment {
  id: string
  assetCode: string
  serialNumber?: string | null
  name: string
  equipmentType: string | null
  roomId: string | null
  roomName: string | null
  status: string
  purchaseDate: string | null
}

export interface EquipmentInput {
  assetCode: string
  serialNumber?: string
  name: string
  equipmentType?: string
  roomId?: string
  status?: string
  purchaseDate?: string
}

export interface FacilityIssue {
  id: string
  equipmentId: string
  equipmentName: string | null
  reportedBy: string | null
  description: string
  photoUrl: string | null
  status: string
  resolvedAt: string | null
  createdAt: string
  assignedTo?: string | null
  assignedAt?: string | null
  startedAt?: string | null
  escalationLevel?: number
}

export interface IssueInput {
  equipmentId: string
  description: string
  photoUrl?: string
}

export interface Computer {
  id: string
  assetCode: string
  name: string
  serialNumber: string | null
  roomId: string | null
  status: string
  componentCount: number
}

export interface ComputerComponent {
  id: string
  equipmentId: string | null
  componentType: string
  brand: string | null
  model: string | null
  serialNumber: string
  status: string
  installedAt: string | null
}

export interface RepairReplacement {
  id: string
  oldComponentId: string
  oldSerial: string
  oldComponentType: string
  newComponentId: string
  newSerial: string
  newComponentType: string
  oldDisposition: string
  createdAt: string
}

export interface RepairStockUsage {
  movementId: string
  stockItemId: string
  itemCode: string
  itemName: string
  unit: string
  movementType: string
  quantity: number
  stockIssueRequestId: string | null
  createdAt: string
}

export interface ComputerRepairHistory {
  repairId: string
  incidentId: string
  incidentStatus: string
  incidentDescription: string
  repairedBy: string | null
  startedAt: string | null
  finishedAt: string | null
  result: string | null
  workDescription: string | null
  unrepairableReason: string | null
  replacements: RepairReplacement[]
  stockMovements: RepairStockUsage[]
}

export interface ComputerDetail {
  computer: Computer
  purchaseDate: string | null
  components: ComputerComponent[]
  repairHistory?: ComputerRepairHistory[]
}

export interface ComponentRegistrationInput {
  componentId?: string
  componentType?: string
  brand?: string
  model?: string
  serialNumber?: string
}

export interface ComponentUpdateInput {
  componentType?: string
  brand?: string
  model?: string
}

export interface ReportableRoom {
  id: string
  code: string
  name: string
  building: string | null
  floor: string | null
  roomType: string | null
  departmentId: string
  computerCount: number
}

export interface ReportableComputer {
  id: string
  assetCode: string
  serialNumber: string | null
  name: string
  roomId: string | null
  roomName: string | null
  status: string
}

export interface IncidentListItem {
  id: string
  equipmentId: string
  equipmentName: string
  assetCode: string
  serialNumber: string | null
  roomId: string | null
  roomName: string | null
  departmentId: string
  equipmentStatus: string
  reportedBy: string
  reportedByName: string | null
  description: string
  status: string
  assignedTo: string | null
  assignedToName: string | null
  assignedAt: string | null
  startedAt: string | null
  resolvedAt: string | null
  escalationLevel: number
  lastEscalatedAt: string | null
  createdAt: string
}

export interface IncidentEventLog {
  id: string
  eventType: string
  actorId: string | null
  actorName: string | null
  detail: string | null
  createdAt: string
}

export interface IssuedStockItemBalance {
  stockItemId: string
  itemCode: string
  itemName: string
  unit: string
  issuedQuantity: number
  consumedQuantity: number
  returnedQuantity: number
  remainingQuantity: number
}

export interface RepairCost {
  id: string
  repairId: string
  incidentId: string
  equipmentName: string
  costType: 'PURCHASED_PART' | 'EXTERNAL_REPAIR'
  description: string
  amount: number
  declaredBy: string
  declaredByName: string | null
  declaredAt: string
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED'
  decidedBy: string | null
  decidedByName: string | null
  decidedAt: string | null
  decisionNote: string | null
}

export interface RepairDetail {
  id: string | null
  incidentId: string
  equipmentId: string
  equipmentName: string
  assetCode: string
  serialNumber: string | null
  roomName: string | null
  equipmentStatus: string
  incidentStatus: string
  incidentDescription: string
  repairedBy: string | null
  repairedByName: string | null
  startedAt: string | null
  finishedAt: string | null
  result: string | null
  workDescription: string | null
  unrepairableReason: string | null
  escalationLevel: number
  installedComponents: ComputerComponent[]
  issuedComponents: ComputerComponent[]
  issuedStockItems: IssuedStockItemBalance[]
  replacements: RepairReplacement[]
  stockMovements: RepairStockUsage[]
  costs: RepairCost[]
}

export interface IncidentDetail {
  incident: IncidentListItem
  repair: RepairDetail | null
  timeline: IncidentEventLog[]
}

export interface RepairerCandidate {
  userId: string
  fullName: string
  departmentId: string
  isTeacher: boolean
}

export interface RepairTask {
  incidentId: string
  repairId: string | null
  equipmentId: string
  equipmentName: string
  assetCode: string
  serialNumber: string | null
  roomId: string | null
  roomName: string | null
  departmentId: string
  equipmentStatus: string
  incidentStatus: string
  description: string
  reportedBy: string
  reportedByName: string | null
  assignedAt: string | null
  startedAt: string | null
  resolvedAt: string | null
  escalationLevel: number
  result: string | null
}

export interface RepairCompleteInput {
  workDescription: string
  replacements?: { oldComponentId: string; newComponentId: string; oldDisposition: string }[]
  usedItems?: { stockItemId: string; quantity: number }[]
}

export interface StockItem {
  id: string
  itemCode: string
  name: string
  category: string | null
  brand: string | null
  model: string | null
  unit: string
  quantityOnHand: number
  minimumQuantity: number
  isActive: boolean
}

export interface StockItemInput {
  itemCode: string
  name: string
  category?: string
  brand?: string
  model?: string
  unit: string
  minimumQuantity: number
}

export interface StockMovement {
  id: string
  componentId: string | null
  stockItemId: string | null
  movementType: string
  quantity: number
  repairId: string | null
  stockIssueRequestId: string | null
  note: string | null
  createdBy: string | null
  createdAt: string
}

export interface StockSummary {
  componentsByStatus: Record<string, number>
  itemsBelowMinimum: StockItem[]
}

export interface StockIssueRequestItem {
  id: string
  componentId: string | null
  componentType: string | null
  componentSerial: string | null
  componentBrand: string | null
  componentModel: string | null
  stockItemId: string | null
  itemCode: string | null
  itemName: string | null
  unit: string | null
  quantity: number
}

export interface StockIssueRequest {
  id: string
  repairId: string
  incidentId: string
  equipmentName: string
  assetCode: string
  requestedBy: string
  requestedByName: string | null
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'CANCELLED'
  note: string | null
  decidedBy: string | null
  decidedByName: string | null
  decidedAt: string | null
  decisionNote: string | null
  createdAt: string
  items: StockIssueRequestItem[]
}

export interface CreateStockIssueInput {
  incidentId: string
  note?: string
  items: { componentId?: string; stockItemId?: string; quantity?: number }[]
}

export interface DirectStockIssueInput {
  componentId?: string
  stockItemId?: string
  quantity?: number
  recipient: string
  purpose: string
  repairId?: string
}

export interface StockReturnInput {
  componentId?: string
  stockItemId?: string
  quantity?: number
  repairId: string
  note?: string
}

export interface EscalationRule {
  level: number
  afterMinutes: number
  enabled: boolean
}

export interface FacilityReportOverview {
  totalComputers: number
  inUseComputers: number
  brokenComputers: number
  outOfServiceComputers: number
  maintenanceComputers: number
  incidentsByStatus: Record<string, number>
  incidentsByRoom: { roomId: string | null; roomName: string; count: number }[]
  incidentsByMonth: { month: string; count: number }[]
  avgReportToAssignMinutes: number | null
  avgAssignToStartMinutes: number | null
  avgStartToResolveMinutes: number | null
  escalatedIncidents: number
  autoAssignFailedIncidents: number
  stockRequestsByStatus: Record<string, number>
  totalApprovedCost: number
}

export interface ComputerIncidentReportRow {
  equipmentId: string
  assetCode: string
  serialNumber: string | null
  name: string
  roomId: string | null
  roomName: string | null
  departmentId: string
  status: string
  incidentCount: number
  unrepairableReason: string | null
  updatedAt: string | null
}

export interface ComponentStockReport {
  mostReplaced: { componentType: string; brand: string; model: string; replacementCount: number }[]
  serialStockByStatus: Record<string, number>
  nonSerialStock: {
    stockItemId: string
    itemCode: string
    name: string
    unit: string
    quantityOnHand: number
    minimumQuantity: number
    lowStock: boolean
    issuedQuantity: number
    consumedQuantity: number
  }[]
}

export interface ApprovedCostReport {
  totalApprovedCost: number
  byMonth: { month: string; totalAmount: number; count: number }[]
  byDepartment: { departmentId: string; totalAmount: number; count: number }[]
  items: PageResponse<RepairCost>
}

export interface RepairerPerformanceRow {
  userId: string
  fullName: string
  assignedCount: number
  inProgressCount: number
  completedCount: number
  unrepairableCount: number
  avgResolveMinutes: number | null
}

export const ROOM_STATUS_LABELS: Record<string, string> = {
  active: 'Đang sử dụng',
  maintenance: 'Đang bảo trì',
  closed: 'Đã đóng',
}

export const ROOM_TYPE_LABELS: Record<string, string> = {
  classroom: 'Phòng học',
  computer_room: 'Phòng máy',
}

export const EQUIPMENT_STATUS_LABELS: Record<string, string> = {
  in_use: 'Đang sử dụng',
  broken: 'Đang hỏng',
  maintenance: 'Bảo trì',
  in_storage: 'Trong kho',
  retired: 'Đã thanh lý',
  out_of_service: 'Tạm không hoạt động',
}

export const ISSUE_STATUS_LABELS: Record<string, string> = {
  open: 'Mới báo / Chờ xử lý',
  assigned: 'Đã giao người sửa',
  in_progress: 'Đang sửa',
  resolved: 'Đã sửa xong',
  unresolved: 'Không sửa được',
}

export const COMPONENT_TYPES = [
  'CPU',
  'RAM',
  'STORAGE',
  'GPU',
  'MAINBOARD',
  'PSU',
  'MONITOR',
  'KEYBOARD',
  'MOUSE',
  'OTHER',
] as const

export const COMPONENT_STATUS_LABELS: Record<string, string> = {
  IN_USE: 'Đang lắp trên máy',
  IN_STOCK: 'Trong kho (sẵn sàng)',
  ISSUED: 'Đã xuất chờ lắp',
  FAULTY_STOCK: 'Kho hỏng',
  WARRANTY: 'Đang bảo hành',
  SCRAPPED: 'Đã thanh lý',
}

export const DISPOSITION_LABELS: Record<string, string> = {
  FAULTY_STOCK: 'Nhập kho hỏng',
  WARRANTY: 'Gửi bảo hành',
  SCRAPPED: 'Bỏ / thanh lý',
}

export const STOCK_REQUEST_STATUS_LABELS: Record<string, string> = {
  PENDING_APPROVAL: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  CANCELLED: 'Đã huỷ',
}

export const MOVEMENT_TYPE_LABELS: Record<string, string> = {
  IMPORT: 'Nhập kho',
  ISSUE_TO_REPAIR: 'Xuất cho sửa chữa',
  RETURN_TO_STOCK: 'Hoàn trả kho',
  CONSUME: 'Đã sử dụng',
  RETURN_FAULTY: 'Nhập kho hỏng',
  SEND_WARRANTY: 'Gửi bảo hành',
  SCRAP: 'Thanh lý',
  ADJUSTMENT: 'Xuất trực tiếp / Điều chỉnh',
}

export const COST_TYPE_LABELS: Record<string, string> = {
  PURCHASED_PART: 'Mua linh kiện',
  EXTERNAL_REPAIR: 'Sửa chữa bên ngoài',
}

export const COST_STATUS_LABELS: Record<string, string> = {
  PENDING_APPROVAL: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
}

export const EVENT_TYPE_LABELS: Record<string, string> = {
  REPORTED: 'Báo sự cố',
  ASSIGNED: 'Hệ thống tự giao việc',
  MANUALLY_ASSIGNED: 'Trưởng phòng giao việc',
  AUTO_ASSIGN_FAILED: 'Chưa tự động giao được',
  ESCALATED: 'Cảnh báo leo thang',
  STARTED: 'Bắt đầu sửa chữa',
  STOCK_REQUESTED: 'Gửi yêu cầu xuất kho',
  STOCK_ISSUED: 'Đã duyệt xuất kho',
  STOCK_REQUEST_REJECTED: 'Từ chối xuất kho',
  COST_DECLARED: 'Khai chi phí sửa chữa',
  COST_APPROVED: 'Đã duyệt chi phí',
  COST_REJECTED: 'Từ chối chi phí',
  COMPLETED: 'Hoàn tất sửa chữa',
  UNREPAIRABLE: 'Đánh dấu không sửa được',
}
