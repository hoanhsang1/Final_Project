#!/usr/bin/env bash
# ============================================================================
# Dựng lại TOÀN BỘ DB e2e của MEMS từ đầu bằng MỘT lệnh.
#
#   ./docs/phase-1/e2e/bootstrap-e2e.sh
#
# ⚠️  CẢNH BÁO — MẤT DỮ LIỆU: bước 0 XOÁ 8 schema `mems_*` (live) + `mems_e2e_*`
#     trên server đích (MYSQL_HOST:MYSQL_PORT) rồi dựng lại từ DDL trong repo.
#     Mọi dữ liệu đang có trong 8 schema đó mất, không khôi phục được.
#     ĐỪNG trỏ vào MySQL dùng chung / production. Hãy dựng một MySQL 8.0 riêng
#     cho e2e rồi đặt MYSQL_HOST/MYSQL_PORT (hoặc MYSQL_BIN) về đó trước khi chạy.
#
# Việc script làm (idempotent, chỉ đụng schema mems_* và mems_e2e_*):
#   0-3. Xoá 8 schema, nạp DDL 01..05 + db.sql + migration 53/55–59 (không 51/52).
#   4. Clone 4 schema e2e từ live (cấu trúc) rồi vá + nạp seed (setup-e2e-db.sh).
#   5-6. Bù bảng/cột mà DDL trong repo còn thiếu so với code BE (lấy từ
#        backend/*/src/test/resources/*-test-schema.sql).
#   7-9. Tài khoản nguồn live, copy role/permission, tạo position + seed + fixture.
#   10. In bảng đếm để đối chiếu baseline T1 (10 lớp / 95 HS / 5 buổi).
#
# Vì sao KHÔNG áp migration 51/52: BE nhánh này đọc schema curriculum CŨ trong `db.sql`
# (Revision-3 chưa adopt, `curriculum` bỏ `major_code` → PeopleService chết), và MySQL 8.0
# từ chối FK CASCADE trên base column của STORED generated column trong
# 52_people_class_subject.sql.
#
# Env: MYSQL_BIN (mặc định `mysql` trong PATH rồi D:/_tools/mysql-*/bin/mysql.exe),
#      MYSQL_HOST (127.0.0.1), MYSQL_PORT (3306), SEED_D2D5=1 để nạp thêm seed-d2-d5.sql.
# Cần: bash + perl (Git Bash), MySQL 8.0 đang chạy, `.env` gốc repo có DB_USERNAME/DB_PASSWORD.
# ============================================================================
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/../../.." && pwd)"
cd "$ROOT"

MYSQL_HOST="${MYSQL_HOST:-127.0.0.1}"
MYSQL_PORT="${MYSQL_PORT:-3306}"

# ---- tìm client mysql -------------------------------------------------------
MYSQL_BIN="${MYSQL_BIN:-}"
if [ -z "$MYSQL_BIN" ]; then
  if command -v mysql >/dev/null 2>&1; then
    MYSQL_BIN="$(command -v mysql)"
  else
    for c in /d/_tools/mysql-*/bin/mysql.exe /c/tools/mysql*/bin/mysql.exe; do
      [ -x "$c" ] && MYSQL_BIN="$c" && break
    done
  fi
fi
[ -n "$MYSQL_BIN" ] || {
  echo "Không tìm thấy client mysql. Đặt MYSQL_BIN=/đường/dẫn/mysql" >&2
  exit 1
}
# setup-e2e-db.sh gọi `mysql` trần → đưa thư mục chứa client vào PATH.
export PATH="$(cd "$(dirname "$MYSQL_BIN")" && pwd):$PATH"
echo "mysql: $MYSQL_BIN"

# ---- thông tin đăng nhập từ .env -------------------------------------------
[ -f .env ] || { echo "Thiếu .env ở gốc repo" >&2; exit 1; }
envget() { grep -m1 "^$1=" .env | cut -d= -f2- | tr -d '\r'; }
export MYSQL_PWD="$(envget DB_PASSWORD)"
DB_U="$(envget DB_USERNAME)"
[ -n "$DB_U" ] && [ -n "${MYSQL_PWD}" ] || { echo "Thiếu DB_USERNAME/DB_PASSWORD trong .env" >&2; exit 1; }

