package com.knowhub.config;

import org.springframework.ai.document.Document;
import org.springframework.ai.embedding.EmbeddingModel;
import org.springframework.ai.embedding.TokenCountBatchingStrategy;
import org.springframework.ai.vectorstore.pgvector.PgVectorStore;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.jdbc.DataSourceBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

import javax.sql.DataSource;
import java.util.ArrayList;
import java.util.List;

@Configuration
public class VectorStoreConfig {

    // DashScope text-embedding-v3 accepts up to 10 texts per request.
    private static final int MAX_TEXTS_PER_EMBEDDING_REQUEST = 10;

    @Bean(name = "vectorDataSource")
    public DataSource vectorDataSource(
            @Value("${spring.datasource-vector.url}") String url,
            @Value("${spring.datasource-vector.username}") String username,
            @Value("${spring.datasource-vector.password}") String password) {
        return DataSourceBuilder.create()
                .url(url)
                .username(username)
                .password(password)
                .build();
    }

    @Bean(name = "vectorJdbcTemplate")
    public JdbcTemplate vectorJdbcTemplate(@Qualifier("vectorDataSource") DataSource dataSource) {
        return new JdbcTemplate((dataSource));
    }

    @Bean
    public PgVectorStore vectorStore(@Qualifier("vectorJdbcTemplate") JdbcTemplate vectorJdbcTemplate,
                                     EmbeddingModel embeddingModel) {
        TokenCountBatchingStrategy tokenBatching = new TokenCountBatchingStrategy();
        return PgVectorStore.builder(vectorJdbcTemplate, embeddingModel)
                .batchingStrategy(documents -> {
                    List<List<Document>> batches = new ArrayList<>();
                    for (List<Document> tokenBatch : tokenBatching.batch(documents)) {
                        for (int start = 0; start < tokenBatch.size(); start += MAX_TEXTS_PER_EMBEDDING_REQUEST) {
                            int end = Math.min(start + MAX_TEXTS_PER_EMBEDDING_REQUEST, tokenBatch.size());
                            batches.add(tokenBatch.subList(start, end));
                        }
                    }
                    return batches;
                })
                .dimensions(1024)
                .distanceType(PgVectorStore.PgDistanceType.COSINE_DISTANCE)
                .indexType(PgVectorStore.PgIndexType.IVFFLAT)
                .initializeSchema(true)
                .build();
    }
}
