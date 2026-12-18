package com.knowhub;

import com.knowhub.es.repository.EsDocumentChunkRepository;
import com.knowhub.es.repository.EsDocumentRepository;
import org.junit.jupiter.api.Test;
import org.redisson.api.RedissonClient;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest(properties = {
		"spring.ai.dashscope.api-key=test-api-key",
		"app.jwt.secret=test-jwt-secret-key-for-tests-only-32-bytes",
		"spring.rabbitmq.listener.simple.auto-startup=false"
})
class KnowhubApplicationTests {

	@MockitoBean
	private RedissonClient redissonClient;

	@MockitoBean
	private VectorStore vectorStore;

	@MockitoBean
	private EsDocumentRepository esDocumentRepository;

	@MockitoBean
	private EsDocumentChunkRepository esDocumentChunkRepository;

	@Test
	void contextLoads() {
	}

}
