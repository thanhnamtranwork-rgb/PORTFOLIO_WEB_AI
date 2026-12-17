(function () {
  "use strict";
  if (window.__motelonaInitialized) return;
  window.__motelonaInitialized = true;

  const API_BASE = String(window.MOTELONA_API_BASE || "").trim().replace(/\/$/, "");
  const API_CONFIGURED = API_BASE.length > 0;
  const FILE_ORIGIN = window.location.protocol === "file:";
  let healthRetryTimer = null;
  let healthRetryDelay = 2000;
  const scriptUrl = document.currentScript && document.currentScript.src ? document.currentScript.src : "";
  const root = document.querySelector("[data-motelona-ai-root]");
  if (!root) return;
  // Inject the new stylesheet into <head>; the only HTML source change remains inside Featured Projects.
  const styleHref = scriptUrl ? new URL("motelona.css?v=20261124-advanced-explain", scriptUrl).href : "./motelona-ai/frontend/motelona.css?v=20261124-advanced-explain";
  if (!document.querySelector('link[data-motelona-stylesheet="true"]')) {
    const stylesheet = document.createElement("link"); stylesheet.rel = "stylesheet"; stylesheet.href = styleHref; stylesheet.dataset.motelonaStylesheet = "true"; document.head.appendChild(stylesheet);
  }
  // Move only the assistant mount point to body so fixed positioning is viewport-wide, even if the project section animates.
  // Copy the active theme tokens and observe theme class changes so all three palette variants remain synchronized.
  const themeContainer = document.querySelector(".animfolio-container");
  if (themeContainer && themeContainer.classList.contains("motelona-detail-root")) {
    root.classList.add("motelona-ai-root--detail");
  }
  const themeVariables = ["--animfolio-accent","--animfolio-accent-hover","--animfolio-accent-light","--animfolio-secondary","--animfolio-secondary-hover","--animfolio-secondary-light","--animfolio-on-accent","--animfolio-on-secondary","--animfolio-gradient","--animfolio-bg","--animfolio-bg-secondary","--animfolio-surface","--animfolio-surface-hover","--animfolio-accent-text","--animfolio-text","--animfolio-text-secondary","--animfolio-text-muted","--animfolio-border","--animfolio-font-body","--animfolio-font-heading","--animfolio-card-radius"];
  function syncThemeVariables() {
    if (!themeContainer) return;
    const computed = window.getComputedStyle(themeContainer);
    themeVariables.forEach(name => { const value=computed.getPropertyValue(name).trim(); if(value) root.style.setProperty(name,value); });
    const activePalette = themeContainer.getAttribute("data-portfolio-theme") || "tree";
    const assistantAccent = activePalette === "peach" ? "#B8426D" : (activePalette === "apricot" ? "#986005" : (computed.getPropertyValue("--animfolio-accent-hover").trim() || "#1D6948"));
    root.style.setProperty("--motelona-accent", assistantAccent);
    root.style.setProperty("--animfolio-on-accent", "#ffffff");

    // The project-detail page uses --ml-* tokens instead of the portfolio tokens.
    // Bridge them here so its floating launcher follows the same selected palette.
    if (themeContainer.classList.contains("motelona-detail-root")) {
      const bridges = {
        "--animfolio-accent": "--ml-accent",
        "--animfolio-accent-hover": "--ml-accent-hover",
        "--animfolio-secondary": "--ml-secondary",
        "--animfolio-accent-rgb": "--ml-accent-rgb",
        "--animfolio-secondary-rgb": "--ml-secondary-rgb"
      };
      Object.entries(bridges).forEach(([target, source]) => {
        const value = computed.getPropertyValue(source).trim();
        if (value) root.style.setProperty(target, value);
      });
      root.style.setProperty("--animfolio-on-accent", "#ffffff");
      root.style.setProperty("--animfolio-bg", computed.getPropertyValue("--ml-bg").trim() || "#0B1020");
      root.style.setProperty("--animfolio-bg-secondary", computed.getPropertyValue("--ml-surface").trim() || "#111A2E");
      root.style.setProperty("--animfolio-surface", computed.getPropertyValue("--ml-surface").trim() || "#111A2E");
      root.style.setProperty("--animfolio-text", computed.getPropertyValue("--ml-text").trim() || "#F4F6FF");
      root.style.setProperty("--animfolio-text-secondary", computed.getPropertyValue("--ml-muted").trim() || "#B3C0D8");
      root.style.setProperty("--animfolio-border", computed.getPropertyValue("--ml-border").trim() || "rgba(244,246,255,.11)");
    }
  }
  if (themeContainer) {
    syncThemeVariables();
    if (root.parentElement !== document.body) document.body.appendChild(root);
    if (window.MutationObserver) new MutationObserver(syncThemeVariables).observe(themeContainer,{attributes:true,attributeFilter:["class","data-animfolio-scheme","data-portfolio-theme","style"]});
  }
  const dict = {
    en: {
      openAssistant:"MoteLona", openAssistantLabel:"Open MoteLona assistant", close:"Close assistant", title:"MoteLona", subtitle:"AI website assistant", resizePanel:"Drag the corner to resize",
      statusChecking:"Connecting to the MoteLona backend…", statusOnline:"Ready · ask about this Portfolio", statusOffline:"Backend unreachable · check the Java service", statusFileOrigin:"This page was opened as a local file. Open http://127.0.0.1:5500/ to connect to the backend.", statusConfigure:"The AI backend URL is not configured for this hosted website", backendNotConfigured:"The chat interface is ready, but no AI backend URL is configured. Set window.MOTELONA_API_BASE to your deployed HTTPS backend URL.",
      welcome:"Hello, I am MoteLona. What would you like to know about this Portfolio? Ask about the profile, skills, projects or education, or select a passage and ask me to explain it.",
      placeholder:"Ask a question…", send:"Send message", explainSelection:"Explain selected text", settings:"Privacy & memory", clear:"Clear this chat", closePanel:"Close", settingsTitle:"Privacy controls",
      settingsDescription:"MoteLona answers from published Portfolio information when it can. Questions that need synthesis use one request to Gemini 4 Hydrogen with the backend key. If Gemini is unavailable, MoteLona labels and returns a local answer. Google may use Free-tier content to improve its products, so avoid sensitive information. Chat history and memory are saved only when enabled. Web search runs only when requested.",
      historyLabel:"Save chat history to the MongoDB database", memoryLabel:"Allow long-term memory only when I explicitly ask to remember something", onlineLabel:"When synthesis is needed, the backend sends one request to gemini-4-hydrogen using the configured key. It does not try another key or model. If Gemini fails, the app labels its local fallback and shows a safe HTTP status when available. Web search sends a separate query to a public search service. Google may use Free-tier content to improve its products. Never enter passwords, API keys, or sensitive personal information.", saveSettings:"Save choices", cancel:"Cancel", historyOn:"History: on", historyOff:"History: off", memoryOn:"Memory: on", memoryOff:"Memory: off",
      emptySelection:"Select some text on the page first, then choose “Explain selected text”.", working:"Searching the Portfolio and relevant notes…", workingSlow:"This is taking a little longer. You can keep the question focused for a quicker answer.", workingVerySlow:"Gemini may take a moment. If Gemini cannot answer, I will use a local response when one is available.", requestTimedOut:"The request timed out. Please try a shorter question or retry.", retry:"Try again", requestFailed:"Could not get a response. Check the backend and Gemini configuration, then try again.",
      greetingTip:"Try asking about this website", promptProjects:"Portfolio projects", promptCapabilities:"What MoteLona can do", promptPrivacy:"Chat data and privacy", promptDatabase:"What data is on this Portfolio?", suggestionsAria:"Suggested questions", webDisabled:"Internet search is unavailable right now.",
      stackAria:"Technology stack", previewAria:"MoteLona capabilities", projectKicker:"BILINGUAL PORTFOLIO ASSISTANT · JAVA · GEMINI 4 HYDROGEN", projectTitle:"MoteLona — AI Website Assistant", projectDescription:"A bilingual Portfolio assistant that answers from public records and project documents. It uses one Gemini 4 Hydrogen request when synthesis is needed and labels its local fallback if Gemini is unavailable.", projectStatus:"Ask about the Portfolio, request an explanation of a passage, or search relevant project documents.", learnMore:"View project details", projectAria:"Explore the MoteLona project overview",
      navDone:"Taking you to the requested section.", navMissing:"I could not find that section on this version of the page.", localAI:"MoteLona Portfolio fallback", actionDone:"Action completed", sourceWebsite:"Website context", sourceGlossary:"Built-in glossary", sourceModel:"MoteLona AI", saved:"Memory saved.", forgotten:"Matching memory items were deleted.", memoryOffNotice:"Long-term memory is off. Open Privacy & memory to enable it before asking me to remember something.",
      termLevels:"Explanation level", basic:"Basic", technical:"Technical", deep:"In depth", explain:"Explain", exportData:"Export saved data", deleteHistory:"Delete saved history", deleteMemories:"Delete all saved memories", confirmDeleteHistory:"Delete saved chat history for this session?", confirmDeleteMemories:"Delete every saved memory? This cannot be undone.", historyDeleted:"Saved chat history deleted.", memoriesDeleted:"All saved memories deleted.", settingsSaved:"Privacy choices saved.", settingsNotPersisted:"The choices could not be saved in browser storage; they may reset when this page closes.", historyDisableDeleteFailed:"History recording is now off, but previously saved history could not be deleted. Use Delete saved history when the backend is available.", webSearch:"Web search", webSearchOn:"Web search: on", webSearchOff:"Web search: off", webSearchHelp:"When enabled, MoteLona looks for public sources to help answer your question. Portfolio and project-document search is also available.", webSearchSource:"Web sources", webSearchHeading:"Sources cited", webSearchPrompt:"Search the web for", webSearchFailed:"Online research could not be completed right now. Check the search configuration and try again.", webSearchNoResults:"No cited web sources were returned.", navHighlightMissing:"I reached the section, but could not find that exact phrase to highlight."
    },
    vi: {
      openAssistant:"MoteLona", openAssistantLabel:"Mở trợ lý MoteLona", close:"Đóng trợ lý", title:"MoteLona", subtitle:"Trợ lý website MoteLona", resizePanel:"Kéo góc để đổi kích thước",
      statusChecking:"Đang kết nối backend MoteLona…", statusOnline:"Đã sẵn sàng · hỏi về Portfolio", statusOffline:"Không kết nối được backend · hãy kiểm tra dịch vụ Java", statusFileOrigin:"Bạn đang mở tệp HTML trực tiếp. Hãy mở http://127.0.0.1:5500/ để kết nối backend.", statusConfigure:"Website công khai chưa được cấu hình URL backend", backendNotConfigured:"Giao diện chat đã sẵn sàng nhưng chưa có URL backend AI. Hãy cấu hình window.MOTELONA_API_BASE thành URL HTTPS của backend đã triển khai.",
      welcome:"Chào bạn, mình là MoteLona. Bạn muốn tìm hiểu điều gì về Portfolio? Cứ hỏi về hồ sơ, kỹ năng, dự án hoặc học vấn; nếu muốn, bạn có thể chọn một đoạn văn để mình giải thích.",
      placeholder:"Nhập câu hỏi…", send:"Gửi tin nhắn", explainSelection:"Giải thích phần đã bôi đen", settings:"Quyền riêng tư & bộ nhớ", clear:"Xóa hội thoại này", closePanel:"Đóng", settingsTitle:"Quản lý quyền riêng tư",
      settingsDescription:"MoteLona trả lời từ dữ liệu Portfolio công khai khi có thể. Câu hỏi cần tổng hợp dùng một request Gemini 4 Hydrogen bằng key phía backend. Nếu Gemini không khả dụng, MoteLona ghi rõ và dùng câu trả lời cục bộ. Google có thể dùng nội dung Free tier để cải thiện sản phẩm, nên đừng gửi thông tin nhạy cảm. Lịch sử và bộ nhớ chỉ lưu khi bạn bật; tìm web chỉ chạy khi bạn yêu cầu.",
      historyLabel:"Lưu lịch sử trò chuyện trong MongoDB (backend Java)", memoryLabel:"Cho phép bộ nhớ dài hạn, chỉ khi tôi chủ động yêu cầu ghi nhớ", onlineLabel:"Khi cần tổng hợp, backend gửi một request tới gemini-4-hydrogen bằng key đã cấu hình. Hệ thống không thử key hay model khác. Nếu Gemini lỗi, app đánh dấu fallback cục bộ và nêu HTTP status an toàn khi có. Tìm web gửi truy vấn riêng tới dịch vụ tìm kiếm công khai. Google có thể dùng nội dung Free tier để cải thiện sản phẩm. Không nhập mật khẩu, API key hoặc thông tin cá nhân nhạy cảm.",
      saveSettings:"Lưu lựa chọn", cancel:"Hủy", historyOn:"Lịch sử: bật", historyOff:"Lịch sử: tắt", memoryOn:"Bộ nhớ: bật", memoryOff:"Bộ nhớ: tắt",
      emptySelection:"Hãy bôi đen một đoạn chữ trên trang trước, sau đó chọn “Giải thích phần đã bôi đen”.", working:"Đang tìm trong Portfolio và tài liệu liên quan…", workingSlow:"MoteLona đang xử lý thêm một chút. Câu hỏi gọn thường nhận câu trả lời nhanh hơn.", workingVerySlow:"Gemini có thể cần một chút thời gian. Nếu Gemini chưa phản hồi, mình sẽ dùng câu trả lời cục bộ khi có.", requestTimedOut:"Yêu cầu đã quá thời gian chờ. Hãy thử câu ngắn hơn hoặc gửi lại.", retry:"Thử lại", requestFailed:"Chưa nhận được câu trả lời. Hãy kiểm tra backend và cấu hình Gemini, sau đó thử lại.",
      greetingTip:"Thử hỏi về website này", promptProjects:"Dự án trong Portfolio", promptCapabilities:"MoteLona có thể giúp gì?", promptPrivacy:"Dữ liệu chat và quyền riêng tư", promptDatabase:"Portfolio đang có những thông tin nào?", suggestionsAria:"Gợi ý câu hỏi", webDisabled:"Tìm kiếm trên Internet hiện tạm thời không khả dụng.",
      stackAria:"Công nghệ sử dụng", previewAria:"Các chức năng MoteLona", projectKicker:"TRỢ LÝ PORTFOLIO SONG NGỮ · JAVA · GEMINI 4 HYDROGEN", projectTitle:"MoteLona — Trợ lý AI cho website", projectDescription:"Trợ lý song ngữ tra cứu dữ liệu Portfolio công khai và tài liệu dự án. Khi cần tổng hợp, backend gửi một request Gemini 4 Hydrogen; nếu Gemini lỗi, MoteLona đánh dấu fallback cục bộ.", projectStatus:"Bạn có thể hỏi về Portfolio, nhờ giải thích một đoạn văn hoặc tìm trong tài liệu dự án.", learnMore:"Xem chi tiết dự án", projectAria:"Mở trang giới thiệu dự án MoteLona",
      navDone:"Đang chuyển đến mục bạn yêu cầu.", navMissing:"Không tìm thấy mục đó trong phiên bản trang này.", localAI:"Tra cứu Portfolio", actionDone:"Đã thực hiện hành động", sourceWebsite:"Ngữ cảnh website", sourceGlossary:"Từ điển tích hợp", sourceModel:"AI MoteLona", saved:"Đã lưu bộ nhớ.", forgotten:"Đã xóa những mục bộ nhớ phù hợp.", memoryOffNotice:"Bộ nhớ dài hạn đang tắt. Mở Quyền riêng tư và bộ nhớ để bật trước khi yêu cầu ghi nhớ.",
      termLevels:"Mức giải thích", basic:"Cơ bản", technical:"Kỹ thuật", deep:"Chuyên sâu", explain:"Giải thích", exportData:"Xuất dữ liệu đã lưu", deleteHistory:"Xóa lịch sử đã lưu", deleteMemories:"Xóa toàn bộ bộ nhớ đã lưu", confirmDeleteHistory:"Xóa lịch sử chat đã lưu của phiên này?", confirmDeleteMemories:"Xóa tất cả bộ nhớ đã lưu? Thao tác này không thể hoàn tác.", historyDeleted:"Đã xóa lịch sử chat đã lưu.", memoriesDeleted:"Đã xóa toàn bộ bộ nhớ đã lưu.", settingsSaved:"Đã lưu lựa chọn quyền riêng tư.", settingsNotPersisted:"Không thể lưu lựa chọn trong bộ nhớ trình duyệt; cài đặt có thể bị đặt lại khi đóng trang.", historyDisableDeleteFailed:"Đã tắt việc ghi lịch sử mới nhưng không xóa được lịch sử đã lưu trước đó. Hãy thử Xóa lịch sử đã lưu khi backend hoạt động.", webSearch:"Tìm web", webSearchOn:"Tìm web: bật", webSearchOff:"Tìm web: tắt", webSearchHelp:"Khi bật, MoteLona sẽ tìm nguồn công khai trên web để hỗ trợ câu trả lời và dẫn nguồn. Trợ lý vẫn có thể tìm trong Portfolio và tài liệu dự án.", webSearchSource:"Nguồn web tham khảo", webSearchHeading:"Nguồn được trích dẫn", webSearchPrompt:"Tìm trên Internet:", webSearchFailed:"Chưa hoàn tất tìm web. Hãy kiểm tra cấu hình tìm kiếm rồi thử lại.", webSearchNoResults:"Không có nguồn web nào được trích dẫn.", navHighlightMissing:"Đã đến mục liên quan nhưng không tìm thấy chính xác cụm từ để tô vàng."
    }
  };
  Object.assign(dict.en, {
    explainAdvanced:"Advanced explanation", saveGlossary:"Save to my glossary", glossarySaved:"Saved to my glossary", glossarySaveFailed:"Could not save this explanation on this device.",
    explainHint:"Select text on the page or enter text in the message box first.", highlightOnPage:"Highlight on this page", highlightDone:"Scrolled to and highlighted the matching passage.", highlightFailed:"I could not find that passage on this page.",
    researchTerm:"Explain this term with web search", glossarySource:"Saved source", copyAnswer:"Copy explanation", copied:"Explanation copied.", copyFailed:"Could not copy to the clipboard."
  });
  Object.assign(dict.vi, {
    explainAdvanced:"Giải thích nâng cao", saveGlossary:"Lưu vào từ điển của tôi", glossarySaved:"Đã lưu vào từ điển của tôi", glossarySaveFailed:"Không lưu được lời giải trên thiết bị này.",
    explainHint:"Hãy chọn chữ trên trang hoặc nhập nội dung cần hỏi vào ô nhập trước.", highlightOnPage:"Tô sáng trên trang này", highlightDone:"Đã cuộn đến và tô sáng đoạn trùng khớp.", highlightFailed:"Không tìm thấy đoạn đó trên trang này.",
    researchTerm:"Giải thích thuật ngữ bằng tìm web", glossarySource:"Nguồn đã lưu", copyAnswer:"Sao chép lời giải", copied:"Đã sao chép lời giải.", copyFailed:"Không sao chép được vào clipboard."
  });
  let terms = [
    {term:"REST API", vi:"REST API", en:"REST API", enDef:"A web interface that lets software systems exchange resources through standard HTTP methods such as GET and POST.", viDef:"Giao diện web cho phép các hệ thống phần mềm trao đổi tài nguyên bằng những phương thức HTTP chuẩn như GET và POST."},
    {term:"API", vi:"API", en:"API", enDef:"A defined interface that lets one program request data or actions from another program.", viDef:"Giao diện được quy định để một chương trình yêu cầu dữ liệu hoặc chức năng từ chương trình khác."},
    {term:"Backend", vi:"Backend", en:"Backend", enDef:"The server-side part of an application that validates requests, applies business rules, and accesses data.", viDef:"Phần máy chủ của ứng dụng, kiểm tra yêu cầu, xử lý nghiệp vụ và truy cập dữ liệu."},
    {term:"Frontend", vi:"Frontend", en:"Frontend", enDef:"The user interface and browser-side code people see and interact with.", viDef:"Giao diện và mã chạy trong trình duyệt mà người dùng nhìn thấy và tương tác."},
    {term:"NLP", vi:"Xử lý ngôn ngữ tự nhiên", en:"NLP", enDef:"Natural Language Processing: methods for processing, analyzing, classifying, and retrieving human language.", viDef:"Các phương pháp giúp phần mềm xử lý, phân tích, phân loại và truy xuất ngôn ngữ của con người."},
    {term:"TF-IDF", vi:"TF-IDF", en:"TF-IDF", enDef:"A text-weighting method that highlights terms important to a document compared with a collection of documents.", viDef:"Phương pháp gán trọng số từ theo tần suất trong tài liệu và độ hiếm của từ trong cả tập tài liệu."},
    {term:"Cosine Similarity", vi:"Cosine Similarity", en:"Cosine Similarity", enDef:"A measure that compares two vectors by the cosine of the angle between them.", viDef:"Thước đo so sánh hai vector dựa trên cosine của góc giữa chúng."},
    {term:"Intent Classification", vi:"Phân loại ý định", en:"Intent Classification", enDef:"The process of assigning a user message to an intent such as asking about skills, projects, or contact details.", viDef:"Quá trình gán tin nhắn của người dùng vào một ý định như hỏi kỹ năng, dự án hoặc thông tin liên hệ."},
    {term:"Tokenization", vi:"Tokenization", en:"Tokenization", enDef:"The process of splitting text into smaller units such as words or tokens for further processing.", viDef:"Quá trình tách văn bản thành các đơn vị nhỏ như từ hoặc token để xử lý tiếp."},
    {term:"Knowledge Base", vi:"Kho kiến thức", en:"Knowledge Base", enDef:"A structured collection of trusted information that an application searches to answer domain-specific questions.", viDef:"Tập hợp thông tin có cấu trúc và được kiểm soát để ứng dụng tìm kiếm khi trả lời câu hỏi theo lĩnh vực."},
    {term:"Machine Learning", vi:"Machine Learning", en:"Machine Learning", enDef:"A branch of AI where algorithms learn patterns from data; rule-based AI does not necessarily use it.", viDef:"Nhánh AI trong đó thuật toán học quy luật từ dữ liệu; AI dựa trên luật không nhất thiết sử dụng Machine Learning."},
    {term:"AI Model", vi:"Mô hình AI", en:"AI Model", enDef:"A computational model designed or trained to map inputs to outputs such as classifications, predictions, or generated text.", viDef:"Mô hình tính toán được thiết kế hoặc huấn luyện để ánh xạ đầu vào thành đầu ra như phân loại, dự đoán hoặc văn bản."},
    {term:"Portfolio fallback", vi:"Chế độ dự phòng theo Portfolio", en:"Portfolio retrieval fallback", enDef:"When Gemini is not configured or does not respond, MoteLona can return built-in definitions, published Portfolio facts or locally retrieved document passages. The interface labels this fallback and does not present it as a Gemini answer.", viDef:"Khi chưa cấu hình key Gemini, MoteLona vẫn có thể trả lời dựa trên từ điển tích hợp và thông tin Portfolio. Câu trả lời cục bộ không tự tạo nội dung mới."},
    {term:"Spring Boot", vi:"Spring Boot", en:"Spring Boot", enDef:"A Java framework that simplifies building stand-alone Spring applications.", viDef:"Framework Java giúp đơn giản hóa việc xây dựng ứng dụng Spring độc lập."},
    {term:"MongoDB", vi:"MongoDB", en:"MongoDB", enDef:"A document database that stores flexible BSON documents in collections and supports indexes for common queries.", viDef:"Cơ sở dữ liệu dạng document, lưu dữ liệu BSON linh hoạt trong collection và hỗ trợ index cho các truy vấn thường dùng."},
    {term:"Java", vi:"Java", en:"Java", enDef:"A statically typed, object-oriented programming language commonly executed on the Java Virtual Machine.", viDef:"Ngôn ngữ lập trình hướng đối tượng, kiểu tĩnh, thường chạy trên Java Virtual Machine."},
    {term:"HTML", vi:"HTML", en:"HTML", enDef:"The markup language that defines the structure and content of a web page.", viDef:"Ngôn ngữ đánh dấu xác định cấu trúc và nội dung trang web."},
    {term:"CSS", vi:"CSS", en:"CSS", enDef:"The style language that controls web page appearance and layout.", viDef:"Ngôn ngữ kiểu dáng điều khiển giao diện và bố cục trang web."},
    {term:"JavaScript", vi:"JavaScript", en:"JavaScript", enDef:"A programming language commonly used to add behavior and interactivity to web pages.", viDef:"Ngôn ngữ lập trình thường dùng để bổ sung hành vi và tính tương tác cho trang web."},
    {term:"DOM", vi:"DOM", en:"DOM", enDef:"The browser's object representation of an HTML document, which JavaScript can inspect and update.", viDef:"Biểu diễn tài liệu HTML thành đối tượng trong trình duyệt để JavaScript đọc và cập nhật."},
    {term:"CORS", vi:"CORS", en:"CORS", enDef:"A browser security mechanism that controls which origins may read responses from another origin.", viDef:"Cơ chế bảo mật trình duyệt kiểm soát những nguồn nào được đọc phản hồi từ nguồn khác."},
    {term:"JSON", vi:"JSON", en:"JSON", enDef:"A text format for representing structured data exchanged between programs.", viDef:"Định dạng văn bản biểu diễn dữ liệu có cấu trúc được trao đổi giữa các chương trình."},
    {term:"Prompt Injection", vi:"Prompt Injection", en:"Prompt Injection", enDef:"An attack where untrusted content attempts to override the intended instructions of an AI system.", viDef:"Kiểu tấn công trong đó nội dung không đáng tin cố ghi đè chỉ dẫn dự kiến của hệ thống AI."}
  ];
  const customGlossary = readCustomGlossary();
  customGlossary.forEach(mergeGlossaryTerm);
  const termExamples = {
    "REST API": {en:"The website sends JSON requests to Java endpoints such as POST /api/v1/chat and GET /api/ai/health.",vi:"Website gửi yêu cầu JSON đến các endpoint Java như POST /api/v1/chat và GET /api/ai/health."},
    "Backend": {en:"The Java backend checks scope and searches public Portfolio records and project documents. When synthesis is needed, it sends one request to gemini-4-hydrogen using GEMINI_API_KEY_1. It does not retry another key or model; failures use a labeled local fallback. History and memory are saved only with consent.",vi:"Backend Java kiểm tra phạm vi, tìm bản ghi Portfolio công khai và tài liệu dự án. Khi cần tổng hợp, backend gửi một request tới gemini-4-hydrogen bằng GEMINI_API_KEY_1. Hệ thống không thử key hay model khác; khi lỗi sẽ dùng fallback cục bộ có ghi rõ. History và memory chỉ lưu khi có consent."},
    "Frontend": {en:"HTML, CSS, and JavaScript create the chat interface and send questions to the Java backend.",vi:"HTML, CSS và JavaScript tạo giao diện chat rồi gửi câu hỏi đến backend Java."},
    "NLP": {en:"MoteLona finds relevant page and document passages with local text matching. When synthesis is needed, it sends one request to gemini-4-hydrogen; no second presentation request is sent.",vi:"MoteLona tìm đoạn liên quan trên trang và trong tài liệu bằng so khớp văn bản cục bộ. Khi cần tổng hợp, backend gửi một request gemini-4-hydrogen; không gửi request thứ hai để trình bày lại."},
    "TF-IDF": {en:"TF-IDF gives higher weight to useful terms that distinguish one Portfolio text passage from other passages.",vi:"TF-IDF tăng trọng số cho những từ hữu ích giúp phân biệt một đoạn Portfolio với các đoạn khác."},
    "Cosine Similarity": {en:"MoteLona compares the vector for a user question with vectors for content passages to rank relevant text.",vi:"MoteLona so sánh vector câu hỏi với vector các đoạn nội dung để xếp hạng văn bản liên quan."},
    "Intent Classification": {en:"The local classifier maps messages to intents such as skills, projects, education, experience, and contact.",vi:"Bộ phân loại cục bộ ánh xạ tin nhắn vào các ý định như kỹ năng, dự án, học vấn, kinh nghiệm và liên hệ."},
    "Knowledge Base": {en:"The assistant retrieves facts from visible page text, published Portfolio records, and active MongoDB knowledge items.",vi:"Trợ lý truy xuất dữ kiện từ nội dung trang, bản ghi Portfolio đã công khai và mục kiến thức đang hoạt động trong MongoDB."},
    "Portfolio fallback": {en:"When no Gemini key is set, MoteLona can still answer from built-in definitions and Portfolio information. This local fallback does not generate new text.",vi:"Khi Gemini chưa được cấu hình hoặc không phản hồi, MoteLona có thể trả lời bằng từ điển tích hợp, dữ kiện Portfolio công khai hoặc đoạn tài liệu truy xuất cục bộ. Giao diện ghi rõ đây là fallback, không xem như câu trả lời của Gemini."},
    "Machine Learning": {en:"MoteLona uses one request to gemini-4-hydrogen for generated replies and local text matching for search. It does not train a model from chat.",vi:"MoteLona dùng một request gemini-4-hydrogen để tạo câu trả lời và so khớp văn bản cục bộ để tìm kiếm. Trợ lý không huấn luyện mô hình từ nội dung chat."},
    "AI Model": {en:"When synthesis is needed, the Java backend sends one request to gemini-4-hydrogen using GEMINI_API_KEY_1. It never retries another key or model. On failure, it labels the local fallback and shows a safe HTTP status when available. Google may use Free-tier content to improve its products.",vi:"Khi cần tổng hợp, backend Java gửi một request tới gemini-4-hydrogen bằng GEMINI_API_KEY_1. Hệ thống không thử key hay model khác. Khi lỗi, giao diện đánh dấu fallback cục bộ và nêu HTTP status an toàn khi có. Google có thể dùng nội dung Free tier để cải thiện sản phẩm."},
    "MongoDB": {en:"MoteLona stores published Portfolio records in collections, embeds each project's technologies, and keeps chat messages as separate documents.",vi:"MoteLona lưu Portfolio trong các collection, nhúng công nghệ trong document dự án và lưu mỗi tin nhắn chat thành document riêng."},
    "Spring Boot": {en:"Spring Boot starts the Java REST backend and wires controllers, services, and configuration.",vi:"Spring Boot khởi chạy backend REST Java và kết nối controller, service cùng cấu hình."},
    "Java": {en:"Java handles API endpoints, text processing, intent classification, retrieval, business logic, and database access.",vi:"Java xử lý endpoint, văn bản, phân loại ý định, truy xuất dữ liệu, nghiệp vụ và truy cập cơ sở dữ liệu."},
    "DOM": {en:"The browser reads approved page sections and uses scrollIntoView for safe, allow-listed navigation.",vi:"Trình duyệt đọc các mục được cho phép và dùng scrollIntoView để điều hướng an toàn theo danh sách."},
    "CORS": {en:"The backend accepts browser requests only from origins configured in MOTELONA_CORS_ORIGINS.",vi:"Backend chỉ nhận yêu cầu trình duyệt từ origin được cấu hình trong MOTELONA_CORS_ORIGINS."},
    "JSON": {en:"The browser sends a JSON object containing the message, language, session ID, and limited page context.",vi:"Trình duyệt gửi đối tượng JSON gồm tin nhắn, ngôn ngữ, mã phiên và ngữ cảnh trang có giới hạn."}
  };
  let language = readLanguage();
  let historyEnabled = readFlag("motelona-history-enabled");
  let memoryEnabled = readFlag("motelona-memory-enabled");
  let sessionId = getSessionId();
  let isBusy = false;
  let messages = [];
  let lastQuestion = "";
  let highlightedRanges = [];
  let capturedPageSelection = null;

  function readLanguage() { try { return localStorage.getItem("animfolio-language") === "vi" ? "vi" : "en"; } catch (_) { return document.documentElement.lang === "vi" ? "vi" : "en"; } }
  function readFlag(key) { try { return localStorage.getItem(key) === "true"; } catch (_) { return false; } }
  function t(key) { return (dict[language] && dict[language][key]) || dict.en[key] || key; }
  function getSessionId() {
    function secureRandomId() {
      if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID();
      if (window.crypto && typeof window.crypto.getRandomValues === "function") {
        const bytes = new Uint8Array(16); window.crypto.getRandomValues(bytes);
        return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
      }
      throw new Error("Secure browser randomness is required for a private assistant session.");
    }
    try { let id = localStorage.getItem("motelona-session-id"); if (!id) { id = "mt-" + secureRandomId(); localStorage.setItem("motelona-session-id", id); } return id; }
    catch (_) { return "mt-" + secureRandomId(); }
  }
  function el(tag, attrs, text) { const node = document.createElement(tag); Object.entries(attrs || {}).forEach(([key,value]) => { if (key === "class") node.className = value; else if (key === "dataset") Object.entries(value).forEach(([k,v]) => node.dataset[k]=v); else if (key === "hidden") node.hidden = value; else node.setAttribute(key,value); }); if (text != null) node.textContent = text; return node; }
  const glossaryStorageKey = "motelona-custom-glossary-v1";
  function readCustomGlossary() {
    try {
      const saved = JSON.parse(localStorage.getItem(glossaryStorageKey) || "[]");
      if (!Array.isArray(saved)) return [];
      return saved.slice(-100).map(item => ({
        term: String(item && item.term || "").trim().slice(0, 100),
        enDef: String(item && item.enDef || "").trim().slice(0, 2000),
        viDef: String(item && item.viDef || "").trim().slice(0, 2000),
        sourceUrl: safeExternalUrl(item && item.sourceUrl || "")
      })).filter(item => item.term && (item.enDef || item.viDef));
    } catch (_) { return []; }
  }
  function mergeGlossaryTerm(item) {
    const term = String(item && item.term || "").trim().slice(0, 100);
    if (!term) return;
    const existing = terms.find(entry => entry.term.toLocaleLowerCase() === term.toLocaleLowerCase());
    if (existing) {
      existing.enDef = item.enDef || existing.enDef;
      existing.viDef = item.viDef || existing.viDef;
      existing.custom = true;
      existing.sourceUrl = item.sourceUrl || existing.sourceUrl || "";
      return;
    }
    terms.push({term, en:term, vi:term, enDef:item.enDef || "", viDef:item.viDef || "", custom:true, sourceUrl:item.sourceUrl || ""});
  }
  function saveGlossaryDefinition(term, definition, sourceUrl) {
    const cleanTerm = String(term || "").trim().replace(/\s+/g, " ").slice(0, 100);
    const cleanDefinition = String(definition || "").trim().slice(0, 2000);
    if (!cleanTerm || !cleanDefinition) return false;
    const existingTerm = terms.find(item => item.term.toLocaleLowerCase() === cleanTerm.toLocaleLowerCase());
    let entry = customGlossary.find(item => item.term.toLocaleLowerCase() === cleanTerm.toLocaleLowerCase());
    if (!entry) {
      entry = {term: existingTerm ? existingTerm.term : cleanTerm, enDef: existingTerm && existingTerm.enDef || "", viDef: existingTerm && existingTerm.viDef || "", sourceUrl:""};
      customGlossary.push(entry);
    }
    if (language === "vi") entry.viDef = cleanDefinition;
    else entry.enDef = cleanDefinition;
    entry.sourceUrl = safeExternalUrl(sourceUrl) || entry.sourceUrl || "";
    try {
      localStorage.setItem(glossaryStorageKey, JSON.stringify(customGlossary.slice(-100)));
      mergeGlossaryTerm(entry);
      refreshTermHighlights();
      return true;
    } catch (_) { return false; }
  }

  root.innerHTML = '<button class="motelona-ai-launcher" type="button" data-motelona-launcher aria-expanded="false" aria-controls="motelona-assistant-panel" aria-haspopup="dialog" aria-label="Open MoteLona"><span data-i18n="openAssistant">MoteLona</span></button>' +
    '<section class="motelona-ai-panel" id="motelona-assistant-panel" data-motelona-panel aria-labelledby="motelona-assistant-title" role="dialog" aria-modal="false" hidden>' +
      '<header class="motelona-ai-header"><div class="motelona-ai-brand" aria-hidden="true">M·</div><div class="motelona-ai-heading"><h2 class="motelona-ai-title" id="motelona-assistant-title" data-i18n="title">MoteLona</h2><p class="motelona-ai-subtitle" data-i18n="subtitle">AI website assistant</p></div><button class="motelona-ai-icon-button" type="button" data-motelona-settings aria-label="Privacy and memory" title="Privacy and memory">⚙</button><button class="motelona-ai-icon-button" type="button" data-motelona-close aria-label="Close assistant" title="Close">×</button></header>' +
      '<div class="motelona-ai-toolsbar"><button class="motelona-ai-chip" type="button" data-motelona-history aria-pressed="false">History: off</button><button class="motelona-ai-chip" type="button" data-motelona-memory aria-pressed="false">Memory: off</button><button class="motelona-ai-chip" type="button" data-motelona-explain-advanced>Advanced explanation</button></div>' +
      '<div class="motelona-ai-status" data-motelona-status data-state="checking" role="status"><span class="motelona-ai-status__dot"></span><span data-motelona-status-text>Connecting to AI…</span></div>' +
      '<div class="motelona-ai-messages" data-motelona-messages role="log" aria-live="polite" aria-relevant="additions text"></div>' +
      '<div class="motelona-ai-suggestions" data-motelona-suggestions data-i18n-aria="suggestionsAria" aria-label="Suggested questions"><button class="motelona-ai-chip" type="button" data-prompt="promptProjects" data-question-vi="Kể về các dự án trong Portfolio" data-question-en="List the projects in this Portfolio">Portfolio projects</button><button class="motelona-ai-chip" type="button" data-prompt="promptCapabilities" data-question-vi="MoteLona có thể giúp gì?" data-question-en="What can MoteLona help me with?">What MoteLona can do</button><button class="motelona-ai-chip" type="button" data-prompt="promptPrivacy" data-question-vi="MoteLona xử lý dữ liệu chat thế nào?" data-question-en="How does MoteLona handle chat data?">Chat data and privacy</button><button class="motelona-ai-chip" type="button" data-prompt="promptDatabase" data-question-vi="Dữ liệu Portfolio database hiện có gì?" data-question-en="What data is in the Portfolio database?">Portfolio database data</button></div>' +
      '<form class="motelona-ai-compose" data-motelona-form><textarea class="motelona-ai-input" data-motelona-input rows="1" maxlength="3000" aria-label="Ask MoteLona" placeholder="Ask a question…"></textarea><button class="motelona-ai-send" data-motelona-send type="submit" aria-label="Send message">➤</button></form>' +
      '<footer class="motelona-ai-footer"><span data-i18n="localAI">Portfolio and glossary fallback</span><button type="button" data-motelona-clear data-i18n="clear">Clear this chat</button></footer>' +
      '<div class="motelona-ai-consent" data-motelona-consent><h3 data-i18n="settingsTitle">Privacy controls</h3><p data-i18n="settingsDescription">MoteLona answers from Portfolio information when it can. Questions that need synthesis are sent to Gemini in one request using the backend key. Google Free-tier content may be used to improve products; avoid sensitive information.</p><label class="motelona-ai-consent__row"><input type="checkbox" data-history-consent><span data-i18n="historyLabel">Save chat history to the MongoDB database</span></label><label class="motelona-ai-consent__row"><input type="checkbox" data-memory-consent><span data-i18n="memoryLabel">Allow long-term memory only when I explicitly ask</span></label><p data-i18n="onlineLabel">Optional public web search runs only when requested.</p><div class="motelona-ai-consent__actions"><button class="motelona-ai-primary" type="button" data-save-consent data-i18n="saveSettings">Save choices</button><button type="button" data-cancel-consent data-i18n="cancel">Cancel</button><button type="button" data-export-data data-i18n="exportData">Export saved data</button><button type="button" data-delete-history data-i18n="deleteHistory">Delete saved history</button><button type="button" data-delete-memories data-i18n="deleteMemories">Delete all saved memories</button></div></div>' +
    '<button class="motelona-ai-resize-handle" type="button" data-motelona-resize aria-label="Drag the corner to resize" title="Drag the corner to resize"></button>' +
    '</section>' +
    '<aside class="motelona-ai-popover" data-motelona-popover hidden role="dialog" aria-modal="false"><button class="motelona-ai-icon-button motelona-ai-popover__close" type="button" data-popover-close aria-label="Close">×</button><h4 data-popover-title></h4><p data-popover-content></p><a class="motelona-ai-popover__source" data-popover-source target="_blank" rel="noopener noreferrer" hidden></a><div class="motelona-ai-popover__actions"><button class="motelona-ai-chip" type="button" data-popover-search></button><button class="motelona-ai-chip" type="button" data-popover-highlight></button></div></aside>';

  const panel = root.querySelector("[data-motelona-panel]");
  const launcher = root.querySelector("[data-motelona-launcher]");
  const messagesEl = root.querySelector("[data-motelona-messages]");
  const suggestionsEl = root.querySelector("[data-motelona-suggestions]");
  const form = root.querySelector("[data-motelona-form]");
  const input = root.querySelector("[data-motelona-input]");
  const sendButton = root.querySelector("[data-motelona-send]");
  const statusEl = root.querySelector("[data-motelona-status]");
  const statusText = root.querySelector("[data-motelona-status-text]");
  const consentEl = root.querySelector("[data-motelona-consent]");
  const popover = root.querySelector("[data-motelona-popover]");


  // Allow the open assistant window to be repositioned by dragging its header.
  // Pointer events cover mouse, pen and touch without interfering with header buttons.
  function enablePanelDragging() {
    const dragHandle = root.querySelector(".motelona-ai-header");
    if (!dragHandle || !panel) return;

    let dragState = null;

    function getVisualScale(rect) {
      const widthScale = panel.offsetWidth ? rect.width / panel.offsetWidth : 1;
      const heightScale = panel.offsetHeight ? rect.height / panel.offsetHeight : widthScale;
      const scale = (widthScale + heightScale) / 2;
      return Number.isFinite(scale) && scale > 0 ? scale : 1;
    }

    function finishDrag(event) {
      if (!dragState || (event && event.pointerId !== dragState.pointerId)) return;
      dragState = null;
      panel.classList.remove("is-dragging");
      if (event && dragHandle.hasPointerCapture && dragHandle.hasPointerCapture(event.pointerId)) {
        try { dragHandle.releasePointerCapture(event.pointerId); } catch (_) { /* Pointer may already be released. */ }
      }
    }

    dragHandle.addEventListener("pointerdown", event => {
      if (event.button !== undefined && event.button !== 0) return;
      if (event.target.closest("button, a, input, textarea, select, [contenteditable='true']")) return;
      if (panel.hidden) return;

      const rect = panel.getBoundingClientRect();
      const scale = getVisualScale(rect);
      dragState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startLeft: rect.left / scale,
        startTop: rect.top / scale,
        scale: scale
      };
      panel.classList.add("is-dragging");
      try { dragHandle.setPointerCapture(event.pointerId); } catch (_) { /* Continue with document pointer events. */ }
    });

    dragHandle.addEventListener("pointermove", event => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      const rect = panel.getBoundingClientRect();
      const scale = dragState.scale;
      const visualWidth = rect.width;
      const visualHeight = rect.height;
      const minLeft = 8 / scale;
      const minTop = 8 / scale;
      const maxLeft = Math.max(minLeft, (window.innerWidth - visualWidth - 8) / scale);
      const maxTop = Math.max(minTop, (window.innerHeight - visualHeight - 8) / scale);
      const nextLeft = dragState.startLeft + (event.clientX - dragState.startX) / scale;
      const nextTop = dragState.startTop + (event.clientY - dragState.startY) / scale;

      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = Math.min(maxLeft, Math.max(minLeft, nextLeft)) + "px";
      panel.style.top = Math.min(maxTop, Math.max(minTop, nextTop)) + "px";
    });

    dragHandle.addEventListener("pointerup", finishDrag);
    dragHandle.addEventListener("pointercancel", finishDrag);
    dragHandle.addEventListener("lostpointercapture", finishDrag);

    window.addEventListener("resize", () => {
      if (panel.hidden || (!panel.style.left && !panel.style.top)) return;
      const rect = panel.getBoundingClientRect();
      const scale = getVisualScale(rect);
      const minLeft = 8 / scale;
      const minTop = 8 / scale;
      const maxLeft = Math.max(minLeft, (window.innerWidth - rect.width - 8) / scale);
      const maxTop = Math.max(minTop, (window.innerHeight - rect.height - 8) / scale);
      const currentLeft = rect.left / scale;
      const currentTop = rect.top / scale;
      panel.style.left = Math.min(maxLeft, Math.max(minLeft, currentLeft)) + "px";
      panel.style.top = Math.min(maxTop, Math.max(minTop, currentTop)) + "px";
    }, { passive: true });
  }
  enablePanelDragging();

  // Resize the assistant like a desktop window by dragging its bottom-right corner.
  // Pointer events support mouse, pen and touch; arrow keys provide an accessible alternative.
  function enablePanelResizing() {
    const resizeHandle = root.querySelector("[data-motelona-resize]");
    if (!resizeHandle || !panel) return;

    let resizeState = null;

    function getScale(rect) {
      const widthScale = panel.offsetWidth ? rect.width / panel.offsetWidth : 1;
      const heightScale = panel.offsetHeight ? rect.height / panel.offsetHeight : widthScale;
      const scale = (widthScale + heightScale) / 2;
      return Number.isFinite(scale) && scale > 0 ? scale : 1;
    }

    function getLimits(left, top, scale) {
      const availableWidth = Math.max(1, (window.innerWidth - left * scale - 8) / scale);
      const availableHeight = Math.max(1, (window.innerHeight - top * scale - 8) / scale);
      return {
        minWidth: Math.min(320, availableWidth),
        minHeight: Math.min(360, availableHeight),
        maxWidth: availableWidth,
        maxHeight: availableHeight
      };
    }

    function setSize(width, height, limits) {
      const nextWidth = Math.min(limits.maxWidth, Math.max(limits.minWidth, width));
      const nextHeight = Math.min(limits.maxHeight, Math.max(limits.minHeight, height));
      panel.style.width = nextWidth + "px";
      panel.style.height = nextHeight + "px";
      resizeHandle.setAttribute("aria-valuetext", Math.round(nextWidth) + " × " + Math.round(nextHeight) + " px");
    }

    function finishResize(event) {
      if (!resizeState || (event && event.pointerId !== resizeState.pointerId)) return;
      resizeState = null;
      panel.classList.remove("is-resizing");
      if (event && resizeHandle.hasPointerCapture && resizeHandle.hasPointerCapture(event.pointerId)) {
        try { resizeHandle.releasePointerCapture(event.pointerId); } catch (_) { /* Pointer may already be released. */ }
      }
    }

    resizeHandle.addEventListener("pointerdown", event => {
      if (event.button !== undefined && event.button !== 0) return;
      if (panel.hidden) return;
      event.preventDefault();
      event.stopPropagation();

      const rect = panel.getBoundingClientRect();
      const scale = getScale(rect);
      const left = rect.left / scale;
      const top = rect.top / scale;
      const width = panel.offsetWidth || rect.width / scale;
      const height = panel.offsetHeight || rect.height / scale;

      // Convert the default right/bottom anchoring into a top/left anchor so
      // dragging the bottom-right grip changes only the width and height.
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = left + "px";
      panel.style.top = top + "px";
      panel.style.boxSizing = "border-box";
      panel.style.maxWidth = "none";
      panel.style.maxHeight = "none";

      resizeState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startWidth: width,
        startHeight: height,
        left,
        top,
        scale
      };
      panel.classList.add("is-resizing");
      try { resizeHandle.setPointerCapture(event.pointerId); } catch (_) { /* Document movement remains available. */ }
    });

    resizeHandle.addEventListener("pointermove", event => {
      if (!resizeState || event.pointerId !== resizeState.pointerId) return;
      const limits = getLimits(resizeState.left, resizeState.top, resizeState.scale);
      const deltaX = (event.clientX - resizeState.startX) / resizeState.scale;
      const deltaY = (event.clientY - resizeState.startY) / resizeState.scale;
      setSize(resizeState.startWidth + deltaX, resizeState.startHeight + deltaY, limits);
    });

    resizeHandle.addEventListener("pointerup", finishResize);
    resizeHandle.addEventListener("pointercancel", finishResize);
    resizeHandle.addEventListener("lostpointercapture", finishResize);

    resizeHandle.addEventListener("keydown", event => {
      if (panel.hidden || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const rect = panel.getBoundingClientRect();
      const scale = getScale(rect);
      const left = rect.left / scale;
      const top = rect.top / scale;
      const limits = getLimits(left, top, scale);
      const step = event.shiftKey ? 48 : 16;
      const delta = event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0;
      const vertical = event.key === "ArrowDown" ? step : event.key === "ArrowUp" ? -step : 0;
      panel.style.right = "auto";
      panel.style.bottom = "auto";
      panel.style.left = left + "px";
      panel.style.top = top + "px";
      panel.style.boxSizing = "border-box";
      panel.style.maxWidth = "none";
      panel.style.maxHeight = "none";
      setSize((panel.offsetWidth || rect.width / scale) + delta, (panel.offsetHeight || rect.height / scale) + vertical, limits);
    });

    resizeHandle.addEventListener("dblclick", event => {
      event.preventDefault();
      const rect = panel.getBoundingClientRect();
      const scale = getScale(rect);
      const left = rect.left / scale;
      const top = rect.top / scale;
      const limits = getLimits(left, top, scale);
      setSize(Math.min(456, limits.maxWidth), Math.min(680, limits.maxHeight), limits);
    });

    resizeHandle.title = t("resizePanel");
    resizeHandle.setAttribute("aria-label", t("resizePanel"));

    window.addEventListener("resize", () => {
      if (panel.hidden || (!panel.style.left && !panel.style.top)) return;
      const rect = panel.getBoundingClientRect();
      const scale = getScale(rect);
      const left = Math.max(8 / scale, Math.min(rect.left / scale, (window.innerWidth - 8 - rect.width) / scale));
      const top = Math.max(8 / scale, Math.min(rect.top / scale, (window.innerHeight - 8 - rect.height) / scale));
      panel.style.left = left + "px";
      panel.style.top = top + "px";
      const limits = getLimits(left, top, scale);
      setSize(Math.min(panel.offsetWidth || rect.width / scale, limits.maxWidth), Math.min(panel.offsetHeight || rect.height / scale, limits.maxHeight), limits);
    }, { passive: true });
  }
  enablePanelResizing();

  function setLanguage(next) {
    language = next === "vi" ? "vi" : "en";
    closePopover();
    document.querySelectorAll(".motelona-project-card [data-i18n], .motelona-project-note [data-i18n], .motelona-ai-root [data-i18n]").forEach(node => { node.textContent = t(node.dataset.i18n); });
    document.querySelectorAll(".motelona-project-card [data-i18n-aria], .motelona-project-note [data-i18n-aria], .motelona-ai-root [data-i18n-aria]").forEach(node => { node.setAttribute("aria-label", t(node.dataset.i18nAria)); });
    root.querySelectorAll("[data-prompt]").forEach(node => { node.textContent = t(node.dataset.prompt); });
    root.querySelectorAll("[data-i18n-placeholder]").forEach(node => { node.placeholder = t(node.dataset.i18nPlaceholder); node.setAttribute("aria-label",t(node.dataset.i18nPlaceholder)); });
    root.querySelectorAll("[data-motelona-launcher] span[data-i18n]").forEach(node => { node.textContent = t("openAssistant"); });
    input.placeholder = t("placeholder");
    input.setAttribute("aria-label",t("placeholder"));
    sendButton.setAttribute("aria-label",t("send"));
    root.querySelector("[data-motelona-settings]").setAttribute("aria-label",t("settings"));
    root.querySelector("[data-motelona-close]").setAttribute("aria-label",t("closePanel"));
    launcher.setAttribute("aria-label",t("openAssistantLabel"));
    root.querySelector("[data-popover-close]").setAttribute("aria-label",t("closePanel"));
    root.querySelector("[data-popover-search]").textContent = t("researchTerm");
    root.querySelector("[data-popover-highlight]").textContent = t("highlightOnPage");
    root.querySelector("[data-popover-source]").textContent = t("glossarySource");
    root.querySelector("[data-motelona-settings]").title=t("settings");
    root.querySelector("[data-motelona-close]").title=t("closePanel");
    const resizeHandle = root.querySelector("[data-motelona-resize]");
    if (resizeHandle) { resizeHandle.setAttribute("aria-label",t("resizePanel")); resizeHandle.title=t("resizePanel"); }
    panel.setAttribute("aria-label",t("subtitle"));
    root.querySelector("[data-motelona-explain-advanced]").textContent = t("explainAdvanced");
    root.querySelector("[data-motelona-clear]").textContent = t("clear");
    syncConsentUI(); syncToggles();
    if (messages.length === 0) addMessage("assistant",t("welcome"));
    refreshTermHighlights();
    if (API_CONFIGURED) checkHealth(); else setStatus('offline', t('statusConfigure'));
  }

  function syncToggles() {
    const h = root.querySelector("[data-motelona-history]"), m = root.querySelector("[data-motelona-memory]");
    h.textContent = historyEnabled ? t("historyOn") : t("historyOff"); h.setAttribute("aria-pressed",String(historyEnabled));
    m.textContent = memoryEnabled ? t("memoryOn") : t("memoryOff"); m.setAttribute("aria-pressed",String(memoryEnabled));
  }
  function syncConsentUI() {
    root.querySelector("[data-history-consent]").checked = historyEnabled;
    root.querySelector("[data-memory-consent]").checked = memoryEnabled;
  }
  function setStatus(state, text) { statusEl.dataset.state = state; statusText.textContent = text; }
  function addMessage(role, content, source, isError) {
    const text = normalizeMessageText(content, role === "assistant");
    const item = el("div",{class:"motelona-ai-message motelona-ai-message--" + role + (isError ? " motelona-ai-message--error" : "")});
    const body = el("div", { class: "motelona-ai-message__body" });
    if (role === "assistant") renderMarkdown(body, text);
    else body.textContent = text;
    item.appendChild(body);
    if (source && role === "assistant") item.appendChild(el("span",{class:"motelona-ai-message__meta"},source));
    messagesEl.appendChild(item); messagesEl.scrollTop = messagesEl.scrollHeight;
    if (role === "user" || role === "assistant") messages.push({role: role === "user" ? "user" : "assistant", content:text.slice(0,2500)});
    return item;
  }
  function normalizeMessageText(value, removeRawMarkup) {
    let text = String(value == null ? "" : value).replace(/\r\n?/g, "\n").replace(/\\r\\n/g, "\n")
      .replace(/\\n/g, "\n").replace(/\\t/g, "\t");
    if (removeRawMarkup) {
      text = text.replace(/<code\b[^>]*>/gi, "`").replace(/<\/code\s*>/gi, "`")
        .replace(/<br\s*\/?>/gi, "\n").replace(/<\/p\s*>/gi, "\n\n")
        .replace(/<[^>\r\n]*>/g, "");
    }
    return text;
  }
  function renderInlineMarkdown(parent, text) {
    const pattern = /(\[[^\]\n]+\]\(https?:\/\/[^)\s]+\)|\*\*[^*\n]+\*\*|__[^_\n]+__|`[^`\n]+`|\*[^*\n]+\*|_[^_\n]+_)/g;
    let offset = 0, match;
    while ((match = pattern.exec(text))) {
      if (match.index > offset) parent.appendChild(document.createTextNode(text.slice(offset, match.index)));
      const token = match[0];
      const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/);
      if (link) {
        const href = safeExternalUrl(link[2]);
        if (href) parent.appendChild(el("a", { href, target: "_blank", rel: "noopener noreferrer" }, link[1]));
        else parent.appendChild(document.createTextNode(token));
      } else if ((token.startsWith("**") && token.endsWith("**")) || (token.startsWith("__") && token.endsWith("__"))) {
        parent.appendChild(el("strong", {}, token.slice(2, -2)));
      } else if (token.startsWith("`") && token.endsWith("`")) {
        parent.appendChild(el("code", {}, token.slice(1, -1)));
      } else {
        parent.appendChild(el("em", {}, token.slice(1, -1)));
      }
      offset = pattern.lastIndex;
    }
    if (offset < text.length) parent.appendChild(document.createTextNode(text.slice(offset)));
  }
  function renderMarkdown(parent, text) {
    const lines = String(text || "").split("\n");
    let paragraph = [], list = null, listType = "";
    function flushParagraph() {
      if (!paragraph.length) return;
      const node = el("p", {});
      renderInlineMarkdown(node, paragraph.join(" ").trim());
      parent.appendChild(node);
      paragraph = [];
    }
    function flushList() { if (list) parent.appendChild(list); list = null; listType = ""; }
    for (const line of lines) {
      const heading = line.match(/^\s{0,3}(#{1,3})\s+(.+)$/);
      const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
      const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
      if (!line.trim()) { flushParagraph(); flushList(); continue; }
      if (heading) {
        flushParagraph(); flushList();
        const node = el("h" + Math.min(4, heading[1].length + 1), {});
        renderInlineMarkdown(node, heading[2]); parent.appendChild(node); continue;
      }
      if (unordered || ordered) {
        flushParagraph();
        const type = unordered ? "ul" : "ol";
        if (list && listType !== type) flushList();
        if (!list) { list = el(type, {}); listType = type; }
        const item = el("li", {});
        renderInlineMarkdown(item, (unordered || ordered)[1]); list.appendChild(item); continue;
      }
      flushList(); paragraph.push(line.trim());
    }
    flushParagraph(); flushList();
  }
  function addWebResults(results) {
    const validResults = Array.isArray(results) ? results.filter(item => item && safeExternalUrl(item.url)) : [];
    if (!validResults.length) return;
    const group = el("div", { class: "motelona-ai-web-results" });
    group.appendChild(el("strong", { class: "motelona-ai-web-results__heading" }, t("webSearchHeading")));
    validResults.slice(0, 8).forEach(result => {
      const card = el("article", { class: "motelona-ai-web-result" });
      card.appendChild(el("a", { href: safeExternalUrl(result.url), target: "_blank", rel: "noopener noreferrer" }, String(result.title || result.url)));
      if (result.snippet) card.appendChild(el("p", {}, String(result.snippet)));
      group.appendChild(card);
    });
    messagesEl.appendChild(group);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }
  function safeExternalUrl(value) {
    try {
      const url = new URL(String(value || ""));
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch (_) { return ""; }
  }
  function addExplanationActions(messageNode, term, answer, results) {
    if (!messageNode) return;
    const actions = el("div", {class:"motelona-ai-message__actions"});
    const highlightButton = el("button", {type:"button", class:"motelona-ai-chip"}, t("highlightOnPage"));
    highlightButton.addEventListener("click", () => {
      const page = document.querySelector(".animfolio-container") || document.body;
      if (highlightRequestedText(page, term)) addMessage("assistant", t("highlightDone"));
      else addMessage("assistant", t("highlightFailed"));
    });
    actions.appendChild(highlightButton);

    const cleanTerm = String(term || "").trim().replace(/\s+/g, " ");
    if (cleanTerm.length > 0 && cleanTerm.length <= 100 && cleanTerm.split(/\s+/).length <= 10) {
      const saveButton = el("button", {type:"button", class:"motelona-ai-chip"}, t("saveGlossary"));
      saveButton.addEventListener("click", () => {
        const sourceUrl = Array.isArray(results) ? results.map(item => safeExternalUrl(item && item.url)).find(Boolean) : "";
        if (saveGlossaryDefinition(cleanTerm, answer, sourceUrl)) {
          saveButton.textContent = t("glossarySaved");
          saveButton.disabled = true;
        } else addMessage("assistant", t("glossarySaveFailed"), "", true);
      });
      actions.appendChild(saveButton);
    }

    const copyButton = el("button", {type:"button", class:"motelona-ai-chip"}, t("copyAnswer"));
    copyButton.addEventListener("click", async () => {
      try {
        if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard API unavailable");
        await navigator.clipboard.writeText(String(answer || "").slice(0, 6000));
        copyButton.textContent = t("copied");
      } catch (_) { addMessage("assistant", t("copyFailed"), "", true); }
    });
    actions.appendChild(copyButton);
    messageNode.appendChild(actions);
  }
  function addTyping() { const item=el("div",{class:"motelona-ai-message motelona-ai-message--assistant"},t("working")); messagesEl.appendChild(item); messagesEl.scrollTop=messagesEl.scrollHeight; return item; }
  let lastOpenTrigger = null;
  function openPanel(event) {
    const source = event && event.currentTarget;
    lastOpenTrigger = source && source !== launcher ? source : launcher;
    panel.hidden=false; launcher.setAttribute("aria-expanded","true"); launcher.hidden=true; input.focus(); checkHealth();
  }
  function closePanel() {
    panel.hidden=true; launcher.hidden=false; launcher.setAttribute("aria-expanded","false");
    const focusTarget = lastOpenTrigger && document.contains(lastOpenTrigger) ? lastOpenTrigger : launcher;
    focusTarget.focus();
    closePopover();
  }

  async function fetchJson(url, options, timeoutMs) {
    const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), timeoutMs || 15000);
    try {
      const response = await fetch(url,{...(options || {}),signal:controller.signal,headers:{"Content-Type":"application/json",...((options||{}).headers||{})}});
      let data={}; try { data=await response.json(); } catch (_) {}
      if (!response.ok) { const err = new Error(data.message || data.error || ("HTTP " + response.status)); err.status=response.status; throw err; }
      return data;
    } finally { clearTimeout(timer); }
  }
  async function checkHealth() {
    if (FILE_ORIGIN) { setStatus("offline",t("statusFileOrigin")); return; }
    if (!API_CONFIGURED) { setStatus("offline",t("statusConfigure")); return; }
    if (healthRetryTimer) { clearTimeout(healthRetryTimer); healthRetryTimer = null; }
    setStatus("checking",t("statusChecking"));
    try {
      const h = await fetchJson(API_BASE + "/api/ai/health",{method:"GET"},4500);
      if (h.backend === "up" && h.chatReady === true && h.modelConfigured === true) {
        setStatus("online", language === "vi" ? "Đã sẵn sàng · Gemini 4 Hydrogen đã được cấu hình" : "Ready · Gemini 4 Hydrogen is configured");
        healthRetryDelay = 2000;
      } else if (h.backend === "up" && h.chatReady === true && h.fallbackEnabled === true) {
        setStatus("online", language === "vi" ? "Đã sẵn sàng · mình vẫn có thể trả lời từ Portfolio khi chưa cấu hình Gemini" : "Ready · I can still answer from the Portfolio without Gemini");
        healthRetryDelay = 2000;
      } else if (h.backend === "up") {
        setStatus("offline", language === "vi" ? "Backend chưa sẵn sàng. Đang thử kết nối lại…" : "The backend is not ready. Retrying…");
        scheduleHealthRetry();
      } else {
        setStatus("offline",t("statusOffline"));
        scheduleHealthRetry();
      }
    } catch (_) {
      setStatus("offline",t("statusOffline"));
      scheduleHealthRetry();
    }
  }
  function scheduleHealthRetry() {
    if (healthRetryTimer) clearTimeout(healthRetryTimer);
    healthRetryTimer = setTimeout(checkHealth, healthRetryDelay);
    healthRetryDelay = Math.min(healthRetryDelay * 2, 15000);
  }
  function pageContext() {
    const container = document.querySelector(".animfolio-container") || document.body;
    const parts = [];
    const detailPage = document.querySelector(".motelona-detail-root");

    if (detailPage) {
      const hero = detailPage.querySelector(".ml-hero-copy");
      const heroText = hero ? (hero.innerText || hero.textContent || "").replace(/\s+/g, " ").trim() : "";
      if (heroText) parts.push("PROJECT OVERVIEW: " + heroText.slice(0, 3500));
      ["overview", "features", "architecture", "knowledge", "database", "quality", "scope", "roadmap"].forEach(id => {
        const node = document.getElementById(id);
        if (!node) return;
        const text = (node.innerText || node.textContent || "").replace(/\s+/g, " ").trim();
        if (text) parts.push("SECTION #" + id + ": " + text.slice(0, 5000));
      });
      return parts.join("\n\n").slice(0, 30000);
    }

    const ids = ["hero", "projects", "about", "education", "skills", "stats", "contact"];
    ids.forEach(id => {
      const node = document.getElementById(id);
      if (!node) return;
      const text = (node.innerText || node.textContent || "").replace(/\s+/g, " ").trim();
      const sectionLimit = id === "projects" ? 12000 : (id === "skills" ? 7000 : 5000);
      if (text) parts.push("SECTION #" + id + ": " + text.slice(0, sectionLimit));
    });
    if (!parts.length) parts.push((container.innerText || container.textContent || "").replace(/\s+/g, " ").slice(0, 5500));
    return parts.join("\n\n").slice(0, 30000);
  }
  function pageSelectionText() {
    if (!window.getSelection) return "";
    const selection = window.getSelection();
    if (!selection || !selection.toString().trim()) return "";
    const anchor = selection.anchorNode && (selection.anchorNode.nodeType === Node.ELEMENT_NODE ? selection.anchorNode : selection.anchorNode.parentElement);
    if (anchor && anchor.closest && anchor.closest(".motelona-ai-root")) return "";
    return selection.toString().trim().slice(0, 3000);
  }
  function explainCurrentText(searchWeb) {
    const pageText = pageSelectionText() || (capturedPageSelection && Date.now() - capturedPageSelection.at < 300000 ? capturedPageSelection.text : "");
    const typedText = input.value.trim();
    const text = pageText || typedText;
    capturedPageSelection = null;
    if (!text) { addMessage("assistant", t("explainHint")); return; }
    if (!pageText) input.value = "";
    openPanel();
    sendMessage(text, "explain", searchWeb ? {searchWeb:true} : undefined);
  }
  async function sendMessage(rawText, mode, options) {
    const text=String(rawText || "").trim();
    if (!text || isBusy) return;
    if (FILE_ORIGIN) { addMessage("user",text); addMessage("assistant",t("statusFileOrigin"),"",true); return; }
    if (!API_CONFIGURED) { addMessage("user",text); addMessage("assistant",t("backendNotConfigured"),"",true); return; }
    const requestMode = mode === "explain" ? "explain" : "chat";
    const requestText = text;
    const searchRequested = options && typeof options.searchWeb === "boolean" ? options.searchWeb : isExplicitWebSearch(text);
    lastQuestion=text; isBusy=true; sendButton.disabled=true; input.disabled=true; suggestionsEl.hidden=true;
    addMessage("user",text);
    const typing=addTyping();
    const context=pageContext();
    let progressTimers = [];
    try {
      // Keep request bodies aligned with their Java record DTOs. Do not send chat-only
      // fields to ExplainRequest or explain-only fields to ChatRequest.
      const routeRoot = document.querySelector("[data-current-route]");
      const currentRoute = routeRoot ? String(routeRoot.getAttribute("data-current-route") || "unknown") : "unknown";
      const currentPageTitle = String(document.title || "").trim().slice(0, 180);
      const requestBody = requestMode === "explain"
        ? { sessionId, selectedText: text, level: "basic", language, websiteContext: context, searchWeb: searchRequested, currentRoute, currentPageTitle }
        : { sessionId, message: requestText, language, websiteContext: context, currentRoute, currentPageTitle,
            history: messages.slice(-13,-1).map(m => ({ role: m.role, content: m.content })),
            historyEnabled, memoryEnabled, searchWeb: searchRequested };
      progressTimers = [
        setTimeout(() => { if (typing.isConnected) typing.textContent = t("workingSlow"); }, 3500),
        setTimeout(() => { if (typing.isConnected) typing.textContent = t("workingVerySlow"); }, 9000)
      ];
      const response = await fetchJson(API_BASE + (requestMode === "explain" ? "/api/ai/explain" : "/api/v1/chat"),{
        method:"POST", body:JSON.stringify(requestBody)
      },searchRequested ? 100000 : 35000);
      typing.remove();
      const responseText = response.message || response.answer || (language === "vi" ? "Backend không trả về nội dung." : "The backend returned no content.");
      const sourceLabel = response.source === "gemini" ? t("sourceModel") : (response.source === "local-knowledge-fallback" ? t("localAI") : (response.source || (response.aiPowered ? t("sourceModel") : t("sourceWebsite"))));
      const answerMessage = addMessage("assistant",responseText,sourceLabel);
      if (response.webResults) addWebResults(response.webResults);
      if (requestMode === "explain") addExplanationActions(answerMessage, text, responseText, response.webResults);
      if (response.action && response.action.type === "navigate") performNavigation(response.action.target, response.action.term);
      if (response.action && response.action.type === "explain") showTermPopover(response.action.term || text, response.message, window.innerWidth-360, window.innerHeight-180);
      if (response.source === "web-disabled") addMessage("assistant",t("webDisabled"));
      if (response.health) await checkHealth();
    } catch (error) {
      typing.remove();
      const timedOut = error && error.name === "AbortError";
      const msg = timedOut
        ? t("requestTimedOut")
        : (error && Number.isFinite(error.status)
          ? (error.message || t("requestFailed"))
          : ((searchRequested || isExplicitWebSearch(text)) ? t("webSearchFailed") : t("requestFailed")));
      addMessage("assistant",msg,"",true);
      if (!timedOut && !(error && Number.isFinite(error.status))) setStatus("offline",t("statusOffline"));
      const retry=el("button",{type:"button",class:"motelona-ai-chip"},t("retry"));
      retry.addEventListener("click",()=>sendMessage(lastQuestion,mode,options));
      messagesEl.appendChild(retry); messagesEl.scrollTop=messagesEl.scrollHeight;
    } finally { progressTimers.forEach(clearTimeout); isBusy=false; sendButton.disabled=false; input.disabled=false; input.focus(); }
  }
  function isExplicitWebSearch(value) {
    return /^(?:t[iì]m(?: ki[eế]m)?\s+(?:tr[eê]n\s+)?(?:internet|m[aạ]ng|web)|tra c[uứ]u\s+(?:tr[eê]n\s+)?(?:internet|m[aạ]ng|web)|search\s+(?:the\s+)?(?:web|internet)|look\s+up(?:\s+online)?)/iu.test(String(value || "").trim());
  }
  function performNavigation(target, term) {
    const portfolioTargets = new Set(["hero", "about", "education", "skills", "projects", "stats", "contact"]);
    const detailTargets = new Set(["main-content", "motelona", "overview", "features", "architecture", "knowledge", "database", "quality", "scope", "roadmap"]);
    const isDetailPage = Boolean(document.querySelector(".motelona-detail-root"));
    const requestedTarget = String(target || "");
    const isPortfolioTarget = portfolioTargets.has(requestedTarget);
    const isDetailTarget = detailTargets.has(requestedTarget);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if ((!isDetailPage && isDetailTarget) || (isDetailPage && isPortfolioTarget)) {
      const destination = isDetailPage ? new URL("../../index.html", document.baseURI) : new URL("Project/1/motelona.html", document.baseURI);
      const section = requestedTarget === "motelona" ? "main-content" : requestedTarget;
      destination.hash = section;
      if (term) destination.searchParams.set("motelonaHighlight", String(term).slice(0, 120));
      window.location.assign(destination.href);
      return;
    }

    const safeTargets = isDetailPage ? detailTargets : portfolioTargets;
    const destination = isDetailPage && requestedTarget === "motelona" ? "main-content" : requestedTarget;
    if (!safeTargets.has(destination)) return addMessage("assistant", t("navMissing"));
    const node = document.getElementById(destination);
    if (!node) return addMessage("assistant", t("navMissing"));
    closePopover();
    node.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    node.classList.add("motelona-ai-target-pulse");
    setTimeout(() => node.classList.remove("motelona-ai-target-pulse"), 2200);
    const highlightTerm = term || (destination === "main-content" ? "MoteLona" : destination);
    setTimeout(() => {
      if (highlightTerm && !highlightRequestedText(node, highlightTerm) && term) addMessage("assistant", t("navHighlightMissing"));
    }, reduceMotion ? 0 : 180);
  }

  function highlightRequestedTextLegacy(container, rawTerm) {
    if (!container || !rawTerm) return false;
    const raw = String(rawTerm).trim().slice(0, 120);
    const tokens = raw.match(/[\\p{L}\\p{N}][\\p{L}\\p{N}'’’-]*/gu) || [];
    const stopWords = new Set(["the", "and", "that", "this", "about", "section", "paragraph", "part", "find", "show", "take", "me", "to", "đến", "phần", "đoạn", "nói", "về", "cho", "tôi", "xem"]);
    const useful = tokens.filter(word => !stopWords.has(word.toLowerCase()));
    const candidates = [raw, useful.slice(-3).join(" "), useful.slice(-2).join(" "), ...useful.sort((a, b) => b.length - a.length)]
      .map(value => value.trim()).filter((value, index, all) => value.length > 1 && all.indexOf(value) === index);
    const exclusion = "script,style,noscript,textarea,input,button,a,code,pre,[contenteditable='true'],.motelona-ai-root,.motelona-ai-panel,.motelona-ai-launcher";
    let foundRange = null;
    for (const candidate of candidates) {
      const expression = Array.from(candidate).map(ch => "\\^$.*+?()[]{}|".includes(ch) ? "\\" + ch : ch).join("").replace(/\s+/g, "\\s+");
      let regex;
      try { regex = new RegExp(expression, "iu"); } catch (_) { continue; }
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
        acceptNode(textNode) {
          if (!textNode.nodeValue || !textNode.nodeValue.trim() || !textNode.parentElement || textNode.parentElement.closest(exclusion)) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      while (walker.nextNode()) {
        const textNode = walker.currentNode;
        regex.lastIndex = 0;
        const match = regex.exec(textNode.nodeValue);
        if (!match) continue;
        foundRange = document.createRange();
        foundRange.setStart(textNode, match.index);
        foundRange.setEnd(textNode, match.index + match[0].length);
        break;
      }
      if (foundRange) break;
    }
    if (!foundRange) return false;

    const block = foundRange.startContainer.parentElement.closest("p,li,h1,h2,h3,h4,article") || container;
    block.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
    if (window.CSS && CSS.highlights && typeof Highlight !== "undefined") {
      try {
        CSS.highlights.set("motelona-ai-target", new Highlight(foundRange));
        setTimeout(() => CSS.highlights.delete("motelona-ai-target"), 7000);
        return true;
      } catch (_) { /* Use the semantic mark fallback below. */ }
    }
    try {
      const mark = document.createElement("mark");
      mark.className = "motelona-ai-navigation-highlight";
      foundRange.surroundContents(mark);
      setTimeout(() => {
        if (!mark.parentNode) return;
        const parent = mark.parentNode;
        while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
        mark.remove();
        parent.normalize();
      }, 7000);
      return true;
    } catch (_) { return false; }
  }

  function highlightRequestedText(container, rawTerm) {
    if (!container || !rawTerm) return false;
    const raw = String(rawTerm).trim().slice(0, 120);
    const words = raw.match(/[\p{L}\p{N}][\p{L}\p{N}'’'-]*/gu) || [];
    const stopWords = new Set(["the", "and", "that", "this", "about", "section", "paragraph", "part", "find", "show", "take", "me", "to", "đến", "phần", "đoạn", "nói", "về", "cho", "tôi", "xem"]);
    const useful = words.filter(word => !stopWords.has(word.toLocaleLowerCase()));
    const candidates = [raw, useful.slice(-3).join(" "), useful.slice(-2).join(" "), ...[...useful].sort((a, b) => b.length - a.length)]
      .map(value => value.trim()).filter((value, index, all) => value.length > 1 && all.indexOf(value) === index);
    const excluded = "script,style,noscript,textarea,input,button,a,code,pre,[contenteditable='true'],.motelona-ai-root,.motelona-ai-panel,.motelona-ai-launcher";
    const blockSelector = "p,li,h1,h2,h3,h4,article";
    const blocks = container.matches && container.matches(blockSelector) ? [container] : Array.from(container.querySelectorAll ? container.querySelectorAll(blockSelector) : []);
    if (!blocks.length || blocks[blocks.length - 1] !== container) blocks.push(container);
    let foundRange = null;
    let foundBlock = null;

    for (const candidate of candidates) {
      const escaped = Array.from(candidate).map(char => "\\^$.*+?()[]{}|".includes(char) ? "\\" + char : char).join("").replace(/\s+/g, "\\s+");
      let expression;
      try { expression = new RegExp(escaped, "iu"); } catch (_) { continue; }
      for (const block of blocks) {
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (!node.nodeValue || !node.nodeValue.trim() || !node.parentElement || node.parentElement.closest(excluded)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
        });
        let combined = "";
        const positions = [];
        let previousBlock = null;
        while (walker.nextNode()) {
          const node = walker.currentNode;
          const nearestBlock = node.parentElement.closest(blockSelector) || block;
          if (previousBlock && nearestBlock !== previousBlock) { combined += "\n"; positions.push(null); }
          previousBlock = nearestBlock;
          for (let offset = 0; offset < node.nodeValue.length; offset++) {
            combined += node.nodeValue[offset];
            positions.push({node, offset});
          }
        }
        expression.lastIndex = 0;
        let match;
        while ((match = expression.exec(combined))) {
          let first = match.index;
          let last = match.index + match[0].length - 1;
          while (first <= last && (!positions[first] || /\s/.test(combined[first]))) first++;
          while (last >= first && (!positions[last] || /\s/.test(combined[last]))) last--;
          const start = positions[first], end = positions[last];
          if (start && end) {
            foundRange = document.createRange();
            foundRange.setStart(start.node, start.offset);
            foundRange.setEnd(end.node, end.offset + 1);
            foundBlock = block;
            break;
          }
          if (!match[0].length) expression.lastIndex++;
        }
        if (foundRange) break;
      }
      if (foundRange) break;
    }

    if (!foundRange) return highlightRequestedTextLegacy(container, rawTerm);
    const scrollTarget = foundRange.startContainer.parentElement.closest(blockSelector) || foundBlock || container;
    scrollTarget.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block:"center"});
    if (window.CSS && CSS.highlights && typeof Highlight !== "undefined") {
      try {
        CSS.highlights.set("motelona-ai-target", new Highlight(foundRange));
        setTimeout(() => CSS.highlights.delete("motelona-ai-target"), 7000);
        return true;
      } catch (_) { /* Use the semantic mark fallback below. */ }
    }
    try {
      const mark = document.createElement("mark");
      mark.className = "motelona-ai-navigation-highlight";
      try { foundRange.surroundContents(mark); }
      catch (_) {
        const startBlock = foundRange.startContainer.parentElement && foundRange.startContainer.parentElement.closest(blockSelector);
        const endNode = foundRange.endContainer.nodeType === Node.ELEMENT_NODE ? foundRange.endContainer : foundRange.endContainer.parentElement;
        const endBlock = endNode && endNode.closest(blockSelector);
        if (startBlock && endBlock && startBlock !== endBlock) return false;
        mark.appendChild(foundRange.extractContents());
        foundRange.insertNode(mark);
      }
      setTimeout(() => {
        if (!mark.parentNode) return;
        const parent = mark.parentNode;
        while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
        mark.remove();
        parent.normalize();
      }, 7000);
      return true;
    } catch (_) { return false; }
  }

  function applyPendingNavigationHighlight() {
    const url = new URL(window.location.href);
    const term = url.searchParams.get("motelonaHighlight");
    if (!term) return;
    const destination = decodeURIComponent(window.location.hash.slice(1));
    const allowed = document.querySelector(".motelona-detail-root")
      ? new Set(["main-content", "overview", "features", "architecture", "knowledge", "database", "quality", "scope", "roadmap"])
      : new Set(["hero", "about", "education", "skills", "projects", "stats", "contact"]);
    if (!allowed.has(destination)) return;
    setTimeout(() => {
      const node = document.getElementById(destination);
      if (node) {
        node.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
        node.classList.add("motelona-ai-target-pulse");
        setTimeout(() => node.classList.remove("motelona-ai-target-pulse"), 2200);
        highlightRequestedText(node, term);
      }
      url.searchParams.delete("motelonaHighlight");
      history.replaceState(null, "", url.pathname + (url.search ? "?" + url.searchParams.toString() : "") + url.hash);
    }, 180);
  }
  function closePopover() { popover.hidden=true; }
  // Escape closes the top-most assistant surface and restores a predictable focus target.
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" && event.key !== "Esc") return;
    if (!popover.hidden) { closePopover(); return; }
    if (consentEl.classList.contains("is-open")) {
      consentEl.classList.remove("is-open");
      root.querySelector("[data-motelona-settings]").focus();
      return;
    }
    if (!panel.hidden) closePanel();
  });
  function showTermPopover(term, content, x, y) {
    root.querySelector("[data-popover-title]").textContent=term;
    root.querySelector("[data-popover-content]").textContent=content || (language === "vi" ? "Chưa có định nghĩa." : "No definition available.");
    const termEntry = terms.find(item => item.term.toLocaleLowerCase() === String(term || "").toLocaleLowerCase());
    const savedSource = root.querySelector("[data-popover-source]");
    const sourceUrl = safeExternalUrl(termEntry && termEntry.sourceUrl);
    savedSource.hidden = !sourceUrl;
    if (sourceUrl) savedSource.href = sourceUrl;
    popover.hidden=false;
    const width=Math.min(330,window.innerWidth-24), height=popover.offsetHeight || 140;
    popover.style.left=Math.max(12,Math.min(Number(x)||12,window.innerWidth-width-12))+"px";
    popover.style.top=Math.max(12,Math.min(Number(y)||12,window.innerHeight-height-12))+"px";
  }
  function termAtPoint(event) {
    let range=null;
    if (document.caretRangeFromPoint) range=document.caretRangeFromPoint(event.clientX,event.clientY);
    else if (document.caretPositionFromPoint) { const p=document.caretPositionFromPoint(event.clientX,event.clientY); if (p) { range=document.createRange(); range.setStart(p.offsetNode,p.offset); range.collapse(true); } }
    if (!range || !range.startContainer || range.startContainer.nodeType!==Node.TEXT_NODE) return null;
    const n=range.startContainer, offset=range.startOffset;
    return highlightedRanges.find(item=>item.range.startContainer===n && offset>=item.range.startOffset && offset<=item.range.endOffset) || null;
  }
  function refreshTermHighlights() {
    highlightedRanges=[];
    if (!window.CSS || !CSS.highlights || typeof Highlight === "undefined") return;
    try { CSS.highlights.delete("motelona-ai-terms"); } catch (_) {}
    const container=document.querySelector(".animfolio-container") || document.body;
    const exclusion="script,style,noscript,textarea,input,button,a,code,pre,[contenteditable='true'],.motelona-ai-root,.motelona-ai-panel,.motelona-ai-launcher";
    const termTexts=Array.from(new Set(terms.flatMap(term=>[term.en,term.vi]))).sort((a,b)=>b.length-a.length);
    const escaped=termTexts.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
    let regex; try { regex=new RegExp("(?<![\\p{L}\\p{N}_])("+escaped.join("|")+")(?![\\p{L}\\p{N}_])","giu"); } catch (_) { regex=new RegExp("\\b("+termTexts.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|")+")\\b","gi"); }
    const walker=document.createTreeWalker(container,NodeFilter.SHOW_TEXT,{acceptNode(node){ if(!node.nodeValue || !node.nodeValue.trim() || !node.parentElement || node.parentElement.closest(exclusion)) return NodeFilter.FILTER_REJECT; return NodeFilter.FILTER_ACCEPT; }});
    const ranges=[];
    while(walker.nextNode()) { const node=walker.currentNode; regex.lastIndex=0; let match; while((match=regex.exec(node.nodeValue))) { const range=document.createRange(); range.setStart(node,match.index); range.setEnd(node,match.index+match[0].length); ranges.push(range); highlightedRanges.push({term:match[0],range}); if(!match[0].length) regex.lastIndex++; } }
    if(ranges.length) CSS.highlights.set("motelona-ai-terms",new Highlight(...ranges));
  }
  async function loadSavedHistory() {
    if (!historyEnabled || !API_CONFIGURED) return;
    try {
      const data=await fetchJson(API_BASE+"/api/ai/history/"+encodeURIComponent(sessionId),{method:"GET"},8000);
      if (Array.isArray(data.items) && data.items.length) {
        messages=[]; messagesEl.replaceChildren(); suggestionsEl.hidden=true;
        data.items.slice(-40).forEach(m=>{ const node=el("div",{class:"motelona-ai-message motelona-ai-message--"+(m.role==="user"?"user":"assistant")},m.content); messagesEl.appendChild(node); messages.push({role:m.role,content:m.content}); });
        messagesEl.scrollTop=messagesEl.scrollHeight;
      }
    } catch (_) { /* History is optional; don't block chat if it is unavailable. */ }
  }
  async function getMemoryItems() {
    if (!memoryEnabled || !API_CONFIGURED) return;
    try {
      const data=await fetchJson(API_BASE+"/api/ai/memories?sessionId="+encodeURIComponent(sessionId),{method:"GET"},8000);
      if (Array.isArray(data.items)) {
        const wrap=el("div",{class:"motelona-ai-message motelona-ai-message--assistant"});
        wrap.appendChild(el("strong",{},language==="vi"?"Bộ nhớ đã lưu":"Saved memories"));
        data.items.slice(0,20).forEach(item=>{ const row=el("p",{},"• "+item.content); row.style.margin="8px 0"; const group=el("div",{}); const del=el("button",{type:"button",class:"motelona-ai-chip"},language==="vi"?"Xóa":"Delete"); del.addEventListener("click",async()=>{ del.disabled=true; try { await fetchJson(API_BASE+"/api/ai/memories/"+item.id+"?sessionId="+encodeURIComponent(sessionId),{method:"DELETE"},8000); group.remove(); } catch (_) { del.disabled=false; addMessage("assistant",t("requestFailed"),"",true); } }); group.append(row,del); wrap.appendChild(group); });
        messagesEl.appendChild(wrap); messagesEl.scrollTop=messagesEl.scrollHeight;
      }
    } catch (_) { addMessage("assistant",t("requestFailed"),"",true); }
  }

  launcher.addEventListener("click",openPanel);
  document.addEventListener("pointerdown", event => {
    if (!root.contains(event.target)) return;
    const selectedText = pageSelectionText();
    if (selectedText) capturedPageSelection = {text:selectedText, at:Date.now()};
  }, true);
  input.addEventListener("input", () => { capturedPageSelection = null; });
  document.querySelectorAll("[data-motelona-open]").forEach(button=>button.addEventListener("click",openPanel));
  root.querySelector("[data-motelona-close]").addEventListener("click",closePanel);
  root.querySelector("[data-motelona-settings]").addEventListener("click",()=>{syncConsentUI();consentEl.classList.add("is-open");});
  root.querySelector("[data-cancel-consent]").addEventListener("click",()=>consentEl.classList.remove("is-open"));
  root.querySelector("[data-save-consent]").addEventListener("click",async()=>{
    const oldHistory=historyEnabled;
    historyEnabled=root.querySelector("[data-history-consent]").checked;
    memoryEnabled=root.querySelector("[data-memory-consent]").checked;
    let preferencesPersisted=true;
    try { localStorage.setItem("motelona-history-enabled",String(historyEnabled)); localStorage.setItem("motelona-memory-enabled",String(memoryEnabled)); }
    catch (_) { preferencesPersisted=false; }
    let historyDeleteFailed=false;
    if (oldHistory && !historyEnabled) {
      try { await fetchJson(API_BASE+"/api/ai/history/"+encodeURIComponent(sessionId),{method:"DELETE"},8000); }
      catch (_) { historyDeleteFailed=true; }
    }
    syncToggles(); consentEl.classList.remove("is-open");
    addMessage("assistant",preferencesPersisted?t("settingsSaved"):t("settingsNotPersisted"));
    if (historyDeleteFailed) addMessage("assistant",t("historyDisableDeleteFailed"),"",true);
    if (historyEnabled) loadSavedHistory();
    if (memoryEnabled) getMemoryItems();
  });
  root.querySelector("[data-motelona-history]").addEventListener("click",()=>{syncConsentUI();consentEl.classList.add("is-open");root.querySelector("[data-history-consent]").focus();});
  root.querySelector("[data-motelona-memory]").addEventListener("click",()=>{syncConsentUI();consentEl.classList.add("is-open");root.querySelector("[data-memory-consent]").focus();});
  root.querySelector("[data-export-data]").addEventListener("click",async()=>{
    try {
      const data=await fetchJson(API_BASE+"/api/ai/export/"+encodeURIComponent(sessionId),{method:"GET"},12000);
      const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json;charset=utf-8"});
      const objectUrl=URL.createObjectURL(blob); const link=el("a",{href:objectUrl,download:"motelona-data-export-"+new Date().toISOString().slice(0,10)+".json"});
      document.body.appendChild(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(objectUrl),1000);
      addMessage("assistant",language==="vi"?"Đã tạo tệp xuất dữ liệu JSON. Hãy giữ tệp này ở nơi riêng tư.":"Created the JSON data export. Keep the file private.");
    } catch (_) { addMessage("assistant",t("requestFailed"),"",true); }
  });
  root.querySelector("[data-delete-history]").addEventListener("click",async()=>{if(!confirm(t("confirmDeleteHistory")))return; try{await fetchJson(API_BASE+"/api/ai/history/"+encodeURIComponent(sessionId),{method:"DELETE"},8000);messages=[];messagesEl.replaceChildren();addMessage("assistant",t("historyDeleted"));}catch(_){addMessage("assistant",t("requestFailed"),"",true);}});
  root.querySelector("[data-delete-memories]").addEventListener("click",async()=>{if(!confirm(t("confirmDeleteMemories")))return;try{await fetchJson(API_BASE+"/api/ai/memories?sessionId="+encodeURIComponent(sessionId),{method:"DELETE"},8000);addMessage("assistant",t("memoriesDeleted"));}catch(_){addMessage("assistant",t("requestFailed"),"",true);}});
  root.querySelector("[data-motelona-clear]").addEventListener("click",async()=>{
    let historyDeleteFailed=false;
    if(historyEnabled){try{await fetchJson(API_BASE+"/api/ai/history/"+encodeURIComponent(sessionId),{method:"DELETE"},8000);}catch(_){historyDeleteFailed=true;}}
    messages=[];messagesEl.replaceChildren();suggestionsEl.hidden=false;addMessage("assistant",t("welcome"));
    if(historyDeleteFailed) addMessage("assistant",t("historyDisableDeleteFailed"),"",true);
  });
  root.querySelector("[data-motelona-explain-advanced]").addEventListener("click",()=>explainCurrentText(true));
  root.querySelector("[data-popover-close]").addEventListener("click",closePopover);
  root.querySelector("[data-popover-search]").addEventListener("click",()=>{
    const term = root.querySelector("[data-popover-title]").textContent.trim();
    closePopover(); capturedPageSelection = null; openPanel(); sendMessage(term,"explain",{searchWeb:true});
  });
  root.querySelector("[data-popover-highlight]").addEventListener("click",()=>{
    const term = root.querySelector("[data-popover-title]").textContent.trim();
    closePopover();
    const page = document.querySelector(".animfolio-container") || document.body;
    addMessage("assistant",highlightRequestedText(page,term) ? t("highlightDone") : t("highlightFailed"));
    if (panel.hidden) openPanel();
  });
    root.querySelectorAll("[data-prompt]").forEach(button=>button.addEventListener("click",()=>sendMessage(language === "vi" ? button.dataset.questionVi : button.dataset.questionEn)));
  form.addEventListener("submit",event=>{event.preventDefault();const value=input.value;input.value="";sendMessage(value);});
  input.addEventListener("keydown",event=>{if(event.key==="Enter"&&!event.shiftKey){event.preventDefault();form.requestSubmit();}});
  document.addEventListener("click",event=>{
    if (event.target.closest(".motelona-ai-root") || event.target.closest("[data-motelona-open]")) return;
    const found=termAtPoint(event); if(!found) return;
    const termObject=terms.find(item=>item.term.toLowerCase()===found.term.toLowerCase() || item.en.toLowerCase()===found.term.toLowerCase() || item.vi.toLowerCase()===found.term.toLowerCase());
    if(!termObject)return;
    const definition=language==="vi"?(termObject.viDef||termObject.enDef):(termObject.enDef||termObject.viDef);
    const sample=termExamples[termObject.term] ? termExamples[termObject.term][language] : "";
    const normalizedContext=pageContext().toLocaleLowerCase();
    const isOnPage=normalizedContext.includes(termObject.term.toLocaleLowerCase());
    const contextNote=language==="vi" ? (isOnPage?"Liên hệ với nội dung trang: thuật ngữ này xuất hiện trong phần văn bản được cung cấp.":"Ghi chú dự án: thuật ngữ này không được xác nhận trong phần văn bản đang hiển thị; không nên kết luận rằng dự án đã dùng nó.") : (isOnPage?"Page context: this term appears in the supplied page text.":"Project note: this term was not found in the supplied page text, so its use in this project is not confirmed.");
    showTermPopover(found.term,definition+(sample?"\n\n"+(language==="vi"?"Ví dụ: ":"Example: ")+sample:"")+"\n\n"+contextNote,event.clientX+12,event.clientY+12);
  },true);
  window.addEventListener("resize",refreshTermHighlights);
  window.addEventListener("animfolio:language-change",event=>{setLanguage(event.detail && event.detail.language);});
  window.addEventListener("storage",event=>{if(event.key==="animfolio-language")setLanguage(event.newValue);});

  // Initial UI text is synced without mutating existing website text nodes.
  setLanguage(language); syncToggles(); refreshTermHighlights(); applyPendingNavigationHighlight();
  if(historyEnabled) loadSavedHistory();
  checkHealth();
})();
