package com.motelona.assistant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MemoryRequest(
        @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{4,100}") String sessionId,
        @NotBlank @Size(min = 4, max = 800) String content,
        Boolean consent
) { }
