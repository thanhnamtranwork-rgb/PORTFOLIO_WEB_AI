package com.motelona.assistant.service;

import com.motelona.assistant.dto.AnswerPresentation;
import com.motelona.assistant.dto.ChatResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Runs and validates API 2, returning a clean API 1 fallback on every failure path. */
@Service
public class AnswerPresentationService {
    private static final Logger log = LoggerFactory.getLogger(AnswerPresentationService.class);
    private final AnswerPresentationProvider provider;
    private final PresentationValidator validator;

    public AnswerPresentationService(AnswerPresentationProvider provider, PresentationValidator validator) {
        this.provider = provider;
        this.validator = validator;
    }

    public boolean isConfigured() { return provider.isConfigured(); }
    public String providerName() { return provider.providerName(); }

    public ChatResponse present(ChatResponse answerApi1, String language) {
        if (answerApi1 == null || !answerApi1.aiPowered()) return answerApi1;
        if (!provider.isConfigured()) return answerApi1.withPresentationStatus("NOT_CONFIGURED");
        try {
            AnswerPresentation presentation = provider.present(answerApi1.message(), language, answerApi1.webResults());
            validator.validate(presentation, answerApi1.message(), language);
            return answerApi1.withPresentation(presentation.plainLanguageAnswer(), presentation.blocks(), "COMPLETED");
        } catch (RuntimeException ex) {
            log.warn("API 2 presentation unavailable; exceptionType={}", ex.getClass().getSimpleName());
            return answerApi1.withPresentationStatus("PRESENTATION_FALLBACK");
        }
    }
}
