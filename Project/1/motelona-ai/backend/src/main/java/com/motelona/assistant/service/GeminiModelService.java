package com.motelona.assistant.service;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.node.ObjectNode;

/** Calls Google's Gemini generateContent API from the server; credentials never reach the browser. */
@Service
public class GeminiModelService {
    private static final Logger log = LoggerFactory.getLogger(GeminiModelService.class);
    static final String FREE_TIER_MODEL = "gemini-3.8-flash";
    private static final String GENERATE_CONTENT_ENDPOINT =
            "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent";
    private final ObjectMapper mapper;
    private final HttpClient client;
    private final List<ApiCredential> answerApiKeys;
    private final String presentationApiKey;
    private final String endpointTemplate;
    private final String model;

    @Autowired
    public GeminiModelService(ObjectMapper mapper,
                              @Value("${motelona.gemini.api-key-1:}") String apiKey1,
                              @Value("${motelona.gemini.api-key-2:}") String apiKey2,
                              @Value("${motelona.gemini.api-key-3:}") String apiKey3) {
        this(mapper, apiKey1, apiKey2, apiKey3, GENERATE_CONTENT_ENDPOINT, FREE_TIER_MODEL);
    }

    GeminiModelService(ObjectMapper mapper, String apiKey1, String apiKey2, String apiKey3,
                       String endpoint, String model) {
        this.mapper = mapper;
        this.answerApiKeys = answerCredentials(apiKey1, apiKey2);
        this.presentationApiKey = normalizeKey(apiKey3);
        this.endpointTemplate = endpoint == null || endpoint.isBlank()
                ? GENERATE_CONTENT_ENDPOINT : endpoint.trim();
        this.model = model == null || model.isBlank() ? FREE_TIER_MODEL : model.trim();
        this.client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
    }

    public String name() { return "gemini"; }
    public boolean isConfigured() { return !answerApiKeys.isEmpty(); }
    public boolean isPresentationConfigured() { return !presentationApiKey.isBlank(); }
    public String modelName() { return model; }

    public String answer(ModelPrompt prompt) {
        return answer(prompt, Duration.ofSeconds(20));
    }

    public String answer(ModelPrompt prompt, Duration timeout) {
        if (!isConfigured()) throw new AiUnavailableException("Gemini chưa được cấu hình.");
        Duration totalTimeout = timeout == null || timeout.isNegative() || timeout.isZero()
                ? Duration.ofSeconds(20) : timeout;
        long deadline = System.nanoTime() + totalTimeout.toNanos();
        RuntimeException lastKeyFailure = null;
        for (ApiCredential credential : answerApiKeys) {
            long remainingNanos = deadline - System.nanoTime();
            if (remainingNanos <= 0) break;
            try {
                return answerWithKey(prompt, Duration.ofNanos(remainingNanos), credential.value());
            } catch (ApiKeyUnavailableException ex) {
                lastKeyFailure = ex;
                log.warn("Gemini API 1 key slot {} returned HTTP {}; trying the next configured key",
                        credential.slot(), ex.statusCode());
            }
        }
        if (lastKeyFailure != null) throw lastKeyFailure;
        if (System.nanoTime() >= deadline) {
            throw new AiUnavailableException("Hết thời gian thử các Gemini API key đã cấu hình.");
        }
        throw new AiUnavailableException("Gemini chưa được cấu hình.");
    }

    /** API 2 is pinned to key 3 and never borrows either API 1 key. */
    public String answerPresentation(ModelPrompt prompt, Duration timeout) {
        if (!isPresentationConfigured()) throw new AiUnavailableException("Gemini API 2 chưa được cấu hình.");
        return answerWithKey(prompt, timeout, presentationApiKey);
    }

