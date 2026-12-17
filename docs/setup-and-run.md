# Cài đặt và chạy Portfolio trên Windows

Dự án gồm website HTML/CSS/JavaScript tĩnh, backend Java 21 + Spring Boot 4.1.3, Maven Wrapper và MongoDB. Hỗ trợ MongoDB Atlas; MongoDB local chỉ dùng khi MongoDB Community Server đã cài và chạy trên Windows được hỗ trợ. Không cần Node.js/npm. MongoDB Compass chỉ là ứng dụng client để xem dữ liệu, không thay cho MongoDB Server.

## Yêu cầu

- Windows 10/11 64-bit.
- JDK 21 trở lên. Kiểm tra bằng `java --version`.
- Python 3 để phục vụ website tĩnh qua HTTP. Kiểm tra bằng `python --version`.
- MongoDB Atlas, hoặc MongoDB Community Server trên Windows 11 x64. Tài liệu Community hiện liệt kê Windows 11 x64; dùng Atlas trên Windows 10.
- API key Gemini đã cấu hình trong backend chỉ cần cho câu hỏi cần tạo sinh. Câu trả lời cục bộ vẫn dùng được khi key/model không sẵn sàng.

Tải phần mềm từ [Eclipse Temurin JDK 21](https://adoptium.net/temurin/releases/?version=21), [Python cho Windows](https://www.python.org/downloads/windows/), [MongoDB Community Server](https://www.mongodb.com/try/download/community) và [MongoDB Compass](https://www.mongodb.com/try/download/compass). Không cài hoặc đổi quyền hệ thống nếu không cần thiết cho môi trường của bạn.

## Cấu hình MongoDB Atlas

1. Dùng cluster và project Atlas đang có. Tài khoản quản trị Atlas và database user của ứng dụng là hai loại tài khoản khác nhau.
2. Trong **Database Access**, xác nhận database user hiện có quyền đọc/ghi database ứng dụng.
3. Trong **Network Access**, xác nhận public IP của máy đã nằm trong IP Access List. Chỉ thay đổi mục này nếu Atlas báo địa chỉ hiện tại chưa được cho phép; không mở `0.0.0.0/0`.
4. Chọn **Connect → Drivers** để xem connection string. Giữ tên database đích `motelona_portfolio` hoặc tên database mà dự án đang dùng. Không gửi URI có thông tin đăng nhập qua chat, ảnh chụp hay Git.
5. Compass có thể dùng cùng URI để xem dữ liệu. Compass không cài MongoDB Server và không thay cho Atlas.

Trong file `.env`, URI có dạng sau; đây chỉ là ví dụ với chỗ trống, không phải URI thật:

```dotenv
MONGODB_URI=mongodb+srv://<database-user>:<encoded-password>@<cluster-host>/motelona_portfolio?retryWrites=true&w=majority&appName=<app-name>
```

Nếu password có `@`, `:`, `/`, `?` hoặc `#`, encode các ký tự đó trong phần password theo quy tắc URI. Atlas cần DNS SRV và kết nối TLS ra Internet; nếu mạng công ty chặn kết nối, hỏi quản trị mạng thay vì mở database ra Internet.

## File `.env` và Gemini

Launcher đọc file `Project/1/motelona-ai/backend/.env`; Spring Boot không tự đọc `.env`. Nếu file chưa có, tạo bản sao một lần từ mẫu:

```powershell
$backend = ".\Project\1\motelona-ai\backend"
$envFile = Join-Path $backend ".env"
if (-not (Test-Path -LiteralPath $envFile)) {
    Copy-Item (Join-Path $backend ".env.example") $envFile
}
```

Nếu `.env` đã tồn tại, giữ nguyên và không chép đè. Launcher chỉ chuyển `GEMINI_API_KEY_1` và cấu hình MongoDB/port/CORS vào tiến trình backend; không đọc key từ frontend. Model được cố định ở `gemini-4-hydrogen`. Mỗi câu cần tạo sinh dùng một request; lỗi 401/403/429 không thử key khác hoặc model khác. Khi Gemini không khả dụng, giao diện nêu mã HTTP an toàn nếu có và trả fallback cục bộ.

Tại ngày 15/12/2026, [tài liệu model chính thức](https://ai.google.dev/gemini-api/docs/models) liệt kê model ID này. [Bảng giá](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen) hiện liệt kê Free Tier $0 cho input/output và Standard Tier $1.50/triệu token input, $7.50/triệu token output. Điều kiện truy cập, quota và giá phụ thuộc project/tài khoản và có thể thay đổi. [Rate limit tính theo project](https://ai.google.dev/gemini-api/docs/rate-limits), nên thêm key trong cùng project không tăng quota. MoteLona không bật Google Search grounding hoặc billing.

Theo [điều khoản Gemini API](https://ai.google.dev/gemini-api/terms), nội dung gửi bằng dịch vụ miễn phí có thể được dùng để cung cấp, cải thiện và phát triển sản phẩm; người đánh giá có thể xem nội dung. Không gửi mật khẩu, API key, thông tin liên hệ riêng hay dữ liệu cá nhân/mật khác. History chỉ lưu khi người dùng bật; memory chỉ lưu khi đã bật và người dùng yêu cầu rõ.

Nếu API trả 401/403, hãy kiểm tra quyền model/API trong AI Studio cho project hiện tại. Nếu trả 429, dừng các lần thử lặp lại và kiểm tra hạn mức/quota của project. Không tạo key/project khác để né giới hạn và không tự bật billing.

## Chạy ứng dụng

Đảm bảo Atlas có thể truy cập từ máy hoặc MongoDB local đang nghe trên cổng 27017. Từ thư mục gốc repo, chạy:

```powershell
.\tools\start-motelona-local.ps1
```

Launcher đọc `.env`, đặt gốc tìm kiếm project, tự chạy MongoDB local nếu URI trỏ về localhost và chưa có tiến trình lắng nghe, khởi chạy backend bằng Maven Wrapper và phục vụ website bằng `python -m http.server`. Lần đầu wrapper tải Maven 3.10.3 và các thư viện Java nên có thể mất vài phút. Log ứng dụng được ghi ở `%LOCALAPPDATA%\MoteLona\log`.

Mặc định `MOTELONA_SEED_ENABLED=true`: backend tạo index, thêm seed vào collection trống và đồng bộ các trường mô tả công khai của riêng record MoteLona. Không xóa collection, history hoặc dự án khác. `CHAY_WEBSITE.cmd` chạy với `-SkipSeed`, nên dùng lệnh PowerShell trên nếu cần áp dụng đồng bộ seed vào MongoDB.

Địa chỉ sau khi chạy:

- Trang chủ: `http://127.0.0.1:5500/`
- Trang MoteLona: `http://127.0.0.1:5500/Project/1/motelona.html`
- Health/model: `http://127.0.0.1:8080/api/ai/health`
- Trạng thái MongoDB: `http://127.0.0.1:8080/api/portfolio/status`
- Portfolio công khai: `http://127.0.0.1:8080/api/portfolio/public`

Để dừng backend và website do launcher mở, chạy trong một PowerShell khác từ thư mục gốc:

```powershell
.\tools\stop-motelona-local.ps1
```

Lệnh dừng chỉ các PID được launcher ghi nhận và xác minh command line thuộc repo này; tiến trình dịch vụ đã có sẵn trước khi chạy launcher sẽ không bị dừng. Nếu đổi port, truyền cùng `-SitePort` và `-BackendPort` cho lệnh dừng.

Website tĩnh có nội dung dự phòng khi backend tắt; chat và dữ liệu động cần backend cùng MongoDB. Không mở trang bằng `file://` nếu muốn dùng chat. Để chỉ mở website tĩnh, chạy `python -m http.server 5500 --bind 127.0.0.1` tại thư mục gốc.

## Build và kiểm tra backend

Từ thư mục backend:

```powershell
Set-Location .\Project\1\motelona-ai\backend
.\mvnw.cmd -B clean verify
```

Maven Wrapper dùng phiên bản 3.10.3 và kiểm tra SHA-512. Bộ test không cần gửi request thật tới Gemini. Khi ứng dụng chạy, kiểm tra `/api/ai/health`, `/api/portfolio/status` có `connected: true` và `/api/portfolio/public` có mảng `projects`.

## Biến môi trường

| Biến | Ý nghĩa |
|---|---|
| `MONGODB_URI` | URI MongoDB local hoặc Atlas, kèm database đích. |
| `GEMINI_API_KEY_1` | Key Gemini hiện có; chỉ backend đọc. |
| `MOTELONA_PROJECT_ROOT` | Gốc project để tìm nội dung; launcher tự đặt. |
| `MOTELONA_CORS_ORIGINS` | Danh sách origin tường minh được gọi backend; mặc định gồm `localhost`/`127.0.0.1` cổng 5500 và 8000. |
| `MOTELONA_PORT` | Cổng backend; mặc định 8080. |
| `MOTELONA_SERVER_ADDRESS` | Địa chỉ bind backend; mặc định `127.0.0.1`. |
| `MOTELONA_SEED_ENABLED` | Mặc định `true`; tạo index, seed collection trống và đồng bộ bản ghi MoteLona. `false` bỏ qua các thao tác startup này. |

Launcher chuyển biến từ `.env` vào tiến trình Maven. Khi chạy `mvnw.cmd` trực tiếp, phải đặt các biến trong PowerShell trước khi khởi động. File mẫu không ghi key thật.

## Khắc phục sự cố

| Triệu chứng | Cách kiểm tra |
|---|---|
| `java` không nhận diện | Cài JDK 21+, mở PowerShell mới rồi chạy `java --version`. |
| Maven Wrapper tải thất bại | Kiểm tra kết nối mạng/proxy tới Apache Maven và Maven Central; không cần cài Maven riêng. |
| `python` không nhận diện | Cài Python 3 và bật PATH; kiểm tra `python --version`. |
| Cổng 5500/8080 bận | Đóng ứng dụng giữ cổng hoặc chạy launcher với port khác; đồng thời cập nhật CORS origin nếu đổi cổng website. Launcher không dừng tiến trình lạ. |
| MongoDB local `Connection refused` | Xác nhận MongoDB Community Server đang chạy; Compass không có nghĩa database server đang chạy. Kiểm tra `Test-NetConnection 127.0.0.1 -Port 27017`. |
| Atlas không kết nối | Kiểm tra URI, database user, DNS SRV/TLS và trạng thái cluster. Chỉ khi Atlas báo IP chưa được phép thì người quản lý mới cập nhật IP Access List hiện tại. |
| CORS | Dùng đúng scheme/host/port trong `MOTELONA_CORS_ORIGINS`, ví dụ `http://127.0.0.1:5500`. Wildcard bị từ chối. |
| Gemini HTTP 401/403 | Kiểm tra key đang có và quyền Gemini 4 Hydrogen/API trong AI Studio của cùng project. Fallback cục bộ vẫn được ghi rõ. |
| Gemini HTTP 429 | Xem quota/rate limit của project và đợi hạn mức phù hợp; backend không thử key khác. |
| Portfolio không có dự án | Kiểm tra database name trong URI và `MOTELONA_SEED_ENABLED`; seed chỉ bổ sung collection trống và cập nhật trường public của dự án MoteLona. |

Không gửi `.env`, URI Atlas hoặc log có thông tin nhạy cảm khi nhờ người khác xử lý lỗi.
