package ar.edu.ies9008.petfree.disponibilidad;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Cuerpo del PUT: la lista completa de franjas del paseador (puede ir vacía para borrarlas todas). */
public record DisponibilidadRequest(

        @NotNull(message = "La lista de franjas es obligatoria")
        @Size(max = 50, message = "No se pueden cargar más de 50 franjas")
        List<@Valid FranjaRequest> franjas
) {
}
