package com.motelona.assistant.dto;

import com.motelona.assistant.search.SearchProvider.SearchResult;
import java.util.List;

public record ChatResponse(String message, UiAction action, boolean aiPowered, String source, List<SearchResult> webResults,
                           String presentationStatus, List<VisualBlock> visualBlocks) {
    public ChatResponse {
        webResults = webResults == null ? List.of() : List.copyOf(webResults);
        presentationStatus = presentationStatus == null || presentationStatus.isBlank() ? "NOT_RUN" : presentationStatus;
        visualBlocks = visualBlocks == null ? List.of() : List.copyOf(visualBlocks);
    }

    public ChatResponse(String message, UiAction action, boolean aiPowered, String source, List<SearchResult> webResults) {
        this(message, action, aiPowered, source, webResults, aiPowered ? "NOT_RUN" : "NOT_REQUIRED", List.of());
    }

    public ChatResponse withPresentation(String value, List<VisualBlock> blocks, String status) {
        return new ChatResponse(value, action, aiPowered, source, webResults, status, blocks);
    }

    public ChatResponse withPresentationStatus(String status) {
        return new ChatResponse(message, action, aiPowered, source, webResults, status, List.of());
    }
}
