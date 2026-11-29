package com.motelona.assistant.service;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GeminiModelServiceTest {
    private static final String MODEL = "gemini-3.8-flash";

    @Test
    void sendsGeminiGenerateContentRequestAndReturnsOnlyNonThoughtText() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        AtomicReference<String> requestBody = new AtomicReference<>();
        AtomicReference<String> apiKeyHeader = new AtomicReference<>();
        server.createContext("/v1beta/models/gemini-3.8-flash:generateContent", exchange -> {
            requestBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            apiKeyHeader.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            byte[] response = """
                    {"candidates":[{"content":{"role":"model","parts":[
                      {"text":"private thought","thought":true},
                      {"text":"Useful answer."}
                    ]}}]}
                    """.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, response.length);
            try (var output = exchange.getResponseBody()) { output.write(response); }
        });
        server.start();

        try {
            String endpoint = "http://127.0.0.1:" + server.getAddress().getPort()
                    + "/v1beta/models/{model}:generateContent";
            GeminiModelService service = new GeminiModelService(
                    new ObjectMapper(), "test-key", "", "", endpoint, MODEL);

            String answer = service.answer("Explain Gemini briefly", "en", "", List.of(), List.of(),
                    "", "", "", List.of(), "");

            var sent = new ObjectMapper().readTree(requestBody.get());
            assertEquals("test-key", apiKeyHeader.get());
            assertFalse(requestBody.get().contains("test-key"));
            assertTrue(sent.path("systemInstruction").path("parts").get(0).path("text").isString());
            assertEquals("user", sent.path("contents").get(0).path("role").stringValue());
            assertTrue(sent.path("contents").get(0).path("parts").get(0).path("text").stringValue()
                    .contains("Explain Gemini briefly"));
            assertEquals(384, sent.path("generationConfig").path("maxOutputTokens").asInt());
            assertEquals("Useful answer.", answer);
        } finally {
            server.stop(0);
        }
    }

    @Test
    void triesApi1Key2AfterKey1RunsOutOfQuota() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        List<String> receivedKeys = new CopyOnWriteArrayList<>();
        AtomicInteger calls = new AtomicInteger();
        server.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            receivedKeys.add(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            int call = calls.incrementAndGet();
            int status = call == 1 ? 429 : 200;
            String payload = call == 1
                    ? "{\"error\":{\"message\":\"quota exhausted\"}}"
                    : "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"Key 2 answer\"}]}}]}";
            byte[] response = payload.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, response.length);
            try (var output = exchange.getResponseBody()) { output.write(response); }
        });
        server.start();

        try {
            String endpoint = "http://127.0.0.1:" + server.getAddress().getPort()
                    + "/v1beta/models/{model}:generateContent";
            GeminiModelService service = new GeminiModelService(
                    new ObjectMapper(), "api-1-key-1", "api-1-key-2", "api-2-key-3", endpoint, MODEL);

            String answer = service.answer(new ModelPrompt("system", "user", 128), Duration.ofSeconds(3));

            assertEquals("Key 2 answer", answer);
            assertEquals(List.of("api-1-key-1", "api-1-key-2"), receivedKeys);
            assertEquals(2, calls.get());
        } finally {
            server.stop(0);
        }
    }

    @Test
    void api2UsesOnlyKey3() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        AtomicReference<String> apiKeyHeader = new AtomicReference<>();
        server.createContext("/v1beta/models/" + MODEL + ":generateContent", exchange -> {
            apiKeyHeader.set(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
            byte[] response = "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"Presentation\"}]}}]}"
                    .getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, response.length);
            try (var output = exchange.getResponseBody()) { output.write(response); }
        });
        server.start();

        try {
            String endpoint = "http://127.0.0.1:" + server.getAddress().getPort()
                    + "/v1beta/models/{model}:generateContent";
            GeminiModelService service = new GeminiModelService(
                    new ObjectMapper(), "api-1-key-1", "api-1-key-2", "api-2-key-3", endpoint, MODEL);

            String response = service.answerPresentation(new ModelPrompt("system", "user", 128), Duration.ofSeconds(3));

            assertEquals("Presentation", response);
            assertEquals("api-2-key-3", apiKeyHeader.get());
        } finally {
            server.stop(0);
        }
    }
}
