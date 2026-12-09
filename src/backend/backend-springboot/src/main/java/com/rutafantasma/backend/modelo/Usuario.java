package com.rutafantasma.backend.modelo;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Lob;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * Corredor registrado en la aplicación. Se guarda en la tabla "usuario" de MySQL.
 * La contraseña NUNCA se guarda tal cual: solo su hash (resumen cifrado).
 */
@Entity
@Table(name = "usuario")
public class Usuario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 40)
    private String nombre;

    /** El email identifica al usuario al iniciar sesión, por eso no se puede repetir. */
    @Column(nullable = false, unique = true, length = 100)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 100)
    private String passwordHash;

    @Column(name = "fecha_registro", nullable = false, updatable = false)
    private LocalDateTime fechaRegistro;

    /**
     * Nombre de usuario público y único (PS-93), con el que te buscan tus amigos (PS-95).
     * Puede ser null en cuentas creadas antes: se les asigna uno al abrir el perfil.
     */
    @Column(unique = true, length = 20)
    private String username;

    /** Peso en kg (opcional, para el perfil) */
    @Column(name = "peso_kg")
    private Double pesoKg;

    /** Altura en cm (opcional, para el perfil) */
    @Column(name = "altura_cm")
    private Integer alturaCm;

    /** Frase personal que se enseña en el perfil (opcional) */
    @Column(length = 120)
    private String lema;

    /** Foto de perfil como data URL (imagen ya reducida en el móvil); null si no tiene */
    @Lob
    @Column(name = "foto")
    private String foto;

    public Usuario() {
    }

    public Usuario(String nombre, String email, String passwordHash) {
        this.nombre = nombre;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    /** Pone la fecha de registro automáticamente justo antes de insertar la fila. */
    @PrePersist
    void alCrear() {
        if (fechaRegistro == null) {
            fechaRegistro = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public LocalDateTime getFechaRegistro() { return fechaRegistro; }

    public String getUsername() { return username; }

    public void setUsername(String username) { this.username = username; }

    public Double getPesoKg() { return pesoKg; }

    public void setPesoKg(Double pesoKg) { this.pesoKg = pesoKg; }

    public Integer getAlturaCm() { return alturaCm; }

    public void setAlturaCm(Integer alturaCm) { this.alturaCm = alturaCm; }

    public String getLema() { return lema; }

    public void setLema(String lema) { this.lema = lema; }

    public String getFoto() { return foto; }

    public void setFoto(String foto) { this.foto = foto; }
    public void setFechaRegistro(LocalDateTime fechaRegistro) { this.fechaRegistro = fechaRegistro; }
}
