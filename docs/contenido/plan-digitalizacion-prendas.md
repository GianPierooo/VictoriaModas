# Plan de digitalización de prendas — Victoria Modas

Fecha: 2026-11-16 · Sesión VICTORIA MODAS · CONTENIDO
Estado: **en marcha desde el 2026-12-15** (ver la actualización de abajo).

## Actualización 2026-12-15 (sesión DIRECTOR)

- **Herramienta de imagen:** GPT Image 2.6 dentro de Higgsfield, en 2K y calidad alta (2 créditos por foto). Ya se probó en la portada: el realismo es bueno y respeta detalles como la hebilla, el pliegue y el fruncido.
- **Modelo de la marca:** la misma modelo peruana de la portada (job de referencia `94df2548`), en todas las fotos de producto, para que la tienda se vea como una sola campaña.
- **Estándar de catálogo, por color:**
  1. Frente
  2. Espalda
  3. Lado
  4. Un ambiente de Lima

  Las 3 primeras en 4:5 sobre fondo crema `#F4EDE7`. A eso se suma el primer plano de tela, siempre de una foto real.
- **Subida:** desde `/admin/productos` → producto → "Subir fotos". Ahora se pueden subir varias a la vez, y cada foto se convierte sola a WebP de 1600 px.
- **Volumen:** 22 colores en 6 productos ≈ 88 fotos de IA ≈ 176 créditos, más 6 videos al final.
- **Piloto:** Pantalón Correa (4 colores). Antes hay que resolver los 3 problemas del punto 0.

Objetivo: que cada una de las 6 prendas activas tenga fotos y un video que vendan en anuncios de Meta y en la web, sin que la IA cambie la prenda. Lo que se ve en el anuncio tiene que ser lo que llega a la casa de la clienta.

---

## 0. Antes de empezar: 3 problemas en las fotos actuales

Revisé una foto de frente de cada prenda. Tres no coinciden con lo que se vende, y eso es justo el riesgo de devolución y de reclamo ante Indecopi:

| Prenda | Problema | Qué hacer |
|---|---|---|
| **Vestido Lamé** | La foto `negro_adelante.webp` muestra un vestido **azul marino**, casi igual a `azul_adelante.webp`. Además, la tela de la foto parece un tejido texturizado sin el brillo metálico del lamé. | Rehacer las fotos de "Negro" desde la prenda real. Confirmar si la tela tiene brillo (lamé) o no. |
| **Vestido Rit Manga** | El nombre dice "Manga", pero las fotos muestran un vestido **de tiritas, sin manga**. | Confirmar con la prenda real: o se corrige el nombre o se rehacen las fotos. |
| **Pantalón Vena** | La descripción dice "wide-leg", pero la foto muestra un corte recto o semi acampanado con la costura vena al frente. | Ajustar la descripción a lo que muestra la prenda real. |

Además, las modelos actuales tienen rasgos asiáticos o europeos. Para Meta en Perú conviene que la clienta se vea reflejada (ver punto 3).

> Esto se resuelve con la foto real de base del punto 2. Las tres prendas van primero.

---

## 1. Proceso (de la prenda real al anuncio)

1. **Foto real de base** (celular, gratis). Es la prueba de cómo es la prenda. Sin ella no se genera nada.
2. **Ficha de la prenda** (1 por color): color con nombre, código HEX tomado de la foto real, tela, largo, detalles. La IA no puede contradecir esta ficha.
3. **Fotos de modelo con GPT Image** (incluido en ChatGPT de Gian). Se sube la foto real como referencia y se usa el prompt del punto 5.
4. **Control de calidad** contra la foto real (checklist del punto 6). Lo que falle se descarta, no se "arregla".
5. **Video con Higgsfield**: solo después de tener las fotos aprobadas, con la lista de videos cerrada (punto 4) y con OK de Gian para gastar créditos.
6. **Subir a la web y a Meta**: webp en `public/imagenes/<categoria>/<producto>/` + registro en Supabase; formatos 4:5 y 9:16 para anuncios.

Reparto de herramientas:
- **Celular**: foto real de base y primer plano de tela (el primer plano **nunca** se hace con IA).
- **GPT Image**: fotos de modelo en ambientes, cambio de pose, ajuste de fondo.
- **Higgsfield**: solo video (movimiento). Nada de fotos ahí.

