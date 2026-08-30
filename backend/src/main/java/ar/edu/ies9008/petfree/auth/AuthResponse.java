package ar.edu.ies9008.petfree.auth;

import ar.edu.ies9008.petfree.usuario.UsuarioResponse;

public record AuthResponse(String token, UsuarioResponse usuario) {
}
