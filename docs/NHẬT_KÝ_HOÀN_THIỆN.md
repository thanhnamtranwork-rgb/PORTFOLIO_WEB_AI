# Nhật ký hoàn thiện MoteLona

Ngày cập nhật: 15/12/2026

## Thay đổi đã thực hiện

- Cố định Gemini model ID `gemini-4-hydrogen`; backend chỉ dùng `GEMINI_API_KEY_1`, gửi một request `generateContent`, không thử key/model khác. Lỗi provider được trả kèm trạng thái HTTP an toàn khi có và dùng local fallback.
- Tách câu hỏi tài liệu khỏi context hồ sơ, trang, history và memory; tìm trong Markdown/DOCX qua allow-list, loại đường dẫn và metadata cá nhân/credentials. Nếu Gemini không phản hồi, trả đoạn trích cục bộ và ghi rõ chưa được AI tổng hợp.
- Đồng bộ copy song ngữ của Portfolio, trang MoteLona, seed và tài liệu vận hành theo hành vi hiện tại. Mô tả dự án nêu rõ mỗi câu cần tổng hợp chỉ gửi một request Gemini và fallback cục bộ được đánh dấu. Cập nhật hướng dẫn start/stop trên Windows và kết nối Atlas; không thay URI/key trong `.env`.
- Cập nhật báo cáo đồ án và hướng dẫn chạy dạng DOCX. Không khôi phục `docs/Motelona_AI_video_review.docx` vì tệp này đã bị xóa trước khi bắt đầu công việc.
- Launcher ghi nhận PID của tiến trình do chính nó chạy; script stop xác minh workspace/command line trước khi dừng. Cổng 5500 đang do một Python server có sẵn phục vụ đúng website; launcher không nhận quyền sở hữu và stop không dừng tiến trình đó.

## Kiểm chứng

- `mvnw.cmd -B clean verify`: **PASS** — 65 test, 0 failure, 0 error, 0 skipped; biên dịch theo Java 21 trên JDK 27.0.1.1.
- Runtime **PASS**: backend up; health khai báo `gemini-4-hydrogen`, key đã cấu hình; MongoDB Atlas `connected=true`; public API trả một dự án MoteLona.
- Static site **PASS** qua HTTP: trang chủ, trang MoteLona, JS và CSS trả 200.
- Consent **PASS**: history và memory tắt trong lần kiểm tra; session thử nghiệm có 0 bản ghi history/memory.
- DOCX/Markdown retrieval **PASS ở bộ test**: cả hai định dạng có thể được tìm; file path và metadata riêng tư không xuất hiện trong passages. Câu hỏi tài liệu chỉ đưa passages phù hợp vào prompt.
- Gemini generation **BLOCKED**: câu hỏi tổng hợp tài liệu đã gửi một request thật. Gemini không trả nội dung trong giới hạn chờ và không có HTTP status; API trả `aiPowered=false`, `source=local-knowledge-fallback`. Không thử key/model khác; quyền/quota Gemini chưa được xác nhận. Một gợi ý danh sách dự án ban đầu rơi vào fallback trước khi hoàn thiện nhận diện câu hỏi; sau khi sửa, kiểm tra lại hiển thị đúng một dự án MoteLona bằng xử lý cục bộ, không gửi thêm request Gemini.
- Site **PASS** sau cập nhật: nội dung card lấy từ Atlas nói rõ một request Gemini và fallback có nhãn; history/memory đều tắt và session thử nghiệm có 0 bản ghi.
- Atlas được mở chỉ để xác nhận cluster sẵn sàng. Không thay IP Access List, credential, billing hay cấu hình truy cập.

## Tệp đầu ra

- [Báo cáo đồ án Java AI](Bao_cao_do_an_Java_AI.docx)
- [Hướng dẫn chạy website](Huong_dan_chay_website_gioi_thieu_ban_than.docx)
- [Hướng dẫn setup và chạy](setup-and-run.md)
- [Kiến trúc AI](ai-architecture.md)
- [Hướng dẫn dữ liệu MongoDB](mongodb-data-guide.md)
