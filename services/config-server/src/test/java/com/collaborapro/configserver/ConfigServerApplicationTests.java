package com.collaborapro.configserver;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Smoke test: the config server application context loads.
 *
 * <p>Uses the default {@code native} profile, which reads configuration from the
 * classpath folder {@code /config-repo}, so the test passes with no external git
 * repository and no network access.
 */
@SpringBootTest
class ConfigServerApplicationTests {

    @Test
    void contextLoads() {
    }

}
