package com.knowhub.util;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

class TextChunkerTest {

    @Test
    void removesControlCharactersAndPreservesTextFormatting() {
        TextChunker chunker = chunker(500, 50);
        String rawText = "\u5de5\u4f5c\0\u0001\u8ba1\u5212\t2026\r\n"
                + "\u4efb\u52a1\u000c\u001bA\u007f\u0085";

        assertThat(chunker.chunk(rawText))
                .containsExactly("\u5de5\u4f5c\u8ba1\u5212\t2026\r\n\u4efb\u52a1A");
    }

    @Test
    void removesControlCharactersBeforeChoosingChunkBoundaries() {
        TextChunker chunker = chunker(4, 1);

        assertThat(chunker.chunk("ab\0cde\u001bf")).containsExactly("abcd", "def");
    }

    @Test
    void returnsNoChunksWhenOnlyControlCharactersAndWhitespaceRemain() {
        TextChunker chunker = chunker(500, 50);

        assertThat(chunker.chunk("\0 \u001b\t\r\n\u0085")).isEmpty();
    }

    private TextChunker chunker(int chunkSize, int chunkOverlap) {
        TextChunker chunker = new TextChunker();
        ReflectionTestUtils.setField(chunker, "chunkSize", chunkSize);
        ReflectionTestUtils.setField(chunker, "chunkOverlap", chunkOverlap);
        return chunker;
    }
}
