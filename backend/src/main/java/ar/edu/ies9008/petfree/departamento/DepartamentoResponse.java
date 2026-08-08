package ar.edu.ies9008.petfree.departamento;

public record DepartamentoResponse(Long id, String nombre) {

    public static DepartamentoResponse desde(Departamento departamento) {
        return new DepartamentoResponse(departamento.getId(), departamento.getNombre());
    }
}
