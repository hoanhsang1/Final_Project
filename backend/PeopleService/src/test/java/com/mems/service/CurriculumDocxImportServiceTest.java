package com.mems.service;

import com.mems.dto.CurriculumImportDtos.CurriculumImportConfirmRequest;
import com.mems.dto.CurriculumImportDtos.CurriculumImportPreviewResponse;
import com.mems.dto.CurriculumImportDtos.ImportedSubjectConfirmItem;
import com.mems.dto.CurriculumImportDtos.ImportedSubjectItem;
import com.mems.dto.CurriculumResponse;
import com.mems.dto.SubjectResponse;
import com.mems.repository.CurriculumRepository;
import com.mems.repository.SubjectRepository;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CurriculumDocxImportServiceTest {

    private static final String ORG = "org-1";
    private static final String USER = "user-1";

    @Mock
    private CurriculumRepository curriculumRepo;
    @Mock
    private SubjectRepository subjectRepo;
    @Mock
    private Actor actor;
    @Mock
    private OrganizationModuleGuard moduleGuard;
    @Mock
    private PeopleAuditService audit;

    private CurriculumDocxImportService importService;

    @BeforeEach
    void setUp() {
        SubjectService subjectService = new SubjectService(subjectRepo, null, actor, moduleGuard, audit);
        importService = new CurriculumDocxImportService(
            curriculumRepo, subjectRepo, subjectService, actor, moduleGuard, audit);
        lenient().when(actor.orgId()).thenReturn(ORG);
        lenient().when(actor.userId()).thenReturn(USER);
        lenient().when(subjectRepo.findByCode(anyString(), anyString())).thenReturn(Optional.empty());
    }

    @Test
    @DisplayName("TC-IMPORT-001: Bóc tách chuẩn xác 100% file CTĐT gốc Đà Nẵng (23 môn, 69 TC, 1455 giờ, 4 học kỳ)")
    void parsesRealDaNangCurriculumDocxIfPresent() throws Exception {
        Path realFile = Path.of("..", "..", "data_test", "ỦY BAN NHÂN DÂN THÀNH PHỐ ĐÀ NẴNG.docx").normalize();
        if (!Files.exists(realFile)) {
            realFile = Path.of("..", "..", "ỦY BAN NHÂN DÂN THÀNH PHỐ ĐÀ NẴNG.docx").normalize();
        }
        if (!Files.exists(realFile)) {
            realFile = Path.of("data_test", "ỦY BAN NHÂN DÂN THÀNH PHỐ ĐÀ NẴNG.docx");
        }
        if (!Files.exists(realFile)) {
            return; // fallback covered by synthetic tests below in CI environments without data_test
        }

        try (InputStream in = Files.newInputStream(realFile)) {
            CurriculumImportPreviewResponse preview = importService.parseDocx(
                ORG, realFile.getFileName().toString(), in, 90);

            assertThat(preview.majorCode()).isEqualTo("5480205");
            assertThat(preview.gradeLevel()).isEqualTo("Trung cấp");
            assertThat(preview.totalCredits()).isEqualTo(69.0);
            assertThat(preview.totalHours()).isEqualTo(1455.0);
            assertThat(preview.totalTheoryHours()).isEqualTo(379.0);
            assertThat(preview.totalPracticeHours()).isEqualTo(804.0);
            assertThat(preview.totalEnterpriseHours()).isEqualTo(205.0);
            assertThat(preview.totalExamHours()).isEqualTo(67.0);
            assertThat(preview.semesterCount()).isEqualTo(4);
            assertThat(preview.warnings()).isEmpty();
            assertThat(preview.subjects()).hasSize(23);

            // Kiểm tra môn chung HK1: Tiếng Anh (THEORY, 86h tại trường -> 43 buổi), GDTC (OFF_CAMPUS -> 0 buổi), Tin học (COMPUTER)
            ImportedSubjectItem gdtc = findByCode(preview, "MH 03");
            assertThat(gdtc.semesterNo()).isEqualTo(1);
            assertThat(gdtc.knowledgeBlock()).isEqualTo("GENERAL");
            assertThat(gdtc.roomRequirement()).isEqualTo("OFF_CAMPUS");
            assertThat(gdtc.requiredSessions()).isZero();
            assertThat(gdtc.examOrganizer()).isEqualTo("TEACHER");

            ImportedSubjectItem tinHoc = findByCode(preview, "MH 05");
            assertThat(tinHoc.roomRequirement()).isEqualTo("COMPUTER");
            assertThat(tinHoc.requiredSessions()).isEqualTo(22); // (15 + 29) / 2

            ImportedSubjectItem tiengAnh = findByCode(preview, "MH 06");
            assertThat(tiengAnh.roomRequirement()).isEqualTo("THEORY");
            assertThat(tiengAnh.requiredSessions()).isEqualTo(43); // (30 + 56) / 2
            assertThat(tiengAnh.examOrganizer()).isEqualTo("FACULTY"); // 4 TC > 2

            // Kiểm tra mô đun Thực tập tốt nghiệp HK4 (NFC normalized, 15h LT + 205h DN -> chỉ xếp 8 buổi LT, không xếp 205h DN)
            ImportedSubjectItem internship = findByCode(preview, "THUD 16");
            assertThat(internship.subjectName()).isEqualTo("Thực tập tốt nghiệp");
            assertThat(internship.semesterNo()).isEqualTo(4);
            assertThat(internship.knowledgeBlock()).isEqualTo("INTERNSHIP");
            assertThat(internship.enterpriseHours()).isEqualTo(205.0);
            assertThat(internship.requiredSessions()).isEqualTo(8); // ceil(15 / 2.0) = 8 buổi
        }
    }

    @Test
    @DisplayName("TC-IMPORT-002: Confirm import tự tạo môn chung (categoryId=null) và môn chuyên ngành (gắn Khoa)")
    void confirmImportCreatesGeneralAndFacultySubjectsProperly() throws Exception {
        byte[] syntheticDocx = buildSyntheticDocx();
        CurriculumImportPreviewResponse preview = importService.parseDocx(
            ORG, "ctdt.docx", new ByteArrayInputStream(syntheticDocx), 90);

        assertThat(preview.subjects()).hasSize(2);
        assertThat(preview.totalCredits()).isEqualTo(10.0);

        when(subjectRepo.activeCategoryName(ORG, "fac-cntt")).thenReturn("Công nghệ thông tin");
        when(subjectRepo.list(eq(ORG), anyString(), eq(true))).thenReturn(List.of());
        when(subjectRepo.create(eq(ORG), eq("MH 01"), eq("Pháp luật"), isNull(),
            isNull(), eq("THEORY"), eq(USER)))
            .thenReturn(new SubjectResponse("sub-1", "MH 01", "Pháp luật", null, true,
                Instant.now(), null, null, null, "THEORY"));
        when(subjectRepo.create(eq(ORG), eq("THUD 16"), eq("Thực tập tốt nghiệp"), isNull(),
            eq("fac-cntt"), eq("OFF_CAMPUS"), eq(USER)))
            .thenReturn(new SubjectResponse("sub-2", "THUD 16", "Thực tập tốt nghiệp", null, true,
                Instant.now(), null, "fac-cntt", "Công nghệ thông tin", "OFF_CAMPUS"));

        CurriculumResponse created = new CurriculumResponse(
            "cur-1", ORG, "fac-cntt", "Công nghệ thông tin", "CT-5480205", "Tin học ứng dụng",
            null, "Trung cấp", "5480205", "Tốt nghiệp THCS", "2 năm", 10.0, 240.0, 4,
            true, 0, 2, Instant.now(), null);
        when(curriculumRepo.create(eq(ORG), eq("CT-5480205"), eq("Tin học ứng dụng"),
            any(), eq("Trung cấp"), eq("5480205"), eq("fac-cntt"),
            any(), any(), eq(10.0), eq(240.0), eq(USER))).thenReturn(created);
        when(curriculumRepo.require("cur-1", ORG)).thenReturn(created);

        CurriculumImportConfirmRequest confirmReq = new CurriculumImportConfirmRequest(
            "CT-5480205", "Tin học ứng dụng", null, "Trung cấp", "5480205",
            "fac-cntt", "Tốt nghiệp THCS", "2 năm", 90,
            List.of(
                new ImportedSubjectConfirmItem(1, "MH 01", "Pháp luật", 1, 1, "GENERAL",
                    2.0, 15.0, 9.0, 5.0, 0.0, 1.0, "THEORY", 7, 1, 90, null),
                new ImportedSubjectConfirmItem(2, "THUD 16", "Thực tập tốt nghiệp", 4, 1, "INTERNSHIP",
                    8.0, 225.0, 0.0, 0.0, 220.0, 5.0, "OFF_CAMPUS", 0, 1, 90, null)
            )
        );

        CurriculumResponse saved = importService.confirmImport(confirmReq);
        assertThat(saved.code()).isEqualTo("CT-5480205");
        verify(subjectRepo).create(ORG, "MH 01", "Pháp luật", null, null, "THEORY", USER);
        verify(subjectRepo).create(ORG, "THUD 16", "Thực tập tốt nghiệp", null, "fac-cntt", "OFF_CAMPUS", USER);
        verify(curriculumRepo).addSubject(eq("cur-1"), eq("sub-2"), eq(2), eq(4), eq(1),
            eq(8.0), eq("INTERNSHIP"), eq(0), eq(90), anyInt(),
            eq(225.0), eq(0.0), eq(0.0), eq(220.0), eq(5.0), anyBoolean(), any(), any());
    }

    @Test
    @DisplayName("TC-IMPORT-003: Hỗ trợ file .docx khác mẫu (đổi thứ tự cột, thiếu Mã môn & Học kỳ, chỉ có Tổng giờ)")
    void parsesCustomFormattedDocxWithMissingOptionalColumns() throws Exception {
        String xml = """
            <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
            <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
              <w:body>
                <w:tbl>
                  <w:tr>
                    <w:tc><w:p><w:r><w:t>STT</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Tổng giờ</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Tên môn học</w:t></w:r></w:p></w:tc>
                  </w:tr>
                  <w:tr>
                    <w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>30</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Kỹ năng giao tiếp</w:t></w:r></w:p></w:tc>
                  </w:tr>
                </w:tbl>
              </w:body>
            </w:document>
            """;
        byte[] bytes = zipSingle("word/document.xml", xml);
        CurriculumImportPreviewResponse preview = importService.parseFile(
            ORG, "khac-mau.docx", new ByteArrayInputStream(bytes), 90);

        assertThat(preview.fileType()).isEqualTo("DOCX");
        assertThat(preview.suggestedMapping()).containsEntry(1, "totalHours");
        assertThat(preview.suggestedMapping()).containsEntry(2, "subjectName");
        assertThat(preview.subjects()).singleElement().satisfies(item -> {
            assertThat(item.subjectName()).isEqualTo("Kỹ năng giao tiếp");
            assertThat(item.subjectCode()).isEmpty();
            assertThat(item.semesterNo()).isEqualTo(1);
            assertThat(item.totalHours()).isEqualTo(30.0);
            assertThat(item.requiredSessions()).isEqualTo(15); // 30h / 2h per 90m session
        });
    }

    @Test
    @DisplayName("TC-IMPORT-004: Hỗ trợ đọc trực tiếp file Excel (.xlsx) mẫu trung tâm / trường khác")
    void parsesExcelXlsxCurriculum() throws Exception {
        byte[] xlsx = buildSyntheticXlsx();
        CurriculumImportPreviewResponse preview = importService.parseFile(
            ORG, "ielts-course.xlsx", new ByteArrayInputStream(xlsx), 90);

        assertThat(preview.fileType()).isEqualTo("XLSX");
        assertThat(preview.subjects()).hasSize(2);
        assertThat(preview.subjects().get(0).subjectName()).isEqualTo("IELTS Listening");
        assertThat(preview.subjects().get(0).requiredSessions()).isEqualTo(20);
        assertThat(preview.subjects().get(1).subjectName()).isEqualTo("IELTS Speaking");
        assertThat(preview.subjects().get(1).requiredSessions()).isEqualTo(16);
    }

    @Test
    @DisplayName("TC-IMPORT-005: Kiểm tra đọc toàn bộ file mẫu mới trong data_test (.docx khác mẫu & .xlsx)")
    void parsesAllSampleFilesInDataTestFolder() throws Exception {
        Path dataDir = Path.of("..", "..", "data_test").normalize();
        if (!Files.exists(dataDir)) return;

        Path otherDocx = dataDir.resolve("01_Truong_Cao_Dang_Khac_Mau.docx");
        if (Files.exists(otherDocx)) {
            try (InputStream in = Files.newInputStream(otherDocx)) {
                var res = importService.parseFile(ORG, otherDocx.getFileName().toString(), in, 90);
                assertThat(res.majorCode()).isEqualTo("5340302");
                assertThat(res.semesterCount()).isEqualTo(2);
                assertThat(res.subjects()).hasSize(6);
            }
        }

        Path ieltsXlsx = dataDir.resolve("02_Trung_Tam_Ngoai_Ngu_IELTS.xlsx");
        if (Files.exists(ieltsXlsx)) {
            try (InputStream in = Files.newInputStream(ieltsXlsx)) {
                var res = importService.parseFile(ORG, ieltsXlsx.getFileName().toString(), in, 90);
                assertThat(res.fileType()).isEqualTo("XLSX");
                assertThat(res.subjects()).hasSize(4);
                assertThat(res.subjects().get(0).subjectCode()).isEqualTo("IELTS-L");
            }
        }

        Path customXlsx = dataDir.resolve("03_Trung_Tam_Tin_Hoc_Cot_La.xlsx");
        if (Files.exists(customXlsx)) {
            try (InputStream in = Files.newInputStream(customXlsx)) {
                var res = importService.parseFile(ORG, customXlsx.getFileName().toString(), in, 90);
                assertThat(res.fileType()).isEqualTo("XLSX");
                assertThat(res.detectedColumns()).containsExactly("STT", "Nội dung học", "Tổng giờ");
                assertThat(res.subjects()).hasSize(3);
                // Cột "Nội dung học" chưa nằm trong từ khóa mặc định -> hệ thống vẫn đọc rawRows để người dùng ghép cột trên Preview
                assertThat(res.rawRows()).hasSize(3);
            }
        }
    }

    private byte[] zipSingle(String entryName, String content) throws Exception {
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {
            zos.putNextEntry(new ZipEntry(entryName));
            zos.write(content.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }
        return baos.toByteArray();
    }

    private byte[] buildSyntheticXlsx() throws Exception {
        String workbook = """
            <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
            <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
              <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"/></sheets>
            </workbook>
            """;
        String sharedStrings = """
            <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
            <sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="5" uniqueCount="5">
              <si><t>Tên chuyên đề</t></si>
              <si><t>Số buổi</t></si>
              <si><t>Học kỳ</t></si>
              <si><t>IELTS Listening</t></si>
              <si><t>IELTS Speaking</t></si>
            </sst>
            """;
        String sheet1 = """
            <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
            <worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
              <sheetData>
                <row r="1">
                  <c r="A1" t="s"><v>0</v></c>
                  <c r="B1" t="s"><v>1</v></c>
                  <c r="C1" t="s"><v>2</v></c>
                </row>
                <row r="2">
                  <c r="A2" t="s"><v>3</v></c>
                  <c r="B2"><v>20</v></c>
                  <c r="C2"><v>1</v></c>
                </row>
                <row r="3">
                  <c r="A3" t="s"><v>4</v></c>
                  <c r="B3"><v>16</v></c>
                  <c r="C3"><v>1</v></c>
                </row>
              </sheetData>
            </worksheet>
            """;
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {
            zos.putNextEntry(new ZipEntry("xl/workbook.xml"));
            zos.write(workbook.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
            zos.putNextEntry(new ZipEntry("xl/sharedStrings.xml"));
            zos.write(sharedStrings.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
            zos.putNextEntry(new ZipEntry("xl/worksheets/sheet1.xml"));
            zos.write(sheet1.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }
        return baos.toByteArray();
    }

    private ImportedSubjectItem findByCode(CurriculumImportPreviewResponse preview, String code) {
        return preview.subjects().stream()
            .filter(s -> code.equals(s.subjectCode()))
            .findFirst()
            .orElseThrow();
    }

    private byte[] buildSyntheticDocx() throws Exception {
        String xml = """
            <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
            <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
              <w:body>
                <w:p><w:r><w:t>Nghề: TIN HỌC ỨNG DỤNG</w:t></w:r></w:p>
                <w:p><w:r><w:t>Mã ngành, nghề: 5480205</w:t></w:r></w:p>
                <w:p><w:r><w:t>Trình độ đào tạo: Trung cấp</w:t></w:r></w:p>
                <w:tbl>
                  <w:tr>
                    <w:tc><w:p><w:r><w:t>Mã MĐ/MH</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Tên mô đun</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Số tín chỉ</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Thời gian đào tạo (Lý thuyết / Thực hành)</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Học kỳ</w:t></w:r></w:p></w:tc>
                  </w:tr>
                  <w:tr>
                    <w:tc><w:p><w:r><w:t>I</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Các môn học chung</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>15</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>9</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>5</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>0</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t></w:t></w:r></w:p></w:tc>
                  </w:tr>
                  <w:tr>
                    <w:tc><w:p><w:r><w:t>MH 01</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Pháp luật</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>2</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>15</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>9</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>5</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>0</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>1</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>I</w:t></w:r></w:p></w:tc>
                  </w:tr>
                  <w:tr>
                    <w:tc><w:p><w:r><w:t>THUD 16</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>Thực tập tốt nghiệp</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>8</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>225</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>0</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>0</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>220</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>5</w:t></w:r></w:p></w:tc>
                    <w:tc><w:p><w:r><w:t>IV</w:t></w:r></w:p></w:tc>
                  </w:tr>
                </w:tbl>
              </w:body>
            </w:document>
            """;
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(baos)) {
            zos.putNextEntry(new ZipEntry("word/document.xml"));
            zos.write(xml.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }
        return baos.toByteArray();
    }
}
