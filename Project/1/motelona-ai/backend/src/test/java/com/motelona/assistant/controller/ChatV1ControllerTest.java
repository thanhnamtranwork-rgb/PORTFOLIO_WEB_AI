package com.motelona.assistant.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.motelona.assistant.dto.ChatRequest;
import com.motelona.assistant.dto.ChatResponse;
import com.motelona.assistant.service.AiChatService;
import com.motelona.assistant.service.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;

class ChatV1ControllerTest {
    @Test void versionedChatRouteSharesTheProtectedChatServiceAndRateLimit() throws NoSuchMethodException {
        AiChatService service = mock(AiChatService.class);
        RateLimitService rateLimit = mock(RateLimitService.class);
        HttpServletRequest http = mock(HttpServletRequest.class);
        ChatRequest request = new ChatRequest("test-session", "hello", "en", "", List.of(), false, false, false,
                "home", "Portfolio home");
        ChatResponse response = new ChatResponse("Hi", null, false, "local", List.of());
        when(http.getRemoteAddr()).thenReturn("127.0.0.1");
        when(service.chat(request)).thenReturn(response);
        ChatV1Controller controller = new ChatV1Controller(service, rateLimit);

        assertEquals(response, controller.chat(request, http));
        verify(rateLimit).check("ai-chat-minute", "127.0.0.1", 12, Duration.ofMinutes(1));
        verify(rateLimit).check("ai-chat-day", "127.0.0.1", 100, Duration.ofDays(1));
        RequestMapping route = ChatV1Controller.class.getAnnotation(RequestMapping.class);
        PostMapping method = ChatV1Controller.class.getMethod("chat", ChatRequest.class, HttpServletRequest.class)
                .getAnnotation(PostMapping.class);
        assertEquals("/api/v1", route.value()[0]);
        assertEquals("/chat", method.value()[0]);
    }
}
