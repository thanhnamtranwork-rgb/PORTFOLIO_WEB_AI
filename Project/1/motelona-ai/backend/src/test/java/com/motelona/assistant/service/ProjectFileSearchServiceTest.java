package com.motelona.assistant.service;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ProjectFileSearchServiceTest {
    @TempDir Path projectRoot;

    @Test void skipsGeneratedBuildDirectoriesWhileSearchingProjectFiles() throws Exception {
        Path source = projectRoot.resolve("Project/1/motelona-ai/backend/src/main/java/Source.java");
        Path generated = projectRoot.resolve("Project/1/motelona-ai/backend/target/classes/Generated.java");
        Files.createDirectories(source.getParent());
        Files.createDirectories(generated.getParent());
        Files.writeString(source, "includedMarker");
        Files.writeString(generated, "excludedMarker");

        var localSearch = mock(LocalSearchService.class);
        when(localSearch.searchDocuments(anyString(), anyMap())).thenAnswer(invocation -> {
            var corpus = invocation.<java.util.Map<String, String>>getArgument(1);
            return corpus.entrySet().stream().filter(entry -> entry.getValue().contains("includedMarker"))
                    .map(entry -> new LocalSearchService.SourceMatch(entry.getKey(), new LocalSearchService.Match("includedMarker", 100)))
                    .toList();
        });
        var fileSearch = new ProjectFileSearchService(localSearch, projectRoot.toString());

        List<String> results = fileSearch.search("source code marker");

        assertTrue(results.stream().anyMatch(result -> result.contains("includedMarker")));
        assertFalse(results.stream().anyMatch(result -> result.contains("excludedMarker")));
    }

    @Test void explicitlyNamedReadmeIsPrioritizedOverAnExactTestPromptMatch() throws Exception {
        Path readme = projectRoot.resolve("README.md");
        Path source = projectRoot.resolve("Project/1/motelona-ai/backend/src/main/java/TestQuestion.java");
        Files.createDirectories(source.getParent());
        Files.writeString(readme, "Model Gemini mặc định là gemini-4-hydrogen.");
        Files.writeString(source, "Theo README của dự án, model Gemini mặc định là gì?");

        var localSearch = new LocalSearchService();
        var fileSearch = new ProjectFileSearchService(localSearch, projectRoot.toString());

        List<String> results = fileSearch.search("Theo README của dự án, model Gemini mặc định là gì?");

        assertFalse(results.isEmpty());
        assertTrue(results.getFirst().contains("gemini-4-hydrogen"));
        assertFalse(results.getFirst().contains("File: "));
    }

    @Test void narrativeSearchRemovesPrivateMetadataAndDoesNotReturnFilePaths() throws Exception {
        Path readme = projectRoot.resolve("README.md");
        Files.writeString(readme, "Student ID: private-student-id\nEmail: private@example.com\nGemini 4 Hydrogen is the configured model.");
        AtomicReference<Map<String, String>> capturedCorpus = new AtomicReference<>();
        var localSearch = mock(LocalSearchService.class);
        when(localSearch.searchDocuments(anyString(), anyMap())).thenAnswer(invocation -> {
            Map<String, String> corpus = invocation.getArgument(1);
            capturedCorpus.set(corpus);
            return List.of(new LocalSearchService.SourceMatch("README.md", new LocalSearchService.Match(
                    "Gemini 4 Hydrogen is the configured model.", 100)));
        });
        var fileSearch = new ProjectFileSearchService(localSearch, projectRoot.toString());

        List<String> results = fileSearch.search("model");

        assertTrue(capturedCorpus.get().values().stream().anyMatch(value -> value.contains("Gemini 4 Hydrogen")));
        assertFalse(capturedCorpus.get().values().stream().anyMatch(value -> value.contains("private-student-id") || value.contains("private@example.com")));
        assertTrue(results.getFirst().contains("Gemini 4 Hydrogen"));
        assertFalse(results.getFirst().contains("README.md"));
        assertFalse(results.getFirst().contains("private"));
    }

    @Test void narrativeSearchRetrievesBothMarkdownAndDocxPassages() throws Exception {
        Path docs = projectRoot.resolve("docs");
        Files.createDirectories(docs);
        Files.writeString(docs.resolve("setup-and-run.md"),
                "MoteLona Atlas Markdown guide: start the backend and check its status endpoint.");
        Path docx = docs.resolve("windows-guide.docx");
        try (ZipOutputStream archive = new ZipOutputStream(Files.newOutputStream(docx))) {
            archive.putNextEntry(new ZipEntry("word/document.xml"));
            String xml = "<w:document xmlns:w=\"http://schemas.openxmlformats.org/wordprocessingml/2006/main\">"
                    + "<w:body><w:p><w:r><w:t>MoteLona Atlas DOCX guide: start the website and inspect the status endpoint.</w:t>"
                    + "</w:r></w:p></w:body></w:document>";
            archive.write(xml.getBytes(StandardCharsets.UTF_8));
            archive.closeEntry();
        }

        var fileSearch = new ProjectFileSearchService(new LocalSearchService(), projectRoot.toString());
        List<String> results = fileSearch.search("MoteLona Atlas start website backend status endpoint guide");

        assertTrue(results.stream().anyMatch(result -> result.contains("Markdown guide")));
        assertTrue(results.stream().anyMatch(result -> result.contains("DOCX guide")));
        assertTrue(results.stream().noneMatch(result -> result.contains("File: ")));
    }
}
