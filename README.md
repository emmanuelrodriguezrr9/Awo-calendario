# Awo Calendario

Aplicación web progresiva (PWA) de reservas, recordatorios por WhatsApp, gestión de suplementos, entrenamiento virtual y rutinas de fin de semana para **Emmanuel Rodríguez**.

## Estructura del repositorio

- `index.html`: Aplicación completa (Vista Cliente y Vista Entrenador).
- `manifest.json`: Configuración PWA para instalar en iOS y Android.
- `sw.js`: Service Worker básico para instalación.
- `icon-192.png` / `icon-512.png`: Iconos de la aplicación.

## Cómo publicar con Cloudflare Pages (Connect to Git)

1. Sube este repositorio a GitHub.
2. En Cloudflare Dashboard ve a **Workers & Pages** > **Create application** > **Pages** > **Connect to Git**.
3. Selecciona este repositorio.
4. En **Build configuration**:
   - **Build command:** déjalo vacío (o `exit 0`).
   - **Build output directory:** `/`
5. Haz clic en **Save and Deploy**.
