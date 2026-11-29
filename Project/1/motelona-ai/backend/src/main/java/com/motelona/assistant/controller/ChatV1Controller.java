package com.motelona.assistant.controller;

import com.motelona.assistant.dto.ChatRequest;
import com.motelona.assistant.dto.ChatResponse;
import com.motelona.assistant.service.AiChatService;
import com.motelona.assistant.service.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Duration;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Versioned chat contract; /api/ai/chat remains available for existing clients. */
@RestController
@RequestMapping("/api/v1")
public class ChatV1Controller {
    private final AiChatService chatService;
    private final RateLimitService rateLimit;

    public ChatV1Controller(AiChatService chatService, RateLimitService rateLimit) {
        this.chatService = chatService;
        this.rateLimit = rateLimit;
    }

    @PostMapping("/chat")
    public ChatResponse chat(@Valid @RequestBody ChatRequest request, HttpServletRequest http) {
        String ip = http.getRemoteAddr();
        rateLimit.check("ai-chat-minute", ip, 12, Duration.ofMinutes(1));
        rateLimit.check("ai-chat-day", ip, 100, Duration.ofDays(1));
        return chatService.chat(request);
    }
}