---

## 2. Cómo tomar la foto real de base (guía para quien fotografía)

Por cada prenda y cada color:

- **Luz**: de día, junto a una ventana grande, sin sol directo. Nada de luz amarilla de foco ni flash.
- **Fondo**: pared blanca o sábana blanca planchada.
- **Montaje**: en maniquí o colgada de un gancho, bien planchada. Si hay una persona que la pueda usar, mejor aún (sirve para ver el largo real).
- **Tarjeta de color**: poner una hoja blanca de papel bond en una esquina de cada foto. Sirve para corregir el balance de blancos y comprobar después que el color no cambió.
- **Celular**: cámara normal, sin filtro, sin modo retrato, sin "embellecer". HDR apagado si se puede.
- **Tomas obligatorias** por color:
  1. Frente completo
  2. Espalda completa
  3. Lado
  4. Primer plano de tela a 15–20 cm, en luz natural (que se vea la trama)
  5. Detalle propio de la prenda (ver tabla del punto 3)
  6. Prenda junto a una cinta métrica mostrando el largo total (no se publica; es para controlar que la IA no cambie el largo)
- **Nombre del archivo**: `<producto>_<color>_<toma>.jpg`, por ejemplo `vestido-lame_negro_frente.jpg`.

---

## 3. Lista de tomas por prenda

### Para todas las prendas

| # | Toma | Herramienta | Formato | Uso |
|---|---|---|---|---|
| A | Foto real de base (6 tomas del punto 2) | Celular | original | Referencia y control |
| B | Modelo en ambiente, cuerpo entero, frente | GPT Image | 4:5 (1080×1350) | Anuncio feed + web |
| C | Modelo en ambiente, 3/4 o espalda | GPT Image | 4:5 | Carrusel + web |
| D | Modelo en ambiente, vertical | GPT Image | 9:16 (1080×1920) | Stories/Reels y portada del video |
| E | Primer plano de tela | Celular (real) | 1:1 | Web + último slide del carrusel |
| F | Video vertical 5–10 s | Higgsfield (desde B o D) | 9:16 | Reels/Stories |
| G | Foto de producto limpia, fondo crema `#FBF7F4` | GPT Image (solo cambio de fondo) | 4:5 | Catálogo de Meta y tarjetas de la web |

Colores: B, C, D y G en **todos los colores**. F (video) solo en el **color que más se vende** de cada prenda al principio; los demás después, si el anuncio funciona.

### La modelo (para todas las fotos)

Mujer peruana de 25 a 40 años, piel trigueña o morena clara, cabello oscuro, rasgos mestizos, contextura real (talla S/M o M/L según la prenda, no extremadamente delgada), maquillaje natural. Usar **la misma modelo** en todas las fotos de una prenda para que el carrusel se vea coherente. Para eso: generar primero la modelo una vez, aprobarla, y luego subir esa imagen como referencia de rostro en cada prompt.

### Ambientes por prenda

| Prenda | Colores | Detalle que debe verse sí o sí | Ambiente 1 | Ambiente 2 | Video (F) |
|---|---|---|---|---|---|
| **Blusa Seda Francesa** | Azul, Negro, Plomo | Escote corazón, fruncido central con cordón, manga globo con puño elástico, largo corto a la cintura | Café en Barranco, mesa de madera, luz de tarde | Oficina moderna en San Isidro, junto a una ventana | Se acomoda el cordón y gira a 3/4; la manga se mueve |
| **Vestido Rit Manga** | Beige, Negro, Plomo | Tejido acanalado vertical, tiritas finas, largo midi (debajo de la rodilla), ajustado al cuerpo | Malecón de Miraflores al atardecer (luz cálida suave) | Terraza de restaurante con plantas | Camina hacia la cámara 3 pasos; se ve la caída del acanalado |
| **Vestido Suplex Copa Doble Forro** | Azul, Blanco, Negro, Vino | Escote en V con nudo al centro, tiritas, fruncido lateral con cordón, abertura en la pierna, largo midi | Evento de noche / restaurante elegante, luz cálida | Escalera de un hotel o casona de Barranco | Gira de lado para mostrar el fruncido y la abertura |
| **Vestido Lamé** | Plomo, Negro, Azul, Vino | Escote drapeado (cuello caído), sin mangas, fruncido a los lados, largo arriba de la rodilla | Cena / evento de noche | Entrada de un local con luces cálidas | Media vuelta lenta; se ve el brillo real de la tela (solo si la tela real brilla) |
| **Pantalón Vena** | Negro, Azul, Camello, Vino, Plomo | Costura vena al frente, pretina ancha, tiro alto, corte recto con ligera campana, largo al piso | Oficina / coworking | Calle de Miraflores, caminando | Camina de frente; se ve la caída y la costura vena |
| **Pantalón Correa** | Beach, Negro, Azul, Plomo | Correa de la misma tela con hebilla redonda de brillantes, tiro alto, corte recto acampanado | Oficina o reunión | Centro comercial / Larcomar de día | Plano medio: se ajusta la correa, luego cámara baja a cuerpo entero |

