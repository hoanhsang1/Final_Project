package com.mems.service;

import com.mems.exception.AppException;
import com.mems.exception.ErrorCode;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Lưu 1 ảnh/sự cố trên máy chủ. Tên file do server sinh (UUID) để không đoán
 * được và không lộ tên gốc của người dùng.
 */
@Component
public class PhotoStorage {
    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final Set<String> TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Pattern SAFE_NAME =
        Pattern.compile("^[0-9a-fA-F-]{36}\\.(jpg|jpeg|png|webp)$");

    private final Path root;

    public PhotoStorage(Environment env) {
        root = Paths.get(env.getProperty("FACILITY_UPLOAD_DIR", "uploads/facility"))
            .toAbsolutePath().normalize();
    }

    /** Lưu ảnh và trả đường dẫn công khai để FE hiển thị. */
    public String save(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Ảnh tải lên bị rỗng");
        }
        if (file.getSize() > MAX_BYTES) throw new AppException(ErrorCode.PHOTO_TOO_LARGE);
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (!TYPES.contains(contentType)) throw new AppException(ErrorCode.INVALID_PHOTO_TYPE);
        String extension = switch (contentType) {
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> "jpg";
        };
        String fileName = UUID.randomUUID() + "." + extension;
        try {
            Files.createDirectories(root);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, root.resolve(fileName).normalize(), StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException ex) {
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION, "Không lưu được ảnh");
        }
        return "/api/facility-files/" + fileName;
    }

    /** Đường dẫn file hợp lệ; tên lạ/không tồn tại → PHOTO_NOT_FOUND. */
    public Path resolve(String fileName) {
        if (fileName == null || !SAFE_NAME.matcher(fileName).matches()) {
            throw new AppException(ErrorCode.PHOTO_NOT_FOUND);
        }
        Path path = root.resolve(fileName).normalize();
        if (!path.startsWith(root) || !Files.isRegularFile(path)) {
            throw new AppException(ErrorCode.PHOTO_NOT_FOUND);
        }
        return path;
    }

    public static String contentType(String fileName) {
        String lower = fileName.toLowerCase(Locale.ROOT);
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".webp")) return "image/webp";
        return "image/jpeg";
    }
}
