package com.collaborapro.discoveryserver;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

/**
 * CollabPro service registry.
 *
 * <p>Every microservice (api-gateway, auth-service, project-service, ...) registers
 * with this server on startup and refreshes its lease periodically. Clients then ask
 * the registry for the current address of a service by name, which lets instances
 * move, scale and restart without any static configuration.
 */
@EnableEurekaServer
@SpringBootApplication
public class DiscoveryServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(DiscoveryServerApplication.class, args);
    }

}