Calzado y complementos: neutros (taco nude o negro, sandalia fina). Prendas que no se venden (la blusa blanca del pantalón, por ejemplo) en blanco o crema lisos, sin marcas visibles.

---

## 4. Lista de videos para Higgsfield (cerrar antes de gastar créditos)

Regla: **1 video por prenda** en la primera ronda = **6 videos**. Se parte de una foto B o D **ya aprobada**, no de texto solo, para que la prenda no cambie.

| # | Prenda | Color | Foto de partida | Movimiento | Duración |
|---|---|---|---|---|---|
| 1 | Pantalón Correa | (el más vendido) | D | Ajusta correa → cámara baja | 6–8 s |
| 2 | Pantalón Vena | (el más vendido) | D | Camina 3 pasos hacia la cámara | 6–8 s |
| 3 | Vestido Suplex | (el más vendido) | D | Gira de lado, fruncido y abertura | 6–8 s |
| 4 | Vestido Rit | (el más vendido) | D | Camina, caída del acanalado | 6–8 s |
| 5 | Blusa Seda Francesa | (el más vendido) | D | Ajusta cordón, gira a 3/4 | 5–6 s |
| 6 | Vestido Lamé | (el más vendido) | D | Media vuelta lenta | 5–6 s |

Prompt base de movimiento (se adapta a cada fila):
> Vertical 9:16, 6 seconds. Keep the garment exactly as in the reference image: same color, same fabric texture, same length, same neckline, same details. Natural, slow movement: [movimiento]. Static or slow camera, no zoom jumps, no camera spin. Realistic fabric physics. Do not add logos, text or extra accessories.

Antes de generar: Gian decide el color de cada fila, aprueba las 6 fotos de partida y da el OK de créditos. Revisar el video cuadro a cuadro: si la tela cambia de color o de largo en algún momento, se descarta.

---

## 5. Prompts para GPT Image

**Cómo usarlos**: en ChatGPT, adjuntar (1) la foto real de frente de la prenda en ese color, (2) el primer plano de tela y (3) la foto de la modelo aprobada. Pegar el prompt completo. Pedir una imagen por mensaje. Los prompts están en inglés porque el modelo sigue mejor las restricciones así; las partes entre corchetes se reemplazan.

### 5.1 Crear la modelo (una sola vez)

```
Photorealistic portrait photo of a Peruvian woman, 30 years old, mestiza features, warm medium-tan skin, dark brown hair to the shoulders, natural makeup, friendly confident expression, average healthy body (size M), standing in soft daylight against a plain cream wall. Shot on a full-frame camera, 85mm, natural skin texture, no retouching look. Full body and a separate close-up of the face. No text, no logos.
```
Aprobar una y guardarla como `modelo-victoria-01.png`. Usar siempre esa.

### 5.2 Bloque de fidelidad (va pegado al final de TODOS los prompts de prenda)

```
GARMENT FIDELITY RULES (highest priority, override any style choice):
- The garment must be an exact copy of the garment in the reference photo.
- Color: exactly [nombre del color] ([HEX]). Do not shift hue, do not make it warmer, cooler, lighter or darker. Match the reference photo under neutral daylight.
- Fabric: [tela] with the same texture and the same sheen level as the reference. Matte stays matte. Do not add shine, satin effect or glitter that is not in the reference.
- Length: [largo exacto, ej. "midi, ends 10 cm below the knee"]. Do not shorten or lengthen.
- Fit and cut: same silhouette, same neckline, same straps/sleeves, same seams and details: [detalles].
- Do not add or remove pockets, buttons, slits, prints, logos, lace or embellishments.
- No beauty filter on the fabric, no wrinkles removed if they show how it drapes.
- The woman's face and body must match the model reference image.
```

