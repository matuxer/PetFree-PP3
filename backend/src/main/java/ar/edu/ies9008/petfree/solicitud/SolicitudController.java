package ar.edu.ies9008.petfree.solicitud;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/solicitudes")
public class SolicitudController {

    private final SolicitudService solicitudService;

    public SolicitudController(SolicitudService solicitudService) {
        this.solicitudService = solicitudService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<SolicitudResponse> listar() {
        return solicitudService.listar();
    }

    @GetMapping("/mias")
    @PreAuthorize("hasRole('DUENO')")
    public List<SolicitudResponse> listarMias(@AuthenticationPrincipal Long usuarioId) {
        return solicitudService.listarPropias(usuarioId);
    }

    @GetMapping("/recibidas")
    @PreAuthorize("hasRole('PASEADOR')")
    public List<SolicitudResponse> listarRecibidas(@AuthenticationPrincipal Long usuarioId) {
        return solicitudService.listarRecibidas(usuarioId);
    }

    @GetMapping("/{id}")
    public SolicitudResponse buscarPorId(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.buscarPorId(id, usuarioId);
    }

    @PostMapping
    @PreAuthorize("hasRole('DUENO')")
    @ResponseStatus(HttpStatus.CREATED)
    public SolicitudResponse crear(
            @Valid @RequestBody CrearSolicitudRequest request,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.crear(request, usuarioId);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DUENO')")
    public SolicitudResponse actualizar(
            @PathVariable Long id,
            @Valid @RequestBody ActualizarSolicitudRequest request,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.actualizar(id, request, usuarioId);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        solicitudService.eliminar(id);
    }

    @PostMapping("/{id}/aceptar")
    @PreAuthorize("hasRole('PASEADOR')")
    public SolicitudResponse aceptar(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.aceptar(id, usuarioId);
    }

    @PostMapping("/{id}/rechazar")
    @PreAuthorize("hasRole('PASEADOR')")
    public SolicitudResponse rechazar(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.rechazar(id, usuarioId);
    }

    @PostMapping("/{id}/confirmar")
    @PreAuthorize("hasRole('DUENO')")
    public SolicitudResponse confirmar(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.confirmar(id, usuarioId);
    }

    @PostMapping("/{id}/iniciar")
    @PreAuthorize("hasRole('PASEADOR')")
    public SolicitudResponse iniciar(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.iniciar(id, usuarioId);
    }

    @PostMapping("/{id}/finalizar")
    @PreAuthorize("hasRole('PASEADOR')")
    public SolicitudResponse finalizar(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.finalizar(id, usuarioId);
    }

    @PostMapping("/{id}/cancelar")
    public SolicitudResponse cancelar(
            @PathVariable Long id,
            @AuthenticationPrincipal Long usuarioId
    ) {
        return solicitudService.cancelar(id, usuarioId);
    }
}