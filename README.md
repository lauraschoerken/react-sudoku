# react-sudoku

Frontend React + Vite + TypeScript para jugar Sudoku consumiendo el backend `java-sudoku`.

## Funcionalidades

- Juego principal con tableros 2x2, 3x3 y 4x4.
- Dificultades conectadas con la API: `EASY`, `MEDIUM`, `HARD`, `EXPERT`.
- Creacion y recuperacion de partidas desde backend.
- Validacion de jugadas, errores, pistas, notas, pausa, reanudacion y finalizacion.
- Entrada con nombre de usuario o correo. Sesiones de un año que se ven y se cierran desde Cuenta.
- Quien administra puede cambiar el usuario o la contraseña de otra persona.
- Dashboard autenticado con estadisticas, calendario y partidas recientes.
- Sudoku diario compartido por fecha.
- Packs imprimibles con soluciones opcionales usando `window.print()`.
- Fallback local para mantener la UI jugable si el backend no esta disponible.

## Configuracion

La API se configura con `VITE_API_BASE_URL`.

Ejemplo:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

## Scripts

```bash
npm.cmd install
npm.cmd run dev
npm.cmd run build
```

Para desarrollo completo, levanta antes el backend:

```bash
cd ../java-sudoku
mvn.cmd spring-boot:run
```

## Ramas

El día a día va en `develop`. Solo `master` publica imagen, `latest` y versión (la de `package.json`).

## Docker

La imagen usa Nginx para servir la SPA y proxy de `/api` hacia el servicio Docker `java-sudoku:8080`.

Construir imagen local:

```bash
docker build -t ghcr.io/lauraschoerken/react-sudoku:latest .
```

Publicar en GitHub Container Registry:

```bash
docker login ghcr.io
docker push ghcr.io/lauraschoerken/react-sudoku:latest
```

Por defecto el build usa `VITE_API_BASE_URL=/api`. Si necesitas otro endpoint:

```bash
docker build --build-arg VITE_API_BASE_URL=https://tu-dominio/api -t ghcr.io/lauraschoerken/react-sudoku:latest .
```
