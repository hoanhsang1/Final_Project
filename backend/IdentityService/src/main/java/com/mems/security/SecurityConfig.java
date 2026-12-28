
package com.mems.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.SecurityFilterChain;

import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.util.List;
import java.util.Objects;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http, com.fasterxml.jackson.databind.ObjectMapper mapper, @Value("${INTERNAL_API_KEY:}") String internalKey
    ) throws Exception {

        http
            .cors(org.springframework.security.config.Customizer.withDefaults())
            .csrf(csrf -> csrf.disable())
            .addFilterBefore(new InternalApiFilter(internalKey,mapper),
                org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter.class)
            .addFilterAfter(new PasswordChangeRequiredFilter(mapper,
                    java.util.Set.of("/api/v1/auth/change-password", "/api/v1/auth/logout")),
                org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter.class)
            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                .requestMatchers("/internal/**").permitAll()

                // Danh sach module & trang thai cai dat cong khai
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/v1/modules",
                    "/api/v1/setup/status"
                ).permitAll()

                // Dang nhap & quan ly token cong khai (khong co tu dang ky tai khoan)
                .requestMatchers(
                    HttpMethod.POST,
                    "/api/v1/auth/login",
                    "/api/v1/auth/refresh",
                    "/api/v1/auth/logout"
                ).permitAll()

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/v1/auth/test"
                ).permitAll()

                // Installer provisioning (xac thuc bang X-Installer-Key trong InstallerController)
                .requestMatchers("/api/v1/installer/**").permitAll()

                // Moi thanh vien da dang nhap co the xem thong tin to chuc & trang thai License
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/v1/organizations/my",
                    "/api/v1/license/status"
                ).authenticated()

                // OWNER chi xem module duoc cap phep va quan ly tai khoan trong gioi han maxUsers
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/v1/organizations/my/modules"
                ).hasRole("OWNER")

                .requestMatchers(
                    HttpMethod.GET,
                    "/api/v1/organizations/audit-logs"
                ).hasAnyAuthority("ROLE_OWNER", "org.audit.view")

                .requestMatchers(
                    "/api/v1/accounts/**",
                    "/api/v1/audit-logs/**"
                ).hasRole("OWNER")

                .anyRequest().authenticated()
            )
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt
                    .jwtAuthenticationConverter(
                        this::convertJwt
                    )
                )
            );

        return http.build();
    }

    private AbstractAuthenticationToken convertJwt(Jwt jwt) {
        List<String> roles = jwt.getClaimAsStringList("roles");

        if (roles == null) {
            roles = List.of();
        }

        var authorities = new java.util.HashSet<SimpleGrantedAuthority>();
        roles.stream().filter(Objects::nonNull).forEach(role -> {
            authorities.add(new SimpleGrantedAuthority("ROLE_" + role));
            if ("ORG_OWNER".equals(role)) authorities.add(new SimpleGrantedAuthority("ROLE_OWNER"));
        });
        var permissions = jwt.getClaimAsStringList("permissions");
        if (permissions != null) permissions.forEach(p -> authorities.add(new SimpleGrantedAuthority(p)));
        return new JwtAuthenticationToken(jwt, authorities);
    }

    @Bean
    public JwtDecoder jwtDecoder(
            @Value("${jwt.secret-base64}") String secretBase64
    ) {
        byte[] secret = Base64.getDecoder().decode(secretBase64);

        if (secret.length < 32) {
            throw new IllegalArgumentException(
                "JWT secret must contain at least 32 bytes"
            );
        }

        SecretKeySpec key =
                new SecretKeySpec(secret, "HmacSHA256");

        NimbusJwtDecoder decoder = NimbusJwtDecoder
                .withSecretKey(key)
                .macAlgorithm(MacAlgorithm.HS256)
                .build();

        decoder.setJwtValidator(
                JwtValidators.createDefaultWithIssuer(
                        "mems-identity"
                )
        );

        return decoder;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