M=( "$MYSQL_BIN" -h"$MYSQL_HOST" -P"$MYSQL_PORT" -u"$DB_U" --default-character-set=utf8mb4 )
run_sql() { "${M[@]}" "$@"; }
unquote_sql() { perl -pe 's/\r//g; s/\\n/\n/g'; }   # SHOW CREATE TABLE → SQL thật

echo "== 0. xoá 8 schema (live + e2e) =="
run_sql -e "
DROP DATABASE IF EXISTS mems_identity_db; DROP DATABASE IF EXISTS mems_people_db;
DROP DATABASE IF EXISTS mems_schedule_db; DROP DATABASE IF EXISTS mems_facility_db;
DROP DATABASE IF EXISTS mems_e2e_identity_db; DROP DATABASE IF EXISTS mems_e2e_people_db;
DROP DATABASE IF EXISTS mems_e2e_schedule_db; DROP DATABASE IF EXISTS mems_e2e_facility_db;"
echo "   ok"

echo "== 1. DDL gốc 01..05 + dump db.sql =="
for f in 01_identity_db.sql 02_people_db.sql 03_schedule_db.sql 04_facility_db.sql 05_seed_admin.sql; do
  run_sql < "$f"; echo "   ok: $f"
done
run_sql mems_people_db < db.sql; echo "   ok: db.sql"

echo "== 2. migrations additive (53, 55–59) =="
for f in 53_people_subject_category.sql 55_schedule_config.sql 56_people_specialty_category.sql \
         57_people_class_subject_scheduling.sql 58_schedule_session_subject_id.sql 59_schedule_draft.sql \
         60_facility_issue_assignment.sql; do
  run_sql < "docs/phase-1/migrations/$f"; echo "   ok: $f"
done

echo "== 3. cột department_access mà migration chưa phủ =="
# 08/09/10 nằm ở gốc repo (không phải docs/phase-1/migrations) và 07 lỗi cú pháp;
# 4 cột dưới đây là phần seed/BE thực sự cần, chỉ áp cho schema live (e2e clone ở bước 4).
addcol() { # bảng, định nghĩa cột
  for db in mems_facility_db mems_schedule_db; do
    run_sql -e "ALTER TABLE $db.$1 ADD COLUMN $2;" >/dev/null 2>&1 || true
  done
}
addcol classroom "department_id char(36) NULL"
addcol session "department_id char(36) NULL"
addcol session "teacher_name varchar(150) NULL"
addcol session "room_code varchar(50) NULL"
addcol session "subject_name varchar(200) NULL"
echo "   ok"

