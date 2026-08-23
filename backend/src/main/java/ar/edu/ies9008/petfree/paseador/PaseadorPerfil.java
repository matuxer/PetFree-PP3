package ar.edu.ies9008.petfree.paseador;

import ar.edu.ies9008.petfree.departamento.Departamento;
import ar.edu.ies9008.petfree.usuario.Usuario;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "paseador_perfiles")
public class PaseadorPerfil {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "usuario_id", nullable = false)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "departamento_operativo_id", nullable = false)
    private Departamento departamentoOperativo;

    @Column(name = "experiencia_anios", nullable = false)
    private int experienciaAnios = 0;

    @Column(name = "descripcion")
    private String descripcion;

    @Column(name = "disponible", nullable = false)
    private boolean disponible = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public PaseadorPerfil() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public Departamento getDepartamentoOperativo() {
        return departamentoOperativo;
    }

    public void setDepartamentoOperativo(Departamento departamentoOperativo) {
        this.departamentoOperativo = departamentoOperativo;
    }

    public int getExperienciaAnios() {
        return experienciaAnios;
    }

    public void setExperienciaAnios(int experienciaAnios) {
        this.experienciaAnios = experienciaAnios;
    }

    public String getDescripcion() {
        return descripcion;
    }

    public void setDescripcion(String descripcion) {
        this.descripcion = descripcion;
    }

    public boolean isDisponible() {
        return disponible;
    }

    public void setDisponible(boolean disponible) {
        this.disponible = disponible;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
