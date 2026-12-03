# Hevy Wrapped

Hevy Wrapped convierte una exportación de entrenamientos de Hevy en un resumen anual interactivo. Explora tu progresión, pon a prueba cuánto recuerdas de tu año y crea una tarjeta para compartir.

[Crear mi Wrapped o probar la demo](https://ikeriribaro-png.github.io/HeavyWrapped/)

## Cómo usarlo

1. En Hevy, abre **Perfil → Ajustes → Exportar e importar datos** y exporta tus entrenamientos.
2. En la web, pulsa **Importar CSV** y selecciona el archivo. También puedes probar **Ver demo** con datos ficticios.
3. Recorre las historias tocando los lados de la pantalla o deslizando en móvil. En ordenador puedes usar los botones o las flechas del teclado. Los quizzes de ejercicio favorito y pierna tienen una tarjeta de entrada con un aviso para continuar. En las demás historias de intriga, el dato aparece automáticamente en la misma tarjeta. La barra inferior se completa cuando aparecen los datos o el aviso para continuar. Los dibujos decorativos pueden seguir animándose; la barra nunca cambia de tarjeta por ti. El selector de año permite consultar otros años del archivo.
4. En la última historia, descarga el resumen como **PNG de 1080 × 1920** para Instagram Stories o como **PDF** para guardarlo o enviarlo.

El CSV se procesa en tu navegador. Puedes usar la web sin cuenta ni clave de API. La aplicación no sube ni guarda tu archivo.

## Qué incluye

- **Resumen del año.** Entrenamientos, volumen, racha, rutina más repetida y personalidad de gimnasio.
- **Rankings y preguntas.** Tus cinco ejercicios más frecuentes, tus tres mayores subidas de carga y retos para adivinar tu ejercicio favorito y las semanas que saltaste pierna.
- **Progresión en básicos.** Una historia para banca, sentadilla y peso muerto convencional con barra cuando hay registros.
- **Grupo muscular y referencia de fuerza.** Qué grupo mejoró más y en qué ejercicio con barra quedas mejor situado frente a una referencia de la comunidad de Strength Level.

## Cómo se calculan las métricas

- **Frecuencia.** Los ejercicios se ordenan por número de sesiones con series de trabajo. Para el ranking y el total de series, solo cuentan las de trabajo con repeticiones, duración o distancia registradas. La rutina más repetida agrupa entrenamientos con el mismo título y tipo. El tipo se deduce de las series de trabajo y sus músculos principales, con categorías como empuje, tirón, pierna, torso y cuerpo completo. [Guía de tipos de entrenamiento de Hevy](https://www.hevyapp.com/pplul-split/)
- **Progreso.** Se compara la carga máxima por sesión a las mismas repeticiones, usando las medianas de las primeras tres y las últimas tres sesiones comparables. Para el grupo muscular se toma la mediana de los cambios de sus ejercicios comparables. En básicos se compara la primera y la última sesión al número de repeticiones más registrado.
- **Semanas sin pierna.** Se cuentan las semanas cerradas de lunes a domingo en las que entrenaste sin registrar una serie de trabajo de un ejercicio cuyo músculo principal sea de pierna (cuádriceps, isquiotibiales, glúteos, gemelos, abductores o aductores). El calendario distingue las semanas sin entrenamientos, la semana en curso y las semanas por clasificar. Si una semana queda por clasificar, el calendario muestra un recuento provisional y el quiz espera a que se resuelva.
- **Comparación de fuerza.** El mejor 1RM estimado del año, a partir de series de trabajo de 1 a 10 repeticiones, se compara con el nivel intermedio de la comunidad elegida. La referencia es general y no se ajusta por edad ni peso corporal. [Strength Level](https://strengthlevel.com/strength-standards)

## Catálogo de ejercicios

Hevy Wrapped usa las plantillas y los grupos musculares principales del catálogo de Hevy. Reconoce equivalencias habituales en español y reúne las variantes de nombre de una misma plantilla en las métricas por ejercicio. Los nombres que el CSV deja sin identificar se pueden clasificar desde el calendario de pierna. Cada clasificación manual se aplica al año seleccionado del informe abierto. [Biblioteca de ejercicios de Hevy](https://www.hevyapp.com/exercises/)

## Código y licencia

El sitio es estático y puede servirse desde la raíz del repositorio. El lector de CSV y el catálogo de ejercicios proceden de HevyAnalytics. [HevyAnalytics](https://github.com/ikeriribaro-png/HevyAnalytics) · [Licencia MIT](LICENSE)


## Pruebas

Con Node.js 18 o posterior, ejecuta `node --test` desde la raíz. Los tests usan exportaciones ficticias; no hace falta instalar dependencias.