### 5.3 Prompt por prenda (toma B: ambiente, cuerpo entero, 4:5)

**Blusa Seda Francesa**
```
Vertical 4:5 lifestyle fashion photo. The woman from the model reference is sitting at a wooden table in a sunny café in Barranco, Lima, late-afternoon natural light, shallow depth of field. She wears the blouse from the garment reference: sweetheart neckline, central ruching with a drawstring tie, long balloon sleeves with elastic cuffs, cropped at the waist. Paired with plain high-waist cream trousers. Natural relaxed pose, looking slightly off camera. Realistic, editorial, warm but true-to-life colors.
[pegar bloque 5.2 con: color, HEX, "Seda francesa (fluid, soft matte crepe)", "cropped, ends at the natural waist", "sweetheart neckline, center drawstring ruching, balloon sleeves with elastic cuff"]
```

**Vestido Rit Manga**
```
Vertical 4:5 lifestyle fashion photo. The woman from the model reference walks along the Miraflores boardwalk (Malecón) at golden hour, ocean softly blurred behind, soft warm natural light. She wears the dress from the garment reference: fitted ribbed-knit dress with vertical ribs, thin spaghetti straps, square-ish neckline, midi length below the knee. Nude heels. Full body visible from head to shoes.
[bloque 5.2 con: color, HEX, "Rit ribbed knit, matte, visible vertical ribs", "midi, ends below the knee (match reference)", "thin straps, vertical ribbing, bodycon fit"]
```
*(Si la prenda real tiene manga, cambiar "thin spaghetti straps" por la descripción real.)*

**Vestido Suplex Copa Doble Forro**
```
Vertical 4:5 evening fashion photo. The woman from the model reference stands on the staircase of an elegant old house in Barranco, warm evening light, soft background. She wears the dress from the garment reference: V-neckline with a twisted knot at the center, thin straps, side ruching with a drawstring, leg slit, midi length. Black pumps. Full body visible, slight turn to show the side ruching.
[bloque 5.2 con: color, HEX, "Suplex, double-lined cups, same sheen as reference", "midi (match reference)", "twist knot at bust, side drawstring ruching, leg slit"]
```

**Vestido Lamé**
```
Vertical 4:5 evening fashion photo. The woman from the model reference stands at the entrance of an upscale restaurant in Lima at night, warm ambient lights softly blurred. She wears the dress from the garment reference: sleeveless, cowl (draped) neckline, ruched sides, fitted, above-the-knee length. Nude heels. Full body visible.
[bloque 5.2 con: color, HEX, "Lamé — sheen exactly as in the reference photo (if the reference is matte, keep it matte)", "above the knee (match reference)", "cowl neckline, sleeveless, ruched side seams"]
```

**Pantalón Vena**
```
Vertical 4:5 lifestyle fashion photo. The woman from the model reference walks in a bright modern office/coworking in Lima, large windows, natural daylight. She wears the trousers from the garment reference: high waist with wide waistband, front pintuck seam (vena) on each leg, straight leg with a slight flare, floor length. Plain cream fitted top tucked in, nude heels. Full body visible from head to shoes.
[bloque 5.2 con: color, HEX, "Scuba knit, smooth matte", "full length, hem touches the top of the shoe", "wide waistband, front pintuck seams, straight leg slight flare"]
```

**Pantalón Correa**
```
Vertical 4:5 lifestyle fashion photo. The woman from the model reference stands in a bright, modern shopping area in Lima (daylight, softly blurred background). She wears the trousers from the garment reference: high waist, self-fabric belt with a round rhinestone buckle, straight leg with a slight flare, full length. Plain white sleeveless knit top tucked in. Full body visible from head to shoes.
[bloque 5.2 con: color, HEX, "Scuba knit, smooth matte", "full length", "self-fabric belt, round rhinestone buckle exactly as reference"]
```

### 5.4 Variantes rápidas (sobre una foto B ya aprobada)

