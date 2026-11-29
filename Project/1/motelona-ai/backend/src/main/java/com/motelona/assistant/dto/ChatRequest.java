package com.motelona.assistant.dto;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ChatRequest(
        @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{4,100}") String sessionId,
        @NotBlank @Size(max = 3000) String message,
        String language,
        @Size(max = 24000) String websiteContext,
        @Size(max = 20) List<@Valid MessageTurn> history,
        Boolean historyEnabled,
        Boolean memoryEnabled,
        Boolean searchWeb,
        @Size(max = 32) String currentRoute,
        @Size(max = 180) String currentPageTitle
) {
    public ChatRequest(String sessionId, String message, String language, String websiteContext,
                       List<MessageTurn> history, Boolean historyEnabled, Boolean memoryEnabled, Boolean searchWeb) {
        this(sessionId, message, language, websiteContext, history, historyEnabled, memoryEnabled, searchWeb, "", "");
    }
}
