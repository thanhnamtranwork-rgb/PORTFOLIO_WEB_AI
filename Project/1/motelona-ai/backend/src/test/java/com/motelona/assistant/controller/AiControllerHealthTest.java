package com.motelona.assistant.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.motelona.assistant.search.SearchProvider;
import com.motelona.assistant.service.AiChatService;
import com.motelona.assistant.service.RateLimitService;
import java.util.Map;
import org.junit.jupiter.api.Test;

class AiControllerHealthTest {
    @Test
    void reportsGeminiHydrogenAndWebSearchStatusWithoutPresentationStage() {
        SearchProvider searchProvider = mock(SearchProvider.class);
        when(searchProvider.isEnabled()).thenReturn(true);
        AiChatService aiChatService = mock(AiChatService.class);
        when(aiChatService.modelName()).thenReturn("gemini-4-hydrogen");
        when(aiChatService.activeProvider()).thenReturn("gemini");
        when(aiChatService.isAiConfigured()).thenReturn(true);
        when(aiChatService.isChatReady()).thenReturn(true);
        when(aiChatService.isInternetSearchEnabled()).thenReturn(true);
        when(aiChatService.webSearchProvider()).thenReturn("Public web search and source reading");
        AiController controller = new AiController(aiChatService, mock(RateLimitService.class), searchProvider);
        Map<String, Object> health = controller.health();
        assertEquals("up", health.get("backend"));
        assertEquals("gemini-4-hydrogen", health.get("model"));
        assertEquals("gemini", health.get("provider"));
        assertEquals("gemini-developer-api", health.get("engine"));
        assertEquals("Gemini 4 Hydrogen + local knowledge fallback", health.get("engineVersion"));
        assertEquals(false, health.get("apiKeyRequired"));
        assertTrue((Boolean) health.get("modelConfigured"));
        assertTrue((Boolean) health.get("chatReady"));
        assertTrue((Boolean) health.get("apiKeyConfigured"));
        assertFalse(health.containsKey("presentationApiConfigured"));
        assertTrue(String.valueOf(health.get("message")).contains("one request per answer"));
        assertTrue((Boolean) health.get("internetSearchEnabled"));
        assertTrue(String.valueOf(health.get("internetSearchProvider")).contains("Public web search"));
    }
}
