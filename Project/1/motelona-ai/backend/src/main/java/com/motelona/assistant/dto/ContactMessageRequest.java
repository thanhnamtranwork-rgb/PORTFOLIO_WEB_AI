package com.motelona.assistant.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ContactMessageRequest(
        @NotBlank @Size(min = 2, max = 120) String name,
        @NotBlank @Email @Size(max = 255) String email,
        @Size(max = 200) String subject,
        @NotBlank @Size(min = 5, max = 5000) String message,
        @Size(max = 512) String honeypot
) { }
