import { Banner, Selector, Stack } from '@astryxdesign/core';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchDepartments } from '../../features/owner/ownerApi';

type Props = {
  /** Phòng ban đang chọn (rỗng = chưa chọn). */
  departmentId: string;
  /** Gọi khi người dùng chọn — ghi vào `?departmentId=` để giữ được liên kết. */
  onSelect: (departmentId: string) => void;
};

/**
 * Chọn phòng ban **theo tên** cho người dùng không thuộc phòng ban nào trong phiên —
 * điển hình là chủ tổ chức quản lý nhiều phòng ban.
 *
 * Không hiện UUID, không bắt gõ mã. Nếu tổ chức chỉ có một phòng ban thì tự chọn
 * luôn, người dùng không phải làm gì.
 */
export default function DepartmentChooser({ departmentId, onSelect }: Props) {
  const query = useQuery({
    queryKey: ['departments', 'chooser'],
    queryFn: fetchDepartments,
    staleTime: 60_000,
  });

  const departments = query.data ?? [];
  const only = departments.length === 1 ? departments[0] : null;

  // Một phòng ban duy nhất → chọn sẵn, không bắt người dùng bấm thêm bước nào.
  useEffect(() => {
    if (!departmentId && only) onSelect(only.id);
  }, [departmentId, only, onSelect]);

  if (query.isPending) {
    return <Banner status="info" title="Đang tải danh sách phòng ban…" collapsible={false} role="status" />;
  }

  if (query.isError || departments.length === 0) {
    return (
      <Banner
        status="warning"
        title="Chưa có phòng ban nào để xem"
        description="Hãy tạo phòng ban trước, rồi quay lại màn này."
        collapsible={false}
        role="status"
      />
    );
  }

  return (
    <Stack direction="vertical" gap={2}>
      <Selector
        label="Phòng ban"
        placeholder="Chọn phòng ban cần xem"
        options={departments.map((item) => ({ value: item.id, label: item.name }))}
        value={departmentId || undefined}
        onChange={(value: string) => {
          if (value) onSelect(value);
        }}
      />
      <Banner
        status="info"
        title="Cơ sở vật chất được quản lý theo từng phòng ban"
        description="Chọn phòng ban ở trên để xem phòng học, thiết bị và sự cố của phòng ban đó."
        collapsible={false}
      />
    </Stack>
  );
}
