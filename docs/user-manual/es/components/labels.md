# Labels {#labels}

| | |
|---|---|
| **Ruta** | `/configuration/labels` |
| **Menú** | **Configuration > Labels** |

Las etiquetas son los nombres que se utilizan para describir dónde está instalado cada sensor. Hay
tres listas:

| Lista | Describe | Ejemplo |
|------|-----------|---------|
| **Equipment** | El equipo | Tablero 1, Máquina 2 |
| **Location** | Una parte del equipo | Sección superior, Sección inferior |
| **Position** | Un punto de esa parte | Izquierda, Centro, Derecha |

Cada nombre ocupa un **slot** numerado. Los sensores y las alarmas almacenan el número de slot, no
el nombre, por lo que al renombrar un slot el cambio se aplica en todas partes a la vez (Overview,
Sensors, Alarms).

![Vista Labels con las tres listas una junto a otra](../../images/labels-desktop.png)

En una pantalla ancha las tres listas se muestran una junto a otra; en pantallas angostas cada
lista es una pestaña, con la cantidad de slots con nombre (por ejemplo **4/6**) y un punto rojo si
tiene nombres duplicados. Arriba de las listas, **A sensor reads like** muestra cómo se ve la
ubicación de un sensor, usando el primer nombre de cada lista.

Cada lista tiene una cantidad fija de slots, definida por el mapa Modbus del equipo:

| Lista | Slots |
|------|-------|
| **Equipment** | 6 |
| **Location** | 6 |
| **Position** | 5 |

Junto a cada nombre se ve cuántos sensores (ícono de sensor) y alarmas (campana) usan ese slot, o
**free** si nada lo usa. Sirve para saber qué afecta un cambio antes de guardarlo.

| Acción | Cómo |
|--------|-----|
| Renombrar un slot | Escriba en su campo. Hasta 20 caracteres; al acercarse al límite aparece un contador. Déjelo vacío para marcar el slot como no utilizado. |
| Agregar un slot | Presione **Add slot** debajo de la lista. El contador junto al botón muestra los slots usados sobre el máximo; el botón se desactiva cuando la lista está completa. |
| Eliminar un slot | Solo se puede eliminar el último slot de una lista, con el botón de eliminar de su fila. Los slots intermedios no se pueden eliminar porque los sensores y las alarmas los referencian por número; en su lugar, déjelos vacíos. Si el slot está en uso, se pide confirmación. |

Un slot en uso que queda vacío se resalta en ámbar con el aviso **Used by N sensors: they will
show no name**. Guardar con slots así pide confirmación.

No se puede usar el mismo nombre dos veces en una lista. Los nombres duplicados se resaltan con un
borde rojo, se listan debajo de la lista y no se puede guardar hasta que se corrijan.

Mientras haya cambios por guardar, se muestra una barra fija en la parte inferior de la vista:

- **Save labels**: almacena los cambios en el equipo.
- **Discard**: vuelve a los nombres almacenados en el equipo.
