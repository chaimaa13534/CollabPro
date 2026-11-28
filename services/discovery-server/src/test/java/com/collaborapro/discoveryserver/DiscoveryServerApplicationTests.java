package com.collaborapro.discoveryserver;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Smoke test: the Eureka server application context loads.
 *
 * <p>The test does not require any registered client; it only verifies that the
 * {@code @EnableEurekaServer} auto-configuration wires up correctly.
 */
@SpringBootTest
class DiscoveryServerApplicationTests {

    @Test
    void contextLoads() {
    }

}
