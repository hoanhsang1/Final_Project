import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { curriculaApi, subjectsApi } from '@/features/academic/api'
import type * as AcademicApi from '@/features/academic/api'
import { CurriculumDetailPage } from '@/features/academic/pages/curriculum-detail-page'
import type { Curriculum, Subject } from '@/features/academic/types'
import { PERM } from '@/lib/permissions'
import { renderPage, signInAs } from '@/tests/render-page'

vi.mock('@/features/academic/api', async (importOriginal) => {
  const actual = await importOriginal<typeof AcademicApi>()
  return {
    ...actual,
    curriculaApi: {
      ...actual.curriculaApi,
      byId: vi.fn(),
      subjects: vi.fn(),
      addSubject: vi.fn(),
    },
    subjectsApi: {
      ...actual.subjectsApi,
      list: vi.fn(),
    },
  }
})

const curriculum: Curriculum = {
  id: 'cur-1',
  orgId: 'org-1',
  code: 'IELTS-65',
  name: 'Khóa IELTS 6.5',
  description: null,
  gradeLevel: null,
  majorCode: null,
  isActive: true,
  version: 1,
  subjectCount: 0,
  createdAt: '2026-12-30T00:00:00Z',
  updatedAt: null,
}

const subject: Subject = {
  id: 'sub-ielts',
  code: 'IELTS-S',
  name: 'IELTS Speaking',
  description: null,
  active: true,
  createdAt: null,
  updatedAt: null,
  roomRequirement: 'THEORY',
}

beforeEach(() => {
  vi.mocked(curriculaApi.byId).mockResolvedValue(curriculum)
  vi.mocked(curriculaApi.subjects).mockResolvedValue([])
  vi.mocked(curriculaApi.addSubject).mockResolvedValue({
    curriculumId: 'cur-1',
    subjectId: 'sub-ielts',
    subjectCode: 'IELTS-S',
    subjectName: 'IELTS Speaking',
    roomRequirement: 'THEORY',
    sequenceNo: 1,
    semesterNo: 1,
    stageNo: 1,
    requiredSessions: 20,
    sessionMinutes: 90,
    sessionsPerWeek: 2,
    theoryHours: null,
    practiceHours: null,
    isRequired: true,
    notes: null,
    prerequisiteSubjectIds: [],
  })
  vi.mocked(subjectsApi.list).mockResolvedValue([subject])
  signInAs({
    permissions: [PERM.curriculumView, PERM.curriculumManage],
    moduleStates: { STUDENT_MANAGEMENT: 'active' },
  })
})

describe('CurriculumDetailPage — nút gạt nhập nhanh theo số buổi', () => {
  it('ẩn các ô tín chỉ/giờ GDNN khi bật nút gạt và gửi đúng số buổi nhập tay', async () => {
    renderPage(
      <Routes>
        <Route path="/dao-tao/chuong-trinh-dao-tao/:id" element={<CurriculumDetailPage />} />
      </Routes>,
      { route: '/dao-tao/chuong-trinh-dao-tao/cur-1' },
    )

    await screen.findByRole('heading', { name: 'Khóa IELTS 6.5' })
    await userEvent.click(screen.getAllByRole('button', { name: 'Thêm môn học' })[0]!)

    const dialog = await screen.findByRole('dialog')
    // Mặc định hiện khối giờ GDNN
    expect(within(dialog).getByText(/Thời gian đào tạo chuẩn GDNN/)).toBeInTheDocument()

    // Bật nút gạt nhập nhanh theo số buổi
    const toggle = within(dialog).getByRole('switch', { name: 'Nhập nhanh theo số buổi' })
    await userEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(within(dialog).queryByText(/Thời gian đào tạo chuẩn GDNN/)).not.toBeInTheDocument()

    // Chọn môn và nhập số buổi trực tiếp
    await userEvent.click(within(dialog).getByRole('button', { name: /IELTS Speaking/ }))
    const sessionInput = within(dialog).getByLabelText(/Số buổi tại trường/)
    await userEvent.clear(sessionInput)
    await userEvent.type(sessionInput, '20')

    await userEvent.click(within(dialog).getByRole('button', { name: 'Thêm môn học' }))

    await waitFor(() =>
      expect(curriculaApi.addSubject).toHaveBeenCalledWith(
        'cur-1',
        expect.objectContaining({
          subjectId: 'sub-ielts',
          requiredSessions: 20,
          theoryHours: undefined,
          practiceHours: undefined,
          credits: undefined,
        }),
      ),
    )
  })
})
