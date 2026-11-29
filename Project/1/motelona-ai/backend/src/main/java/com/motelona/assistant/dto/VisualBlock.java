package com.motelona.assistant.dto;

import java.util.List;

/** Allowlisted, text-only presentation block. No HTML or executable payloads are accepted. */
public record VisualBlock(
        String type,
        String title,
        String text,
        List<String> items,
        List<String> headers,
        List<List<String>> rows,
        List<String> labels,
        List<Double> values,
        String description
) {
    public VisualBlock {
        items = items == null ? List.of() : List.copyOf(items);
        headers = headers == null ? List.of() : List.copyOf(headers);
        rows = rows == null ? List.of() : rows.stream().map(row -> row == null ? List.<String>of() : List.copyOf(row)).toList();
        labels = labels == null ? List.of() : List.copyOf(labels);
        values = values == null ? List.of() : List.copyOf(values);
    }
}
