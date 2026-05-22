# ImageCode Lab

Aplicación web para sustentar Teoría de Códigos mediante una simulación de transmisión de imágenes por un canal ruidoso.

## Qué demuestra

- La imagen se convierte en bytes RGBA.
- Cada byte se divide en dos grupos de 4 bits.
- Cada grupo se codifica con Hamming(7,4).
- El canal altera bits según el ruido elegido.
- El receptor reconstruye la imagen sin corrección y con corrección.
- La app compara visualmente el daño y muestra métricas de la transmisión.

## Cómo ejecutarlo

Abre una terminal en esta carpeta y ejecuta:

```powershell
python -m http.server 8088 --bind 127.0.0.1
```

Luego abre:

```text
http://127.0.0.1:8088
```

También puedes abrir `index.html` directamente en el navegador, aunque para presentar es mejor usar el servidor local.

## Guion sugerido para la sustentación

1. Presentar el problema: una imagen enviada por una red puede sufrir errores de transmisión.
2. Explicar que se usa Hamming(7,4) para agregar redundancia.
3. Mostrar que 4 bits de datos se convierten en 7 bits codificados.
4. Ejecutar la transmisión con ruido bajo.
5. Comparar imagen dañada contra imagen reconstruida.
6. Subir el ruido y explicar el límite: Hamming corrige un error por bloque, pero puede fallar con errores múltiples.
7. Concluir con las métricas: bits transmitidos, bits alterados, errores corregidos y error residual.

## Conceptos clave

- Código Hamming(7,4)
- Bits de paridad
- Síndrome de error
- Corrección de errores de un bit
- Canal binario ruidoso
- Redundancia y overhead
- Error residual
