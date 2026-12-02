# Hevy Wrapped

Tu año de entrenamiento en historias animadas. Importa tu propia exportación de
Hevy, elige el año y recorre el resumen con los botones, las flechas del teclado
o un gesto horizontal en el móvil. La demo usa datos ficticios.

## Importación

En Hevy, abre **Perfil → Ajustes → Exportar e importar datos** y exporta tus
entrenamientos. En el Wrapped, pulsa **Importar CSV**. Se aceptan las fechas de
Hevy con meses en español e inglés, formatos día/mes/año e ISO local, archivos
separados por coma o punto y coma y varios encabezados localizados. El catálogo
incluye equivalencias para nombres habituales en español; los que no reconoce
aparecen como «Otro» en el cálculo por músculos.

El CSV se procesa en el navegador. La aplicación no necesita una cuenta, un
servidor ni una clave de Hevy y no transmite ni almacena el archivo.

## Cómo se calculan las historias

- **Progreso.** Se compara la mediana de la carga máxima por sesión entre las
  primeras tres y las últimas tres sesiones comparables. Los dos bloques usan
  el mismo ejercicio y número de repeticiones (de 1 a 12).
- **Top 5.** Los ejercicios se ordenan por número de sesiones con series de trabajo.
- **Pierna.** El quiz cuenta las semanas cerradas (de lunes a domingo) con algún
  entrenamiento pero sin series de trabajo registradas de un músculo principal
  de pierna. Se excluyen calentamientos, series vacías, semanas sin actividad y
  la semana en curso. El calendario distingue esas semanas y las anteriores al
  primer registro. Para años pasados, el recuento se cierra el 31 de diciembre.
- **Personalidad.** El perfil usa proporción de series con carga de pocas
  repeticiones, series por sesión, racha semanal o variedad de ejercicios.
- **Volumen y carga.** El volumen suma peso por repeticiones. La serie más pesada
  muestra el mayor peso registrado que tiene al menos una repetición.
- **Año en curso.** El resumen se corta en la fecha local de hoy.

## Publicación

Es un sitio estático. Para publicarlo con GitHub Pages, usa la raíz de la rama
`main` como fuente en **Settings → Pages**.

El lector de CSV y el catálogo proceden de [HevyAnalytics](https://github.com/ikeriribaro-png/HevyAnalytics)
y se distribuyen bajo la licencia MIT incluida.

## Rankings y rutina

La historia de progreso muestra hasta tres ejercicios distintos, ordenados por
aumento porcentual de carga. La rutina más repetida se calcula a partir del
título de cada entrenamiento en Hevy.

El grupo muscular con más progreso se ordena por la mediana de los cambios
de sus ejercicios comparables. Para cada ejercicio se usa el número de
repeticiones con más sesiones comparables y se incluyen estancamientos y bajadas.

La comparación con la media solo usa ejercicios con una referencia publicada por
[Strength Level](https://strengthlevel.com/strength-standards). La tarjeta compara
el mejor 1RM estimado del año, calculado a partir de series de trabajo de 1 a 10 reps,
con el nivel intermedio que publica esa comunidad para el grupo elegido. Es una
referencia general de esa comunidad, sin ajustar por edad ni peso corporal.

## Compartir el Wrapped

La última historia genera una tarjeta vertical de 1080 × 1920. Descarga el PNG
para subirlo a Instagram Stories o el PDF para guardarlo o enviarlo. La tarjeta
incluye hasta cinco ejercicios, ordenados por número de sesiones. Si el
dispositivo admite compartir archivos desde el navegador, también aparece
**Compartir**. Los archivos se generan en el navegador.

La historia de básicos aparece al registrar banca, sentadilla o peso muerto
convencional con barra. Usa el número de repeticiones con más sesiones
comparables y muestra la carga de la primera y de la última. Si no hay dos
sesiones comparables, muestra la mejor carga registrada.
