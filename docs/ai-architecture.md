# Kiến trúc MoteLona và model Gemini

MoteLona là widget song ngữ cho Portfolio. Website tĩnh dùng HTML/CSS/JavaScript; backend dùng Java 21, Spring Boot 4.1.3 và MongoDB. Hướng dẫn chạy trên Windows và kết nối Atlas nằm trong [setup-and-run.md](setup-and-run.md).

## Luồng xử lý

~~~mermaid
flowchart LR
  USER[Người dùng] --> UI[Widget motelona.js]
  UI --> API[ChatV1Controller / AiController]
  API --> GUARD[ScopeGuard]
  GUARD -->|Ngoài phạm vi| OUT[Trả lời nhắc phạm vi]
  GUARD -->|Hợp lệ| ROUTE[AiChatService]
  ROUTE --> PAGE[Ngữ cảnh trang hiện tại]
  ROUTE --> DB[PortfolioService]
  ROUTE --> FILES[ProjectFileSearchService]
  ROUTE --> SEARCH[LocalSearchService · TF-IDF]
  ROUTE -->|Có đáp án cục bộ rõ| LOCAL[LocalAiEngine]
  ROUTE -->|Cần tổng hợp| MODEL[GeminiModelService]
  MODEL -->|Một request thành công| OUT
  MODEL -->|Lỗi · từ chối · timeout| FALLBACK[LocalAiEngine + mã lỗi an toàn]
  FALLBACK --> OUT
  ROUTE -->|Tìm web được yêu cầu| WEB[WebResearchService]
  WEB --> ROUTE
  ROUTE -->|History/memory theo consent| MEMORY[MongoDB]
  LOCAL --> OUT
  OUT --> UI
~~~

Backend kiểm tra phạm vi trước khi truy xuất. Lời chào và một số câu hỏi thường gặp được xử lý cục bộ. Câu hỏi về danh sách dự án chỉ dùng các dự án đã công khai. Khi cần tổng hợp, prompt chỉ nhận câu hỏi cùng những đoạn Portfolio/tài liệu phù hợp; tìm mã nguồn chỉ chạy khi người dùng hỏi rõ về kỹ thuật.

## Gemini 4 Hydrogen

- Model cố định là `gemini-4-hydrogen`, gọi Google Gemini Developer API qua `generateContent`.
- Backend dùng `GEMINI_API_KEY_1` đã có trong `Project/1/motelona-ai/backend/.env`. Launcher chỉ chuyển key này vào tiến trình Java; key không nằm trong frontend, health response hay log.
- Mỗi câu trả lời cần tạo sinh gửi một request. Backend không gọi model lần hai để viết lại, không thử key khác sau HTTP 401/403/429 và không tự chuyển model.
- Khi Gemini từ chối hoặc không phản hồi, backend dùng local fallback nếu có; giao diện ghi rõ đây là câu trả lời cục bộ và hiện mã HTTP khi có. Nội dung thô từ lỗi Google không được gửi ra trình duyệt.
- `/api/ai/health` báo model và trạng thái key đã được nạp. `apiKeyConfigured=true` không xác nhận Google đã cấp quyền cho model hoặc quota còn dùng được.
- Nếu gặp HTTP 401/403, kiểm tra quyền model và API trong Google AI Studio cho đúng project/key hiện tại. HTTP 429 báo giới hạn hoặc quota; đợi hạn mức phù hợp rồi thử lại. Không tạo key/project khác để lách quota và không tự bật billing.
- Một request model có timeout tối đa 20 giây. Đây là giới hạn chờ của backend, không phải cam kết thời gian phản hồi. Tìm web có thời gian chờ riêng.

### Quyền truy cập, dữ liệu và chi phí

