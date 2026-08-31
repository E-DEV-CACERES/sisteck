# Google Stitch + Cursor — Sistek Honduras

Integración para diseñar pantallas en Stitch y usarlas desde Cursor en este proyecto.

## 1. Obtener API key de Stitch (no es la de Cursor)

1. Entra en [stitch.withgoogle.com](https://stitch.withgoogle.com)
2. Abre **Settings** → **API** (o sección de claves)
3. Crea una clave con **+ New API Key**
4. Cópiala (solo se muestra una vez)

> La API key de **cursor.com/settings** es otra cosa (Cloud Agent). Para Stitch necesitas la de **Stitch**.

## 2. Configurar MCP en este proyecto

Ya existe la plantilla en `.cursor/mcp.json.example`.

1. Copia la plantilla (si aún no tienes `mcp.json`):

```powershell
cd c:\Users\HP\Desktop\sisteck
Copy-Item .cursor\mcp.json.example .cursor\mcp.json
```

2. Edita `.cursor/mcp.json` y reemplaza `TU_STITCH_API_KEY_AQUI` por tu clave real.

3. En Cursor: **Ctrl+Shift+P** → **Developer: Reload Window**

4. Ve a **Settings → MCP** y verifica que **stitch** aparezca en verde (conectado).

## 3. Alternativa: asistente automático

En una terminal del proyecto:

```powershell
cd c:\Users\HP\Desktop\sisteck
npx @_davideast/stitch-mcp init --client cursor
```

Elige **API Key** y pega tu clave cuando lo pida. Configura Cursor por ti.

## 4. Verificar que funciona

```powershell
npx @_davideast/stitch-mcp doctor
npx @_davideast/stitch-mcp view --projects
```

Si `doctor` falla, revisa que la API key sea de Stitch y esté bien pegada en `mcp.json`.

## 5. Uso con Sistek

Flujo recomendado:

1. Diseña en Stitch (colores Sistek: `#0066CC`, `#333333`, `#00A3E0`)
2. En Cursor, pide por ejemplo: *"Lista mis proyectos de Stitch"* o *"Trae el código HTML de la pantalla X"*
3. Adaptamos el HTML exportado a componentes Vue en `frontend/src/`

Pantallas útiles para el MVP:

- Login / Registro
- Dashboard
- Pricing / Planes
- Onboarding

## Seguridad

- **No subas** `.cursor/mcp.json` a Git (está en `.gitignore`)
- Sí puedes commitear `.cursor/mcp.json.example` (sin claves reales)

## OAuth (opcional, sin API key)

Si prefieres cuenta Google Cloud en lugar de API key:

```powershell
npx @_davideast/stitch-mcp init --client cursor
```

Elige **OAuth** y sigue el asistente (instala `gcloud` si hace falta).
