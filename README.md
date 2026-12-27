# Mi Nutri

App Android personal para contar calorías con IA (no está a la venta).

- **Escaneo de comida con foto**: Claude Opus 5.5 reconoce cada alimento, estima gramos, calorías, macros, fibra y un puntaje de salud.
- Describir comidas con texto, buscador con comida paraguaya, código de barras (Open Food Facts), favoritos.
- Agua, peso, ayuno, ejercicio (≈50 actividades), plan de comidas con IA y coach con IA.
- Retos diarios y semanales con monedas, rachas y estadísticas semanales.
- **Notificaciones locales**: las programa el propio teléfono (no hay servidor). Si ya registraste una comida, no te avisa.
- Datos guardados solo en el teléfono, con respaldo copiable.

## Estructura

| Carpeta | Qué hay |
|---|---|
| `src/` | Código de la app (HTML, CSS, JS). **Acá se hacen los cambios.** |
| `src/data.js` | Base de alimentos y ejercicios |
| `android/` | Proyecto nativo Android (Capacitor) |
| `build-web.mjs` | Arma `www/` desde `src/` (empaqueta la SDK de Anthropic y los plugins) |
| `.github/workflows/android.yml` | Compila el APK en GitHub |

## Compilar en tu computadora

Requisitos: Node.js 24+, JDK 21 y Android Studio (o el Android SDK con la plataforma 37).

```bash
npm install
npm run build:web
npx cap sync android
cd android
./gradlew assembleRelease     # en Windows: gradlew.bat assembleRelease
```

El APK queda en `android/app/build/outputs/apk/release/app-release.apk`.

Para probar en el teléfono conectado por USB: `npx cap run android`.

### Firma (importante)

El APK se firma con la clave `keystore/mi-nutri.jks` y su archivo `keystore/signing.properties`.
Esa carpeta **no se sube a GitHub** porque es secreta. Guardala en un lugar seguro: sin ella, una nueva versión
no se puede instalar encima de la actual (habría que desinstalar y se perderían los datos).

## Compilar en GitHub (sin instalar nada)

1. En el repositorio: Settings → Secrets and variables → Actions → New repository secret.
2. Creá `KEYSTORE_BASE64` con el contenido del archivo `.jks` en base64
   (`base64 -w0 keystore/mi-nutri.jks` en Linux/Mac, o `[Convert]::ToBase64String([IO.File]::ReadAllBytes("mi-nutri.jks"))` en PowerShell).
3. Creá `KEYSTORE_PASSWORD` con la contraseña que está en `signing.properties`.
4. Cada vez que subas cambios a `main`, la pestaña **Actions** compila el APK y lo deja para descargar.

## API key

La IA usa tu API key de Anthropic (console.anthropic.com). Se carga dentro de la app en
Ajustes → API key de Anthropic y queda guardada solo en el teléfono. Nunca la pongas en el código.
