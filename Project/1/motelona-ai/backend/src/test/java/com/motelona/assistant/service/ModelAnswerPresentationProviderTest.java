package com.motelona.assistant.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class ModelAnswerPresentationProviderTest {
    @Test void parsesAllowlistedPresentationJsonFromSeparateModelRequest() {
        GeminiModelService gemini = mock(GeminiModelService.class);
        when(gemini.isPresentationConfigured()).thenReturn(true);
        when(gemini.name()).thenReturn("gemini");
        when(gemini.answerPresentation(any(ModelPrompt.class), eq(Duration.ofSeconds(6))))
                .thenReturn("""
                        {"schemaVersion":1,"language":"en","plainLanguageAnswer":"A clear answer.",
                         "blocks":[{"type":"metric","title":"Count","text":"2 projects","values":[2.0]}],"warnings":[]}
                        """);
        ModelAnswerPresentationProvider provider = new ModelAnswerPresentationProvider(
                gemini, JsonMapper.builder().build(), true, 6000, 700);

        var result = provider.present("The portfolio contains 2 projects.", "en", List.of());

        assertEquals("A clear answer.", result.plainLanguageAnswer());
        assertEquals("metric", result.blocks().getFirst().type());
        assertEquals(2.0, result.blocks().getFirst().values().getFirst());
    }
}
