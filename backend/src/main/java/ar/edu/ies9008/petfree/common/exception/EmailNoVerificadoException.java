package ar.edu.ies9008.petfree.common.exception;

/** El usuario puso bien su contraseña pero todavía no verificó su email. Se responde 403. */
public class EmailNoVerificadoException extends RuntimeException {

    public EmailNoVerificadoException(String mensaje) {
        super(mensaje);
    }
}
