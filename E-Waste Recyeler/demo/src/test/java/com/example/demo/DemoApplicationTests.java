package com.example.demo;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import com.example.demo.common.logging.RequestCorrelationFilter;

@SpringBootTest
@ActiveProfiles("test")
class DemoApplicationTests {

	@Autowired
	private WebApplicationContext context;

	@Autowired
	private RequestCorrelationFilter requestCorrelationFilter;

	private MockMvc mockMvc;

	@BeforeEach
	void setUp() {
		mockMvc = MockMvcBuilders.webAppContextSetup(context)
				.addFilters(requestCorrelationFilter)
				.build();
	}

	@Test
	void contextLoads() {
	}

	@Test
	void healthEndpointIsAvailable() throws Exception {
		mockMvc.perform(get("/actuator/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"));
	}

	@Test
	void validatesAndReturnsRequestCorrelationId() throws Exception {
		mockMvc.perform(get("/actuator/health")
						.header("X-Request-ID", "test-request-123"))
				.andExpect(status().isOk())
				.andExpect(header().string(
						"X-Request-ID",
						"test-request-123"));

		mockMvc.perform(get("/actuator/health")
						.header("X-Request-ID", "bad value"))
				.andExpect(status().isOk())
				.andExpect(header().string(
						"X-Request-ID",
						org.hamcrest.Matchers.matchesPattern(
								"[A-Za-z0-9._-]{1,64}")));
	}

	@Test
	void apiDocumentationIsAvailable() throws Exception {
		mockMvc.perform(get("/v3/api-docs"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.info.title")
						.value("Smart E-Waste Recycler API"));
	}

}
