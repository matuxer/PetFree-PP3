package ar.edu.ies9008.petfree.email;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

/**
 * Envía los mails de la aplicación por SMTP. En desarrollo van a Mailpit (http://localhost:8025).
 *
 * El envío es asíncrono (@Async): corre en otro hilo, así el usuario no espera la conexión con
 * el servidor de mail. Solo funciona si se llama desde OTRA clase: Spring intercepta la llamada
 * con un proxy, y una llamada interna (this.enviar) no pasa por el proxy.
 *
 * Por correr en otro hilo, recibe solo datos simples (textos), nunca entidades de JPA: la sesión
 * de Hibernate ya está cerrada y leer una relación LAZY tiraría LazyInitializationException.
 */
@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    private final JavaMailSender mailSender;
    private final String remitente;

    public EmailService(JavaMailSender mailSender, @Value("${app.mail.remitente}") String remitente) {
        this.mailSender = mailSender;
        this.remitente = remitente;
    }

    /** Manda un mail HTML. Si falla (servidor caído, dirección inválida) lo registra en el log y sigue. */
    @Async
    public void enviar(String para, String asunto, String html) {
        try {
            MimeMessage mensaje = mailSender.createMimeMessage();
            MimeMessageHelper ayudante = new MimeMessageHelper(mensaje, "UTF-8");
            ayudante.setFrom(remitente);
            ayudante.setTo(para);
            ayudante.setSubject(asunto);
            ayudante.setText(html, true);
            mailSender.send(mensaje);
        } catch (MailException | MessagingException e) {
            log.warn("No se pudo enviar el mail '{}' a {}: {}", asunto, para, e.getMessage());
        }
    }
}
