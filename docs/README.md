# Học dự án MoteLona

Nếu bạn mới mở dự án, hãy đọc theo thứ tự này. Không cần hiểu hết Java hay MongoDB trước khi bắt đầu.

## Lộ trình đọc

1. [Cài đặt và chạy website](setup-and-run.md) — chuẩn bị JDK/Python, chạy website và backend, chọn MongoDB local hoặc Atlas.
2. [MongoDB: dữ liệu được lưu ra sao](mongodb-data-guide.md) — xem dữ liệu đi từ trình duyệt vào database và ngược lại.
3. [Sơ đồ thư mục](project-map.md) — tìm HTML, JavaScript, Java và cấu hình.
4. [Kiến trúc trợ lý AI](ai-architecture.md) — theo dõi một câu hỏi từ lúc gửi đến lúc nhận câu trả lời và xem các endpoint.
5. [Báo cáo đồ án Java MoteLona](Bao_cao_do_an_Java_AI.docx) — báo cáo học phần về kiến trúc, triển khai, MongoDB và kiểm thử.
6. [DOCX hướng dẫn chạy website giới thiệu bản thân](Huong_dan_chay_website_gioi_thieu_ban_than.docx) — các bước cài đặt, cấu hình và kiểm tra trên Windows.
7. [Nhật ký hoàn thiện](NHẬT_KÝ_HOÀN_THIỆN.md) — phạm vi rà soát, kết quả kiểm tra và các giới hạn đã biết.
8. [Kế hoạch nâng cấp AI](ai-upgrade-plan.md) — phạm vi thay đổi, tiêu chí hoàn thành và thứ tự triển khai.
9. [Prompt giao Codex hoàn thiện repo](prompt-codex-hoan-thien.md) — yêu cầu Codex cấu hình Gemini 4 Hydrogen bằng key hiện có và đồng bộ website, DOCX, Markdown.

## Bản đồ hoạt động

~~~mermaid
flowchart LR
  Browser[Trình duyệt]
  Page[Portfolio HTML CSS JS]
  Widget[Widget MoteLona]
  API[Backend Java Spring Boot]
  Mongo[(MongoDB)]
  Model[Gemini 4 Hydrogen · one request]

  Browser --> Page
  Browser --> Widget
  Page -->|GET Portfolio| API
  Widget -->|Chat, history, memory| API
  API -->|Đọc và ghi| Mongo
  API -->|Câu hỏi và evidence liên quan| Model
~~~

Portfolio được đọc từ MongoDB khi backend hoạt động. File portfolio-seed.json chỉ cung cấp dữ liệu ban đầu cho database trống. Khi API không kết nối được, website còn nội dung HTML làm bản dự phòng.

## Ba nơi cần nhớ

- Giao diện Portfolio: index.html và assets/.
- Giao diện trợ lý: Project/1/motelona-ai/frontend/.
- Đọc/ghi dữ liệu: Project/1/motelona-ai/backend/src/main/java/ và MongoDB.

Mỗi dự án nên dùng database riêng. Cài MongoDB Compass không tự cài hoặc khởi động MongoDB Server. Nếu dùng Atlas, backend đọc URI từ `backend/.env`; không đưa URI hoặc khóa Gemini vào frontend hay GitHub.

