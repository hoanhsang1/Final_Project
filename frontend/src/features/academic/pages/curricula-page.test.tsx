import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { curriculaApi, subjectCategoriesApi } from '@/features/academic/api'
import type * as AcademicApi from '@/features/academic/api'
import { CurriculaPage } from '@/features/academic/pages/curricula-page'
import type { CurriculumImportPreviewResponse, CurriculumSummary } from '@/features/academic/types'
import { PERM } from '@/lib/permissions'
import { renderPage, signInAs } from '@/tests/render-page'

vi.mock('@/features/academic/api', async (importOriginal) => {
  const actual = await importOriginal<typeof AcademicApi>()
  return {
    ...actual,
    curriculaApi: {
      ...actual.curriculaApi,
      list: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      setActive: vi.fn(),
      previewImport: vi.fn(),
      confirmImport: vi.fn(),
    },
    subjectCategoriesApi: {
      ...actual.subjectCategoriesApi,
      list: vi.fn(),
    },
  }
})

const sampleCurriculum: CurriculumSummary = {
  id: 'cur-5480205',
  facultyDepartmentId: 'fac-cntt',
  facultyDepartmentName: 'Công nghệ thông tin',
  code: 'CT-5480205',
  name: 'Tin học ứng dụng',
  majorCode: '5480205',
  gradeLevel: 'Trung cấp',
  durationText: '1,5 - 2,0 năm',
  totalCredits: 69,
  totalHours: 1455,
  semesterCount: 4,
  isActive: true,
  version: 1,
  subjectCount: 23,
}

const samplePreview: CurriculumImportPreviewResponse = {
  suggestedCode: 'CT-5480205',
  suggestedName: 'Tin học ứng dụng',
  majorCode: '5480205',
  gradeLevel: 'Trung cấp',
  admissionTarget: 'Tốt nghiệp THCS và tương đương',
  durationText: '1,5-2,0 năm',
  totalCredits: 69,
  totalHours: 1455,
  totalTheoryHours: 379,
  totalPracticeHours: 805,
  totalEnterpriseHours: 205,
  totalExamHours: 66,
  semesterCount: 4,
  defaultSessionMinutes: 90,
  warnings: [],
  subjects: [
    {
      sequenceNo: 1,
      subjectCode: 'MH 01',
      subjectName: 'Giáo dục chính trị',
      semesterNo: 1,
      stageNo: 1,
      knowledgeBlock: 'GENERAL',
      credits: 2,
      totalHours: 30,
      theoryHours: 15,
      practiceHours: 13,
      enterpriseHours: 0,
      examHours: 2,
      roomRequirement: 'THEORY',
      requiredSessions: 14,
      sessionsPerWeek: 1,
      sessionMinutes: 90,
      existingSubjectId: null,
      examOrganizer: 'TEACHER',
      notes: null,
    },
    {
      sequenceNo: 2,
      subjectCode: 'THUD 16',
      subjectName: 'Thực tập tốt nghiệp',
      semesterNo: 4,
      stageNo: 1,
      knowledgeBlock: 'INTERNSHIP',
      credits: 8,
      totalHours: 225,
      theoryHours: 15,
      practiceHours: 0,
      enterpriseHours: 205,
      examHours: 5,
      roomRequirement: 'THEORY',
      requiredSessions: 8,
      sessionsPerWeek: 1,
      sessionMinutes: 90,
      existingSubjectId: null,
      examOrganizer: 'FACULTY',
      notes: 'Thực tập tại doanh nghiệp: 205 giờ',
    },
  ],
}

beforeEach(() => {
  vi.mocked(curriculaApi.list).mockReset()
  vi.mocked(curriculaApi.list).mockResolvedValue({
    items: [sampleCurriculum],
    total: 1,
    page: 1,
    size: 50,
  })
  vi.mocked(curriculaApi.previewImport).mockReset()
  vi.mocked(curriculaApi.confirmImport).mockReset()
  vi.mocked(subjectCategoriesApi.list).mockReset()
  vi.mocked(subjectCategoriesApi.list).mockResolvedValue([
    {
      id: 'fac-cntt',
      name: 'Công nghệ thông tin',
      active: true,
      subjectCount: 15,
      createdAt: null,
      updatedAt: null,
    },
  ])
  signInAs({
    permissions: [PERM.curriculumView, PERM.curriculumManage],
    moduleStates: { STUDENT_MANAGEMENT: 'active' },
  })
})

