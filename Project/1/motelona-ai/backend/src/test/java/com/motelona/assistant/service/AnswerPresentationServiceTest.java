package com.motelona.assistant.service;

import com.motelona.assistant.dto.AnswerPresentation;
import com.motelona.assistant.dto.ChatResponse;
import com.motelona.assistant.dto.VisualBlock;
import com.motelona.assistant.search.SearchProvider.SearchResult;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class AnswerPresentationServiceTest {
    private static final SearchResult SOURCE = new SearchResult("Portfolio", "Published profile data", "https://example.org/profile");

    @Test void secondStageRephrasesAndReturnsGroundedBlocksWhilePreservingApi1Sources() {
        var provider = new FakeProvider(new AnswerPresentation(1, "en", "The portfolio lists 13 skills.",
                List.of(new VisualBlock("metric", "Skills", "13 listed skills", List.of(), List.of(), List.of(), List.of(), List.of(), "")), List.of()));
        var service = new AnswerPresentationService(provider, new PresentationValidator());
        var answerApi1 = new ChatResponse("The Portfolio contains 13 listed skills.", null, true, "gemini", List.of(SOURCE));

        var result = service.present(answerApi1, "en");

        assertEquals("The portfolio lists 13 skills.", result.message());
        assertEquals("COMPLETED", result.presentationStatus());
        assertEquals(1, result.visualBlocks().size());
        assertEquals(List.of(SOURCE), result.webResults());
        assertEquals("The Portfolio contains 13 listed skills.", provider.receivedAnswer);
        assertEquals("en", provider.receivedLanguage);
        assertEquals(List.of(SOURCE), provider.receivedSources);
    }

    @Test void unsupportedNewNumericClaimFallsBackToCleanApi1Answer() {
        var provider = new FakeProvider(new AnswerPresentation(1, "en", "The portfolio lists 200 skills.", List.of(), List.of()));
        var service = new AnswerPresentationService(provider, new PresentationValidator());
        var answerApi1 = new ChatResponse("The Portfolio contains 13 listed skills.", null, true, "gemini", List.of(SOURCE));

        var result = service.present(answerApi1, "en");

        assertEquals(answerApi1.message(), result.message());
        assertEquals("PRESENTATION_FALLBACK", result.presentationStatus());
        assertTrue(result.visualBlocks().isEmpty());
        assertEquals(List.of(SOURCE), result.webResults());
    }

    @Test void unavailableSecondStageKeepsApi1Answer() {
        var provider = new FakeProvider(null);
        provider.failure = new AiUnavailableException("Timed out.");
        var service = new AnswerPresentationService(provider, new PresentationValidator());
        var answerApi1 = new ChatResponse("A grounded answer.", null, true, "gemini", List.of());

        var result = service.present(answerApi1, "en");

        assertEquals(answerApi1.message(), result.message());
        assertEquals("PRESENTATION_FALLBACK", result.presentationStatus());
    }

    @Test void localAnswerDoesNotPayForPresentationCall() {
        var provider = new FakeProvider(null);
        var service = new AnswerPresentationService(provider, new PresentationValidator());
        var answerApi1 = new ChatResponse("A verified local answer.", null, false, "local", List.of());

        var result = service.present(answerApi1, "en");

        assertSame(answerApi1, result);
        assertFalse(provider.called);
    }

    private static final class FakeProvider implements AnswerPresentationProvider {
        private final AnswerPresentation result;
        private RuntimeException failure;
        private boolean called;
        private String receivedAnswer;
        private String receivedLanguage;
        private List<SearchResult> receivedSources;

        private FakeProvider(AnswerPresentation result) { this.result = result; }
        @Override public boolean isConfigured() { return true; }
        @Override public String providerName() { return "fake-presentation"; }
        @Override public AnswerPresentation present(String answer, String language, List<SearchResult> sources) {
            called = true;
            receivedAnswer = answer;
            receivedLanguage = language;
            receivedSources = sources;
            if (failure != null) throw failure;
            return result;
        }
    }
}
