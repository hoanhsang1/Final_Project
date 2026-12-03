import { Stack, Text } from '@astryxdesign/core';
import { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader/PageHeader';
import AuditLogTable from '../../components/AuditLogTable/AuditLogTable';
import { MSG_HIS } from '../../features/admin/adminMessages';
import { backToListPath } from '../../features/admin/consoleMenu';
import { useOrganizationDetail } from '../OrganizationDetailPage/use-organization-detail';
import {
  ORG_AUDIT_PAGE_SIZE,
  useOrganizationAudit,
} from './use-organization-audit';

/**
 * Màn Lịch sử duyệt tổ chức `/quan-tri/to-chuc/:id/lich-su`.
 *
 * Nguồn dữ liệu: `GET /api/v1/audit-logs?organizationId=<id>` (`D-22`) — dùng
 * chung endpoint với màn Nhật ký hệ thống (`D-23` đã bỏ, đặc tả §8 #1).
 *
 * Trang lấy tên tổ chức từ query chi tiết (đã cache khi bấm từ màn chi tiết →
 * không phát sinh thêm request ở luồng bình thường).
 *
 * Trạng thái: **loading** · **empty** · **error** · **success**. No-permission
 * do `AdminGuard` chặn trước.
 */
export default function OrganizationAuditPage() {
  const { id: orgId = '' } = useParams<{ id: string }>();
  const location = useLocation();
  const [page, setPage] = useState(1);

  const backPath = backToListPath(location.search, '/quan-tri/to-chuc');
  const detailQuery = useOrganizationDetail(orgId);
  const auditQuery = useOrganizationAudit(orgId, page);

  const orgName = detailQuery.data?.organization?.name ?? '';

  const pageHeader = (
    <PageHeader
      breadcrumb={[{ title: 'Tổ chức', href: backPath }, { title: MSG_HIS.TITLE }]}
      title={MSG_HIS.TITLE}
      subtitle={
        orgName ? (
          <Text color="secondary">
            Tổ chức <Text weight="semibold">{orgName}</Text>
          </Text>
        ) : (
          <Text color="secondary">Tổ chức {orgId}</Text>
        )
      }
    />
  );

  return (
    <Stack direction="vertical" gap={4}>
      {pageHeader}
      <AuditLogTable
        query={auditQuery}
        page={page}
        pageSize={ORG_AUDIT_PAGE_SIZE}
        onPaginationChange={setPage}
        emptyText={MSG_HIS.EMPTY}
        errorText={MSG_HIS.LOAD_ERROR}
        paginationLabel={MSG_HIS.PAGINATION_LABEL}
      />
    </Stack>
  );
}