describe('CurriculaPage — quản lý CTĐT chuẩn GDNN & Import .docx', () => {
  it('hiển thị đầy đủ Khoa, mã nghề, số học kỳ, tín chỉ và tổng giờ của CTĐT', async () => {
    renderPage(<CurriculaPage />)

    expect(await screen.findByText('Tin học ứng dụng')).toBeInTheDocument()
    expect(screen.getByText('CT-5480205')).toBeInTheDocument()
    expect(screen.getByText('Mã nghề 5480205')).toBeInTheDocument()
    expect(screen.getByText('Công nghệ thông tin')).toBeInTheDocument()
    expect(screen.getByText('69')).toBeInTheDocument()
    expect(screen.getByText('1455h')).toBeInTheDocument()
  })

  it('ẩn toàn bộ nút Thêm và Nhập từ file Word (.docx) khi chỉ có quyền curriculum.view', async () => {
    signInAs({
      roles: ['STAFF'],
      role: 'STAFF',
      permissions: [PERM.curriculumView],
      moduleStates: { STUDENT_MANAGEMENT: 'active' },
    })

    renderPage(<CurriculaPage />)
    await screen.findByText('Tin học ứng dụng')

    expect(screen.queryByRole('button', { name: /Thêm chương trình/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nhập từ file/ })).not.toBeInTheDocument()
  })

  it('xem trước file .docx và tự động đặt 0 buổi xếp phòng khi chuyển môn sang Ngoài trường / Doanh nghiệp', async () => {
    vi.mocked(curriculaApi.previewImport).mockResolvedValue(samplePreview)
    vi.mocked(curriculaApi.confirmImport).mockResolvedValue({
      ...sampleCurriculum,
      majorCode: '5480205',
      orgId: 'org-1',
      description: null,
      createdAt: '2026-12-29T00:00:00Z',
      updatedAt: null,
    })

    renderPage(<CurriculaPage />)
    await screen.findByText('Tin học ứng dụng')

    await userEvent.click(screen.getByRole('button', { name: /Nhập từ file/ }))
    const dialog = await screen.findByRole('dialog')

    const fileInput = within(dialog).getByLabelText('Chọn file Word CTĐT')
    const fakeFile = new File(['docx-bytes'], 'ctdt-5480205.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })
    await userEvent.upload(fileInput, fakeFile)
    await userEvent.click(within(dialog).getByRole('button', { name: /Đọc & Xem trước CTĐT/ }))

    expect(await within(dialog).findByDisplayValue('Thực tập tốt nghiệp')).toBeInTheDocument()
    expect(within(dialog).getByText(/Tổng 10 tín chỉ/)).toBeInTheDocument()

    // Đổi Thực tập tốt nghiệp sang Ngoài trường / Doanh nghiệp -> số buổi tự động về 0
    const roomSelect = within(dialog).getByLabelText('Loại phòng THUD 16')
    await userEvent.selectOptions(roomSelect, 'OFF_CAMPUS')
    const sessionInput = within(dialog).getByLabelText('Số buổi THUD 16') as HTMLInputElement
    expect(sessionInput.value).toBe('0')

    // Chọn Khoa quản lý và xác nhận lưu
    await userEvent.click(within(dialog).getByRole('combobox', { name: 'Khoa quản lý' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Công nghệ thông tin' }))
    await userEvent.click(within(dialog).getByRole('button', { name: /Xác nhận lưu Chương trình đào tạo/ }))

    await waitFor(() =>
      expect(curriculaApi.confirmImport).toHaveBeenCalledWith(
        expect.objectContaining({
          code: 'CT-5480205',
          facultyDepartmentId: 'fac-cntt',
          subjects: expect.arrayContaining([
            expect.objectContaining({
              subjectCode: 'THUD 16',
              roomRequirement: 'OFF_CAMPUS',
              requiredSessions: 0,
            }),
          ]),
        }),
      ),
    )
  })

  it('chặn lưu khi có dòng thiếu tên môn hoặc thiếu số buổi và mở khóa sau khi sửa/ghép cột', async () => {
    vi.mocked(curriculaApi.previewImport).mockResolvedValue({
      fileType: 'XLSX',
      suggestedCode: 'CT-CUSTOM',
      suggestedName: 'Khóa học mẫu khác',
      majorCode: null,
      gradeLevel: null,
      admissionTarget: null,
      durationText: null,
      totalCredits: 0,
      totalHours: 0,
      totalTheoryHours: 0,
      totalPracticeHours: 0,
      totalEnterpriseHours: 0,
      totalExamHours: 0,
      semesterCount: 1,
      defaultSessionMinutes: 90,
      warnings: ['Chưa tự nhận diện được cột Tên môn học'],
      detectedColumns: ['Cột A', 'Cột B'],
      suggestedMapping: { 0: 'ignore', 1: 'ignore' },
      rawRows: [{ cells: ['IELTS Listening', '20'], detectedKnowledgeBlock: 'SPECIALIZED' }],
      subjects: [
        {
          sequenceNo: 1,
          subjectCode: '',
          subjectName: '',
          semesterNo: 1,
          stageNo: 1,
          knowledgeBlock: 'SPECIALIZED',
          credits: null,
          totalHours: 0,
          theoryHours: 0,
          practiceHours: 0,
          enterpriseHours: 0,
          examHours: 0,
          roomRequirement: 'THEORY',
          requiredSessions: 0,
          sessionsPerWeek: 1,
          sessionMinutes: 90,
          existingSubjectId: null,
          examOrganizer: null,
          notes: null,
        },
      ],
    })

    renderPage(<CurriculaPage />)
    await screen.findByText('Tin học ứng dụng')

    await userEvent.click(screen.getByRole('button', { name: /Nhập từ file/ }))
    const dialog = await screen.findByRole('dialog')

    const fileInput = within(dialog).getByLabelText('Chọn file Word CTĐT')
    await userEvent.upload(
      fileInput,
      new File(['xlsx-bytes'], 'custom.xlsx', {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    )
    await userEvent.click(within(dialog).getByRole('button', { name: /Đọc & Xem trước CTĐT/ }))

    // Có dòng lỗi -> nút Lưu bị khóa và hiện cảnh báo
    expect(await within(dialog).findByText(/Có 1 dòng thiếu trường bắt buộc/)).toBeInTheDocument()
    const saveBtn = within(dialog).getByRole('button', { name: /Xác nhận lưu Chương trình đào tạo/ })
    expect(saveBtn).toBeDisabled()

    // Người dùng ghép lại cột A -> Tên môn học, cột B -> Số buổi tại trường
    await userEvent.selectOptions(within(dialog).getByLabelText('Ghép cột 1'), 'subjectName')
    await userEvent.selectOptions(within(dialog).getByLabelText('Ghép cột 2'), 'requiredSessions')

    // Dòng được tự tính lại hợp lệ -> nút Lưu được mở
    expect(within(dialog).queryByText(/Có 1 dòng thiếu trường bắt buộc/)).not.toBeInTheDocument()
    expect(saveBtn).toBeEnabled()
  })
})
