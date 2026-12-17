package com.motelona.assistant.service;

import com.motelona.assistant.ai.TextVectorizer;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.FileVisitResult;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.Locale;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;
import org.xml.sax.SAXException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Searches an allow-listed set of project source and documentation files; secrets and build output are excluded. */
@Service
public class ProjectFileSearchService {
    private static final int MAX_FILES = 1000;
    private static final long MAX_FILE_BYTES = 2_000_000;
    private static final long MAX_CORPUS_BYTES = 10_000_000;
    private static final long CACHE_MILLIS = 300_000;
    private static final int MAX_DOCX_XML_BYTES = 2_000_000;
    private static final String WORD_NAMESPACE = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    private static final Set<String> NARRATIVE_EXTENSIONS = Set.of(".md", ".txt", ".docx");
    private static final Set<String> EXTENSIONS = Set.of(".md", ".txt", ".docx", ".java", ".js", ".css", ".html", ".xml",
            ".yml", ".yaml", ".properties", ".json", ".ps1", ".bat", ".cmd", ".py", ".toml", ".ini", ".csv", ".sh", ".conf");
    private static final Pattern SOURCE_LINE = Pattern.compile("(?i)^\\s*(?:package\\s+\\S+|import\\s+\\S+|(?:public|private|protected)\\s+(?:(?:static|final|abstract|class|interface|enum|record)\\b|\\w+[<\\[]).*|@(?:Override|GetMapping|PostMapping|RequestMapping|Autowired|Bean)\\b|(?:return|if|else|for|while|switch|case|throw|catch)\\b.*|[{}]\\s*[;]?|(?:\\.?[A-Za-z_$][\\w$]*\\.)*[A-Za-z_$][\\w$]*\\s*\\([^)]*\\)\\s*[;,{}]?|[A-Za-z_$][\\w$]*\\s*=.*;)$");
    private static final Pattern PERSONAL_METADATA = Pattern.compile("(?i)\\b(?:student\\s*(?:id|number)|mssv|ma\\s*sinh\\s*vien|phone(?:\\s*number)?|so\\s*dien\\s*thoai|email|e-mail|date\\s*of\\s*birth|dob|ngay\\s*sinh|dia\\s*chi)\\b");
    private static final Pattern EMAIL_ADDRESS = Pattern.compile("(?i)\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b");
    private static final Pattern CREDENTIAL_VALUE = Pattern.compile("(?i)\\b(?:GEMINI_API_KEY_\\d+|API_KEY|MONGODB_URI)\\s*[:=]\\s*\\S+");

    private final Path projectRoot;
    private final LocalSearchService localSearch;
    private volatile List<FileDocument> cachedDocuments = List.of();
    private volatile long cachedAt;

    public ProjectFileSearchService(LocalSearchService localSearch,
                                    @Value("${motelona.project-root:../../../../}") String projectRoot) {
        this.localSearch = localSearch;
        this.projectRoot = Paths.get(projectRoot == null || projectRoot.isBlank() ? "../../../../" : projectRoot)
                .toAbsolutePath().normalize();
    }

    public List<String> search(String query) {
        if (query == null || query.isBlank()) return List.of();
        boolean sourceCodeRequested = asksForSourceCode(query);
        Map<String, String> corpus = new LinkedHashMap<>();
        for (FileDocument document : documents()) {
            if (!sourceCodeRequested && !isNarrative(document.relativePath())) continue;
            String content = sourceCodeRequested ? document.content() : naturalLanguageText(document.content());
            if (!content.isBlank()) corpus.put(document.relativePath(), content);
        }
        List<ScoredPassage> matches = localSearch.searchDocuments(query, corpus).stream()
                .map(row -> new ScoredPassage(row.match().score(), row.match().snippet()))
                .toList();
        Set<String> seen = new HashSet<>();
        return matches.stream()
                .sorted(Comparator.comparingInt(ScoredPassage::score).reversed())
                .filter(item -> seen.add(item.passage().toLowerCase(Locale.ROOT)))
                .limit(6)
                .map(ScoredPassage::passage)
                .toList();
    }

    private boolean isNarrative(String relativePath) {
        int dot = relativePath.lastIndexOf('.');
        return dot >= 0 && NARRATIVE_EXTENSIONS.contains(relativePath.substring(dot).toLowerCase(Locale.ROOT));
    }

