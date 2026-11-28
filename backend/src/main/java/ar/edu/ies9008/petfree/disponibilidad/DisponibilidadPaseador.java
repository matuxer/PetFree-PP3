package ar.edu.ies9008.petfree.disponibilidad;

import ar.edu.ies9008.petfree.usuario.Usuario;
import jakarta.persistence.*;

import java.time.LocalTime;

@Entity
@Table(name = "disponibilidad_paseador")
public class DisponibilidadPaseador {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paseador_id", nullable = false)
    private Usuario paseador;

    // 1 = lunes ... 7 = domingo. Es SMALLINT en la base, por eso el campo es short.
    @Column(name = "dia_semana", nullable = false)
    private short diaSemana;

    @Column(name = "hora_desde", nullable = false)
    private LocalTime horaDesde;

    @Column(name = "hora_hasta", nullable = false)
    private LocalTime horaHasta;

    public DisponibilidadPaseador() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Usuario getPaseador() {
        return paseador;
    }

    public void setPaseador(Usuario paseador) {
        this.paseador = paseador;
    }

    public short getDiaSemana() {
        return diaSemana;
    }

    public void setDiaSemana(short diaSemana) {
        this.diaSemana = diaSemana;
    }

    public LocalTime getHoraDesde() {
        return horaDesde;
    }

    public void setHoraDesde(LocalTime horaDesde) {
        this.horaDesde = horaDesde;
    }

    public LocalTime getHoraHasta() {
        return horaHasta;
    }

    public void setHoraHasta(LocalTime horaHasta) {
        this.horaHasta = horaHasta;
    }
}
