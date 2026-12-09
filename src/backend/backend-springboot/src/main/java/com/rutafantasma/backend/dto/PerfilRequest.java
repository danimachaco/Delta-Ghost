package com.rutafantasma.backend.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Perfil editable: PUT /api/perfil (PS-93). Sustituye todos los campos: lo que llega vacío o null
 * se borra (por ejemplo, foto null = sin foto).
 *
 * @param foto imagen ya reducida en el móvil, como data URL ("data:image/jpeg;base64,…")
 */
public record PerfilRequest(
        @NotBlank(message = "El nombre es obligatorio")
        @Size(max = 40, message = "El nombre no puede tener más de 40 caracteres") String nombre,
        @NotBlank(message = "El nombre de usuario es obligatorio")
        @Pattern(regexp = "^@?[A-Za-z0-9_.]{3,20}$",
                message = "El nombre de usuario debe tener entre 3 y 20 letras, números, puntos o guiones bajos")
        String username,
        @DecimalMin(value = "20", message = "El peso tiene que estar entre 20 y 300 kg")
        @DecimalMax(value = "300", message = "El peso tiene que estar entre 20 y 300 kg") Double pesoKg,
        @Min(value = 100, message = "La altura tiene que estar entre 100 y 250 cm")
        @Max(value = 250, message = "La altura tiene que estar entre 100 y 250 cm") Integer alturaCm,
        @Size(max = 120, message = "La frase no puede tener más de 120 caracteres") String lema,
        @Size(max = 400000, message = "La foto es demasiado grande")
        @Pattern(regexp = "^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$",
                message = "La foto tiene que ser una imagen PNG, JPEG o WebP") String foto) {
}
