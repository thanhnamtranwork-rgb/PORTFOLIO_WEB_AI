package com.motelona.assistant.service;

import com.motelona.assistant.dto.AnswerPresentation;
import com.motelona.assistant.dto.VisualBlock;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/** Validates API 2 output before it can replace the grounded API 1 answer. */
@Component
public class PresentationValidator {
    private static final Set<String> TYPES = Set.of("paragraph", "bullets", "table", "metric", "timeline", "chart");
    private static final Pattern NUMBER = Pattern.compile("(?<![\\p{L}\\p{N}])\\d+(?:[.,]\\d+)?%?(?![\\p{L}\\p{N}])");

    public void validate(AnswerPresentation presentation, String answerApi1, String requestedLanguage) {
        if (presentation == null || presentation.schemaVersion() != 1) invalid("Unsupported presentation schema.");
        String expectedLanguage = "vi".equalsIgnoreCase(requestedLanguage) ? "vi" : "en";
        if (!expectedLanguage.equalsIgnoreCase(presentation.language())) invalid("Presentation language does not match the request.");
        String answer = clean(presentation.plainLanguageAnswer(), 9000);
        if (answer.isBlank()) invalid("Presentation answer is empty.");
        if (!presentation.warnings().isEmpty()) invalid("Presentation cannot introduce warnings.");
        if (presentation.blocks().size() > 8) invalid("Too many presentation blocks.");
        if (!numbers(answerApi1).equals(numbers(answer))) invalid("Presentation changed or added numeric facts.");
        for (VisualBlock block : presentation.blocks()) validateBlock(block, answerApi1);
    }

    private void validateBlock(VisualBlock block, String answerApi1) {
        if (block == null || !TYPES.contains(block.type())) invalid("Unknown visual block type.");
        if (length(block.title()) > 140 || length(block.text()) > 2400 || length(block.description()) > 500) {
            invalid("Presentation block exceeds text bounds.");
        }
        List<String> content = new java.util.ArrayList<>();
        content.add(block.title());
        content.add(block.text());
        content.add(block.description());
        content.addAll(block.items());
        content.addAll(block.headers());
        content.addAll(block.labels());
        block.rows().forEach(content::addAll);
        if (block.items().size() > 12 || block.headers().size() > 6 || block.rows().size() > 12
                || block.labels().size() > 12 || block.values().size() > 12) {
            invalid("Presentation block has too many values.");
        }
        if ("table".equals(block.type())) {
            if (block.headers().isEmpty() || block.rows().isEmpty()) invalid("Table requires headers and rows.");
            if (block.rows().stream().anyMatch(row -> row.size() != block.headers().size())) invalid("Table row size is inconsistent.");
        }
        if ("chart".equals(block.type())) {
            if (block.labels().size() < 2 || block.labels().size() != block.values().size()) invalid("Chart data is incomplete.");
            if (block.values().stream().anyMatch(value -> value == null || !Double.isFinite(value))) invalid("Chart values must be finite.");
        }
        for (String value : content) {
            if (length(value) > 800 || !containsAllNumbers(answerApi1, value)) invalid("Visual block contains unsupported facts.");
        }
        for (Double value : block.values()) {
            if (value == null || !containsAllNumbers(answerApi1, value.toString())) invalid("Chart value is not grounded in the answer.");
        }
    }

    private boolean containsAllNumbers(String source, String candidate) {
        var sourceNumbers = numbers(source);
        return sourceNumbers.containsAll(numbers(candidate));
    }

    private Set<String> numbers(String value) {
        var found = new java.util.HashSet<String>();
        if (value == null) return found;
        var matcher = NUMBER.matcher(value);
        while (matcher.find()) {
            String number = matcher.group().replace(',', '.');
            found.add(number.replaceAll("\\.0+(%?)$", "$1"));
        }
        return found;
    }

    private String clean(String value, int max) {
        if (value == null) return "";
        String normalized = value.trim();
        return normalized.length() > max ? normalized.substring(0, max) : normalized;
    }

    private int length(String value) { return value == null ? 0 : value.length(); }

    private void invalid(String message) { throw new IllegalArgumentException(message); }
}
