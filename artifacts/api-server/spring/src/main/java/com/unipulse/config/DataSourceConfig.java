package com.unipulse.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.net.URI;

@Configuration
public class DataSourceConfig {

    @Value("${DATABASE_URL:}")
    private String databaseUrl;

    @Bean
    public DataSource dataSource() {
        HikariConfig config = new HikariConfig();
        if (databaseUrl != null && !databaseUrl.isBlank()) {
            try {
                // Parse postgresql://user:pass@host:port/db
                // or postgres://user:pass@host:port/db
                String url = databaseUrl
                        .replace("postgres://", "postgresql://")
                        .replace("postgresql://", "");
                // url is now: user:pass@host:port/db
                String userInfo = url.substring(0, url.indexOf('@'));
                String hostPart = url.substring(url.indexOf('@') + 1);
                String user = userInfo.contains(":") ? userInfo.substring(0, userInfo.indexOf(':')) : userInfo;
                String pass = userInfo.contains(":") ? userInfo.substring(userInfo.indexOf(':') + 1) : "";
                config.setJdbcUrl("jdbc:postgresql://" + hostPart);
                config.setUsername(user);
                config.setPassword(pass);
            } catch (Exception e) {
                throw new IllegalStateException("Failed to parse DATABASE_URL: " + e.getMessage(), e);
            }
        } else {
            throw new IllegalStateException("DATABASE_URL environment variable is not set");
        }
        config.setMaximumPoolSize(10);
        config.setConnectionTimeout(30000);
        return new HikariDataSource(config);
    }
}
