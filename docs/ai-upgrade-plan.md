# Kế hoạch và trạng thái nâng cấp AI MoteLona

## Mục tiêu

Trả lời tự nhiên, đúng bằng chứng Portfolio và dễ hiểu; gọi Gemini khi cần tổng hợp; giữ local fallback cho lỗi dịch vụ; không để lộ cấu hình nội bộ hoặc dữ liệu nhạy cảm.

## Cấu hình và luồng đã triển khai

- Model cố định `gemini-4-hydrogen` qua Google Gemini Developer API `generateContent`.
- Dùng lại `GEMINI_API_KEY_1` trong backend `.env`. Key không được chuyển tới frontend, log, health response hoặc tài liệu.
- Mỗi câu trả lời tạo sinh gọi model một lần. Không có bước Gemini để viết lại, thử key dự phòng hoặc chuyển sang model khác.
- Khi Gemini trả HTTP error/timeout, backend ghi mã HTTP an toàn nếu có, trả câu trả lời cục bộ có nhãn và không đưa payload lỗi thô ra client.
- Lời chào, FAQ và dữ kiện có đáp án cục bộ tiếp tục được xử lý tại chỗ. Câu hỏi liệt kê dự án chỉ dùng dữ liệu dự án đã công khai.
- Tìm kiếm Markdown/DOCX theo allow-list; chỉ tìm mã nguồn khi người dùng hỏi về kỹ thuật. File `.env`, credentials, tệp Word tạm và thư mục build/dependency bị loại.
- Frontend chuẩn hóa xuống dòng và Unicode, hiển thị Markdown giới hạn bằng DOM node/text node. Liên kết chỉ cho phép HTTP/HTTPS; không chèn HTML model bằng `innerHTML`.
- History và memory vẫn gắn với session; history cần bật riêng, memory cần bật và yêu cầu ghi nhớ rõ.

## Giới hạn runtime

- Backend chờ tối đa 20 giây cho một request Gemini; tìm web và đọc trang có giới hạn riêng. Thời gian chờ là giới hạn kỹ thuật, không phải cam kết phản hồi.
- Output token budget được đặt theo loại yêu cầu trong `ModelPromptBuilder`; đó là giới hạn nội bộ của API, không nên được nhắc trong câu trả lời thông thường.
- `/api/ai/health` xác nhận model ID và trạng thái key đã nạp, nhưng chỉ request thật mới xác nhận quyền model/quota của project.
- Hạn mức có thể đổi. Free Tier có thể xử lý dữ liệu gửi lên theo điều khoản khác Standard Tier. Xem [kiến trúc AI](ai-architecture.md) và [hướng dẫn chạy](setup-and-run.md) để đọc nguồn Google chính thức về quyền truy cập, giới hạn, giá và dữ liệu.

## Rà soát tiếp theo

Khi đổi prompt, retrieval hoặc UI, giữ các điều kiện sau:

1. Câu hỏi dự án lấy tên/mô tả từ dự án public và không trộn hồ sơ, tài liệu cấu hình hoặc ghi chú nội bộ.
2. Câu hỏi DOCX/Markdown chỉ gửi các đoạn liên quan; không gửi thông tin cá nhân riêng hoặc secret.
3. Fallback nói rõ khi Gemini không trả lời; không giả vờ rằng đó là nội dung Gemini.
4. Tìm web chỉ chạy khi người dùng chủ động bật/yêu cầu, và chỉ hiển thị nguồn được backend trả về.
5. Thay đổi MongoDB không xóa collection hoặc dữ liệu history/memory; seed chỉ nạp collection trống và đồng bộ các trường public đã được chọn của record MoteLona.

Kết quả build/test/runtime mới nhất được ghi trong [nhật ký hoàn thiện](NHẬT_KÝ_HOÀN_THIỆN.md).
