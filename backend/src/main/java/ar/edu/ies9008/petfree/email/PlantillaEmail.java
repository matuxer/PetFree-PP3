package ar.edu.ies9008.petfree.email;

import org.springframework.web.util.HtmlUtils;

/**
 * Arma el HTML de los mails: el nombre de PetFree, un título, un párrafo y un botón.
 * Todos los mails usan la misma plantilla para verse iguales.
 */
public final class PlantillaEmail {

    private PlantillaEmail() {
    }

    /**
     * @param parrafoHtml texto del mail. Puede llevar etiquetas simples (&lt;strong&gt;); los datos
     *                    que escribe el usuario tienen que pasar antes por {@link #escapar(String)}.
     */
    public static String armar(String titulo, String parrafoHtml, String textoBoton, String urlBoton) {
        return """
                <!doctype html>
                <html lang="es">
                <body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
                  <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;padding:32px;">
                    <p style="margin:0 0 24px;font-size:20px;font-weight:bold;color:#0f766e;">PetFree</p>
                    <h1 style="margin:0 0 16px;font-size:20px;">%s</h1>
                    <p style="margin:0 0 24px;font-size:15px;line-height:1.5;color:#3f3f46;">%s</p>
                    <a href="%s" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold;">%s</a>
                    <p style="margin:24px 0 0;font-size:12px;color:#71717a;">Si el botón no funciona, copiá este link en el navegador:<br>%s</p>
                  </div>
                </body>
                </html>
                """.formatted(escapar(titulo), parrafoHtml, urlBoton, escapar(textoBoton), urlBoton);
    }

    /** Escapa los caracteres especiales de HTML (&lt;, &gt;, &amp;, comillas) de un dato del usuario. */
    public static String escapar(String texto) {
        return texto == null ? "" : HtmlUtils.htmlEscape(texto);
    }
}
