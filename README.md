# Portfolio cá nhân và trợ lý MoteLona

Dự án gồm website Portfolio dạng tĩnh và MoteLona, trợ lý hội thoại chạy bằng Java. Giao diện dùng HTML, CSS và JavaScript; backend dùng Java 21, Spring Boot 4.1.3 và MongoDB. Câu hỏi thường gặp được trả lời cục bộ; khi cần tổng hợp, backend gửi một request tới model cố định `gemini-4-hydrogen` bằng key Gemini đã cấu hình ở backend.

## Chức năng

- Hiển thị hồ sơ, học vấn, kinh nghiệm, kỹ năng và dự án; có nội dung HTML dự phòng khi backend chưa chạy.
- Cung cấp widget chat song ngữ, giải thích văn bản, tìm web khi người dùng chủ động yêu cầu và điều hướng tới các mục được hỗ trợ.
- Đọc portfolio từ MongoDB, nhận form liên hệ và chỉ lưu lịch sử chat/bộ nhớ khi người dùng bật lựa chọn tương ứng.
- Giữ Gemini API key trong backend; khi Gemini bị từ chối hoặc giới hạn, MoteLona báo trạng thái và dùng local fallback, không thử key/model khác.

## Yêu cầu

- Windows 10/11 64-bit.
- JDK 21 trở lên. Dự án có Maven Wrapper nên không cần cài Maven riêng; lần đầu wrapper tải Apache Maven 3.10.3 và kiểm tra SHA-512.
- Python 3 để phục vụ website tĩnh qua HTTP.
- MongoDB Atlas URI có sẵn trong `backend/.env`, hoặc MongoDB Community Server đang chạy trên Windows 11 x64. Trên Windows 10, dùng Atlas; Compass chỉ là ứng dụng xem dữ liệu.
- Gemini API key chỉ cần khi muốn bật câu trả lời tạo sinh. Backend dùng `GEMINI_API_KEY_1`; không cần Node.js/npm.

MongoDB Compass chỉ là ứng dụng client, không thay cho MongoDB Server. Xem [hướng dẫn chạy và kết nối Atlas](docs/setup-and-run.md) để cài các yêu cầu.

## Chạy nhanh trên Windows

Mở PowerShell tại thư mục gốc dự án. Nếu chưa có cấu hình cục bộ, tạo `.env` một lần:

```powershell
$backend = ".\Project\1\motelona-ai\backend"
$envFile = Join-Path $backend ".env"
if (-not (Test-Path $envFile)) {
    Copy-Item (Join-Path $backend ".env.example") $envFile
}
```

Để chạy với MongoDB local, khởi động MongoDB Community Server dưới dạng Windows Service hoặc chạy script nếu đã giải nén `mongod.exe` vào thư mục cài được hỗ trợ:

```powershell
.\tools\start-mongodb-local.ps1
.\tools\start-motelona-local.ps1
```

Để chạy bằng Atlas, giữ URI hiện có trong `backend/.env` hoặc cấu hình URI của cụm Atlas nếu đây là máy mới; không ghi URI vào Git hay website. Launcher chỉ tự khởi động MongoDB local khi URI trỏ về localhost. Mặc định seed bật: backend tạo index, nạp seed vào collection trống và đồng bộ mô tả công khai của dự án MoteLona.

Website mở tại `http://127.0.0.1:5500/`; trang MoteLona tại `http://127.0.0.1:5500/Project/1/motelona.html`. Lần chạy đầu cần mạng để tải Maven và thư viện Java, nên có thể mất vài phút. Hướng dẫn đầy đủ nằm trong [docs/setup-and-run.md](docs/setup-and-run.md).

Để dừng các tiến trình do launcher khởi chạy, chạy `.	ools\stop-motelona-local.ps1` trong PowerShell tại thư mục gốc. Lệnh chỉ dừng PID đã ghi nhận và xác minh thuộc launcher của repo này.

Nếu `backend/.env` đã tồn tại, giữ nguyên tệp đó; không chép đè `.env.example` lên cấu hình hiện tại. `.env` đã được Git bỏ qua. Không chép API key hoặc database password vào HTML, JavaScript, DOCX hay GitHub.

## Build và kiểm tra Java

```powershell
Set-Location .\Project\1\motelona-ai\backend
.\mvnw.cmd -B clean verify
```

`verify` chạy bộ kiểm thử Java. Backend khi chạy đầy đủ cần MongoDB; URI mặc định là `mongodb://127.0.0.1:27017/motelona_portfolio`, có thể đặt URI Atlas qua `MONGODB_URI`. Collection và seed được quản lý trong mã Java và `src/main/resources/portfolio-seed.json`.

## Cấu trúc

```text
index.html, assets/                 Website giới thiệu bản thân
Project/1/motelona.html              Trang chi tiết MoteLona
Project/1/motelona-ai/frontend/      Widget chat
Project/1/motelona-ai/backend/       Backend Java, Maven Wrapper và kiểm thử
Project/1/motelona-ai/database/      Ghi chú MongoDB
tools/                               Script chạy website/backend/MongoDB cục bộ
docs/                                Hướng dẫn, báo cáo, kiến trúc và prompt Codex
```

## Tài liệu

- [Lộ trình đọc dự án](docs/README.md)
- [Cài đặt và chạy website trên Windows; cấu hình MongoDB local/Atlas và Gemini](docs/setup-and-run.md)
- [Hướng dẫn MongoDB và luồng dữ liệu](docs/mongodb-data-guide.md)
- [Kiến trúc AI và API](docs/ai-architecture.md)
- [Sơ đồ thư mục](docs/project-map.md)
- [Báo cáo đồ án Java MoteLona](docs/Bao_cao_do_an_Java_AI.docx)
- [DOCX hướng dẫn chạy website giới thiệu bản thân](docs/Huong_dan_chay_website_gioi_thieu_ban_than.docx)
- [Prompt giao Codex hoàn thiện website, chatbot Gemini 4 Hydrogen và tài liệu](docs/prompt-codex-hoan-thien.md)
- [Nhật ký rà soát và hoàn thiện](docs/NHẬT_KÝ_HOÀN_THIỆN.md)

Các địa chỉ kiểm tra backend khi đang chạy:

- `http://127.0.0.1:8080/api/ai/health`
- `http://127.0.0.1:8080/api/portfolio/status`
- `http://127.0.0.1:8080/api/portfolio/public`

Nếu backend không kết nối được, kiểm tra MongoDB và `MONGODB_URI`. Nếu widget không có backend, mở trang qua launcher thay vì mở tệp HTML trực tiếp. Chi tiết xử lý sự cố có trong [hướng dẫn chạy](docs/setup-and-run.md).
