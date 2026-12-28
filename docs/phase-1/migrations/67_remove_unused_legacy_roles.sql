-- Migration 67: Remove unused legacy roles (0 assigned accounts) from mems_identity_db.
-- Keeps only the 5 active MEMS roles: OWNER, MANAGER, STAFF, TEACHER, STUDENT.

DELETE rp
FROM mems_identity_db.role_permission rp
JOIN mems_identity_db.role r ON r.id = rp.role_id
WHERE r.code IN ('ACADEMIC_STAFF', 'FACILITY_STAFF', 'ORG_ADMIN', 'ORG_OWNER', 'SUPER_ADMIN')
  AND NOT EXISTS (
    SELECT 1 FROM mems_identity_db.account_role ar WHERE ar.role_id = r.id
  );

DELETE r
FROM mems_identity_db.role r
WHERE r.code IN ('ACADEMIC_STAFF', 'FACILITY_STAFF', 'ORG_ADMIN', 'ORG_OWNER', 'SUPER_ADMIN')
  AND NOT EXISTS (
    SELECT 1 FROM mems_identity_db.account_role ar WHERE ar.role_id = r.id
  );
