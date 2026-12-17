package com.motelona.assistant.ai;

import com.motelona.assistant.service.GlossaryService;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class LocalAiEngineTest {
    private final LocalAiEngine engine = new LocalAiEngine(new GlossaryService());

    @Test
    void greetsInVietnameseWithoutExternalModel() {
        String answer = engine.chat("Xin chào", "vi", "", "");
        assertTrue(answer.contains("MoteLona"));
        assertTrue(answer.contains("trò chuyện"));
        assertFalse(answer.contains("Java"), "A greeting should not inject an unrelated project pitch.");
    }

    @Test
    void retrievesSkillsFromSuppliedPortfolioContext() {
        String context = "Skills: skillName: Java; categoryName: Backend; proficiencyLevel: Intermediate\n"
                + "Projects: title: Portfolio; shortDescription: Personal website";
        String answer = engine.chat("Bạn có những kỹ năng nào?", "vi", context, "");
        assertTrue(answer.contains("Java"));
        assertTrue(answer.contains("kỹ năng"));
    }

    @Test
    void listsOnlyPublishedProjectsForTheWebsiteSuggestionWording() {
        String context = "PUBLIC PROJECTS (verified Portfolio records):\nPROJECT_CARD_COUNT:1\n"
                + "PROJECT_CARD_BEGIN\ntitle=MoteLona\nsummary=A bilingual Portfolio assistant.\nPROJECT_CARD_END";

        String answer = engine.quickAnswer("List the projects in this Portfolio", "en", context, "");

        assertTrue(answer.contains("MoteLona"));
        assertTrue(answer.contains("bilingual Portfolio assistant"));
        assertFalse(answer.contains("database"));
    }

    @Test
    void doesNotInventOwnerFactsWhenContextIsMissing() {
        String answer = engine.chat("Bạn đã học ở trường nào?", "vi", "", "");
        assertTrue(answer.contains("chưa có nội dung") || answer.contains("chưa tìm thấy"));
        assertFalse(answer.contains("Đại học Bách khoa"));
    }

    @Test
    void explainsKnownLocalGlossaryTerm() {
        String answer = engine.explain("TF-IDF là gì?", "basic", "vi", "");
        assertTrue(answer.contains("TF-IDF"));
        assertTrue(answer.contains("tần suất"));
    }

    @Test
    void clearlyDisclosesUnknownGeneralQuestionLimits() {
        String answer = engine.chat("Ai sẽ vô địch giải đấu năm tới?", "vi", "", "");
        assertTrue(answer.contains("chưa tìm thấy"));
        assertTrue(answer.contains("Tìm web"));
        assertFalse(answer.contains("đội tuyển sẽ vô địch"), "An unknown future result must not be invented.");
    }
}