echo "== 4. clone 4 schema e2e (cấu trúc) + patch + seed =="
# setup-e2e-db.sh có nạp seed-e2e.sql; ở lần dựng đầu seed có thể lỗi "Unknown column"
# vì DDL repo cũ hơn code BE — bước 5 bù cột rồi bước 9 nạp lại seed. Chỉ coi là hỏng
# khi không clone được bảng nào.
bash "$HERE/setup-e2e-db.sh" > /tmp/e2e-setup.log 2>&1 || true
e2e_tables=$(run_sql -N -B -e "SELECT COUNT(*) FROM information_schema.tables
  WHERE table_schema LIKE 'mems\\_e2e\\_%'" | tr -d '\r')
if [ "${e2e_tables:-0}" -lt 50 ]; then
  echo "   FAIL: chỉ clone được ${e2e_tables:-0} bảng e2e" >&2
  tail -5 /tmp/e2e-setup.log >&2
  exit 1
fi
echo "   ok: $e2e_tables bảng trong 4 schema e2e"

echo "== 5. tạo bảng còn thiếu trong repo DDL (lấy từ schema test BE) =="
# 0X_*_db.sql cũ hơn code BE (vd thiếu permission_bundle, module_legacy_map…).
for ref in ref_identity ref_people ref_schedule ref_facility; do
  run_sql -e "DROP DATABASE IF EXISTS $ref; CREATE DATABASE $ref CHARACTER SET utf8mb4"
done
declare -A REF=(
  [ref_identity]=backend/IdentityService/src/test/resources/identity-test-schema.sql
  [ref_people]=backend/PeopleService/src/test/resources/people-test-schema.sql
  [ref_schedule]=backend/ScheduleService/src/test/resources/schedule-test-schema.sql
  [ref_facility]=backend/FacilityService/src/test/resources/facility-test-schema.sql
)
for ref in "${!REF[@]}"; do
  # `position`/`department` là từ khoá dành riêng → phải đóng backtick khi nạp.
  sed -e 's/REFERENCES position(/REFERENCES `position`(/g' \
      -e 's/REFERENCES department(/REFERENCES `department`(/g' \
      "${REF[$ref]}" > "/tmp/$ref.sql"
  run_sql "$ref" < "/tmp/$ref.sql"
done
missing_tables=0
missing_skipped=0
for pass in 1 2; do
  for pair in "ref_identity mems_identity_db mems_e2e_identity_db" \
              "ref_people mems_people_db mems_e2e_people_db" \
              "ref_schedule mems_schedule_db mems_e2e_schedule_db" \
              "ref_facility mems_facility_db mems_e2e_facility_db"; do
    set -- $pair
    for db in "$2" "$3"; do
      missing=$(run_sql -N -B -e "
        SELECT t.table_name FROM information_schema.tables t
        WHERE t.table_schema='$1' AND NOT EXISTS (
          SELECT 1 FROM information_schema.tables l
          WHERE l.table_schema='$db' AND l.table_name=t.table_name);" | tr -d '\r')
      for tbl in $missing; do
        run_sql -N -B -e "SHOW CREATE TABLE \`$1\`.\`$tbl\`" | cut -f2- | unquote_sql > /tmp/e2e-ddl.sql
        # FOREIGN_KEY_CHECKS=0 để bảng con có thể tạo trước bảng cha (pass 2 sẽ vá nốt).
        if { echo "SET FOREIGN_KEY_CHECKS=0; USE \`$db\`;"; cat /tmp/e2e-ddl.sql; echo "; SET FOREIGN_KEY_CHECKS=1;"; } \
             | run_sql 2>/tmp/e2e-ddl.err; then
          missing_tables=$((missing_tables+1))
        else
          if [ "$pass" = "2" ]; then
            missing_skipped=$((missing_skipped+1))
            echo "   bỏ qua $db.$tbl: $(head -1 /tmp/e2e-ddl.err)"
          fi
        fi
      done
    done
  done
done
echo "   bảng tạo mới: $missing_tables"
if [ "$missing_skipped" -gt 0 ]; then
  # Vd class_subject_history/specialty_subject: test-schema của repo khai FK khác kiểu cột.
  echo "   bỏ qua $missing_skipped bảng do DDL test của repo không tương thích FK (e2e không dùng)"
fi

echo "== 6. bù cột còn thiếu (live + e2e) =="
gen_alter() { # ref_db live_db
  run_sql -N -B -e "
  SELECT CONCAT('ALTER TABLE $2.', c.table_name, ' ADD COLUMN ', c.column_name, ' ',
    c.column_type,
    IF(c.is_nullable='NO',' NOT NULL',' NULL'),
    IF(c.column_default IS NULL, IF(c.is_nullable='NO','',' DEFAULT NULL'), CONCAT(' DEFAULT ', QUOTE(c.column_default))), ';')
  FROM information_schema.columns c
  JOIN information_schema.tables t ON t.table_schema='$2' AND t.table_name=c.table_name
  WHERE c.table_schema='$1'
    AND NOT EXISTS (SELECT 1 FROM information_schema.columns l
                    WHERE l.table_schema='$2' AND l.table_name=c.table_name
                      AND l.column_name=c.column_name);"
}
: > /tmp/e2e-alter.sql
for pair in "ref_identity mems_identity_db" "ref_people mems_people_db" \
            "ref_schedule mems_schedule_db" "ref_facility mems_facility_db"; do
  set -- $pair; gen_alter "$1" "$2" >> /tmp/e2e-alter.sql
done
cols=$(grep -c "ALTER TABLE" /tmp/e2e-alter.sql || true)
# Chạy TỪNG câu và bỏ qua câu lỗi (vd cột đã có): trước đây nạp cả file nên một
# lỗi "Duplicate column" làm dừng phần còn lại, bỏ sót cột mà code BE cần.
apply_alters() { # file sql
  local file="$1" ok=0 skipped=0 stmt
  while IFS= read -r stmt; do
    [ -z "$stmt" ] && continue
    if run_sql -e "$stmt" >/dev/null 2>&1; then ok=$((ok+1)); else skipped=$((skipped+1)); fi
  done < "$file"
  echo "   them $ok cot, bo qua $skipped"
}
if [ "$cols" -gt 0 ]; then
  echo "   schema live:"; apply_alters /tmp/e2e-alter.sql
  sed -e 's/mems_identity_db/mems_e2e_identity_db/' -e 's/mems_people_db/mems_e2e_people_db/' \
      -e 's/mems_schedule_db/mems_e2e_schedule_db/' -e 's/mems_facility_db/mems_e2e_facility_db/' \
      /tmp/e2e-alter.sql > /tmp/e2e-alter-e2e.sql
  echo "   schema e2e:"; apply_alters /tmp/e2e-alter-e2e.sql
else
  echo "   khong thieu cot nao"
fi

echo "== 6b. bắt buộc bảng/cột mà code BE đọc (live + e2e) =="
# Bước 5-6 dựa vào schema test của repo; các mục dưới đây KHÔNG có trong schema
# test nên trước đây phải vá tay mới chạy được. Thêm/sửa kiểu cột idempotent.
ensure_col() { # db table column "định nghĩa cột"
  local db="$1" table="$2" column="$3" ddl="$4" has
  has=$(run_sql -N -B -e "SELECT COUNT(*) FROM information_schema.columns
    WHERE table_schema='$db' AND table_name='$table' AND column_name='$column'" | tr -d '\r')
  if [ "${has:-0}" = "0" ]; then
    run_sql -e "ALTER TABLE \`$db\`.\`$table\` ADD COLUMN $ddl;" \
      && echo "   + $db.$table.$column"
  fi
}
for db in mems_identity_db mems_e2e_identity_db; do
  # InternalOrganizationController/OrganizationModuleService đọc m.is_core.
  ensure_col "$db" module is_core "is_core TINYINT(1) NOT NULL DEFAULT 0"
  # IdentityDataInitializer ghi permission theo catalog + bundle.
  ensure_col "$db" permission module_code "module_code VARCHAR(60) NULL"
  ensure_col "$db" permission allowed_scopes "allowed_scopes VARCHAR(200) NULL"
  # Tạo tài khoản nhân sự ghi provisioned_by.
  ensure_col "$db" account provisioned_by "provisioned_by VARCHAR(36) NULL"
  # Module bị admin khoá: status phải nhận locked/disabled + cột lý do.
  run_sql -e "ALTER TABLE \`$db\`.organization_module
      MODIFY COLUMN status VARCHAR(20) NOT NULL DEFAULT 'requested';" >/dev/null 2>&1 || true
  ensure_col "$db" organization_module disabled_at "disabled_at DATETIME NULL"
  ensure_col "$db" organization_module locked_by_admin "locked_by_admin CHAR(36) NULL"
  ensure_col "$db" organization_module locked_reason "locked_reason VARCHAR(1000) NULL"
  ensure_col "$db" organization_module locked_at "locked_at DATETIME NULL"
  ensure_col "$db" organization_module status_before_lock "status_before_lock VARCHAR(20) NULL"
  run_sql -e "CREATE TABLE IF NOT EXISTS \`$db\`.permission_bundle (
      id VARCHAR(36) PRIMARY KEY, code VARCHAR(100) NOT NULL UNIQUE, name VARCHAR(200) NOT NULL,
      description VARCHAR(1000), allowed_scopes VARCHAR(200) NOT NULL DEFAULT 'ORGANIZATION,DEPARTMENT',
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP);"
  run_sql -e "CREATE TABLE IF NOT EXISTS \`$db\`.permission_bundle_item (
      bundle_id VARCHAR(36) NOT NULL, permission_code VARCHAR(100) NOT NULL,
      PRIMARY KEY (bundle_id, permission_code));"
  echo "   ok: $db"
done
for db in mems_facility_db mems_e2e_facility_db; do
  # 08_facility_department_access.sql chỉ vá schema live; e2e clone và equipment bị sót.
  ensure_col "$db" classroom department_id "department_id CHAR(36) NULL"
  ensure_col "$db" equipment department_id "department_id CHAR(36) NULL"
  echo "   ok: $db"
done

echo "== 7. tài khoản nguồn trên schema live (đăng nhập tay) =="
run_sql <<'SQL'
INSERT INTO mems_identity_db.organization(id,name,org_type,status,created_at,updated_at)
VALUES ('11111111-1111-4111-8111-111111111111','Demo Org','school','active',NOW(3),NOW(3))
ON DUPLICATE KEY UPDATE name=VALUES(name);
-- Hash bcrypt của `Sample@123456` (hash trong db.sql KHÔNG khớp mật khẩu này).
INSERT INTO mems_identity_db.account(id,org_id,username,email,password_hash,status,created_at,updated_at)
VALUES (UUID(),'11111111-1111-4111-8111-111111111111','sample_owner','sample_owner@e2e.local',
 '$2a$10$Ses5R5yp7tEifYd3bwbLV.vRv2O6hx3PGtHiJDX8A2WTsLpew7fBa','active',NOW(3),NOW(3))
ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash);
SQL
echo "   ok"

