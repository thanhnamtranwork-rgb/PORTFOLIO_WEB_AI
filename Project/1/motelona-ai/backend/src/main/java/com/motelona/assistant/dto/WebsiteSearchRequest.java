package com.motelona.assistant.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record WebsiteSearchRequest(
        @NotBlank @Size(max = 200) String query,
        @Size(max = 24000) String websiteContext,
        @Size(max = 8) String language
) { }
