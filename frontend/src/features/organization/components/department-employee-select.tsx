import { useMemo, useState } from 'react'

import { Alert } from '@/components/ui/feedback'
import { Field } from '@/components/ui/input'
import { SearchInput } from '@/components/ui/search-input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/skeleton'
import { useDepartmentMembers, useDepartments } from '@/features/organization/hooks'
import { ApiError } from '@/lib/api-error'

export interface DepartmentEmployeeSelectProps {
  value: string
  onChange: (userId: string) => void
  departmentId?: string
  onDepartmentChange?: (departmentId: string) => void
  excludeUserId?: string
  disabled?: boolean
  label?: string
  required?: boolean
}

/**
 * Quy trình chọn nhân sự 2 bước: Chọn phòng ban -> Tải & tìm kiếm nhân sự thuộc phòng ban đó.
 * Không tải toàn bộ nhân sự tổ chức khi chưa chọn phòng ban.
 */
export function DepartmentEmployeeSelect({
  value,
  onChange,
  departmentId: controlledDepartmentId,
  onDepartmentChange,
  excludeUserId,
  disabled = false,
  label = 'Nhân sự',
  required = false,
}: DepartmentEmployeeSelectProps) {
  const [internalDepartmentId, setInternalDepartmentId] = useState('')
  const [search, setSearch] = useState('')

  const departmentId = controlledDepartmentId ?? internalDepartmentId
  const departments = useDepartments()
  const members = useDepartmentMembers(departmentId || undefined)

  const handleDepartmentChange = (nextDeptId: string) => {
    if (controlledDepartmentId === undefined) {
      setInternalDepartmentId(nextDeptId)
    }
    onDepartmentChange?.(nextDeptId)
    setSearch('')
    if (value) {
      onChange('')
    }
  }

  const filteredMembers = useMemo(() => {
    const term = search.trim().toLowerCase()
    return (members.data ?? []).filter((m) => {
      if (m.status !== 'ACTIVE') return false
      if (excludeUserId && m.userId === excludeUserId) return false
      if (!term) return true
      return (
        (m.username ?? '').toLowerCase().includes(term) ||
        (m.userId ?? '').toLowerCase().includes(term)
      )
    })
  }, [members.data, excludeUserId, search])

  return (
    <div className="space-y-3">
      <Field label="Phòng ban" required={required}>
        <Select
          value={departmentId}
          onValueChange={handleDepartmentChange}
          disabled={disabled || departments.isLoading}
        >
          <SelectTrigger>
            <SelectValue placeholder="Chọn phòng ban trước…" />
          </SelectTrigger>
          <SelectContent>
            {(departments.data ?? []).map((dept) => (
              <SelectItem key={dept.id} value={dept.id}>
                {dept.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      {!departmentId ? (
        <p className="text-xs text-ink-500">
          Vui lòng chọn phòng ban để tải danh sách nhân sự tương ứng.
        </p>
      ) : (
        <Field label={label} required={required}>
          <div className="space-y-2">
            <SearchInput
              value={search}
              onValueChange={setSearch}
              placeholder="Tìm theo tên, mã nhân sự hoặc tài khoản…"
              aria-label="Tìm nhân sự trong phòng ban"
              disabled={disabled}
            />
            {members.isLoading ? (
              <Spinner label="Đang tải danh sách nhân sự phòng ban…" />
            ) : members.isError ? (
              <Alert tone="danger">{ApiError.from(members.error).message}</Alert>
            ) : filteredMembers.length === 0 ? (
              <p className="rounded-md border border-dashed border-line px-3 py-2 text-xs text-ink-500">
                {search.trim()
                  ? 'Không tìm thấy nhân sự phù hợp trong phòng ban.'
                  : 'Phòng ban này chưa có nhân sự đang hoạt động.'}
              </p>
            ) : (
              <select
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
                className="h-9.5 w-full rounded-md border border-line-strong bg-surface px-2 text-sm disabled:bg-ink-50"
                aria-label={label}
              >
                <option value="">Chọn nhân sự…</option>
                {filteredMembers.map((member) => (
                  <option key={member.userId} value={member.userId}>
                    {member.username}
                  </option>
                ))}
              </select>
            )}
          </div>
        </Field>
      )}
    </div>
  )
}
