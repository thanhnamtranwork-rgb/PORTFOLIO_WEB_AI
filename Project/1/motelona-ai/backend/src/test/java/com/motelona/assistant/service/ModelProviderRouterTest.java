package com.motelona.assistant.service;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ModelProviderRouterTest {
    private static final String MODEL = "gemini-3.8-flash";

    @Test
    void routesHostedAnswersToGeminiOnce() throws Exception {
        AtomicInteger calls = new AtomicInteger();
        String payload = """
                {"candidates":[{"content":{"parts":[{"text":"Gemini answer"}]}}]}
                """;
        HttpServer server = server(200, payload, calls);
        server.start();
        try {
            ModelProviderRouter router = router(server, "test-key");

            var answer = router.answer(new ModelPrompt("system", "user", 128));

            assertEquals("gemini", answer.provider());
            assertEquals(MODEL, answer.model());
            assertEquals("Gemini answer", answer.text());
            assertEquals(1, calls.get());
            assertEquals(java.util.List.of("gemini"), router.configuredProviders());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void doesNotRetryAgainstAnotherModelApiWhenGeminiQuotaIsExhausted() throws Exception {
        AtomicInteger calls = new AtomicInteger();
        String payload = """
                {"error":{"message":"quota"}}
                """;
        HttpServer server = server(429, payload, calls);
        server.start();
        try {
            ModelProviderRouter router = router(server, "test-key");

            assertThrows(AiUnavailableException.class,
                    () -> router.answer(new ModelPrompt("system", "user", 128), Duration.ofSeconds(2)));
            assertEquals(1, calls.get());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void leavesLocalKnowledgeAsTheOnlyFallbackWhenNoGeminiKeyIsConfigured() {
        GeminiModelService gemini = new GeminiModelService(new ObjectMapper(), "", "", "", "", "");
        ModelProviderRouter router = new ModelProviderRouter(gemini);

        assertFalse(router.isConfigured());
        assertTrue(router.configuredProviders().isEmpty());
        assertEquals("local-knowledge-fallback", router.primaryProvider());
        assertThrows(AiUnavailableException.class, () -> router.answer(new ModelPrompt("system", "user", 128)));
    }

    private ModelProviderRouter router(HttpServer server, String apiKey) {
        String endpoint = "http://127.0.0.1:" + server.getAddress().getPort()
                + "/v1beta/models/{model}:generateContent";
        GeminiModelService gemini = new GeminiModelService(new ObjectMapper(), apiKey, "", "", endpoint, MODEL);
        return new ModelProviderRouter(gemini);
    }

    private HttpServer server(int statusCode, String payload, AtomicInteger calls) throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            calls.incrementAndGet();
            byte[] response = payload.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(statusCode, response.length);
            try (var output = exchange.getResponseBody()) { output.write(response); }
        });
        return server;
    }
}
