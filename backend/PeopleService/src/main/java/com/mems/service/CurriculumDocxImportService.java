package com.mems.service;

import com.mems.dto.CurriculumImportDtos.CurriculumImportConfirmRequest;
import com.mems.dto.CurriculumImportDtos.CurriculumImportPreviewResponse;
import com.mems.dto.CurriculumImportDtos.ImportedSubjectConfirmItem;
import com.mems.dto.CurriculumImportDtos.ImportedSubjectItem;
import com.mems.dto.CurriculumImportDtos.RawImportRow;
import com.mems.dto.CurriculumResponse;
import com.mems.dto.CurriculumSubjectResponse;
import com.mems.dto.SubjectResponse;
import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import com.mems.repository.CurriculumRepository;
import com.mems.repository.SubjectRepository;
import com.mems.security.Actor;
import com.mems.security.OrganizationModuleGuard;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.Node;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Đọc trực tiếp file Word (.docx) hoặc Excel (.xlsx) Chương trình đào tạo bằng OpenXML DOM an toàn (chống XXE).
 * Hỗ trợ nhận diện cột linh hoạt theo tiêu đề (kể cả gộp cột gridSpan / vMerge), trả kèm bảng thô +
 * suggestedMapping để người dùng có thể ghép cột lại trên màn hình Preview khi file đến từ trường khác mẫu.
 */
@Service
public class CurriculumDocxImportService {

    private static final String MODULE = "STUDENT_MANAGEMENT";
    private static final int DEFAULT_SESSION_MINUTES = 90;
    private static final int STANDARD_SEMESTER_WEEKS = 15;

    private static final Pattern MAJOR_NAME_PATTERN = Pattern.compile(
        "(?i)^(?:tên\\s+)?(?:ngành,\\s*)?nghề(?:\\s+đào\\s+tạo)?\\s*:\\s*(.+)$");
    private static final Pattern MAJOR_CODE_PATTERN = Pattern.compile(
        "(?i)^mã\\s+(?:ngành,\\s*)?nghề\\s*:\\s*([A-Za-z0-9._-]+).*$");
    private static final Pattern GRADE_LEVEL_PATTERN = Pattern.compile(
        "(?i)^trình\\s+độ(?:\\s+đào\\s+tạo)?\\s*:?\\s*(.+)$");
    private static final Pattern ADMISSION_PATTERN = Pattern.compile(
        "(?i)^đối\\s+tượng\\s+tuyển\\s+sinh\\s*:\\s*(.+)$");
    private static final Pattern DURATION_PATTERN = Pattern.compile(
        "(?i)^thời\\s+gian\\s+(?:khóa\\s+học|đào\\s+tạo)\\s*:\\s*(.+)$");

    private final CurriculumRepository curriculumRepo;
    private final SubjectRepository subjectRepo;
    private final SubjectService subjectService;
    private final Actor actor;
    private final OrganizationModuleGuard moduleGuard;
    private final PeopleAuditService audit;