- **Toma C (espalda / 3/4)**: `Same woman, same garment, same location and light. Turn her to a 3/4 back view so the back of the garment is visible exactly as in the back reference photo.` + bloque 5.2 + adjuntar la foto real de espalda.
- **Toma D (9:16)**: `Recompose this exact image to vertical 9:16, extend the background naturally above and below. Do not change the woman or the garment.`
- **Toma G (fondo crema)**: `Keep the garment and the woman exactly as they are. Replace only the background with a flat seamless cream backdrop (#FBF7F4), soft even studio light, soft natural floor shadow.` + bloque 5.2.
- **Cambio de color**: no se hace con IA. Cada color sale de su propia foto real. Pedirle a la IA "hazlo en vino" es la forma más rápida de que el color no sea el real.

---

## 6. Reglas para que la IA no cambie la prenda (Indecopi)

El Código de Protección y Defensa del Consumidor (Ley 29571) exige que la información y la publicidad no induzcan a error sobre las características del producto. Si la clienta recibe otro color, otro largo u otra tela, puede devolverlo y reclamar. Estas reglas evitan eso:

**Al generar**
1. Nunca generar una prenda solo desde texto. Siempre con la foto real del mismo color como referencia.
2. Un color = una foto real = sus propias imágenes. No recolorear con IA.
3. Siempre pegar el bloque de fidelidad (5.2) con color, HEX, tela, largo y detalles llenos.
4. El primer plano de tela es siempre foto real.
5. No pedir "más brillo", "más elegante", "más ajustado" sobre la prenda. Los ajustes de estilo van en el ambiente y la luz, no en la ropa.

**Al revisar (checklist; si falla uno, se descarta)**
- [ ] Color: poner la imagen al lado de la foto real con la hoja blanca. ¿Es el mismo tono? (Con el cuentagotas de cualquier editor el HEX no debería alejarse visiblemente del de la ficha.)
- [ ] Brillo: ¿la tela brilla igual que la real? (ni más ni menos)
- [ ] Largo: ¿termina en el mismo punto del cuerpo que en la foto con la cinta métrica?
- [ ] Tela y textura: ¿se ve la misma trama (acanalado, crepe, scuba liso)?
- [ ] Detalles: escote, tiritas o mangas, costuras, correa, hebilla, abertura: ¿todos están y ninguno sobra?
- [ ] Manos, dedos y caras sin deformaciones.
- [ ] Nada de texto, logos ni marcas inventadas.

**Al publicar**
6. En la ficha de producto de la web, mostrar al menos una foto real (la de tela) junto a las de modelo.
7. Texto pequeño en la ficha: "Imágenes referenciales con modelo. El color puede variar ligeramente según tu pantalla." (No sirve para tapar diferencias reales; solo cubre variaciones de pantalla.)
8. Meta pide marcar el contenido hecho o editado con IA cuando es fotorrealista: activar la etiqueta de IA al subir el anuncio.
9. Guardar la foto real de base de cada imagen publicada (carpeta `fuentes-reales/`) como respaldo ante un reclamo.

---

## 7. Orden de trabajo y costo

| Paso | Qué | Quién | Costo |
|---|---|---|---|
| 1 | Resolver Lamé negro, nombre del Rit y descripción del Vena | Gian (mira las prendas) | 0 |
| 2 | Fotos reales de base, 6 prendas × colores (≈ 23 colores × 6 tomas) | Gian o tienda | 0 |
| 3 | Fichas de color con HEX | Claude, desde las fotos reales | 0 |
| 4 | Modelo de referencia | Gian en GPT Image (prompt 5.1) | incluido |
| 5 | Prueba piloto: **Pantalón Correa** en 1 color, tomas B, C, D, G | Gian en GPT Image; Claude revisa con el checklist | incluido |
| 6 | Si la piloto pasa: resto de prendas y colores | Gian en GPT Image | incluido |
| 7 | 6 videos en Higgsfield (punto 4) | Solo con OK de Gian | créditos (cotizar antes) |
| 8 | Subir webp a la web y Supabase; formatos para Meta | Sesión WEB / ANUNCIOS | 0 |

Se empieza por el Pantalón Correa porque tiene un detalle fácil de controlar (la hebilla) y aparece en varios banners de la portada.
