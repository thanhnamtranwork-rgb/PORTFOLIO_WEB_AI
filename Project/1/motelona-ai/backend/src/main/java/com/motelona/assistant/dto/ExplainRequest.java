package com.motelona.assistant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ExplainRequest(
        @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{4,100}") String sessionId,
        @Size(max = 2000) String term,
        @Size(max = 2000) String selectedText,
        @Size(max = 30) String level,
        String language,
        @Size(max = 24000) String websiteContext,
        Boolean searchWeb,
        @Size(max = 32) String currentRoute,
        @Size(max = 180) String currentPageTitle
) {
    public ExplainRequest(String sessionId, String term, String selectedText, String level, String language,
                         String websiteContext, Boolean searchWeb) {
        this(sessionId, term, selectedText, level, language, websiteContext, searchWeb, "", "");
    }
}
