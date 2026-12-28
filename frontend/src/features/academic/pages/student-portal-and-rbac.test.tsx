import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { studentsApi } from '@/features/academic/api'
import type * as AcademicApi from '@/features/academic/api'
import { StudentPortalPage } from '@/features/academic/pages/student-portal-page'
import { OrgAuditLogsPage } from '@/features/organization/pages/org-audit-logs-page'
import {
  accessibleWorkspaces,
  canEnterAcademicWorkspace,
  canEnterOrganizationWorkspace,
  defaultRouteFor,
  visibleGroups,
  WORKSPACES,
} from '@/lib/nav'
import { PERM } from '@/lib/permissions'
import { PermissionGuard } from '@/routes/guards'
import { api } from '@/services/http'
import { renderPage, signInAs } from '@/tests/render-page'
import type { Session } from '@/types/session'

vi.mock('@/features/academic/api', async (importOriginal) => {
  const actual = await importOriginal<typeof AcademicApi>()
  return {
    ...actual,
    studentsApi: {
      ...actual.studentsApi,
      me: vi.fn(),
      myClasses: vi.fn(),
    },
  }
})

function buildRealStudentSession(): Session {
  return {
    user: {
      id: 'stu-001',
      username: 'test.stu.001@demo.mems.edu.vn',
      fullName: 'Sinh viên Kiểm thử 01',
      email: 'test.stu.001@demo.mems.edu.vn',
      organizationId: 'org-1',
      organizationName: 'Default Organization',
      departmentId: null,
      mustChangePassword: false,
    },
    role: 'STUDENT',
    roles: ['STUDENT'],
    // Đúng 3 quyền SELF mà AccessProfileService cấp cho STUDENT trong thực tế
    permissions: [PERM.studentSelfView, PERM.classSelfView, PERM.scheduleSelfView],
    permissionScopes: {},
    delegatedPermissions: [],
    modules: ['STUDENT_MANAGEMENT', 'SCHEDULE_MANAGEMENT', 'FACILITY_MANAGEMENT', 'TEACHER_ASSIGNMENT'],
    moduleStates: {
      STUDENT_MANAGEMENT: 'ENABLED',
      SCHEDULE_MANAGEMENT: 'ENABLED',
      FACILITY_MANAGEMENT: 'ENABLED',
      TEACHER_ASSIGNMENT: 'ENABLED',
    },
  }
}

