package com.motelona.assistant.dto;

import java.util.List;

/** Schema returned by presentation generation; status is set by the server, not the model. */
public record AnswerPresentation(
        int schemaVersion,
        String language,
        String plainLanguageAnswer,
        List<VisualBlock> blocks,
        List<String> warnings
) {
    public AnswerPresentation {
        blocks = blocks == null ? List.of() : List.copyOf(blocks);
        warnings = warnings == null ? List.of() : List.copyOf(warnings);
    }
}
