# Prompt giao Codex hoàn thiện Portfolio_Web

## Cách dùng

Mở đúng workspace `C:\TREE\Portfolio_Web` trong Codex, tạo một yêu cầu mới và dán toàn bộ phần **Prompt thực thi** bên dưới. Prompt yêu cầu Codex tự kiểm tra, sửa mã và tài liệu trong repo, rồi báo kết quả có bằng chứng.

## Prompt thực thi

~~~text
Bạn là Codex đang làm việc trực tiếp trong workspace C:\TREE\Portfolio_Web. Hãy hoàn thành công việc bằng cách kiểm tra và sửa repository. Đừng chỉ lập kế hoạch, viết một prompt khác hoặc dừng ở phần hướng dẫn.

MỤC TIÊU
1. Dùng Gemini 4 Hydrogen (`gemini-4-hydrogen`) làm model chính cho chatbot.
2. Tiếp tục dùng Gemini API key đã được cấu hình cho chatbot hiện tại. Giữ nguyên key và vị trí lưu key; không tạo key mới, không yêu cầu người dùng gửi lại key, không in hoặc ghi giá trị key ra bất kỳ đâu.
3. Làm câu trả lời của chatbot tự nhiên bằng tiếng Việt, chính xác theo dữ liệu và không lộ thông tin kỹ thuật nội bộ.
4. Làm cho thông tin về Portfolio và MoteLona thống nhất giữa website, MongoDB/seed, mọi file Markdown và mọi file DOCX trong phạm vi dự án.
5. Đảm bảo hướng dẫn cài đặt, chạy website và kết nối MongoDB phù hợp với Windows và repo thực tế.
6. Không sử dụng Ollama hoặc model chạy cục bộ vì máy của người dùng yếu.

QUY TẮC BẮT BUỘC
- Đọc `AGENTS.md`, chỉ dẫn repo, `README.md`, toàn bộ `docs/`, mọi DOCX/Markdown liên quan, mã website, frontend chat, backend Java, cấu hình, launcher, MongoDB seed và trạng thái thay đổi hiện có trước khi sửa.
- Người dùng yêu cầu Codex thực hiện công việc trong workspace này. Không chuyển nhiệm vụ sang Copilot, không yêu cầu người dùng dán prompt vào Copilot.
- Giữ nguyên mọi thay đổi có sẵn không liên quan. Không xóa dữ liệu, collection, lịch sử, file người dùng; không reset repo, không force-push, không mở MongoDB ra Internet hoặc thay quyền Atlas/GitHub.
- Không dừng lại chỉ để hỏi lựa chọn triển khai thông thường; tự chọn phương án nhỏ nhất, nhất quán với yêu cầu. Chỉ dừng ở phần bị chặn bởi thông tin đăng nhập, quyền tài khoản, IP Access List hoặc quyết định bên ngoài mà Codex không thể thực hiện.
- Nếu Git báo thư mục có ownership không tin cậy, không sửa cấu hình global và không để lỗi Git ngăn việc đọc/sửa file; tiếp tục công việc không cần Git, rồi ghi lại giới hạn đó.
- Không suy đoán thông tin cá nhân, học vấn, kinh nghiệm, kỹ năng, dự án, URL hay tính năng. Dùng dữ liệu Portfolio công khai và code thực tế làm căn cứ. Nếu thông tin không có bằng chứng, ghi rõ là chưa có dữ liệu.
- Không đưa API key, mật khẩu, URI MongoDB có thông tin đăng nhập, session, IP cá nhân hoặc dữ liệu liên hệ riêng vào mã, prompt, log, báo cáo, DOCX, Markdown hoặc Git.