Tại ngày 15/12/2026, tài liệu model chính thức liệt kê đúng model ID `gemini-4-hydrogen`. Quyền dùng thực tế vẫn phụ thuộc project và điều kiện Google áp dụng. Kiểm tra [danh sách model Gemini](https://ai.google.dev/gemini-api/docs/models) và [hạn mức API](https://ai.google.dev/gemini-api/docs/rate-limits) trước khi triển khai. Hạn mức RPM/TPM/RPD tính theo project; thêm nhiều key trong cùng project không làm tăng quota.

Trang giá hiện liệt kê Gemini 4 Hydrogen ở Free Tier với giá $0 cho input/output; Standard Tier liệt kê $1.50/triệu token input và $7.50/triệu token output. Giá, hạn mức, khả năng truy cập và điều kiện tài khoản có thể đổi; hãy kiểm tra [bảng giá Gemini API](https://ai.google.dev/gemini-api/docs/pricing#gemini-4-hydrogen) trước khi dùng. MoteLona không bật Google Search grounding. Tính năng grounding có điều kiện và chi phí riêng.

Theo [điều khoản Gemini API](https://ai.google.dev/gemini-api/terms), nội dung gửi bằng dịch vụ miễn phí có thể được Google dùng để cung cấp, cải thiện và phát triển sản phẩm; người đánh giá có thể xem nội dung đó. Không gửi mật khẩu, API key, dữ liệu cá nhân nhạy cảm hoặc thông tin mật. Chat history và memory của MoteLona là lựa chọn riêng; history chỉ được lưu khi bật, memory chỉ dùng sau khi bật và yêu cầu ghi nhớ rõ.

## Bằng chứng và fallback

| Thành phần | Vai trò hiện tại |
|---|---|
| `ScopeGuard` | Chặn câu hỏi ngoài phạm vi Portfolio/dự án trừ khi người dùng chủ động bật tìm web. |
| `PortfolioService` | Đọc dữ liệu Portfolio công khai và lịch sử đã được cho phép; dự án được đồng bộ từ seed. |
| `LocalSearchService` | Tìm đoạn liên quan trong nội dung website bằng TF-IDF, cosine similarity và so khớp từ. |
| `ProjectFileSearchService` | Tìm trong Markdown/DOCX; bỏ qua mã nguồn khi câu hỏi không yêu cầu kỹ thuật. |
| `ModelPromptBuilder` | Gửi câu hỏi và evidence liên quan; hướng dẫn model trả lời tự nhiên, đúng ngôn ngữ và không để lộ nhãn truy xuất. |
| `GeminiModelService` | Gọi model Gemini 4 Hydrogen một lần bằng key backend hiện có; chỉ ghi mã HTTP an toàn khi lỗi. |
| `LocalAiEngine` | Trả lời lời chào, FAQ, glossary và câu hỏi có bằng chứng cục bộ; làm fallback khi model không khả dụng. Đây là luật và tìm văn bản, không phải local LLM. |
| `MemoryService` | Lưu memory riêng theo session khi người dùng bật và chủ động yêu cầu. |
| `ActionRouter` | Chuyển tới các section/page cho phép; model không được tự tạo URL điều hướng. |

Danh sách tệp tìm kiếm được giới hạn ở README, trang Portfolio, `docs/`, `Project/1/motelona-ai/`, `tools/` và một số thư mục cấu hình/tài liệu được cho phép. DOCX được đọc phần văn bản, không đọc ảnh. `.env`, tệp tạm Word `~$`, credential và thư mục build/dependency bị loại. Dịch vụ giới hạn 1.000 file, 2 MB mỗi file, 10 MB corpus và cache 5 phút.

Frontend hiển thị đoạn chat bằng DOM node và text node, không chèn trực tiếp HTML từ model. Markdown được hỗ trợ giới hạn cho đoạn văn, tiêu đề, danh sách, in đậm, in nghiêng, inline code và liên kết HTTP/HTTPS đã kiểm tra. Kết quả web chỉ hiển thị khi backend trả nguồn thực.

## Endpoint

| Method | Đường dẫn | Mục đích |
|---|---|---|
| GET | `/api/ai/health` | Model, trạng thái key đã nạp, fallback và tìm web. |
| POST | `/api/v1/chat` | Hợp đồng chat versioned mà widget dùng. |
| POST | `/api/ai/chat` | Chat theo page context, history và consent. |
| POST | `/api/ai/explain` | Giải thích đoạn văn/thuật ngữ được chọn. |
| POST | `/api/ai/search` | Tìm trong nội dung website được gửi lên. |
| GET | `/api/ai/search/web?query=...` | Tìm nguồn web công khai khi được yêu cầu. |
| GET/POST/DELETE | `/api/ai/memories` | Đọc, thêm hoặc xóa memory theo session. |
| GET/DELETE | `/api/ai/history/{sessionId}` | Đọc/xóa history đã bật. |
| GET | `/api/ai/export/{sessionId}` | Xuất history và memory của session. |
| GET | `/api/portfolio/status` | Trạng thái kết nối MongoDB. |
| GET | `/api/portfolio/public` | Dữ liệu Portfolio công khai và số lượng mục tri thức; không trả nội dung tri thức. |
| POST | `/api/portfolio/contact` | Lưu form liên hệ. |

## Dữ liệu Portfolio và MongoDB

`portfolio-seed.json` là nguồn khởi tạo. Khi seed bật, backend tạo index, nạp seed vào collection trống và đồng bộ các trường mô tả công khai của riêng dự án MoteLona; không xóa collection, history hay dự án khác. Trang chủ, trang chi tiết và `/api/portfolio/public` hiển thị một dự án công khai: **MoteLona — Trợ lý AI cho website**.

Các collection và luồng đọc/ghi được mô tả trong [mongodb-data-guide.md](mongodb-data-guide.md). MongoDB Atlas được hỗ trợ; MongoDB local chỉ dùng khi MongoDB Community Server đã cài trên Windows được hỗ trợ. MongoDB Compass là client xem dữ liệu, không thay cho server.

Không dùng Ollama, local LLM, model file, inference server, training/fine-tuning, embedding model hoặc vector database.