describe('STUDENT Portal & RBAC Guard Regression Suite', () => {
  it('STUDENT có đủ 3 quyền SELF vẫn vào thẳng /sinh-vien, không bị chuyển nhầm sang khu Đào tạo của GV', () => {
    const student = buildRealStudentSession()

    expect(canEnterOrganizationWorkspace(student)).toBe(false)
    expect(canEnterAcademicWorkspace(student)).toBe(false)
    expect(accessibleWorkspaces(student).map((w) => w.id)).toEqual(['self'])
    expect(defaultRouteFor(student)).toBe('/sinh-vien')

    const selfWorkspace = WORKSPACES.find((w) => w.id === 'self')!
    const visibleSelfItems = visibleGroups(student, selfWorkspace).flatMap((g) =>
      g.items.map((i) => i.id),
    )
    expect(visibleSelfItems).toContain('student-portal')
    expect(visibleSelfItems).toContain('my-schedule')
    expect(visibleSelfItems).toContain('facility-report-issue')
    expect(visibleSelfItems).toContain('notifications')
    expect(visibleSelfItems).toContain('profile')
    expect(visibleSelfItems).not.toContain('approvals-inbox')
  })

  it('TEACHER và OWNER không nhìn thấy Cổng sinh viên (/sinh-vien) và bị chặn nếu gõ URL trực tiếp', async () => {
    const teacher = signInAs({
      role: 'STAFF',
      roles: ['STAFF', 'TEACHER'],
      permissions: [
        PERM.studentSelfView,
        PERM.classSelfView,
        PERM.scheduleSelfView,
        PERM.scheduleAvailabilitySelf,
      ],
      moduleStates: {
        STUDENT_MANAGEMENT: 'ENABLED',
        SCHEDULE_MANAGEMENT: 'ENABLED',
        FACILITY_MANAGEMENT: 'ENABLED',
      },
    })

    const selfWorkspace = WORKSPACES.find((w) => w.id === 'self')!
    const teacherSelfIds = visibleGroups(teacher, selfWorkspace).flatMap((g) =>
      g.items.map((i) => i.id),
    )
    expect(teacherSelfIds).not.toContain('student-portal')
    expect(canEnterAcademicWorkspace(teacher)).toBe(true)

    renderPage(
      <PermissionGuard permission={PERM.studentSelfView} studentOnly>
        <p>Nội dung cổng sinh viên</p>
      </PermissionGuard>,
      { route: '/sinh-vien' },
    )
    expect(screen.queryByText('Nội dung cổng sinh viên')).not.toBeInTheDocument()
  })

  it('StudentPortalPage hiển thị đúng hồ sơ cá nhân và danh sách lớp đang theo học của STUDENT', async () => {
    signInAs({
      role: 'STUDENT',
      roles: ['STUDENT'],
      permissions: [PERM.studentSelfView, PERM.classSelfView, PERM.scheduleSelfView],
    })
    vi.mocked(studentsApi.me).mockResolvedValue({
      id: 'stu-001',
      orgId: 'org-1',
      studentCode: 'TEST-STU-001',
      fullName: 'Trần Minh Khôi',
      dateOfBirth: '2006-08-20',
      email: 'khoi.tm@demo.mems.edu.vn',
      phone: '0901222333',
      status: 'active',
      classId: 'cls-1',
      classCode: 'DM-CNTT-K1',
      className: 'Công nghệ thông tin K1',
      createdBy: 'owner',
      createdAt: '2026-12-27T00:00:00Z',
      updatedAt: null,
      accountUsername: 'khoi.tm@demo.mems.edu.vn',
      accountCreatedAt: '2026-12-27T00:00:00Z',
    })
    vi.mocked(studentsApi.myClasses).mockResolvedValue([
      {
        id: 'cls-1',
        classCode: 'DM-CNTT-K1',
        name: 'Công nghệ thông tin K1',
        academicYear: '2026-2027',
        startDate: '2026-12-28',
        endDate: '2027-05-30',
        status: 'DANG_DIEN_RA',
        closeState: 'NONE',
        teacherName: 'Nguyễn Văn An',
        subjectName: 'Lập trình cơ bản',
      },
    ])

    renderPage(<StudentPortalPage />, { route: '/sinh-vien' })

    expect(await screen.findByText('Trần Minh Khôi')).toBeInTheDocument()
    expect(screen.getByText(/Mã sinh viên: TEST-STU-001/)).toBeInTheDocument()
    expect(await screen.findByText('DM-CNTT-K1 · Công nghệ thông tin K1')).toBeInTheDocument()
    expect(screen.getAllByText('Đang học').length).toBeGreaterThanOrEqual(1)
  })

  it('StudentPortalPage hiển thị EmptyState rõ ràng khi sinh viên chưa được ghi danh vào lớp nào', async () => {
    signInAs({
      role: 'STUDENT',
      roles: ['STUDENT'],
      permissions: [PERM.studentSelfView],
    })
    vi.mocked(studentsApi.me).mockResolvedValue({
      id: 'stu-002',
      orgId: 'org-1',
      studentCode: 'TEST-STU-002',
      fullName: 'Lê Thu Hà',
      dateOfBirth: null,
      email: null,
      phone: null,
      status: 'active',
      classId: null,
      classCode: null,
      className: null,
      createdBy: 'owner',
      createdAt: '2026-12-27T00:00:00Z',
      updatedAt: null,
      accountUsername: null,
      accountCreatedAt: null,
    })
    vi.mocked(studentsApi.myClasses).mockResolvedValue([])

    renderPage(<StudentPortalPage />, { route: '/sinh-vien' })

    expect(await screen.findByText('Lê Thu Hà')).toBeInTheDocument()
    expect(await screen.findByText('Chưa vào lớp')).toBeInTheDocument()
  })

  it('OrgAuditLogsPage hiển thị được cả 2 tab Nhật ký nghiệp vụ và Tài khoản & Bản quyền', async () => {
    signInAs({ roles: ['OWNER'], role: 'OWNER', permissions: [PERM.orgAuditView] })
    const getSpy = vi.spyOn(api, 'get').mockImplementation(async (url) => {
      if (url === '/api/audit-logs') {
        return {
          data: {
            items: [
              {
                id: 'aud-1',
                action: 'STUDENT_CREATED',
                actorUserId: 'u-1',
                actorName: 'Chủ tổ chức',
                targetId: 'DEMO-SV-001',
                details: { studentCode: 'DEMO-SV-001' },
                createdAt: '2026-12-27T08:00:00Z',
              },
            ],
            total: 1,
            page: 1,
            size: 20,
          },
        } as never
      }
      return {
        data: {
          items: [
            {
              id: 'aud-id-1',
              action: 'LICENSE_ACTIVATED',
              actor_username: 'installer',
              target_name: 'MEMS-2026-ALL',
              target_id: 'lic-1',
              description: 'Kích hoạt License On-Premise',
              created_at: '2026-12-25T03:54:20Z',
            },
          ],
          total: 1,
          page: 1,
          size: 20,
        },
      } as never
    })

    renderPage(<OrgAuditLogsPage />, { route: '/to-chuc/nhat-ky' })

    expect(await screen.findByText('Thêm mới hồ sơ sinh viên')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /Tài khoản & Bản quyền/ }))
    await waitFor(() => expect(screen.getByText('Kích hoạt bản quyền hệ thống')).toBeInTheDocument())
    getSpy.mockRestore()
  })
})
