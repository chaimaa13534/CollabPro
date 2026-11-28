package com.collaborapro.configserver;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.config.server.EnableConfigServer;

/**
 * CollabPro centralized configuration server.
 *
 * <p>Serves configuration to every microservice by application name, for example
 * {@code GET http://config-server:8888/api-gateway.yml}. Two backends are wired:
 * <ul>
 *   <li>{@code native} (default) — reads from the classpath folder
 *       {@code /config-repo} so the server runs and tests pass with no external
 *       dependency.</li>
 *   <li>{@code git} — clones a remote repository (production). Activate with
 *       {@code --spring.profiles.active=git} and {@code CONFIG_GIT_URI}.</li>
 * </ul>
 */
@SpringBootApplication
@EnableConfigServer
public class ConfigServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(ConfigServerApplication.class, args);
    }

}
