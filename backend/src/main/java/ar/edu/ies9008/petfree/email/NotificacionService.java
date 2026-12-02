package ar.edu.ies9008.petfree.email;

import ar.edu.ies9008.petfree.solicitud.SolicitudServicio;
import ar.edu.ies9008.petfree.usuario.Usuario;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

/**
 * Avisa por mail a la otra parte cada vez que una solicitud cambia de estado.
 *
 * Se llama desde SolicitudService, dentro de su transacción: acá todavía se pueden leer las
 * relaciones LAZY de la solicitud (mascota, dueño, paseador). Por eso este servicio NO es @Async:
 * arma el mail con textos y recién el envío (EmailService.enviar) corre en otro hilo.
 */
@Service
public class NotificacionService {

    private static final DateTimeFormatter FORMATO_TURNO = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private final EmailService emailService;
    private final String urlSolicitudes;

    public NotificacionService(EmailService emailService, @Value("${app.frontend-url}") String frontendUrl) {
        this.emailService = emailService;
        this.urlSolicitudes = frontendUrl + "/solicitudes";
    }

    /** Solicitud nueva: le avisa al paseador. */
    public void solicitudCreada(SolicitudServicio solicitud) {
        avisar(solicitud.getPaseador(), "Tenés una solicitud nueva",
                PlantillaEmail.escapar(solicitud.getDueno().getNombre()) + " te pidió un servicio.",
                solicitud, "Ver solicitud");
    }

    /** El paseador aceptó: le avisa al dueño, que tiene que confirmar. */
    public void solicitudAceptada(SolicitudServicio solicitud) {
        avisar(solicitud.getDueno(), "El paseador aceptó tu solicitud",
                PlantillaEmail.escapar(solicitud.getPaseador().getNombre())
                        + " aceptó tu solicitud. Confirmala para cerrar el servicio.",
                solicitud, "Confirmar solicitud");
    }

    /** El dueño confirmó: le avisa al paseador que el servicio quedó pactado. */
    public void solicitudConfirmada(SolicitudServicio solicitud) {
        avisar(solicitud.getPaseador(), "Servicio confirmado",
                PlantillaEmail.escapar(solicitud.getDueno().getNombre()) + " confirmó el servicio. ¡Ya está agendado!",
                solicitud, "Ver solicitud");
    }

    /** El paseador rechazó: le avisa al dueño. */
    public void solicitudRechazada(SolicitudServicio solicitud) {
        avisar(solicitud.getDueno(), "Tu solicitud fue rechazada",
                PlantillaEmail.escapar(solicitud.getPaseador().getNombre())
                        + " no puede tomar este servicio. Podés pedírselo a otro paseador.",
                solicitud, "Ver mis solicitudes");
    }

    /** Una de las partes canceló: le avisa a la otra. */
    public void solicitudCancelada(SolicitudServicio solicitud, Long canceladaPorId) {
        boolean cancelaElDueno = solicitud.getDueno().getId().equals(canceladaPorId);
        Usuario quienCancela = cancelaElDueno ? solicitud.getDueno() : solicitud.getPaseador();
        Usuario destinatario = cancelaElDueno ? solicitud.getPaseador() : solicitud.getDueno();
        String nombre = quienCancela != null ? PlantillaEmail.escapar(quienCancela.getNombre()) : "La otra parte";
        avisar(destinatario, "Se canceló una solicitud",
                nombre + " canceló la solicitud.",
                solicitud, "Ver solicitudes");
    }

    /** El paseo terminó: le pide al dueño que califique. */
    public void paseoFinalizado(SolicitudServicio solicitud) {
        avisar(solicitud.getDueno(), "Terminó el paseo: dejá tu calificación",
                PlantillaEmail.escapar(solicitud.getPaseador().getNombre())
                        + " finalizó el servicio. Contanos cómo te fue: tu calificación ayuda a otros dueños.",
                solicitud, "Calificar");
    }

    private void avisar(Usuario destinatario, String asunto, String encabezadoHtml, SolicitudServicio solicitud,
                        String textoBoton) {
        // paseador_id admite NULL en la base: si no hay a quién avisar, no se manda nada
        // (y el cambio de estado no se tiene que caer por eso).
        if (destinatario == null) {
            return;
        }
        String turno = solicitud.getFechaHoraInicio() != null
                ? solicitud.getFechaHoraInicio().format(FORMATO_TURNO)
                : "sin fecha";
        String parrafo = encabezadoHtml
                + "<br><br><strong>Mascota:</strong> " + PlantillaEmail.escapar(solicitud.getMascota().getNombre())
                + "<br><strong>Servicio:</strong> " + PlantillaEmail.escapar(solicitud.getTipoServicio().getNombre())
                + "<br><strong>Turno:</strong> " + turno;
        emailService.enviar(destinatario.getEmail(), asunto + " — PetFree",
                PlantillaEmail.armar(asunto, parrafo, textoBoton, urlSolicitudes));
    }
}
