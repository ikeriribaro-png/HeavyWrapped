# Hevy Wrapped

Hevy Wrapped convierte una exportación de entrenamientos de Hevy en un resumen anual interactivo. Explora tu progresión, pon a prueba cuánto recuerdas de tu año y crea una tarjeta para compartir.

[Crear mi Wrapped o probar la demo](https://ikeriribaro-png.github.io/HeavyWrapped/)

## Cómo usarlo

1. En Hevy, abre **Perfil → Ajustes → Exportar e importar datos** y exporta tus entrenamientos.
2. En la web, pulsa **Importar CSV** y selecciona el archivo. También puedes probar **Ver demo** con datos ficticios.
3. Recorre las historias tocando los lados de la pantalla o deslizando en móvil. En ordenador puedes usar los botones o las flechas del teclado. El selector de año permite consultar otros años del archivo.
4. En la última historia, descarga el resumen como **PNG de 1080 × 1920** para Instagram Stories o como **PDF** para guardarlo o enviarlo.

El CSV se procesa en tu navegador. Puedes usar la web sin cuenta ni clave de API. La aplicación no sube ni guarda tu archivo.

## Qué incluye

- **Resumen del año.** Entrenamientos, volumen, racha, rutina más repetida y personalidad de gimnasio.
- **Rankings y preguntas.** Tus cinco ejercicios más frecuentes, tus tres mayores subidas de carga y retos para adivinar tu ejercicio favorito y las semanas que saltaste pierna.
- **Progresión en básicos.** Una historia para banca, sentadilla y peso muerto convencional con barra cuando hay registros.
- **Grupo muscular y referencia de fuerza.** Qué grupo mejoró más y en qué ejercicio con barra quedas mejor situado frente a una referencia de la comunidad de Strength Level.

## Cómo se calculan las métricas

- **Frecuencia.** Los ejercicios se ordenan por número de sesiones con series de trabajo. Las rutinas se agrupan por el nombre del entrenamiento en Hevy.
- **Progreso.** Se compara la carga máxima por sesión a las mismas repeticiones, usando las medianas de las primeras tres y las últimas tres sesiones comparables. Para el grupo muscular se toma la mediana de los cambios de sus ejercicios comparables. En básicos se compara la primera y la última sesión al número de repeticiones más registrado.
- **Semanas sin pierna.** Se cuentan las semanas cerradas de lunes a domingo en las que entrenaste sin registrar una serie de trabajo de pierna. El calendario distingue las semanas sin entrenamientos y la semana en curso.
- **Comparación de fuerza.** El mejor 1RM estimado del año, a partir de series de trabajo de 1 a 10 repeticiones, se compara con el nivel intermedio de la comunidad elegida. La referencia es general y no se ajusta por edad ni peso corporal. [Strength Level](https://strengthlevel.com/strength-standards)

## Código y licencia

El sitio es estático y puede servirse desde la raíz del repositorio. El lector de CSV y el catálogo de ejercicios proceden de HevyAnalytics. [HevyAnalytics](https://github.com/ikeriribaro-png/HevyAnalytics) · [Licencia MIT](LICENSE)
