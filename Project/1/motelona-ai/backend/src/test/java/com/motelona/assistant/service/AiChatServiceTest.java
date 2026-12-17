package com.motelona.assistant.service;

import com.motelona.assistant.dto.ChatRequest;
import com.motelona.assistant.dto.MessageTurn;
import com.motelona.assistant.memory.MemoryService;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class AiChatServiceTest {
    @Test void greetingGetsAnImmediateReplyWithoutCallingTheModelOrRetrieval() {
        var modelRouter = mock(ModelProviderRouter.class);
        var localFallback = mock(com.motelona.assistant.ai.LocalAiEngine.class);
        var portfolio = mock(PortfolioService.class);
        var localSearch = mock(LocalSearchService.class);
        var files = mock(ProjectFileSearchService.class);
        var webResearch = mock(WebResearchService.class);
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(), localFallback,
                mock(MemoryService.class),
                mock(ActionRouter.class), localSearch, portfolio, files, webResearch);

        var answer = service.chat(new ChatRequest("test-session", "chào", "vi", "page context",
                List.of(), false, false, false));

        assertEquals("Chào bạn! Mình đây — bạn muốn hỏi gì?", answer.message());
        assertEquals("local", answer.source());
        verifyNoInteractions(modelRouter, localFallback, portfolio, localSearch, files, webResearch);
    }

    @Test void unrelatedQuestionIsStoppedBeforeAnyHostedModelCall() {
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.search(anyString(), anyString())).thenReturn(List.of());
        var files = mock(ProjectFileSearchService.class);
        when(files.search(anyString())).thenReturn(List.of());
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(),
                mock(com.motelona.assistant.ai.LocalAiEngine.class),
                mock(MemoryService.class), mock(ActionRouter.class), localSearch,
                mock(PortfolioService.class), files, mock(WebResearchService.class));

        var answer = service.chat(new ChatRequest("test-session", "Viết cho tôi một bài thơ về mèo",
                "vi", "", List.of(), false, false, false));

        assertEquals("scope-guard", answer.source());
        assertFalse(answer.aiPowered());
        assertTrue(answer.message().contains("Portfolio"));
        verifyNoInteractions(modelRouter, localSearch, files);
    }

    @Test void explicitWebSearchAllowsAnOtherwiseOutOfScopeQuestion() {
        List<ModelPrompt> prompts = new ArrayList<>();
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        when(modelRouter.answer(any())).thenAnswer(invocation -> {
            prompts.add(invocation.getArgument(0));
            return new ModelProviderRouter.ProviderAnswer("gemini", "test", "Answer with web sources");
        });
        var webResearch = mock(WebResearchService.class);
        when(webResearch.research(anyString(), anyString())).thenReturn(
                new WebResearchService.WebResearch("A public source", List.of(), "enabled"));
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.search(anyString(), anyString())).thenReturn(List.of());
        var files = mock(ProjectFileSearchService.class);
        when(files.search(anyString())).thenReturn(List.of());
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(),
                mock(com.motelona.assistant.ai.LocalAiEngine.class),
                mock(MemoryService.class), mock(ActionRouter.class), localSearch,
                mock(PortfolioService.class), files, webResearch);

        var answer = service.chat(new ChatRequest("test-session", "Thời tiết hôm nay thế nào?",
                "vi", "", List.of(), false, false, true));

        assertEquals("Answer with web sources", answer.message());
        assertEquals(1, prompts.size());
        verify(webResearch).research("Thời tiết hôm nay thế nào?", "vi");
    }

    @Test void projectFileQuestionDoesNotTriggerProjectInventoryGuidance() {
        List<String> guidance = new ArrayList<>();
        var service = serviceCapturingGuidance(guidance);

        service.chat(new ChatRequest("test-session", "Theo README của dự án, model Gemini mặc định là gì?",
                "vi", "", List.of(), false, false, false));

        assertEquals(1, guidance.size());
        assertFalse(guidance.getFirst().contains("complete published project inventory"));
    }

    @Test void projectInventoryQuestionGetsInventoryGuidance() {
        List<String> guidance = new ArrayList<>();
        var service = serviceCapturingGuidance(guidance);

        service.chat(new ChatRequest("test-session", "Trang này có những dự án nào?",
                "vi", "", List.of(), false, false, false));

        assertEquals(1, guidance.size());
        assertTrue(guidance.getFirst().contains("complete published project inventory"));
    }

    @Test void websiteProjectSuggestionIsAnsweredLocallyWithoutCallingGemini() {
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        var portfolio = mock(PortfolioService.class);
        when(portfolio.publicProjectContext()).thenReturn("PUBLIC PROJECTS\nPROJECT_CARD_COUNT:1");
        var localFallback = mock(com.motelona.assistant.ai.LocalAiEngine.class);
        when(localFallback.quickAnswer(anyString(), anyString(), anyString(), anyString()))
                .thenReturn("MoteLona — the only published project.");
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(), localFallback,
                mock(MemoryService.class), mock(ActionRouter.class), mock(LocalSearchService.class), portfolio,
                mock(ProjectFileSearchService.class), mock(WebResearchService.class));

        var answer = service.chat(new ChatRequest("test-session", "List the projects in this Portfolio",
                "en", "", List.of(), false, false, false));

        assertEquals("MoteLona — the only published project.", answer.message());
        assertEquals("local-knowledge-fallback", answer.source());
        verify(modelRouter, never()).answer(any());
        verify(portfolio, never()).aiContext();
    }

    @Test void projectInventoryUsesOnlyPublicProjectEvidence() {
        List<ModelPrompt> prompts = new ArrayList<>();
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        when(modelRouter.answer(any())).thenAnswer(invocation -> {
            prompts.add(invocation.getArgument(0));
            return new ModelProviderRouter.ProviderAnswer("gemini", "gemini-4-hydrogen", "MoteLona project");
        });
        var portfolio = mock(PortfolioService.class);
        when(portfolio.publicProjectContext()).thenReturn("PUBLIC PROJECTS\nPROJECT_CARD_COUNT:1\nPROJECT_CARD_BEGIN\ntitleVi=MoteLona\nPROJECT_CARD_END");
        when(portfolio.aiContext()).thenReturn("PRIVATE PROFILE AND SKILL EVIDENCE");
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.search(anyString(), anyString())).thenReturn(List.of());
        var files = mock(ProjectFileSearchService.class);
        when(files.search(anyString())).thenReturn(List.of());
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(),
                mock(com.motelona.assistant.ai.LocalAiEngine.class), mock(MemoryService.class),
                mock(ActionRouter.class), localSearch, portfolio, files, mock(WebResearchService.class));

        service.chat(new ChatRequest("test-session", "Kể về các dự án trong Portfolio", "vi", "", List.of(), false, false, false));

        assertEquals(1, prompts.size());
        assertTrue(prompts.getFirst().userPrompt().contains("titleVi=MoteLona"));
        assertFalse(prompts.getFirst().userPrompt().contains("PRIVATE PROFILE"));
        verify(portfolio, never()).aiContext();
    }

    @Test void projectDocumentQuestionUsesOnlyRetrievedDocumentsWithoutPortfolioContactContext() {
        List<ModelPrompt> prompts = new ArrayList<>();
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        when(modelRouter.answer(any())).thenAnswer(invocation -> {
            prompts.add(invocation.getArgument(0));
            return new ModelProviderRouter.ProviderAnswer("gemini", "gemini-4-hydrogen", "Local setup summary");
        });
        var portfolio = mock(PortfolioService.class);
        when(portfolio.aiContext()).thenReturn("PROFILE email: private@example.test");
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.search(anyString(), anyString())).thenReturn(List.of());
        var files = mock(ProjectFileSearchService.class);
        when(files.search(anyString())).thenReturn(List.of(
                "The launcher starts the website and backend. Check MongoDB with /api/portfolio/status."));
        var localFallback = mock(com.motelona.assistant.ai.LocalAiEngine.class);
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(), localFallback,
                mock(MemoryService.class), mock(ActionRouter.class), localSearch, portfolio, files,
                mock(WebResearchService.class));

        var answer = service.chat(new ChatRequest("test-session",
                "Trong DOCX hướng dẫn và docs/setup-and-run.md, tóm tắt cách khởi chạy website và kiểm tra Atlas.",
                "vi", "page contact private@example.test", List.of(new MessageTurn("user", "previous chat private@example.test")), false, false, false));

        assertEquals("Local setup summary", answer.message());
        assertTrue(answer.aiPowered());
        assertEquals(1, prompts.size());
        assertTrue(prompts.getFirst().userPrompt().contains("/api/portfolio/status"));
        assertFalse(prompts.getFirst().userPrompt().contains("private@example.test"));
        assertFalse(prompts.getFirst().userPrompt().contains("previous chat"));
        assertFalse(prompts.getFirst().userPrompt().contains("page contact"));
        assertTrue(prompts.getFirst().userPrompt().contains("Use only the retrieved project-file passages"));
        verify(files).search(contains("DOCX"));
        verify(portfolio, never()).aiContext();
        verify(localFallback, never()).quickAnswer(anyString(), anyString(), anyString(), anyString());
    }

    @Test void projectDocumentFallbackReturnsRetrievedPassagesAndLabelsMissingGeminiSynthesis() {
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        when(modelRouter.answer(any())).thenThrow(new AiUnavailableException("private provider payload", 429));
        var files = mock(ProjectFileSearchService.class);
        when(files.search(anyString())).thenReturn(List.of("The launcher starts the backend and website."));
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.search(anyString(), anyString())).thenReturn(List.of());
        var localFallback = mock(com.motelona.assistant.ai.LocalAiEngine.class);
        when(localFallback.chat(anyString(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn("An unrelated greeting.");
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(), localFallback,
                mock(MemoryService.class), mock(ActionRouter.class), localSearch, mock(PortfolioService.class),
                files, mock(WebResearchService.class));

        var answer = service.chat(new ChatRequest("test-session",
                "Theo tài liệu DOCX, giải thích cách khởi chạy website MoteLona.",
                "vi", "", List.of(), false, false, false));

        assertFalse(answer.aiPowered());
        assertEquals("local-knowledge-fallback", answer.source());
        assertTrue(answer.message().contains("HTTP 429"));
        assertTrue(answer.message().contains("chưa được AI tổng hợp"));
        assertTrue(answer.message().contains("The launcher starts the backend and website."));
        assertFalse(answer.message().contains("An unrelated greeting"));
        assertFalse(answer.message().contains("private provider payload"));
    }

    @Test void labelsFallbackAndShowsOnlySafeHttpStatusWhenGeminiFails() {
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        when(modelRouter.answer(any())).thenThrow(new AiUnavailableException("private Google payload", 403));
        var localFallback = mock(com.motelona.assistant.ai.LocalAiEngine.class);
        when(localFallback.chat(anyString(), anyString(), anyString(), anyString(), anyString()))
                .thenReturn("Câu trả lời cục bộ.");
        var files = mock(ProjectFileSearchService.class);
        when(files.search(anyString())).thenReturn(List.of());
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.search(anyString(), anyString())).thenReturn(List.of());
        var service = new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(), localFallback,
                mock(MemoryService.class), mock(ActionRouter.class), localSearch, mock(PortfolioService.class),
                files, mock(WebResearchService.class));

        var response = service.chat(new ChatRequest("test-session", "MoteLona dùng công nghệ nào?", "vi", "", List.of(), false, false, false));

        assertEquals("local-knowledge-fallback", response.source());
        assertFalse(response.aiPowered());
        assertTrue(response.message().contains("HTTP 403"));
        assertTrue(response.message().contains("câu trả lời cục bộ"));
        assertFalse(response.message().contains("private Google payload"));
    }

    private AiChatService serviceCapturingGuidance(List<String> captured) {
        var modelRouter = mock(ModelProviderRouter.class);
        when(modelRouter.isConfigured()).thenReturn(true);
        when(modelRouter.answer(any())).thenAnswer(invocation -> {
            ModelPrompt prompt = invocation.getArgument(0);
            captured.add(prompt.userPrompt());
            return new ModelProviderRouter.ProviderAnswer("gemini", "test", "Test answer");
        });
        var portfolio = mock(PortfolioService.class);
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.search(anyString(), anyString())).thenReturn(List.of());
        var files = mock(ProjectFileSearchService.class);
        when(files.search(anyString())).thenReturn(List.of());
        return new AiChatService(modelRouter, new ModelPromptBuilder(), new ScopeGuard(),
                mock(com.motelona.assistant.ai.LocalAiEngine.class), mock(MemoryService.class),
                mock(ActionRouter.class), localSearch, portfolio, files, mock(WebResearchService.class));
    }
}