echo "== 8. copy phân quyền live → e2e =="
# Clone chỉ copy cấu trúc: thiếu bảng role/permission thì mọi endpoint trả
# 403 'Missing permission in scope: …'.
for t in role permission role_permission; do
  run_sql -e "INSERT IGNORE INTO mems_e2e_identity_db.$t SELECT * FROM mems_identity_db.$t;"
done
echo "   ok"

echo "== 9. position Giáo vụ + seed-e2e + fixture =="
# Phải có position trước khi seed: seed-e2e.sql tra position theo tên để tạo `assignment`
# (nguồn quyền thật) cho e2e_giao_vu, và bootstrap chạy seed lần 2 sau bước clone để bù
# đúng dòng assignment đó.
run_sql <<'SQL'
INSERT IGNORE INTO mems_e2e_people_db.position(id,org_id,name,description,created_at,profile_type,scope)
VALUES ('eeeeeeee-7777-4777-8777-000000000001','eeeeeeee-0000-4000-8000-000000000001',
 'Giao vu','Chuc vu giao vu org1 (seed e2e)',NOW(3),'GENERAL','ORGANIZATION'),
 ('eeeeeeee-7777-4777-8777-000000000002','eeeeeeee-0000-4000-8000-000000000002',
 'Giao vu org2','Chuc vu giao vu org2 (seed e2e)',NOW(3),'GENERAL','ORGANIZATION');
