# Env Cloak

Extensión para **Visual Studio Code** que oculta visualmente los valores de archivos `.env*` para compartir pantalla, grabar demos o hacer pair programming de forma segura, **sin modificar nunca el contenido real del archivo**.

![Vista previa de Env Cloak en VS Code](assets/preview.jpg)

## Características

- **Activación automática**: Detecta y enmascara automáticamente cualquier archivo cuyo nombre comience por `.env` (`.env`, `.env.local`, `.env.production`, `.env.example`, etc.) al abrirlo o enfocarlo.
- **Ocultación visual no destructiva**: Utiliza `vscode.window.createTextEditorDecorationType` para ocultar todo lo que está después del primer signo `=` y reemplazarlo visualmente con `••••••••`, ignorando comentarios (`#`) y líneas vacías.
- **Alternar visibilidad desde el editor**: Incluye el comando `env-cloak.toggleMask` con un botón en la barra de título del editor (`editor/title`) para alternar entre ocultar y mostrar los valores con un clic.
- **Copiar valor sin desenmascarar**: Implementa un `CodeLensProvider` con la acción discreta **Copiar valor** sobre cada variable para copiar su valor real al portapapeles sin revelar el secreto en pantalla.

## Probar localmente

Este repositorio incluye un archivo [`.env.example`](.env.example) con claves 100% ficticias listo para probar la extensión:

```bash
npm install
npm run compile
```

1. Abre este proyecto en Visual Studio Code.
2. Presiona `F5` para iniciar una ventana de **Extension Development Host**.
3. Abre el archivo `.env.example` en esa ventana:
   - Todos los valores aparecerán ocultos con `••••••••`.
   - Haz clic en el botón del ojo en la barra de título del editor (`editor/title`) para alternar entre oculto y visible.
   - Haz clic en **Copiar valor** sobre cualquier variable para copiar su valor real al portapapeles y ver la confirmación discreta en la barra de estado.

## Comandos

| Comando | Descripción | Ubicación |
| --- | --- | --- |
| `env-cloak.toggleMask` | Alterna entre ocultar y mostrar los valores en archivos `.env*` | Paleta de comandos y barra de título del editor (`editor/title`) |

## Estructura del proyecto

```text
env-cloak/
├── .vscode/
│   ├── launch.json         # Configuración para depurar con F5
│   └── tasks.json          # Tarea de compilación en modo watch
├── assets/
│   └── preview.jpg         # Vista previa de la extensión
├── src/
│   ├── extension.ts        # Punto de entrada, registro de comandos y listeners
│   ├── decorator.ts        # Detección .env*, parseo de líneas y decoraciones visuales
│   └── codeLensProvider.ts # CodeLens "Copiar valor"
├── .env.example            # Archivo .env de ejemplo con claves ficticias para pruebas
├── package.json            # Manifiesto de la extensión
├── tsconfig.json           # Configuración de TypeScript
├── .vscodeignore
└── .gitignore
```

## Scripts útiles

- `npm run compile`: Compila TypeScript en `out/`.
- `npm run watch`: Compila automáticamente al guardar cambios.
- `npm run clean`: Elimina la carpeta `out/`.
