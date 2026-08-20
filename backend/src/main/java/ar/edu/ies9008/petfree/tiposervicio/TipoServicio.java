package ar.edu.ies9008.petfree.tiposervicio;

import jakarta.persistence.*;

@Entity
@Table(name = "tipos_servicio")
public class TipoServicio {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "codigo", nullable = false, length = 20)
    private String codigo;

    @Column(name = "nombre", nullable = false, length = 60)
    private String nombre;

    @Column(name = "requiere_direccion", nullable = false)
    private boolean requiereDireccion;

    @Column(name = "requiere_duracion", nullable = false)
    private boolean requiereDuracion;

    public TipoServicio() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getNombre() {
        return nombre;
    }

    public void setNombre(String nombre) {
        this.nombre = nombre;
    }

    public boolean isRequiereDireccion() {
        return requiereDireccion;
    }

    public void setRequiereDireccion(boolean requiereDireccion) {
        this.requiereDireccion = requiereDireccion;
    }

    public boolean isRequiereDuracion() {
        return requiereDuracion;
    }

    public void setRequiereDuracion(boolean requiereDuracion) {
        this.requiereDuracion = requiereDuracion;
    }
}
