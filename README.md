# Hevy Wrapped

Tu año de entrenamiento en seis historias. Cada persona importa su propia
exportación de Hevy y elige qué año quiere ver. También hay una demo ficticia.

## Uso

1. En Hevy, abre **Perfil → Ajustes → Exportar e importar datos** y exporta tus entrenamientos.
2. Abre `index.html` en un navegador moderno y pulsa **Importar CSV**.
3. Elige un año y navega con los botones, el indicador de progreso o las flechas del teclado.

El CSV se procesa en el navegador. La aplicación no necesita una cuenta, un servidor
ni una clave de Hevy y no transmite ni almacena el archivo.

## Cómo se calculan las historias

- **Progreso.** Se compara la mediana del mejor 1RM estimado por sesión de las primeras
  tres y las últimas tres sesiones válidas. Participan los ejercicios con al menos
  seis sesiones con carga y series de 1 a 12 repeticiones.
- **Pierna.** Se cuentan las semanas de lunes a domingo sin series de trabajo de
  un ejercicio cuyo músculo principal sea de pierna según el catálogo. Las semanas
  sin sesiones se distinguen de aquellas con otros entrenamientos. El año en curso
  se corta en la fecha local de hoy. Las semanas de los extremos pueden ser parciales.
- **Constancia.** Se incluyen las sesiones por mes, la racha semanal más larga y
  el número de sesiones por ejercicio. El volumen suma los kilos por repeticiones
  registrados en las series de trabajo.

## Publicación

Es un sitio estático. Para publicarlo con GitHub Pages, usa la raíz de la rama
`main` como fuente en **Settings → Pages**.

El lector de CSV y el catálogo proceden de [HevyAnalytics](https://github.com/ikeriribaro-png/HevyAnalytics)
y se distribuyen bajo la licencia MIT incluida.
