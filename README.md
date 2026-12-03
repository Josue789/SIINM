# SIINM — Sistema Integral de Inventario Médico

**SIINM** es una aplicación de escritorio multiplataforma diseñada para el control, dispensación y supervisión de medicamentos e insumos médicos en unidades del sector salud (CAISES y UMAPS), desarrollada inicialmente para el **Centro de Salud de Moroleón, Guanajuato**.

El sistema está pensado bajo una arquitectura **Offline-First** (primero sin conexión) para garantizar la continuidad operativa en clínicas rurales o unidades con conectividad intermitente, permitiendo trabajar de forma local y sincronizar automáticamente con la nube cuando hay acceso a internet.

---

## Características Principales

* **Operación Offline-First con Sincronización en la Nube:** Registro de movimientos en base de datos local (IndexedDB / SQLite) mediante cola de sincronización (*Outbox*) hacia Supabase.
* **Dispensación con Lógica FEFO:** Deducción automática de lotes prioritarios según fecha de caducidad (*First-Expired, First-Out*) y validación mediante escáner de códigos de barras (EAN-13 / claves SSA).
* **Control de Caducidades y Existencias:** Alertas visuales de stock mínimo y medicamentos próximos a caducar.
* **Respaldo y Portabilidad:** Exportación e importación de copias de seguridad locales (USB) para unidades sin acceso constante a red.
* **Actualizaciones Automáticas:** Distribución y actualización integrada directamente desde GitHub Releases.

---

## Descarga e Instalación (Usuarios Finales)

Los instaladores oficiales listos para usar se encuentran en la sección de lanzamientos del repositorio:

👉 **[Descargar última versión en GitHub Releases](https://github.com/Josue789/SIINM/releases)**

### Sistemas Operativos Soportados
* **Windows:** Windows 10 y Windows 11 (64-bit, instalador `.msi` o `.exe`).
* **Linux:** Distribuciones basadas en Debian/Ubuntu (paquete `.deb` o `.AppImage`).

---

## Guía para Desarrolladores

### Stack Tecnológico
* **Frontend:** React, Vite, Tailwind CSS, shadcn/ui
* **Desktop Runtime:** Tauri v2 (Rust)
* **Almacenamiento Local:** Dexie.js (IndexedDB)
* **Backend / Nube:** Supabase (PostgreSQL)
* **Entorno y Contenedores:** Docker & Docker Compose

### Prerrequisitos
* [Node.js](https://nodejs.org/) (v18 o superior)
* [Rust y Cargo](https://www.rust-lang.org/tools/install) (requeridos para compilar Tauri v2)
* Dependencias del sistema para Tauri (en Linux: `libwebkit2gtk-4.1-dev`, `build-essential`, `curl`, `wget`, `file`, `libssl-dev`, `libgtk-3-dev`, etc.)
* [Docker](https://www.docker.com/) y Docker Compose (para servicios locales o entornos aislados)

### Configuración Inicial

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/Josue789/SIINM.git
   cd SIINM
   ```

2. **Instalar dependencias del proyecto:**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno:**
   Crea un archivo `.env` en la raíz del proyecto basado en la configuración de tu instancia de Supabase:
   ```env
   VITE_SUPABASE_URL=tu_url_de_supabase
   VITE_SUPABASE_ANON_KEY=tu_clave_anon_de_supabase
   ```

4. **Verificar Docker y levantar servicios (opcional según entorno):**
   Asegúrate de que el demonio de Docker esté activo (`docker info`) y levanta los contenedores necesarios:
   ```bash
   docker compose up -d
   ```

5. **Ejecutar en modo desarrollo:**
   * Para desarrollo web rápido:
     ```bash
     npm run dev
     ```
   * Para ejecutar la ventana nativa de escritorio con Tauri:
     ```bash
     npm run tauri dev
     ```

---

## Compilación y Despliegue de Actualizaciones

El proyecto utiliza **GitHub Actions** y el plugin `@tauri-apps/plugin-updater` para compilar los binarios firmados y publicarlos automáticamente al crear una etiqueta de versión (`tag`).

### Flujo de Publicación (Release)

1. **Actualizar versión y configuración:**
   Asegúrate de incrementar el número de versión en `package.json`, `src-tauri/Cargo.toml` y `src-tauri/tauri.conf.json` (verificando que la llave pública `pubkey` del updater esté correctamente configurada en una sola línea).

2. **Confirmar cambios y subir a la rama principal:**
   ```bash
   git add src-tauri/tauri.conf.json package.json src-tauri/Cargo.toml
   git commit -m "chore(release): preparar versión vX.Y.Z"
   git push origin Main
   ```

3. **Crear y publicar la etiqueta de versión:**
   Reemplaza `[VERSION]` por el número correspondiente (ejemplo: `1.2.0`):
   ```bash
   git tag -f v[VERSION]
   git push -f origin v[VERSION]
   ```
   > Al recibir el tag `v*`, el flujo de GitHub Actions compilará los instaladores para Windows y Linux, firmará los paquetes con la clave privada (`TAURI_SIGNING_PRIVATE_KEY`) y creará el borrador/publicación en **Releases**.