1. GEMINI 4 HYDROGEN VÀ KEY ĐANG CÓ
- Tìm cấu hình model và cách backend lấy Gemini key. Đặt model chính xác là `gemini-4-hydrogen`, sử dụng lại key Gemini đang có trong cấu hình backend hiện tại. Giữ nguyên key, không thay bằng key giả, không chuyển key sang frontend và không tạo thêm bước yêu cầu key mới.
- Dùng cấu hình backend/environment hiện có. Không ghi key vào `application.yml`, JSON seed, JavaScript, HTML, prompt, tài liệu hoặc lịch sử Git. Không in key trong log/health endpoint; chỉ được báo đã cấu hình hay chưa.
- Nếu đang có hai lượt gọi Gemini (trả lời và viết lại/trình bày), đánh giá bỏ lượt thứ hai nếu không cần thiết. Ưu tiên một lượt gọi bằng key hiện có; yêu cầu model trả lời tự nhiên ngay từ đầu để giảm độ trễ, quota và nguy cơ làm sai ý.
- Không âm thầm đổi sang model khác khi Gemini 4 Hydrogen lỗi. Ghi nhận mã lỗi an toàn và hiển thị thông báo ngắn. Nếu API key/project chưa được Google cấp quyền cho Gemini 4 Hydrogen, giữ cấu hình model đã yêu cầu, không tự bật thanh toán; báo đúng thao tác người dùng cần làm trong AI Studio. Giữ fallback cục bộ hiện có cho lỗi dịch vụ, nhưng không giả vờ rằng fallback là Gemini.
- Kiểm tra tài liệu Google chính thức về quyền model, Free Tier, giới hạn, nội dung được gửi và tính phí trước khi cập nhật hướng dẫn. Không tự bật billing hoặc Google Search grounding có thể tính phí. Không dùng key/tài khoản khác để lách quota.

2. CHATBOT PHẢI TRÒ CHUYỆN TỰ NHIÊN
- Lần theo đường đi đầy đủ: phân loại câu hỏi, tìm bằng chứng, local fallback, prompt Gemini, API response, bước trình bày, JSON DTO và JavaScript render. Tìm nguyên nhân gốc của câu trả lời chứa tên database/collection, tên file, giới hạn token, quy tắc prompt, thẻ `<code>`, dấu gạch chéo ngược, metadata hoặc văn bản lỗi.
- Với “Kể về các dự án trong Portfolio”, trả lời bằng các dự án đang công khai trên Portfolio, dùng đúng tên và mô tả đã xác minh. Viết như một người đang trò chuyện; nêu thông tin chính trước, câu ngắn gọn. Không tự thêm dự án hoặc chức năng. Không đưa tên collection/database, API key, token, đường dẫn file hoặc hướng dẫn lập trình vào câu trả lời phổ thông.
- Chỉ lấy bằng chứng liên quan đến câu hỏi. Câu hỏi dự án dùng mô tả dự án công khai; câu hỏi giải thích văn bản dùng đoạn văn được chọn; câu hỏi tài liệu dùng nội dung Markdown/Word phù hợp. Chỉ tìm mã nguồn hoặc giải thích kiến trúc khi người dùng hỏi kỹ thuật rõ ràng.
- Câu trả lời từ local fallback phải hữu ích, tự nhiên và dựa trên bằng chứng. Không lặp câu mẫu kiểu “Mình chỉ tổng hợp dữ liệu đang có” ở mọi trường hợp. Khi thiếu dữ liệu, nói ngắn gọn điều chưa biết và hỏi tối đa một câu cần thiết.
- Sửa frontend để xuống dòng/Unicode/Markdown hiển thị đúng, không lộ escape như `\\n` hoặc thẻ HTML thô. Render an toàn, không tạo lỗ hổng XSS. Nguồn web chỉ hiện khi thật sự có nguồn.
- Lịch sử, memory và consent phải giữ đúng phạm vi session hiện có. Không trộn lịch sử hoặc dữ liệu người dùng khác.

