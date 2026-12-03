/**
 * Nhận biết một chuỗi có phải tiếng Việt có dấu.
 *
 * Dùng để quyết định có được hiển thị nguyên văn `message` của BE hay không:
 * BE hay trả thông điệp kỹ thuật tiếng Anh (vd "Invalid request",
 * "dateOfBirth: must not be null") — không được để lọt ra giao diện.
 */
const VIETNAMESE_CHAR =
  /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

export function isVietnameseText(text: string): boolean {
  return VIETNAMESE_CHAR.test(text);
}