    private boolean asksForSourceCode(String query) {
        String normalized = TextVectorizer.normalize(query);
        return normalized.contains("source code") || normalized.contains("ma nguon")
                || normalized.contains("java class") || normalized.contains("phuong thuc")
                || normalized.contains("ham java") || normalized.contains("implementation")
                || normalized.contains("code") || normalized.contains("method") || normalized.contains(" class ");
    }

    private String naturalLanguageText(String content) {
        return content.replaceAll("(?is)<(script|style)\\b[^>]*>.*?</\\1>", " ")
                .replaceAll("(?i)</?(?:code|pre)\\b[^>]*>", " ")
                .replaceAll("`([^`]+)`", "$1")
                .lines()
                .map(String::strip)
                .filter(line -> !line.isBlank())
                .filter(line -> !line.matches("^```.*$|^~~~.*$"))
                .filter(line -> !line.matches("^\\|?[-:| ]+\\|?$"))
                .filter(line -> !SOURCE_LINE.matcher(line).matches())
                .filter(line -> !containsPrivateMetadata(line))
                .map(this::plainTableRow)
                .collect(java.util.stream.Collectors.joining("\n"))
                .trim();
    }

    private boolean containsPrivateMetadata(String line) {
        return PERSONAL_METADATA.matcher(line).find() || EMAIL_ADDRESS.matcher(line).find()
                || CREDENTIAL_VALUE.matcher(line).find()
                || line.matches("(?i).*mongodb(?:\\+srv)?://[^\\s/@:]+:[^\\s@]+@[^\\s]+.*");
    }

    private String plainTableRow(String line) {
        if (!line.startsWith("|")) return line;
        String[] cells = line.replaceAll("^\\s*\\|", "").replaceAll("\\|\\s*$", "").split("\\s*\\|\\s*");
        return java.util.Arrays.stream(cells).map(String::trim).filter(value -> !value.isBlank())
                .collect(java.util.stream.Collectors.joining(" — "));
    }

    private List<FileDocument> documents() {
        long now = System.currentTimeMillis();
        List<FileDocument> current = cachedDocuments;
        if (!current.isEmpty() && now - cachedAt < CACHE_MILLIS) return current;
        synchronized (this) {
            if (!cachedDocuments.isEmpty() && now - cachedAt < CACHE_MILLIS) return cachedDocuments;
            cachedDocuments = loadDocuments();
            cachedAt = now;
            return cachedDocuments;
        }
    }

    private List<FileDocument> loadDocuments() {
        if (!Files.isDirectory(projectRoot)) return List.of();
        List<Path> roots = List.of(
                projectRoot.resolve("README.md"), projectRoot.resolve("index.html"),
                projectRoot.resolve("Project/1/motelona.html"), projectRoot.resolve("docs"),
                projectRoot.resolve("knowledge-base"), projectRoot.resolve("Project/1/motelona-ai"), projectRoot.resolve("tools"),
                projectRoot.resolve(".github"), projectRoot.resolve(".vscode"),
                projectRoot.resolve("CHAY_MOTELONA.bat"), projectRoot.resolve("CHAY_MOTELONA.ps1"),
                projectRoot.resolve("CHAY_MOTELONA_AI_SETUP.bat"));
        List<FileDocument> documents = new ArrayList<>();
        long totalBytes = 0;
        for (Path scanRoot : roots) {
            if (documents.size() >= MAX_FILES || totalBytes >= MAX_CORPUS_BYTES) break;
            if (Files.isRegularFile(scanRoot)) {
                totalBytes += addDocument(scanRoot, documents, totalBytes);
                continue;
            }
            if (!Files.isDirectory(scanRoot)) continue;
            long[] corpusBytes = {totalBytes};
            try {
                Files.walkFileTree(scanRoot, java.util.EnumSet.noneOf(java.nio.file.FileVisitOption.class), 10,
                        new SimpleFileVisitor<>() {
                            @Override
                            public FileVisitResult preVisitDirectory(Path directory, BasicFileAttributes attributes) {
                                return excludedDirectory(directory) ? FileVisitResult.SKIP_SUBTREE : FileVisitResult.CONTINUE;
                            }

                            @Override
                            public FileVisitResult visitFile(Path path, BasicFileAttributes attributes) {
                                if (documents.size() >= MAX_FILES || corpusBytes[0] >= MAX_CORPUS_BYTES) {
                                    return FileVisitResult.TERMINATE;
                                }
                                corpusBytes[0] += addDocument(path, documents, corpusBytes[0]);
                                return FileVisitResult.CONTINUE;
                            }

                            @Override
                            public FileVisitResult visitFileFailed(Path path, IOException error) {
                                return FileVisitResult.CONTINUE;
                            }
                        });
            } catch (IOException ignored) { }
            totalBytes = corpusBytes[0];
        }
        return List.copyOf(documents);
    }