3. MỘT NGUỒN SỰ THẬT CHO WEBSITE, DOCX VÀ MD
- Trước khi chỉnh, lập bảng các dữ kiện cần khớp: tên và mô tả dự án, công nghệ, URL, chức năng, model Gemini, cách dùng key, luồng dữ liệu, database/collection nếu tài liệu kỹ thuật cần đề cập, yêu cầu cài đặt, cổng, lệnh chạy và tình trạng kiểm tra.
- Chọn nguồn chuẩn phù hợp cho từng nhóm dữ kiện. Hồ sơ/dự án công khai lấy từ dữ liệu Portfolio/seed và nội dung website đã xác minh; thông tin kỹ thuật lấy từ code/config chạy thật; hướng dẫn cài đặt lấy từ launcher và môi trường hỗ trợ. Không chép nội dung cũ chỉ vì nó đang nằm trong báo cáo.
- Đối chiếu rồi đồng bộ `index.html`, `Project/1/motelona.html`, JavaScript/CSS giao diện, dữ liệu MongoDB và `portfolio-seed.json`, README gốc, toàn bộ Markdown trong `docs/` và thư mục dự án, cùng tất cả DOCX liên quan. Tiếng Việt và tiếng Anh phải diễn đạt cùng một sự thật.
- Sửa mọi thông tin lỗi thời như model mặc định cũ, “Gemini API 1/API 2”, yêu cầu key thứ hai nếu không còn dùng, thời gian/giới hạn sai, tính năng chưa tồn tại, đường dẫn hoặc lệnh cũ. Đảm bảo mọi liên kết trong README trỏ tới file thực sự tồn tại.
- Không chỉ thêm một đoạn giải thích mới bên cạnh nội dung cũ gây mâu thuẫn. Tìm toàn repo các biến thể của model ID, tên tính năng và khẳng định cũ rồi sửa hoặc ghi chú rõ phần lịch sử.
- Lập chỉ mục/tìm kiếm được nội dung Markdown và DOCX trong phạm vi dự án (tối thiểu `README.md`, `docs/`, `Project/1/motelona-ai/`). File mới trong các thư mục được phép cũng phải được nhận diện. Tìm cả nội dung văn bản của `.docx`, không chỉ tên file. Bỏ qua `.env`, credentials, file Word tạm `~$`, thư mục build/dependency và file ngoài allow-list; giữ giới hạn dung lượng và an toàn ZIP/XML.
- Khi hỏi về dự án, không lấy hướng dẫn kỹ thuật hoặc nội dung cấu hình làm đoạn trả lời trừ khi người dùng hỏi về chúng. Không gửi toàn bộ tài liệu vào model nếu chỉ cần một đoạn liên quan.
- Cập nhật DOCX sao cho đúng code, tiêu đề, đánh số, bảng, mục lục và chân trang nhất quán. Nếu LibreOffice có sẵn, xuất bản PDF tạm để xem bố cục các trang; chỉ báo đã xem sau khi thực sự render và kiểm tra. Giữ file DOCX làm tài liệu chính.

4. CHẠY ĐƯỢC TRÊN WINDOWS VÀ MONGODB
- Dùng stack hiện có trong repo: website HTML/CSS/JavaScript, backend Java/Spring Boot, Maven Wrapper và MongoDB. Không thêm Node/npm nếu dự án không cần.
- Kiểm tra launcher, `.env.example`, `.gitignore`, CORS, cổng và thư mục làm việc. Tạo cấu hình `.env` không được ghi đè file đã tồn tại; chỉ đọc key ở backend.
- Ưu tiên Atlas đang dùng; hướng dẫn rõ cách lấy connection string, thay database name, cấu hình database user và thêm đúng public IP vào Atlas. Không in URI thật. Nói rõ Compass chỉ kết nối/xem dữ liệu, không thay MongoDB Server.
- Giữ tùy chọn MongoDB local chỉ khi code/launcher thực sự hỗ trợ trên hệ điều hành đó; ghi điều kiện hệ điều hành và cách kiểm tra service/port. Không yêu cầu chuyển sang MySQL.
- README và DOCX phải có lệnh PowerShell đúng từ thư mục gốc, địa chỉ website/backend, cách kiểm tra health/database, cách dừng launcher và cách xử lý lỗi Java, Maven, Python, CORS, Atlas/IP/quota.
- Không tự chạy cài đặt cần quyền Administrator hoặc sửa Firewall/Atlas access list. Nếu cần thao tác tài khoản/quyền, cung cấp bước cụ thể cho người dùng.

