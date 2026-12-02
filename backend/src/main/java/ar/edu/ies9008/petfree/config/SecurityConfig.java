package ar.edu.ies9008.petfree.config;

import ar.edu.ies9008.petfree.auth.JwtAuthenticationFilter;
import ar.edu.ies9008.petfree.auth.JwtService;
import ar.edu.ies9008.petfree.usuario.UsuarioRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, JwtService jwtService,
                                           UsuarioRepository usuarioRepository) throws Exception {
        JwtAuthenticationFilter filtroJwt = new JwtAuthenticationFilter(jwtService, usuarioRepository);
        RespuestasSeguridad respuestas = new RespuestasSeguridad();

        http
                .csrf(csrf -> csrf.disable())
                .cors(cors -> {})
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(errores -> errores
                        .authenticationEntryPoint(respuestas)
                        .accessDeniedHandler(respuestas))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/auth/register", "/api/auth/login", "/api/auth/verificar",
                                "/api/auth/reenviar-verificacion").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/departamentos", "/api/departamentos/*").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/tipos-servicio", "/api/tipos-servicio/*").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/calificaciones/paseador/**").permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(filtroJwt, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
