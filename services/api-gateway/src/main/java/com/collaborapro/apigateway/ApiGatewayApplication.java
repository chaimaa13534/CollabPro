package com.collaborapro.apigateway;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * CollabPro API gateway — the single entry point of the platform.
 *
 * <p>Clients talk to the gateway only; services are never reached directly.
 * The gateway's behaviour (routes, filters, CORS, rate limiting) is declarative
 * and lives in {@code application.yml}, so it can be tuned without recompiling.
 *
 * <p>Responsibilities (added incrementally):
 * <ul>
 *   <li>route each {@code /api/&lt;domain&gt;/**} path to the matching service;</li>
 *   <li>add the {@code X-Served-By} response header on matched routes;</li>
 *   <li>register with the discovery server so {@code lb://} routing works;</li>
 *   <li>pull configuration from the config server (optional import);</li>
 *   <li>validate the JWT at the edge and propagate the user identity downstream
 *       (added with the auth-service milestone).</li>
 * </ul>
 */
@SpringBootApplication
public class ApiGatewayApplication {

    public static void main(String[] args) {
        SpringApplication.run(ApiGatewayApplication.class, args);
    }
}
