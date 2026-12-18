package com.knowhub.config;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.Embedding;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.EmbeddingRequest;
import org.springframework.ai.embedding.EmbeddingResponse;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.CALLS_REAL_METHODS;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verifyNoInteractions;

class VectorStoreConfigTest {

    private final JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
    private final EmbeddingModel embeddingModel = mock(EmbeddingModel.class, CALLS_REAL_METHODS);
    private final PgVectorStore vectorStore = new VectorStoreConfig().vectorStore(jdbcTemplate, embeddingModel);

    @Test
    void embedsAtMostTenTextsPerRequestAndWritesAfterAllBatchesFinish() {
        doAnswer(call -> embeddingsFor(call.getArgument(0)))
                .when(embeddingModel).call(any(EmbeddingRequest.class));

        List<Document> documents = documents(36);
        vectorStore.add(documents);

        ArgumentCaptor<EmbeddingRequest> requests = ArgumentCaptor.forClass(EmbeddingRequest.class);
        ArgumentCaptor<BatchPreparedStatementSetter> insert = ArgumentCaptor.forClass(BatchPreparedStatementSetter.class);
        InOrder order = inOrder(embeddingModel, jdbcTemplate);
        order.verify(embeddingModel, times(4)).call(requests.capture());
        order.verify(jdbcTemplate).batchUpdate(anyString(), insert.capture());
        order.verifyNoMoreInteractions();

        assertThat(requests.getAllValues())
                .extracting(request -> request.getInstructions().size())
                .containsExactly(10, 10, 10, 6);
        assertThat(requests.getAllValues())
                .flatExtracting(EmbeddingRequest::getInstructions)
                .containsExactlyElementsOf(documents.stream().map(Document::getText).toList());
        assertThat(insert.getValue().getBatchSize()).isEqualTo(documents.size());
    }

    @Test
    void leavesTheVectorStoreUntouchedWhenALaterEmbeddingBatchFails() {
        doAnswer(call -> embeddingsFor(call.getArgument(0)))
                .doThrow(new IllegalStateException("Embedding request failed"))
                .when(embeddingModel).call(any(EmbeddingRequest.class));

        assertThatThrownBy(() -> vectorStore.add(documents(15)))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("Embedding request failed");
        verifyNoInteractions(jdbcTemplate);
    }

    private List<Document> documents(int count) {
        return IntStream.range(0, count)
                .mapToObj(index -> new Document("Text chunk " + index))
                .toList();
    }

    private EmbeddingResponse embeddingsFor(EmbeddingRequest request) {
        List<Embedding> embeddings = IntStream.range(0, request.getInstructions().size())
                .mapToObj(index -> new Embedding(new float[] {1.0f}, index))
                .toList();
        return new EmbeddingResponse(embeddings);
    }
}