    private String answerWithKey(ModelPrompt prompt, Duration timeout, String apiKey) {
        Duration requestTimeout = timeout == null || timeout.isNegative() || timeout.isZero()
                ? Duration.ofSeconds(20) : timeout;
        ObjectNode body = mapper.createObjectNode();
        body.putObject("systemInstruction").putArray("parts").addObject().put("text", prompt.systemInstruction());
        body.putArray("contents").addObject().put("role", "user").putArray("parts")
                .addObject().put("text", prompt.userPrompt());
        body.putObject("generationConfig").put("maxOutputTokens", prompt.maxOutputTokens());
        try {
            String endpoint = endpointTemplate.replace("{model}", URLEncoder.encode(model, StandardCharsets.UTF_8));
            HttpRequest request = HttpRequest.newBuilder(URI.create(endpoint))
                    .timeout(requestTimeout)
                    .header("x-goog-api-key", apiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)))
                    .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("Gemini generateContent API returned HTTP {}", response.statusCode());
                throw apiError(response.statusCode());
            }
            String answer = extractOutputText(mapper.readTree(response.body()));
            if (answer.isBlank()) throw new AiUnavailableException("Gemini chưa trả về nội dung văn bản.");
            return answer;
        } catch (AiUnavailableException ex) {
            throw ex;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new AiUnavailableException("Yêu cầu tới Gemini bị gián đoạn.");
        } catch (IOException | IllegalArgumentException ex) {
            log.warn("Gemini request failed; exceptionType={}", ex.getClass().getSimpleName());
            throw new AiUnavailableException("Không kết nối được Gemini.");
        }
    }

    /** Keeps the existing direct-call API available for small integrations and tests. */
    public String answer(String question, String language, String pageContext, java.util.List<String> localMatches,
                         java.util.List<String> projectFileMatches, String memoryContext, String conversationHistory,
                         String webResearchSummary, java.util.List<com.motelona.assistant.search.SearchProvider.SearchResult> webResults,
                         String taskHint) {
        ModelPrompt prompt = new ModelPromptBuilder().build(question, language, pageContext, localMatches,
                projectFileMatches, memoryContext, conversationHistory, webResearchSummary, webResults, taskHint);
        return answer(prompt);
    }

    private AiUnavailableException apiError(int status) {
        if (status == 401 || status == 403) {
            return new ApiKeyUnavailableException("Gemini từ chối API key hoặc quyền truy cập.", status);
        }
        if (status == 429) {
            return new ApiKeyUnavailableException("Gemini đang giới hạn yêu cầu hoặc đã hết quota.", status);
        }
        if (status >= 500 || status == 408) return new AiUnavailableException("Gemini đang tạm thời gặp sự cố.");
        return new AiUnavailableException("Gemini từ chối yêu cầu; hãy kiểm tra model và endpoint.");
    }

    private static List<ApiCredential> answerCredentials(String apiKey1, String apiKey2) {
        List<ApiCredential> credentials = new ArrayList<>(2);
        String first = normalizeKey(apiKey1);
        String second = normalizeKey(apiKey2);
        if (!first.isBlank()) credentials.add(new ApiCredential(1, first));
        if (!second.isBlank() && !second.equals(first)) credentials.add(new ApiCredential(2, second));
        return List.copyOf(credentials);
    }

    private static String normalizeKey(String apiKey) {
        return apiKey == null ? "" : apiKey.trim();
    }

    private String extractOutputText(JsonNode response) {
        StringBuilder output = new StringBuilder();
        JsonNode candidates = response.path("candidates");
        if (candidates.isArray() && !candidates.isEmpty()) {
            JsonNode candidate = candidates.get(0);
            String finishReason = candidate.path("finishReason").stringValueOpt().orElse("");
            if ("SAFETY".equalsIgnoreCase(finishReason) || "RECITATION".equalsIgnoreCase(finishReason)) {
                throw new ModelRefusalException(name());
            }
            JsonNode parts = candidate.path("content").path("parts");
            if (parts.isArray()) {
                for (JsonNode part : parts) {
                    if (part.path("thought").asBoolean()) continue;
                    String text = part.path("text").stringValueOpt().orElse("").trim();
                    if (!text.isBlank()) {
                        if (!output.isEmpty()) output.append('\n');
                        output.append(text);
                    }
                }
            }
        }
        return output.toString().trim();
    }

    private record ApiCredential(int slot, String value) { }

    private static final class ApiKeyUnavailableException extends AiUnavailableException {
        private final int statusCode;

        private ApiKeyUnavailableException(String message, int statusCode) {
            super(message);
            this.statusCode = statusCode;
        }

        private int statusCode() { return statusCode; }
    }
}
