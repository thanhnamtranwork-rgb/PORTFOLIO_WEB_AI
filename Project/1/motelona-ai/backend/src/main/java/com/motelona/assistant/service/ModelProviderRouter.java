package com.motelona.assistant.service;

import java.time.Duration;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** Sends hosted generation to Gemini only; local retrieval is the caller's fallback. */
@Service
public class ModelProviderRouter {
    private static final Logger log = LoggerFactory.getLogger(ModelProviderRouter.class);
    private static final Duration TOTAL_REQUEST_BUDGET = Duration.ofSeconds(12);
    private static final Duration MAX_PROVIDER_ATTEMPT = Duration.ofSeconds(7);
    private final GeminiModelService gemini;

    public ModelProviderRouter(GeminiModelService gemini) {
        this.gemini = gemini;
    }

    public ProviderAnswer answer(ModelPrompt prompt) {
        return answer(prompt, TOTAL_REQUEST_BUDGET);
    }

    public ProviderAnswer answer(ModelPrompt prompt, Duration requestBudget) {
        if (!gemini.isConfigured()) throw new AiUnavailableException("Gemini chưa được cấu hình.");
        Duration budget = requestBudget == null || requestBudget.isNegative() || requestBudget.isZero()
                ? TOTAL_REQUEST_BUDGET
                : requestBudget.compareTo(TOTAL_REQUEST_BUDGET) > 0 ? TOTAL_REQUEST_BUDGET : requestBudget;
        Duration attemptTimeout = budget.compareTo(MAX_PROVIDER_ATTEMPT) > 0 ? MAX_PROVIDER_ATTEMPT : budget;
        long started = System.nanoTime();
        try {
            String text = gemini.answer(prompt, attemptTimeout);
            long elapsedMillis = (System.nanoTime() - started) / 1_000_000;
            log.debug("Gemini completed in {}ms", elapsedMillis);
            return new ProviderAnswer(gemini.name(), gemini.modelName(), text);
        } catch (ModelRefusalException ex) {
            throw ex;
        } catch (RuntimeException ex) {
            long elapsedMillis = (System.nanoTime() - started) / 1_000_000;
            log.warn("Gemini request failed after {}ms; local knowledge fallback may be used", elapsedMillis);
            throw ex instanceof AiUnavailableException unavailable
                    ? unavailable : new AiUnavailableException("Gemini request failed.", ex);
        }
    }

    public boolean isConfigured() { return gemini.isConfigured(); }
    public String primaryProvider() { return isConfigured() ? gemini.name() : "local-knowledge-fallback"; }
    public String primaryModel() { return isConfigured() ? gemini.modelName() : "local-knowledge-fallback"; }
    public List<String> configuredProviders() { return isConfigured() ? List.of(gemini.name()) : List.of(); }

    public record ProviderAnswer(String provider, String model, String text) { }
}