INSERT IGNORE INTO mems_e2e_people_db.position_bundle(position_id,bundle_code) VALUES
 ('eeeeeeee-7777-4777-8777-000000000001','ACADEMIC_MANAGEMENT'),
 ('eeeeeeee-7777-4777-8777-000000000001','SCHEDULE_MANAGEMENT'),
 ('eeeeeeee-7777-4777-8777-000000000002','ACADEMIC_MANAGEMENT'),
 ('eeeeeeee-7777-4777-8777-000000000002','SCHEDULE_MANAGEMENT');
SQL
run_sql < "$HERE/seed-e2e.sql"; echo "   ok: seed-e2e.sql"
run_sql < "$HERE/e2e-fixtures.sql"; echo "   ok: e2e-fixtures.sql"

if [ "${SEED_D2D5:-0}" = "1" ]; then
  echo "== 9b. seed D2–D5 =="
  run_sql < "$HERE/seed-d2-d5.sql"; echo "   ok"
else
  echo "== 9b. bỏ qua seed-d2-d5 (T1 khẳng định baseline: 10 lớp / 95 HS) =="
fi

echo "== 10. kiểm tra baseline =="
run_sql -t -e "
SELECT 'organization' bang, COUNT(*) n FROM mems_e2e_identity_db.organization
UNION ALL SELECT 'account', COUNT(*) FROM mems_e2e_identity_db.account
UNION ALL SELECT 'school_class', COUNT(*) FROM mems_e2e_people_db.school_class
UNION ALL SELECT 'student', COUNT(*) FROM mems_e2e_people_db.student
UNION ALL SELECT 'class_subject', COUNT(*) FROM mems_e2e_people_db.class_subject
UNION ALL SELECT 'session', COUNT(*) FROM mems_e2e_schedule_db.session
UNION ALL SELECT 'subject', COUNT(*) FROM mems_e2e_people_db.subject;"

cat <<'EOF'

Xong. Bước tiếp:
  ./docs/phase-1/e2e/run-services.sh          # 5 service native 9080–9084
  python docs/phase-1/e2e/run_scenarios.py    # T1–T14 (exit code = số check fail)
  ./docs/phase-1/e2e/stop-services.sh
EOF
