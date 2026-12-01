package com.rutafantasma.backend.config;

import java.util.List;
import java.util.Locale;

import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.beans.factory.config.ConfigurableListableBeanFactory;
import org.springframework.context.EnvironmentAware;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * Comprobaciones de seguridad al arrancar en producción (PS-84): si la configuración no es segura,
 * el backend no arranca y Render mantiene publicada la versión anterior.
 * Es un BeanFactoryPostProcessor para ejecutarse antes que nada, también antes de conectar con la base de datos.
 */
@Component
@Profile("produccion")
public class ProduccionConfig implements BeanFactoryPostProcessor, EnvironmentAware {

    private Environment entorno;

    @Override
    public void setEnvironment(Environment entorno) {
        this.entorno = entorno;
    }

    @Override
    public void postProcessBeanFactory(ConfigurableListableBeanFactory fabrica) {
        comprobar(entorno);
    }

    static void comprobar(Environment entorno) {
        for (String variable : List.of("MYSQL_URL", "MYSQL_USER", "MYSQL_PASSWORD", "JWT_SECRETO")) {
            if (entorno.getProperty(variable, "").isBlank()) {
                throw new IllegalStateException("Falta la variable de entorno " + variable);
            }
        }
        comprobar(entorno.getProperty("JWT_SECRETO"), entorno.getProperty("MYSQL_URL"));
    }

    static void comprobar(String secreto, String urlBd) {
        // La clave de desarrollo está en el repositorio: cualquiera podría firmar tokens con ella
        if (secreto.startsWith("clave-de-desarrollo")) {
            throw new IllegalStateException("Define JWT_SECRETO con una clave propia: no se puede publicar con la de desarrollo");
        }
        // La conexión con la base de datos cruza Internet: tiene que ir cifrada
        String url = urlBd.toLowerCase(Locale.ROOT);
        if (!url.contains("sslmode=verify_identity") && !url.contains("sslmode=verify_ca") && !url.contains("sslmode=required")) {
            throw new IllegalStateException("MYSQL_URL tiene que cifrar la conexión: añade sslMode=VERIFY_IDENTITY");
        }
    }
}
