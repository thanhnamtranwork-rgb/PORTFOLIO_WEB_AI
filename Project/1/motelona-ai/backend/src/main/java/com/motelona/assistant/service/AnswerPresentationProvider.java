package com.motelona.assistant.service;

import com.motelona.assistant.dto.AnswerPresentation;
import com.motelona.assistant.search.SearchProvider.SearchResult;
import java.util.List;

/** Independent API 2 adapter. It receives a completed API 1 answer and cannot access tools. */
public interface AnswerPresentationProvider {
    boolean isConfigured();
    String providerName();
    AnswerPresentation present(String answer, String language, List<SearchResult> sources);
}