    public CurriculumDocxImportService(CurriculumRepository curriculumRepo,
                                       SubjectRepository subjectRepo,
                                       SubjectService subjectService,
                                       Actor actor,
                                       OrganizationModuleGuard moduleGuard,
                                       PeopleAuditService audit) {
        this.curriculumRepo = curriculumRepo;
        this.subjectRepo = subjectRepo;
        this.subjectService = subjectService;
        this.actor = actor;
        this.moduleGuard = moduleGuard;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public CurriculumImportPreviewResponse preview(String fileName, InputStream fileStream, Integer requestedSessionMinutes) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);
        return parseFile(orgId, fileName, fileStream, requestedSessionMinutes);
    }

    public CurriculumImportPreviewResponse parseDocx(String orgId, String fileName,
                                                     InputStream docxStream, Integer requestedSessionMinutes) {
        return parseFile(orgId, fileName, docxStream, requestedSessionMinutes);
    }

    public CurriculumImportPreviewResponse parseFile(String orgId, String fileName,
                                                     InputStream stream, Integer requestedSessionMinutes) {
        int sessionMinutes = (requestedSessionMinutes != null && requestedSessionMinutes > 0)
            ? requestedSessionMinutes : DEFAULT_SESSION_MINUTES;
        Map<String, byte[]> zipEntries = readZipEntries(fileName, stream);

        if (zipEntries.containsKey("word/document.xml")) {
            return parseWordDocument(orgId, fileName, zipEntries.get("word/document.xml"), sessionMinutes);
        }
        if (zipEntries.containsKey("xl/workbook.xml")) {
            return parseExcelWorkbook(orgId, fileName, zipEntries, sessionMinutes);
        }
        throw new AppException(ErrorCode.VALIDATION_ERROR,
            "Chỉ hỗ trợ file Word (.docx) hoặc Excel (.xlsx) hợp lệ");
    }

    // =========================================================================
    // WORD (.DOCX) PARSER
    // =========================================================================

    private CurriculumImportPreviewResponse parseWordDocument(String orgId, String fileName,
                                                              byte[] documentXml, int sessionMinutes) {
        Document doc = parseSecureXml(documentXml);
        Element body = firstChildElement(doc.getDocumentElement(), "body");
        if (body == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "File Word không có nội dung văn bản hợp lệ");
        }

        String majorName = null;
        String majorCode = null;
        String gradeLevel = null;
        String admissionTarget = null;
        String durationText = null;

        NodeList bodyChildren = body.getChildNodes();
        for (int i = 0; i < bodyChildren.getLength(); i++) {
            Node node = bodyChildren.item(i);
            if (node.getNodeType() != Node.ELEMENT_NODE || !"p".equals(localName(node))) continue;
            String line = cleanText(extractWordText(node));
            if (line.isEmpty()) continue;

            Matcher mName = MAJOR_NAME_PATTERN.matcher(line);
            if (mName.matches() && majorName == null) {
                majorName = titleCaseMajor(mName.group(1).trim());
                continue;
            }
            Matcher mCode = MAJOR_CODE_PATTERN.matcher(line);
            if (mCode.matches() && majorCode == null) {
                majorCode = mCode.group(1).trim();
                continue;
            }
            if (gradeLevel == null) {
                Matcher mGrade = GRADE_LEVEL_PATTERN.matcher(line);
                if (mGrade.matches()) {
                    String g = mGrade.group(1).trim();
                    if (!g.isEmpty() && g.length() <= 50) {
                        gradeLevel = normalizeGradeLevel(g);
                    }
                    continue;
                }
            }
            Matcher mAdm = ADMISSION_PATTERN.matcher(line);
            if (mAdm.matches() && admissionTarget == null) {
                admissionTarget = stripTrailingDot(mAdm.group(1).trim());
                continue;
            }
            Matcher mDur = DURATION_PATTERN.matcher(line);
            if (mDur.matches() && durationText == null) {
                durationText = stripTrailingDot(mDur.group(1).trim());
            }
        }

        List<List<String>> tableRows = findBestWordCurriculumTable(body);
        if (tableRows == null || tableRows.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                "Không tìm thấy bảng Danh mục môn học / mô đun trong file .docx");
        }

        return buildPreviewFromTable("DOCX", orgId, fileName, majorName, majorCode, gradeLevel,
            admissionTarget, durationText, tableRows, sessionMinutes);
    }

    private List<List<String>> findBestWordCurriculumTable(Element body) {
        NodeList children = body.getChildNodes();
        List<List<String>> bestFallback = null;
        for (int i = 0; i < children.getLength(); i++) {
            Node n = children.item(i);
            if (n.getNodeType() == Node.ELEMENT_NODE && "tbl".equals(localName(n))) {
                List<List<String>> rows = extractWordTableRowsWithSpans((Element) n);
                StringBuilder headerDump = new StringBuilder();
                for (int r = 0; r < Math.min(5, rows.size()); r++) {
                    headerDump.append(' ').append(String.join(" ", rows.get(r)));
                }
                String h = TextNormalizer.unaccent(headerDump.toString()).toLowerCase(Locale.ROOT);
                if ((h.contains("mon hoc") || h.contains("mo dun") || h.contains("hoc phan"))
                    && (h.contains("tin chi") || h.contains("hoc ky") || h.contains("so tiet")
                        || h.contains("ly thuyet") || h.contains("so buoi") || h.contains("gio"))) {
                    return rows;
                }
                if (rows.size() >= 3 && (bestFallback == null || rows.size() > bestFallback.size())) {
                    bestFallback = rows;
                }
            }
        }
        return bestFallback;
    }

    /** Đọc bảng Word có tính đến gộp cột (w:gridSpan) để các dòng tiêu đề nhiều tầng khớp cột bên dưới. */
    private List<List<String>> extractWordTableRowsWithSpans(Element tbl) {
        List<List<String>> rows = new ArrayList<>();
        NodeList trNodes = tbl.getChildNodes();
        for (int i = 0; i < trNodes.getLength(); i++) {
            Node tr = trNodes.item(i);
            if (tr.getNodeType() != Node.ELEMENT_NODE || !"tr".equals(localName(tr))) continue;
            List<String> cells = new ArrayList<>();
            NodeList tcNodes = tr.getChildNodes();
            for (int c = 0; c < tcNodes.getLength(); c++) {
                Node tc = tcNodes.item(c);
                if (tc.getNodeType() != Node.ELEMENT_NODE || !"tc".equals(localName(tc))) continue;
                Element tcEl = (Element) tc;
                String text = cleanText(extractWordText(tcEl));
                int span = readGridSpan(tcEl);
                cells.add(text);
                for (int s = 1; s < span; s++) {
                    cells.add("");
                }
            }
            if (cells.stream().anyMatch(v -> !v.isBlank())) {
                rows.add(cells);
            }
        }
        return rows;
    }

    private int readGridSpan(Element tcEl) {
        Element tcPr = firstChildElement(tcEl, "tcPr");
        if (tcPr == null) return 1;
        Element gridSpan = firstChildElement(tcPr, "gridSpan");
        if (gridSpan == null) return 1;
        String val = gridSpan.getAttribute("w:val");
        if (val == null || val.isBlank()) val = gridSpan.getAttribute("val");
        try {
            return Math.max(1, Integer.parseInt(val.trim()));
        } catch (Exception ignored) {
            return 1;
        }
    }

    // =========================================================================
    // EXCEL (.XLSX) PARSER
    // =========================================================================

    private CurriculumImportPreviewResponse parseExcelWorkbook(String orgId, String fileName,
                                                               Map<String, byte[]> zipEntries, int sessionMinutes) {
        List<String> sharedStrings = readSharedStrings(zipEntries.get("xl/sharedStrings.xml"));
        String sheetPath = zipEntries.keySet().stream()
            .filter(k -> k.startsWith("xl/worksheets/sheet") && k.endsWith(".xml"))
            .sorted()
            .findFirst()
            .orElse(null);
        if (sheetPath == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "File Excel (.xlsx) không có sheet dữ liệu nào");
        }
        List<List<String>> rows = extractExcelSheetRows(zipEntries.get(sheetPath), sharedStrings);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Sheet đầu tiên của file Excel (.xlsx) đang trống");
        }
        return buildPreviewFromTable("XLSX", orgId, fileName, null, null, null, null, null,
            rows, sessionMinutes);
    }

    private List<String> readSharedStrings(byte[] sstBytes) {
        if (sstBytes == null) return List.of();
        Document doc = parseSecureXml(sstBytes);
        List<String> strings = new ArrayList<>();
        NodeList siNodes = doc.getDocumentElement().getChildNodes();
        for (int i = 0; i < siNodes.getLength(); i++) {
            Node si = siNodes.item(i);
            if (si.getNodeType() != Node.ELEMENT_NODE || !"si".equals(localName(si))) continue;
            strings.add(cleanText(extractExcelText(si)));
        }
        return strings;
    }

    private List<List<String>> extractExcelSheetRows(byte[] sheetBytes, List<String> sharedStrings) {
        Document doc = parseSecureXml(sheetBytes);
        Element sheetData = firstChildElement(doc.getDocumentElement(), "sheetData");
        if (sheetData == null) return List.of();

        List<List<String>> rawRows = new ArrayList<>();
        int maxCols = 0;
        NodeList rowNodes = sheetData.getChildNodes();
        for (int r = 0; r < rowNodes.getLength(); r++) {
            Node rowNode = rowNodes.item(r);
            if (rowNode.getNodeType() != Node.ELEMENT_NODE || !"row".equals(localName(rowNode))) continue;
            Map<Integer, String> rowMap = new HashMap<>();
            int rowMaxCol = -1;
            int fallbackCol = 0;
            NodeList cellNodes = rowNode.getChildNodes();
            for (int c = 0; c < cellNodes.getLength(); c++) {
                Node cellNode = cellNodes.item(c);
                if (cellNode.getNodeType() != Node.ELEMENT_NODE || !"c".equals(localName(cellNode))) continue;
                Element cell = (Element) cellNode;
                String ref = cell.getAttribute("r");
                int colIdx = (ref != null && !ref.isBlank()) ? excelColIndex(ref) : fallbackCol;
                fallbackCol = colIdx + 1;
                String value = readExcelCellValue(cell, sharedStrings);
                if (!value.isEmpty()) {
                    rowMap.put(colIdx, value);
                    rowMaxCol = Math.max(rowMaxCol, colIdx);
                }
            }
            if (rowMaxCol >= 0) {
                List<String> row = new ArrayList<>();
                for (int i = 0; i <= rowMaxCol; i++) {
                    row.add(rowMap.getOrDefault(i, ""));
                }
                rawRows.add(row);
                maxCols = Math.max(maxCols, row.size());
            }
        }
        // Chuẩn hóa độ dài các dòng bằng maxCols
        for (List<String> row : rawRows) {
            while (row.size() < maxCols) row.add("");
        }
        return rawRows;
    }

    private String readExcelCellValue(Element cell, List<String> sharedStrings) {
        String type = cell.getAttribute("t");
        if ("inlineStr".equals(type)) {
            Element is = firstChildElement(cell, "is");
            return is == null ? "" : cleanText(extractExcelText(is));
        }
        Element v = firstChildElement(cell, "v");
        if (v == null) return "";
        String raw = v.getTextContent() == null ? "" : v.getTextContent().trim();
        if ("s".equals(type)) {
            try {
                int idx = Integer.parseInt(raw);
                return idx >= 0 && idx < sharedStrings.size() ? sharedStrings.get(idx) : "";
            } catch (NumberFormatException ex) {
                return "";
            }
        }
        if (raw.endsWith(".0")) {
            raw = raw.substring(0, raw.length() - 2);
        }
        return cleanText(raw);
    }

    private static int excelColIndex(String cellRef) {
        int col = 0;
        for (int i = 0; i < cellRef.length(); i++) {
            char ch = cellRef.charAt(i);
            if (Character.isLetter(ch)) {
                col = col * 26 + (Character.toUpperCase(ch) - 'A' + 1);
            } else {
                break;
            }
        }
        return Math.max(0, col - 1);
    }

    // =========================================================================
    // HEADER DETECTION & DYNAMIC COLUMN MAPPING
    // =========================================================================

    private CurriculumImportPreviewResponse buildPreviewFromTable(
        String fileType, String orgId, String fileName,
        String majorName, String majorCode, String gradeLevel,
        String admissionTarget, String durationText,
        List<List<String>> rows, int sessionMinutes
    ) {
        // Tìm dòng bắt đầu tiêu đề bảng (bỏ qua dòng mô tả phía trên trong Excel nếu có)
        int headerStartIdx = findHeaderStartRow(rows);
        int headerRowCount = detectHeaderRowCount(rows, headerStartIdx);
        int maxCols = rows.stream().skip(headerStartIdx).mapToInt(List::size).max().orElse(0);
        if (maxCols == 0) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Bảng chương trình đào tạo không có cột dữ liệu");
        }

        List<String> detectedColumns = buildColumnLabels(rows, headerStartIdx, headerRowCount, maxCols);
        Map<Integer, String> mapping = autoDetectMapping(detectedColumns);

        List<String> warnings = new ArrayList<>();
        if (!mapping.containsValue("subjectName")) {
            warnings.add("Chưa tự nhận diện được cột Tên môn học — vui lòng chọn lại ở thanh Ghép cột phía trên bảng.");
        }

        List<RawImportRow> rawImportRows = new ArrayList<>();
        List<ImportedSubjectItem> subjects = new ArrayList<>();
        String currentBlock = "SPECIALIZED";
        Double declaredTotalCredits = null;
        Double declaredTotalHours = null;

        int seq = 0;
        int maxSemester = 1;
        double sumCredits = 0;
        double sumTotalHours = 0;
        double sumTheory = 0;
        double sumPractice = 0;
        double sumEnterprise = 0;
        double sumExam = 0;

        Integer codeCol = findCol(mapping, "subjectCode");
        Integer nameCol = findCol(mapping, "subjectName");
        Integer creditsCol = findCol(mapping, "credits");
        Integer totalCol = findCol(mapping, "totalHours");
        Integer theoryCol = findCol(mapping, "theoryHours");
        Integer practiceCol = findCol(mapping, "practiceHours");
        Integer enterpriseCol = findCol(mapping, "enterpriseHours");
        Integer examCol = findCol(mapping, "examHours");
        Integer semesterCol = findCol(mapping, "semesterNo");
        Integer sessionsCol = findCol(mapping, "requiredSessions");
        Integer perWeekCol = findCol(mapping, "sessionsPerWeek");

        for (int r = headerStartIdx + headerRowCount; r < rows.size(); r++) {
            List<String> cells = padRow(rows.get(r), maxCols);
            if (cells.stream().allMatch(String::isBlank)) continue;

            String c0 = cellAt(cells, 0);
            String c1 = cellAt(cells, 1);
            String unaccent0 = TextNormalizer.unaccent(c0).toLowerCase(Locale.ROOT);
            String unaccent1 = TextNormalizer.unaccent(c1).toLowerCase(Locale.ROOT);

            // Dòng Tổng cộng
            if (unaccent0.startsWith("tong cong") || unaccent1.startsWith("tong cong")
                || unaccent0.equals("tong") || unaccent1.equals("tong")) {
                if (creditsCol != null) declaredTotalCredits = parseDoubleOrNull(cellAt(cells, creditsCol));
                if (totalCol != null) declaredTotalHours = parseDoubleOrNull(cellAt(cells, totalCol));
                continue;
            }

            // Dòng phân nhóm I / II / 1 / 2
            String semRawForGroup = semesterCol != null ? cellAt(cells, semesterCol) : "";
            String lastCell = cells.get(cells.size() - 1);
            if (isSectionGroupRow(c0, unaccent1, semRawForGroup, lastCell)) {
                currentBlock = detectKnowledgeBlock(c0, unaccent1, currentBlock);
                continue;
            }

            String subjectCode = codeCol != null ? cellAt(cells, codeCol) : "";
            String subjectName = nameCol != null ? cellAt(cells, nameCol) : "";
            // Fallback khi chưa nhận diện được nameCol: thử lấy cột 1 hoặc 0
            if (nameCol == null) {
                subjectName = !c1.isBlank() ? c1 : c0;
            }

            Double credits = creditsCol != null ? parseDoubleOrNull(cellAt(cells, creditsCol)) : null;
            Double theoryHours = theoryCol != null ? parseDoubleOrZero(cellAt(cells, theoryCol)) : 0d;
            Double practiceHours = practiceCol != null ? parseDoubleOrZero(cellAt(cells, practiceCol)) : 0d;
            Double enterpriseHours = enterpriseCol != null ? parseDoubleOrZero(cellAt(cells, enterpriseCol)) : 0d;
            Double examHours = examCol != null ? parseDoubleOrZero(cellAt(cells, examCol)) : 0d;
            Double totalHours = totalCol != null ? parseDoubleOrZero(cellAt(cells, totalCol)) : 0d;

            // Nếu file chỉ có cột Tổng giờ (không tách LT/TH), quy toàn bộ sang giờ học tại trường
            if (theoryCol == null && practiceCol == null && totalHours > 0) {
                double nonSchool = enterpriseHours + examHours;
                theoryHours = Math.max(0d, totalHours - nonSchool);
            }

            double computedTotal = theoryHours + practiceHours + enterpriseHours + examHours;
            if (totalHours <= 0 && computedTotal > 0) {
                totalHours = computedTotal;
            } else if (totalCol != null && (theoryCol != null || practiceCol != null)
                && Math.abs(totalHours - computedTotal) > 0.01) {
                warnings.add("Môn " + (subjectCode.isBlank() ? subjectName : subjectCode)
                    + ": cột Tổng giờ (" + fmt(totalHours) + ") lệch tổng thành phần (" + fmt(computedTotal) + ").");
                totalHours = computedTotal;
            }

            int semesterNo = semesterCol != null ? parseSemester(cellAt(cells, semesterCol)) : 1;
            maxSemester = Math.max(maxSemester, semesterNo);

            String block = resolveRowBlock(subjectName, enterpriseHours, currentBlock);
            rawImportRows.add(new RawImportRow(cells, block));

            String roomReq = suggestRoomRequirement(subjectCode, subjectName, block,
                theoryHours, practiceHours, enterpriseHours);
            int requiredSessions = sessionsCol != null && parseDoubleOrNull(cellAt(cells, sessionsCol)) != null
                ? Math.max(0, (int) Math.round(parseDoubleOrZero(cellAt(cells, sessionsCol))))
                : computeRequiredSessions(roomReq, theoryHours, practiceHours, sessionMinutes);
            int sessionsPerWeek = perWeekCol != null && parseDoubleOrNull(cellAt(cells, perWeekCol)) != null
                ? Math.max(1, (int) Math.round(parseDoubleOrZero(cellAt(cells, perWeekCol))))
                : computeSessionsPerWeek(requiredSessions);

            String existingId = (orgId == null || subjectCode.isBlank()) ? null
                : subjectRepo.findByCode(orgId, subjectCode).map(SubjectResponse::id).orElse(null);

            seq++;
            subjects.add(new ImportedSubjectItem(
                seq,
                subjectCode,
                subjectName,
                semesterNo,
                1,
                block,
                credits,
                totalHours,
                theoryHours,
                practiceHours,
                enterpriseHours,
                examHours,
                roomReq,
                requiredSessions,
                sessionsPerWeek,
                sessionMinutes,
                existingId,
                CurriculumSubjectResponse.resolveExamOrganizer(credits),
                buildDefaultNote(roomReq, enterpriseHours, examHours)
            ));

            sumCredits += nz(credits);
            sumTotalHours += totalHours;
            sumTheory += theoryHours;
            sumPractice += practiceHours;
            sumEnterprise += enterpriseHours;
            sumExam += examHours;
        }

        if (subjects.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                "Không tìm thấy dòng môn học / mô đun hợp lệ nào trong file tải lên");
        }

        if (declaredTotalCredits != null && Math.abs(declaredTotalCredits - sumCredits) > 0.01) {
            warnings.add("Tổng số tín chỉ (" + fmt(sumCredits) + ") khác dòng Tổng cộng (" + fmt(declaredTotalCredits) + ").");
        }
        if (declaredTotalHours != null && Math.abs(declaredTotalHours - sumTotalHours) > 0.01) {
            warnings.add("Tổng số giờ (" + fmt(sumTotalHours) + ") khác dòng Tổng cộng (" + fmt(declaredTotalHours) + ").");
        }

        String suggestedCode = majorCode != null && !majorCode.isBlank()
            ? "CT-" + majorCode : "CT-IMPORT";
        String suggestedName = majorName != null && !majorName.isBlank()
            ? majorName : stripExtension(fileName);

        return new CurriculumImportPreviewResponse(
            fileType,
            suggestedCode,
            suggestedName,
            majorCode,
            gradeLevel,
            admissionTarget,
            durationText,
            sumCredits,
            sumTotalHours,
            sumTheory,
            sumPractice,
            sumEnterprise,
            sumExam,
            maxSemester,
            sessionMinutes,
            warnings,
            subjects,
            detectedColumns,
            mapping,
            rawImportRows
        );
    }

    private int findHeaderStartRow(List<List<String>> rows) {
        for (int i = 0; i < Math.min(8, rows.size()); i++) {
            String joined = TextNormalizer.unaccent(String.join(" ", rows.get(i))).toLowerCase(Locale.ROOT);
            if (joined.contains("ten mon") || joined.contains("ten mo dun") || joined.contains("hoc phan")
                || joined.contains("ten chuyen de") || joined.contains("ma md") || joined.contains("ma mh")
                || joined.contains("ma mon")) {
                return i;
            }
        }
        return 0;
    }

    private int detectHeaderRowCount(List<List<String>> rows, int startIdx) {
        int count = 1;
        for (int r = startIdx + 1; r < Math.min(rows.size(), startIdx + 4); r++) {
            String joined = TextNormalizer.unaccent(String.join(" ", rows.get(r))).toLowerCase(Locale.ROOT);
            if (joined.contains("ly thuyet") || joined.contains("thuc hanh") || joined.contains("tai truong")
                || joined.contains("doanh nghiep") || joined.contains("kiem tra") || joined.contains("tong so")
                || joined.contains("trong do")) {
                count = (r - startIdx) + 1;
            } else {
                break;
            }
        }
        return count;
    }

    private List<String> buildColumnLabels(List<List<String>> rows, int startIdx, int headerCount, int maxCols) {
        List<String> labels = new ArrayList<>();
        for (int c = 0; c < maxCols; c++) {
            List<String> parts = new ArrayList<>();
            for (int r = startIdx; r < startIdx + headerCount && r < rows.size(); r++) {
                String val = cellAt(rows.get(r), c);
                if (!val.isBlank()) {
                    String u = TextNormalizer.unaccent(val).toLowerCase(Locale.ROOT);
                    if (!u.equals("trong do") && !u.equals("thoi gian dao tao (gio)") && !u.equals("thoi gian dao tao")) {
                        parts.add(val);
                    }
                }
            }
            labels.add(parts.isEmpty() ? "Cột " + (c + 1) : String.join(" · ", parts));
        }
        return labels;
    }

    private Map<Integer, String> autoDetectMapping(List<String> columnLabels) {
        Map<Integer, String> mapping = new LinkedHashMap<>();
        Set<String> usedFields = new LinkedHashSet<>();

        for (int c = 0; c < columnLabels.size(); c++) {
            String field = guessFieldForHeader(columnLabels.get(c), usedFields);
            if (field != null) {
                mapping.put(c, field);
                usedFields.add(field);
            } else {
                mapping.put(c, "ignore");
            }
        }
        return mapping;
    }

    private String guessFieldForHeader(String label, Set<String> used) {
        String u = TextNormalizer.unaccent(label).toLowerCase(Locale.ROOT);
        if (!used.contains("subjectCode") && (u.contains("ma md") || u.contains("ma mh") || u.contains("ma mon") || u.equals("ma"))) {
            return "subjectCode";
        }
        if (!used.contains("subjectName") && (u.contains("ten mo dun") || u.contains("ten mon") || u.contains("hoc phan") || u.contains("chuyen de"))) {
            return "subjectName";
        }
        if (!used.contains("credits") && (u.contains("tin chi") || u.contains("so tc") || u.equals("tc"))) {
            return "credits";
        }
        if (!used.contains("semesterNo") && (u.contains("hoc ky") || u.equals("hk") || u.contains("ky hoc"))) {
            return "semesterNo";
        }
        if (!used.contains("requiredSessions") && (u.contains("so buoi") || u.equals("buoi"))) {
            return "requiredSessions";
        }
        if (!used.contains("sessionsPerWeek") && (u.contains("buoi/tuan") || u.contains("buoi tuan"))) {
            return "sessionsPerWeek";
        }
        if (!used.contains("practiceHours") && (u.contains("tai truong") || (u.contains("thuc hanh") && !u.contains("doanh nghiep") && !u.contains("doanhnghiep")) || u.equals("th"))) {
            return "practiceHours";
        }
        if (!used.contains("enterpriseHours") && (u.contains("doanh nghiep") || u.contains("doanhnghiep") || u.contains("tt dn") || (u.contains("thuc tap") && !u.contains("tai truong")))) {
            return "enterpriseHours";
        }
        if (!used.contains("examHours") && (u.contains("kiem tra") || u.matches(".*\\bthi\\b.*")) && !u.contains("thuc hanh")) {
            return "examHours";
        }
        if (!used.contains("theoryHours") && (u.contains("ly thuyet") || u.equals("lt"))) {
            return "theoryHours";
        }
        if (!used.contains("totalHours") && (u.contains("tong so") || u.contains("tong gio") || u.contains("so tiet") || u.equals("gio"))) {
            return "totalHours";
        }
        return null;
    }

    private Integer findCol(Map<Integer, String> mapping, String targetField) {
        for (Map.Entry<Integer, String> e : mapping.entrySet()) {
            if (targetField.equals(e.getValue())) return e.getKey();
        }
        return null;
    }

    // =========================================================================
    // CONFIRM IMPORT (UNCHANGED DOMAIN INVARIANTS)
    // =========================================================================

    @Transactional
    public CurriculumResponse confirmImport(CurriculumImportConfirmRequest request) {
        String orgId = actor.orgId();
        moduleGuard.requireModule(orgId, MODULE);

        String facultyCategoryId = trimToNull(request.facultyDepartmentId());
        if (facultyCategoryId != null && subjectRepo.activeCategoryName(orgId, facultyCategoryId) == null) {
            throw new AppException(ErrorCode.SUBJECT_CATEGORY_INVALID,
                "Khoa được chọn không tồn tại hoặc đã ngừng hoạt động");
        }

        int defaultSessionMinutes = request.defaultSessionMinutes() != null && request.defaultSessionMinutes() > 0
            ? request.defaultSessionMinutes() : DEFAULT_SESSION_MINUTES;

        double totalCredits = 0;
        double totalHours = 0;
        for (ImportedSubjectConfirmItem item : request.subjects()) {
            totalCredits += nz(item.credits());
            double itemTotal = (item.totalHours() != null && item.totalHours() > 0)
                ? item.totalHours()
                : nz(item.theoryHours()) + nz(item.practiceHours()) + nz(item.enterpriseHours()) + nz(item.examHours());
            totalHours += itemTotal;
        }

        CurriculumResponse created = curriculumRepo.create(
            orgId,
            request.code().trim(),
            request.name().trim(),
            request.description(),
            request.gradeLevel(),
            request.majorCode(),
            facultyCategoryId,
            request.admissionTarget(),
            request.durationText(),
            totalCredits,
            totalHours,
            actor.userId()
        );

        Map<String, String> subjectIdByCode = new LinkedHashMap<>();
        int seq = 0;
        for (ImportedSubjectConfirmItem item : request.subjects()) {
            seq++;
            String block = normalizeBlock(item.knowledgeBlock());
            String roomReq = subjectService.normalizeRoomRequirement(item.roomRequirement());
            String categoryForNewSubject = "GENERAL".equals(block) ? null : facultyCategoryId;

            String subjectId = resolveOrCreateSubject(
                orgId,
                trimToNull(item.subjectCode()),
                item.subjectName().trim(),
                categoryForNewSubject,
                roomReq,
                subjectIdByCode
            );

            int semesterNo = Math.max(1, item.semesterNo());
            int stageNo = item.stageNo() != null && item.stageNo() > 0 ? item.stageNo() : 1;
            int sessionMinutes = item.sessionMinutes() != null && item.sessionMinutes() > 0
                ? item.sessionMinutes() : defaultSessionMinutes;
            int requiredSessions = "OFF_CAMPUS".equals(roomReq) ? 0 : Math.max(0, item.requiredSessions());
            Integer sessionsPerWeek = item.sessionsPerWeek() != null && item.sessionsPerWeek() > 0
                ? item.sessionsPerWeek() : computeSessionsPerWeek(requiredSessions);
            Double itemTotal = (item.totalHours() != null && item.totalHours() > 0)
                ? item.totalHours()
                : nz(item.theoryHours()) + nz(item.practiceHours()) + nz(item.enterpriseHours()) + nz(item.examHours());

            curriculumRepo.addSubject(
                created.id(),
                subjectId,
                item.sequenceNo() > 0 ? item.sequenceNo() : seq,
                semesterNo,
                stageNo,
                item.credits(),
                block,
                requiredSessions,
                sessionMinutes,
                sessionsPerWeek,
                itemTotal,
                item.theoryHours(),
                item.practiceHours(),
                item.enterpriseHours(),
                item.examHours(),
                true,
                item.notes(),
                List.of()
            );
        }

        CurriculumResponse finalCurriculum = curriculumRepo.require(created.id(), orgId);
        audit.record(orgId, actor.userId(), "CURRICULUM_IMPORTED_DOCX", finalCurriculum.id(),
            Map.of("code", finalCurriculum.code(), "subjectCount", finalCurriculum.subjectCount()));
        return finalCurriculum;
    }

    private String resolveOrCreateSubject(String orgId, String code, String name,
                                          String categoryId, String roomRequirement,
                                          Map<String, String> cacheByCode) {
        if (code != null && cacheByCode.containsKey(code)) {
            return cacheByCode.get(code);
        }
        if (code != null) {
            Optional<SubjectResponse> byCode = subjectRepo.findByCode(orgId, code);
            if (byCode.isPresent()) {
                SubjectResponse found = byCode.get();
                if (!found.active()) {
                    subjectRepo.setActive(found.id(), orgId, true, actor.userId());
                }
                cacheByCode.put(code, found.id());
                return found.id();
            }
        }
        String targetUnaccented = TextNormalizer.unaccent(name).toLowerCase(Locale.ROOT);
        for (SubjectResponse existing : subjectRepo.list(orgId, name, true)) {
            if (TextNormalizer.unaccent(existing.name()).toLowerCase(Locale.ROOT).equals(targetUnaccented)) {
                if (!existing.active()) {
                    subjectRepo.setActive(existing.id(), orgId, true, actor.userId());
                }
                if (code != null) cacheByCode.put(code, existing.id());
                return existing.id();
            }
        }

        SubjectResponse created = subjectRepo.create(orgId, code, name, null,
            categoryId, roomRequirement, actor.userId());
        if (code != null) cacheByCode.put(code, created.id());
        return created.id();
    }

    public static int computeRequiredSessions(String roomRequirement, Double theoryHours,
                                              Double practiceHours, int sessionMinutes) {
        if ("OFF_CAMPUS".equalsIgnoreCase(roomRequirement)) return 0;
        double onCampusHours = nz(theoryHours) + nz(practiceHours);
        if (onCampusHours <= 0) return 0;
        double hoursPerSession = Math.max(1.0, sessionMinutes / 45.0);
        return (int) Math.ceil(onCampusHours / hoursPerSession);
    }

    public static int computeSessionsPerWeek(int requiredSessions) {
        if (requiredSessions <= 0) return 1;
        return Math.max(1, Math.min(5, (int) Math.ceil(requiredSessions / (double) STANDARD_SEMESTER_WEEKS)));
    }

    public static String suggestRoomRequirement(String code, String name, String knowledgeBlock,
                                                Double theoryHours, Double practiceHours,
                                                Double enterpriseHours) {
        double theory = nz(theoryHours);
        double practice = nz(practiceHours);
        double onCampus = theory + practice;
        if (onCampus <= 0) return "OFF_CAMPUS";

        String unaccented = TextNormalizer.unaccent(name).toLowerCase(Locale.ROOT);
        if (unaccented.contains("giao duc the chat") || unaccented.contains("quoc phong")) {
            return "OFF_CAMPUS";
        }
        if ("GENERAL".equalsIgnoreCase(knowledgeBlock)) {
            if (unaccented.contains("tin hoc") || unaccented.contains("may tinh")) {
                return "COMPUTER";
            }
            return "THEORY";
        }
        if ("INTERNSHIP".equalsIgnoreCase(knowledgeBlock)) {
            return practice > 0 ? "COMPUTER" : "THEORY";
        }
        if (practice > 0 && practice >= theory) {
            return "COMPUTER";
        }
        return "THEORY";
    }

    private static String buildDefaultNote(String roomReq, Double enterpriseHours, Double examHours) {
        List<String> parts = new ArrayList<>();
        if ("OFF_CAMPUS".equals(roomReq)) {
            parts.add("Tổ chức ngoài phòng học / doanh nghiệp (không xếp phòng tự động)");
        }
        if (nz(enterpriseHours) > 0) {
            parts.add("Thực tập tại doanh nghiệp: " + fmt(enterpriseHours) + " giờ");
        }
        if (nz(examHours) > 0) {
            parts.add("Thi/Kiểm tra cuối môn: " + fmt(examHours) + " giờ");
        }
        return parts.isEmpty() ? null : String.join(" · ", parts);
    }

    // ---- Low-level ZIP & XML helpers ----

    private Map<String, byte[]> readZipEntries(String fileName, InputStream in) {
        if (in == null) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Vui lòng chọn file Word (.docx) hoặc Excel (.xlsx)");
        }
        Map<String, byte[]> entries = new LinkedHashMap<>();
        try (ZipInputStream zis = new ZipInputStream(in)) {
            ZipEntry entry;
            while ((entry = zis.getNextEntry()) != null) {
                String name = entry.getName();
                if ("word/document.xml".equals(name)
                    || "xl/workbook.xml".equals(name)
                    || "xl/sharedStrings.xml".equals(name)
                    || (name.startsWith("xl/worksheets/sheet") && name.endsWith(".xml"))) {
                    entries.put(name, zis.readAllBytes());
                }
            }
        } catch (IOException ex) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                "Không thể đọc file " + (fileName == null ? "" : fileName) + " (định dạng nén không hợp lệ)");
        }
        if (entries.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR,
                "File tải lên không phải định dạng .docx hoặc .xlsx hợp lệ");
        }
        return entries;
    }

    private Document parseSecureXml(byte[] xmlBytes) {
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setNamespaceAware(true);
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
            factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
            factory.setXIncludeAware(false);
            factory.setExpandEntityReferences(false);
            return factory.newDocumentBuilder().parse(new ByteArrayInputStream(xmlBytes));
        } catch (Exception ex) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Cấu trúc XML của file không hợp lệ");
        }
    }

    private String extractWordText(Node node) {
        StringBuilder sb = new StringBuilder();
        collectTextByTag(node, "t", sb);
        return sb.toString();
    }

    private String extractExcelText(Node node) {
        StringBuilder sb = new StringBuilder();
        collectTextByTag(node, "t", sb);
        return sb.toString();
    }

    private void collectTextByTag(Node node, String tag, StringBuilder sb) {
        if (node.getNodeType() == Node.ELEMENT_NODE && tag.equals(localName(node))) {
            sb.append(node.getTextContent());
            return;
        }
        NodeList children = node.getChildNodes();
        for (int i = 0; i < children.getLength(); i++) {
            collectTextByTag(children.item(i), tag, sb);
        }
    }

    private static Element firstChildElement(Element parent, String expectedLocalName) {
        if (parent == null) return null;
        NodeList list = parent.getChildNodes();
        for (int i = 0; i < list.getLength(); i++) {
            Node n = list.item(i);
            if (n.getNodeType() == Node.ELEMENT_NODE && expectedLocalName.equals(localName(n))) {
                return (Element) n;
            }
        }
        return null;
    }

    private static String localName(Node node) {
        String ln = node.getLocalName();
        if (ln != null) return ln;
        String name = node.getNodeName();
        int idx = name.indexOf(':');
        return idx >= 0 ? name.substring(idx + 1) : name;
    }

    private static String cleanText(String raw) {
        if (raw == null) return "";
        String nfc = Normalizer.normalize(raw, Normalizer.Form.NFC);
        return nfc.replace('\u00A0', ' ').replaceAll("\\s+", " ").trim();
    }

    private static List<String> padRow(List<String> row, int size) {
        List<String> padded = new ArrayList<>(row);
        while (padded.size() < size) padded.add("");
        return padded;
    }

    private static boolean isSectionGroupRow(String c0, String unaccent1, String semCell, String lastCell) {
        String trimmed0 = c0.replace(".", "").trim();
        boolean groupMarker = trimmed0.matches("^(I|II|III|IV|\\d+)$");
        if (!groupMarker) return false;
        if ((semCell == null || semCell.isBlank()) || (lastCell == null || lastCell.isBlank())) {
            return unaccent1.contains("cac mon hoc") || unaccent1.contains("mo dun co so")
                || unaccent1.contains("mo dun chuyen mon") || unaccent1.contains("kien thuc")
                || unaccent1.contains("dai cuong");
        }
        return false;
    }

    private static String detectKnowledgeBlock(String marker, String unaccent1, String fallback) {
        String m = marker.replace(".", "").trim().toUpperCase(Locale.ROOT);
        if ("I".equals(m) || unaccent1.contains("mon hoc chung") || unaccent1.contains("dai cuong")) {
            return "GENERAL";
        }
        if ("1".equals(m) || unaccent1.contains("co so")) {
            return "FOUNDATION";
        }
        if ("II".equals(m) || "2".equals(m) || unaccent1.contains("chuyen mon")) {
            return "SPECIALIZED";
        }
        return fallback;
    }

    private static String resolveRowBlock(String name, Double enterpriseHours, String currentBlock) {
        String u = TextNormalizer.unaccent(name).toLowerCase(Locale.ROOT);
        if (nz(enterpriseHours) > 0 || u.contains("thuc tap tot nghiep") || u.contains("thuc tap doanh nghiep")) {
            return "INTERNSHIP";
        }
        return currentBlock;
    }

    public static int parseSemester(String raw) {
        if (raw == null || raw.isBlank()) return 1;
        String t = raw.trim().toUpperCase(Locale.ROOT).replace("HK", "").trim();
        return switch (t) {
            case "I", "1" -> 1;
            case "II", "2" -> 2;
            case "III", "3" -> 3;
            case "IV", "4" -> 4;
            case "V", "5" -> 5;
            case "VI", "6" -> 6;
            case "VII", "7" -> 7;
            case "VIII", "8" -> 8;
            default -> {
                try {
                    yield Math.max(1, Integer.parseInt(t));
                } catch (NumberFormatException ex) {
                    yield 1;
                }
            }
        };
    }

    private static String normalizeBlock(String raw) {
        if (raw == null || raw.isBlank()) return "SPECIALIZED";
        String u = raw.trim().toUpperCase(Locale.ROOT);
        return switch (u) {
            case "GENERAL", "FOUNDATION", "SPECIALIZED", "INTERNSHIP" -> u;
            default -> "SPECIALIZED";
        };
    }

    private static String normalizeGradeLevel(String raw) {
        String u = TextNormalizer.unaccent(raw).toLowerCase(Locale.ROOT);
        if (u.contains("trung cap")) return "Trung cấp";
        if (u.contains("cao dang")) return "Cao đẳng";
        if (u.contains("so cap")) return "Sơ cấp";
        return raw;
    }

    private static String titleCaseMajor(String raw) {
        if (raw == null || raw.isBlank()) return raw;
        if (!raw.equals(raw.toUpperCase(Locale.ROOT))) return raw;
        String lower = raw.toLowerCase(new Locale("vi", "VN"));
        return Character.toUpperCase(lower.charAt(0)) + lower.substring(1);
    }

    private static String stripTrailingDot(String s) {
        return s != null && s.endsWith(".") ? s.substring(0, s.length() - 1).trim() : s;
    }

    private static String stripExtension(String fileName) {
        if (fileName == null || fileName.isBlank()) return "Chương trình đào tạo mới";
        int dot = fileName.lastIndexOf('.');
        return dot > 0 ? fileName.substring(0, dot) : fileName;
    }

    private static String cellAt(List<String> cells, int index) {
        return index >= 0 && index < cells.size() ? cells.get(index) : "";
    }

    private static Double parseDoubleOrNull(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String normalized = raw.trim().replace(",", ".");
        try {
            return Double.parseDouble(normalized);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static Double parseDoubleOrZero(String raw) {
        Double v = parseDoubleOrNull(raw);
        return v == null ? 0d : Math.max(0d, v);
    }

    private static double nz(Double v) {
        return v == null ? 0d : Math.max(0d, v);
    }

    private static String fmt(Double v) {
        if (v == null) return "0";
        return Math.abs(v - Math.round(v)) < 0.001 ? String.valueOf(Math.round(v)) : String.valueOf(v);
    }

    private static String trimToNull(String v) {
        if (v == null) return null;
        String t = v.trim();
        return t.isEmpty() ? null : t;
    }
}