    private boolean excludedDirectory(Path path) {
        String value = "/" + projectRoot.relativize(path.toAbsolutePath().normalize())
                .toString().replace('\\', '/').toLowerCase() + "/";
        return value.contains("/.git/") || value.contains("/target/") || value.contains("/node_modules/")
                || value.contains("/attachments/") || value.contains("/.attachments/") || value.contains("/dist/")
                || value.contains("/build/") || value.contains("/.venv/") || value.contains("/venv/")
                || value.contains("/.idea/") || value.contains("/.gradle/") || value.contains("/coverage/");
    }

    private long addDocument(Path path, List<FileDocument> documents, long totalBytes) {
        if (documents.size() >= MAX_FILES || totalBytes >= MAX_CORPUS_BYTES || excluded(path)) return 0;
        try {
            long size = Files.size(path);
            if (size <= 0 || size > MAX_FILE_BYTES || totalBytes + size > MAX_CORPUS_BYTES) return 0;
            String content = path.getFileName().toString().toLowerCase(Locale.ROOT).endsWith(".docx")
                    ? readDocxText(path) : Files.readString(path, StandardCharsets.UTF_8).trim();
            if (content.isBlank()) return 0;
            String relative = projectRoot.relativize(path.toAbsolutePath().normalize()).toString().replace('\\', '/');
            documents.add(new FileDocument(relative, content));
            return size;
        } catch (IOException | RuntimeException ex) { return 0; }
    }

    private String readDocxText(Path path) throws IOException {
        try (ZipFile archive = new ZipFile(path.toFile())) {
            ZipEntry entry = archive.getEntry("word/document.xml");
            if (entry == null || entry.getSize() > MAX_DOCX_XML_BYTES) return "";
            byte[] xml;
            try (InputStream input = archive.getInputStream(entry)) {
                xml = input.readNBytes(MAX_DOCX_XML_BYTES + 1);
            }
            if (xml.length > MAX_DOCX_XML_BYTES) return "";
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setNamespaceAware(true);
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
            factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
            factory.setXIncludeAware(false);
            factory.setExpandEntityReferences(false);
            factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
            factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
            org.w3c.dom.Document document = factory.newDocumentBuilder().parse(new ByteArrayInputStream(xml));
            NodeList paragraphs = document.getElementsByTagNameNS(WORD_NAMESPACE, "p");
            StringBuilder text = new StringBuilder();
            for (int i = 0; i < paragraphs.getLength(); i++) {
                NodeList words = ((Element) paragraphs.item(i)).getElementsByTagNameNS(WORD_NAMESPACE, "t");
                for (int j = 0; j < words.getLength(); j++) text.append(words.item(j).getTextContent());
                text.append('\n');
            }
            return text.toString().trim();
        } catch (javax.xml.parsers.ParserConfigurationException | SAXException ex) {
            throw new IOException("Unable to extract text from DOCX", ex);
        }
    }

    private boolean excluded(Path path) {
        String name = path.getFileName().toString().toLowerCase();
        String value = path.toString().replace('\\', '/').toLowerCase();
        if (name.startsWith("~$")) return true;
        if (name.startsWith(".env") || name.contains("secret") || name.contains("credential") || name.contains("password")) return true;
        if (value.contains("/target/") || value.contains("/node_modules/") || value.contains("/.git/")
                || value.contains("/attachments/") || value.contains("/.attachments/") || value.contains("/dist/")
                || value.contains("/build/") || value.contains("/.venv/") || value.contains("/venv/")
                || value.contains("/.idea/") || value.contains("/.gradle/") || value.contains("/coverage/")) return true;
        int dot = name.lastIndexOf('.');
        return dot < 0 || !EXTENSIONS.contains(name.substring(dot));
    }

    private record FileDocument(String relativePath, String content) { }
    private record ScoredPassage(int score, String passage) { }
}
