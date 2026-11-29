# Portfolio cá nhân và trợ lý MoteLona

Dự án gồm website portfolio tĩnh và MoteLona, một trợ lý hội thoại dành cho website. Giao diện dùng HTML, CSS và JavaScript; backend dùng Java 21, Spring Boot và MongoDB. Khi cần câu trả lời tổng hợp, backend có thể gọi Gemini API. Một số câu hỏi về portfolio được xử lý bằng dữ liệu và tìm kiếm cục bộ.

## Chức năng chính

- Hiển thị hồ sơ, học vấn, hoạt động, kỹ năng và dự án; website có nội dung HTML dự phòng khi backend không hoạt động.
- Cung cấp widget chat song ngữ, giải thích văn bản được chọn, tìm web khi người dùng chủ động yêu cầu, và điều hướng đến các mục được hỗ trợ.
- Đọc dữ liệu portfolio từ MongoDB; nhận form liên hệ; lưu lịch sử chat và bộ nhớ chỉ khi người dùng bật các lựa chọn tương ứng.
- Dùng câu trả lời cục bộ khi phù hợp hoặc khi dịch vụ AI không khả dụng.

## Công nghệ và yêu cầu

- Java 21 trở lên, Maven 3.x (bản đã kiểm tra: 3.10.0).
- MongoDB Community Server đang chạy trên máy; MongoDB Compass chỉ dùng để xem dữ liệu, không thay cho Server.
- Python 3 để phục vụ website tĩnh bằng HTTP.
- HTML, CSS, JavaScript; Spring Boot 4.1.3, Spring MVC, Spring Data MongoDB và Jakarta Validation.
- Gemini API là tùy chọn. Không cấu hình API key thì website và chức năng tìm kiếm cục bộ vẫn có thể chạy.

## Chạy nhanh trên Windows

Mở PowerShell tại thư mục dự án:

```powershell
if (-not (Test-Path .\Project\1\motelona-ai\backend\.env)) {
    Copy-Item .\Project\1\motelona-ai\backend\.env.example .\Project\1\motelona-ai\backend\.env
}
.\tools\start-motelona-local.ps1
```

Mở `http://127.0.0.1:5500/`. Launcher dùng cấu hình trong `backend/.env`, đặt gốc dự án cho backend và khởi chạy website. Nếu MongoDB đã được cài dạng Windows Service, hãy để service chạy. Script MongoDB đi kèm chỉ tìm máy chủ trong các thư mục cài đặt thông dụng; nếu không tìm thấy `mongod.exe`, hãy cài MongoDB Community Server trước.

Nếu `backend/.env` đã tồn tại, giữ nguyên tệp đó và chạy launcher; không sao chép lại `.env.example` lên trên cấu hình hiện có.

Để bật Gemini, điền `GEMINI_API_KEY_1`; có thể cấu hình thêm `GEMINI_API_KEY_2` làm khóa dự phòng và `GEMINI_API_KEY_3` cho bước trình bày câu trả lời. Các key là tùy chọn và chỉ được đọc ở backend. Tệp `.env` đã được loại khỏi Git; không chép key vào HTML hoặc JavaScript.

## Build và kiểm thử Java

```powershell
Set-Location .\Project\1\motelona-ai\backend
mvn clean verify
```

Backend cần MongoDB để chạy đầy đủ. URI mặc định là `mongodb://127.0.0.1:27017/motelona_portfolio`; có thể đổi bằng `MONGODB_URI`. Các collection và dữ liệu khởi tạo được quản lý trong mã Java và `src/main/resources/portfolio-seed.json`.

## Cấu trúc chính

```text
index.html, assets/                 Portfolio chính
Project/1/motelona.html              Trang chi tiết MoteLona
Project/1/motelona-ai/frontend/      Widget chat
Project/1/motelona-ai/backend/       Backend Java và kiểm thử
Project/1/motelona-ai/database/      Ghi chú về dữ liệu
tools/                               Script chạy cục bộ trên Windows
docs/                                Hướng dẫn, sơ đồ và báo cáo đồ án
```

## Tài liệu

- [Lộ trình đọc tài liệu](docs/README.md)
- [Cài đặt, cấu hình và xử lý sự cố](docs/setup-and-run.md)
- [Kiến trúc AI, Java và các API](docs/ai-architecture.md)
- [MongoDB và luồng dữ liệu](docs/mongodb-data-guide.md)
- [Sơ đồ thư mục](docs/project-map.md)
- [Nhật ký kiểm tra và hoàn thiện](docs/NHẬT_KÝ_HOÀN_THIỆN.md)
- [Báo cáo đồ án Java MoteLona](docs/Bao_cao_do_an_Java_MoteLona.docx)

Nếu backend không kết nối được, kiểm tra MongoDB Server ở cổng 27017, backend ở cổng 8080 và `MONGODB_URI`. Khi widget báo không cấu hình backend, mở website qua HTTP bằng launcher thay vì mở trực tiếp tệp HTML. Các bước chẩn đoán khác có trong [hướng dẫn chạy](docs/setup-and-run.md).