5. TIÊU CHÍ NGHIỆM THU BẮT BUỘC
- Website phải mở được qua HTTP ở URL đúng theo launcher. Kiểm tra trang chủ và trang MoteLona trả HTTP thành công, CSS/JavaScript/ảnh tải đúng, không có lỗi JavaScript nghiêm trọng hoặc request 404/CORS trong DevTools. Không chỉ mở HTML bằng `file://`.
- Backend phải khởi động bằng đúng lệnh trong README/DOCX. Kiểm tra health endpoint; kiểm tra MongoDB status là connected và public portfolio endpoint trả dữ liệu hợp lệ. Không in URI Atlas hoặc key khi thu thập bằng chứng.
- Kiểm tra API/model config đang dùng đúng `gemini-4-hydrogen` và key hiện có được nạp mà không lộ giá trị. Gửi ít nhất một yêu cầu tạo sinh thật bằng key hiện tại nếu quyền truy cập/mạng cho phép; xác nhận model thực tế trong metadata/log đã làm sạch nếu API trả thông tin đó. Nếu API từ chối vì quyền/quota, ghi chính xác mã lỗi và không báo kiểm tra Gemini thành công.
- Thực hiện các lượt chat sau qua endpoint hoặc giao diện thật, với dữ liệu public hiện có:
  1. “Chào bạn” — phản hồi thân thiện, ngắn, bằng tiếng Việt tự nhiên.
  2. “Kể về các dự án trong Portfolio” — nêu đúng tên và mô tả dự án public; không có tên database/collection, giới hạn token, tên biến, `<code>` hoặc dấu escape thô.
  3. Một câu hỏi chi tiết về MoteLona — thông tin phải khớp mô tả trên website và dữ liệu Portfolio.
  4. Yêu cầu giải thích một đoạn văn được gửi trong câu hỏi — diễn đạt dễ hiểu, không biến câu trả lời thành báo cáo kỹ thuật.
  5. Yêu cầu tìm thông tin trong một DOCX và một Markdown có thật trong repo — chỉ tóm tắt đoạn liên quan, không bịa nội dung không có trong file.
- Mở website bằng browser automation nếu môi trường Codex có công cụ đó. Nếu không có, dùng HTTP và trình duyệt hiện có; ghi rõ phần console/UI nào chưa thể quan sát. Không nói đã kiểm tra giao diện chỉ từ kết quả `curl`.
- Rà soát mọi Markdown và DOCX trong repo để so khớp tên, mô tả, tính năng, model, key setup, database, lệnh chạy, cổng và URL. Tìm model/cấu hình cũ; phân biệt nội dung lịch sử có nhãn với hướng dẫn hiện hành. Kiểm tra mọi liên kết nội bộ đều dẫn tới file tồn tại.
- Nếu có LibreOffice, render từng DOCX thành PDF tạm và kiểm tra toàn bộ trang, bảng, số trang, mục lục và chân trang. Nếu không có, kiểm tra cấu trúc file và báo phần trình bày chưa được xem trực quan.
- Chỉ đóng task khi các tiêu chí thực hiện được đều đạt. Với tiêu chí bị chặn bởi Atlas, key/quyền model, mạng hoặc công cụ không có, ghi rõ PASS/FAIL/BLOCKED và bước cụ thể còn lại; không thay trạng thái BLOCKED thành PASS.

6. KIỂM TRA VÀ BÁO CÁO
- Trước khi sửa, ghi nhận trạng thái hiện tại và tránh đụng tới thay đổi không liên quan. Sau khi sửa, rà diff, secret, đường dẫn và nội dung trùng lặp.
- Chạy compile/build và kiểm tra cú pháp có sẵn phù hợp; chạy test sẵn có liên quan. Không tuyên bố ứng dụng đã chạy thành công nếu chưa khởi động và kiểm tra endpoint thật. Nếu cần quyền Atlas, key Gemini, quyền model, billing hoặc thao tác máy người dùng, nói rõ phần nào chưa xác minh và bước tiếp theo.
- Rà lại các cụm cũ như `gemini-3.8-flash`, `Gemini API 1`, `Gemini API 2`, key trình bày/API thứ hai, `Ollama`, link prompt Copilot và nội dung mang tính nội bộ. Chỉ giữ nội dung lịch sử khi có nhãn lịch sử và không làm người đọc hiểu đó là cấu hình hiện tại.
- Kết thúc bằng báo cáo tiếng Việt: nguyên nhân đã tìm thấy, các file đã sửa, model/key được cấu hình theo cách nào (không nêu giá trị key), các lệnh/URL chạy, kiểm tra đã thực sự chạy và kết quả, việc còn phụ thuộc quyền tài khoản hoặc máy người dùng.

BẮT ĐẦU NGAY: kiểm tra workspace, xác định code và dữ liệu thực tế, sau đó cấu hình Gemini 4 Hydrogen bằng key đã có, sửa lỗi chatbot tận gốc và đồng bộ website + mọi DOCX/MD. Hãy thực hiện thay đổi trực tiếp rồi xác minh trong phạm vi môi trường cho phép.
~~~
