package ar.edu.ies9008.petfree.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

@Configuration
public class RelojConfig {

    /**
     * Reloj de la aplicación con la hora de Mendoza. Los contenedores corren en UTC (3 horas
     * adelantados), y los turnos se piden en hora local: "¿ya pasó este horario?" tiene que
     * responderse con el reloj de Mendoza, no con el del servidor.
     */
    @Bean
    public Clock reloj() {
        return Clock.system(ZoneId.of("America/Argentina/Mendoza"));
    }
}
