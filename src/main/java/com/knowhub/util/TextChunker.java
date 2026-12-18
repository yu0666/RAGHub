package com.knowhub.util;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

@Slf4j
@Component
public class TextChunker {

    private static final Pattern UNWANTED_CONTROL_CHARACTERS = Pattern.compile("[\\p{Cc}&&[^\\t\\n\\r]]");

    @Value("${app.rag.chunk-size}")
    private int chunkSize;

    @Value("${app.rag.chunk-overlap}")
    private int chunkOverlap;

    @PostConstruct
    public void validate() {
        if (chunkOverlap >= chunkSize) {
            throw new IllegalArgumentException("chunkOverlap 必须小于 chunkSize，请检查配置");
        }
    }

    public List<String> chunk(String text) {
        if (text == null) {
            return List.of();
        }

        String cleanText = UNWANTED_CONTROL_CHARACTERS.matcher(text).replaceAll("");
        if (cleanText.isBlank()) {
            return List.of();
        }

        if (cleanText.length() <= chunkSize) {
            return List.of(cleanText);
        }

        List<String> chunks = new ArrayList<>();
        for (int start = 0; start < cleanText.length(); start = start + chunkSize - chunkOverlap) {
            int end = Math.min(start + chunkSize, cleanText.length());
            String chunkText = cleanText.substring(start, end);
            chunks.add(chunkText);
        }

        return chunks;
    }
}
