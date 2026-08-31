# Guía de Configuración — Meta Graph API

Guía paso a paso para conectar Sistek Honduras con Facebook e Instagram mediante la Meta Graph API.

---

## Requisitos Previos

- Cuenta de Facebook con una **Página de Empresa** creada
- Cuenta de **Instagram Business** vinculada a la página de Facebook
- Cuenta de desarrollador en [Meta for Developers](https://developers.facebook.com/)
- Rol de administrador en la página de Facebook

---

## Paso 1: Crear una App en Meta for Developers

1. Ve a [developers.facebook.com](https://developers.facebook.com/) e inicia sesión.
2. Haz clic en **"Mis apps"** → **"Crear app"**.
3. Selecciona el tipo **"Otro"** → **"App de negocio"**.
4. Completa los datos:
   - **Nombre de la app:** `Sistek Honduras Social Manager`
   - **Email de contacto:** tu email corporativo
   - **Cuenta de negocio:** selecciona o crea una
5. Haz clic en **"Crear app"**.

---

## Paso 2: Configurar Permisos Necesarios

En el panel de tu app, ve a **"Casos de uso"** o **"Permisos y funciones"** y agrega:

### Permisos de Facebook (Pages)

| Permiso | Descripción | Uso en Sistek |
|---------|-------------|---------------|
| `pages_manage_posts` | Publicar en la página | Publicar posts |
| `pages_read_engagement` | Leer métricas de engagement | Analytics |
| `pages_show_list` | Listar páginas del usuario | Seleccionar página |
| `pages_read_user_content` | Leer contenido de la página | Monitoreo |

### Permisos de Instagram

| Permiso | Descripción | Uso en Sistek |
|---------|-------------|---------------|
| `instagram_basic` | Acceso básico al perfil | Info de cuenta |
| `instagram_content_publish` | Publicar en Instagram | Publicar posts |
| `instagram_manage_insights` | Métricas de Instagram | Analytics |

### Cómo agregar permisos

1. En el panel de la app → **"Casos de uso"** → **"Personalizar"**.
2. Agrega el producto **"Facebook Login for Business"** si no está.
3. En **"Permisos"**, busca y agrega cada permiso de la tabla.
4. Guarda los cambios.

---

## OAuth en Sistek (recomendado)

Sistek soporta conexión automática desde **Configuración** o **Onboarding** con el botón **Conectar con Facebook (OAuth)**.

### Variables en `backend/.env`

```env
META_APP_ID=tu_app_id
META_APP_SECRET=tu_app_secret
META_REDIRECT_URI=http://localhost:3001/api/integrations/meta/callback
FRONTEND_URL=http://localhost:5173
```

En producción usa HTTPS:

```env
META_REDIRECT_URI=https://api.tudominio.com/api/integrations/meta/callback
FRONTEND_URL=https://app.tudominio.com
```

### Redirect URI en Meta

En el panel de tu app → **Facebook Login** → **Configuración** → **URI de redirección de OAuth válidos**, agrega exactamente la misma URL que `META_REDIRECT_URI`.

### Flujo

1. El usuario hace clic en **Conectar con Facebook** en la app.
2. Meta redirige a `/api/integrations/meta/callback` con un `code`.
3. Sistek obtiene un token de larga duración, lista tus páginas y guarda el token cifrado por organización.
4. Si tienes varias páginas, eliges cuál conectar en la app.

El ingreso manual de token sigue disponible como respaldo.

---

## Paso 3: Obtener Page Access Token (manual)

### Opción A: Graph API Explorer (desarrollo)

1. Ve a [Graph API Explorer](https://developers.facebook.com/tools/explorer/).
2. Selecciona tu app en el dropdown superior.
3. Haz clic en **"Generar token de acceso"**.
4. Selecciona los permisos necesarios (ver Paso 2).
5. Autoriza con tu cuenta de Facebook.
6. Copia el **User Access Token** generado.

### Obtener Page Access Token desde User Token

```bash
curl -X GET "https://graph.facebook.com/v19.0/me/accounts?access_token=TU_USER_ACCESS_TOKEN"
```

Respuesta:
```json
{
  "data": [
    {
      "access_token": "PAGE_ACCESS_TOKEN_AQUI",
      "name": "Sistek Honduras",
      "id": "123456789012345"
    }
  ]
}
```

Guarda:
- `access_token` → `META_PAGE_ACCESS_TOKEN`
- `id` → `META_PAGE_ID`

### Opción B: Token de larga duración (producción)

```bash
# 1. Intercambiar token corto por largo (60 días)
curl -X GET "https://graph.facebook.com/v19.0/oauth/access_token?\
grant_type=fb_exchange_token&\
client_id=TU_APP_ID&\
client_secret=TU_APP_SECRET&\
fb_exchange_token=TU_SHORT_LIVED_TOKEN"

# 2. Obtener Page Token con el token largo
curl -X GET "https://graph.facebook.com/v19.0/me/accounts?access_token=LONG_LIVED_TOKEN"
```

---

## Paso 4: Vincular Instagram Business

1. Asegúrate de que tu cuenta de Instagram sea **Business** o **Creator**.
2. En la app de Instagram → **Configuración** → **Cuenta** → **Cambiar a cuenta profesional**.
3. Vincula con tu Página de Facebook de Sistek Honduras.
4. Verifica la vinculación:

```bash
curl -X GET "https://graph.facebook.com/v19.0/TU_PAGE_ID?\
fields=instagram_business_account&\
access_token=TU_PAGE_ACCESS_TOKEN"
```

Respuesta:
```json
{
  "instagram_business_account": {
    "id": "17841400000000000"
  },
  "id": "123456789012345"
}
```

Guarda el `instagram_business_account.id` → `META_IG_USER_ID`

---

## Paso 5: Probar Publicación

### Publicar en Facebook

```bash
curl -X POST "https://graph.facebook.com/v19.0/TU_PAGE_ID/feed" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "🚀 Sistek Honduras — Tecnología que impulsa tu negocio. #SistekHonduras #TecnologiaHN",
    "access_token": "TU_PAGE_ACCESS_TOKEN"
  }'
```

### Publicar en Instagram (proceso de 2 pasos)

**Paso 1 — Crear contenedor de media:**
```bash
curl -X POST "https://graph.facebook.com/v19.0/TU_IG_USER_ID/media" \
  -H "Content-Type: application/json" \
  -d '{
    "caption": "🚀 Sistek Honduras — Tecnología que impulsa tu negocio. #SistekHonduras #TecnologiaHN",
    "image_url": "https://ejemplo.com/imagen.jpg",
    "access_token": "TU_PAGE_ACCESS_TOKEN"
  }'
```

**Paso 2 — Publicar el contenedor:**
```bash
curl -X POST "https://graph.facebook.com/v19.0/TU_IG_USER_ID/media_publish" \
  -H "Content-Type: application/json" \
  -d '{
    "creation_id": "ID_DEL_CONTENEDOR",
    "access_token": "TU_PAGE_ACCESS_TOKEN"
  }'
```

### Ejemplo en código (Node.js)

```typescript
// backend/src/services/meta.service.ts
async function publishToFacebook(pageId: string, message: string, token: string) {
  const response = await fetch(
    `https://graph.facebook.com/v19.0/${pageId}/feed`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, access_token: token }),
    }
  );
  return response.json();
}
```

---

## Paso 6: Proceso de Revisión de Meta

Para usar la app en producción (no solo en modo desarrollo), Meta requiere una revisión de permisos.

### Preparación

1. **Completa el perfil de la app:**
   - Icono de la app (1024x1024)
   - Política de privacidad (URL pública)
   - Términos de servicio
   - Categoría: "Negocios"

2. **Configura Facebook Login:**
   - URLs de redirección OAuth válidas
   - Dominios de la app

3. **Graba un screencast** mostrando:
   - Cómo el usuario autoriza la app
   - Cómo se publica un post
   - Cómo se leen las métricas

### Enviar a revisión

1. Panel de la app → **"Revisión de la app"** → **"Solicitar"**.
2. Para cada permiso, explica:
   - **Cómo se usa:** "Publicamos contenido generado por IA en la página de Facebook del usuario"
   - **Por qué es necesario:** "Es la función principal de la herramienta de gestión de redes sociales"
3. Adjunta el screencast.
4. Tiempo de revisión: **3-10 días hábiles**.

### Modo desarrollo (sin revisión)

Mientras esperas la revisión, puedes probar con:
- Usuarios con rol en la app (administrador, desarrollador, tester)
- Máximo funcionalidad limitada a cuentas de prueba

---

## Paso 7: Variables de Entorno

Agrega estas variables a `backend/.env`:

```env
# Meta Graph API
META_PAGE_ACCESS_TOKEN=EAAxxxxxxxxxxxxxxxx
META_PAGE_ID=123456789012345
META_IG_USER_ID=17841400000000000

# Opcional: para tokens de larga duración
META_APP_ID=1234567890123456
META_APP_SECRET=abcdef1234567890abcdef1234567890
```

| Variable | Descripción | Dónde obtenerla |
|----------|-------------|-----------------|
| `META_PAGE_ACCESS_TOKEN` | Token de acceso de la página | Graph API Explorer o `/me/accounts` |
| `META_PAGE_ID` | ID numérico de la página | `/me/accounts` o configuración de la página |
| `META_IG_USER_ID` | ID de Instagram Business | `?fields=instagram_business_account` |
| `META_APP_ID` | ID de la app de Meta | Panel de la app → Configuración |
| `META_APP_SECRET` | Secreto de la app | Panel de la app → Configuración |

---

## Paso 8: Troubleshooting Común

### Error: `(#200) Requires extended permission: pages_manage_posts`

**Causa:** El token no tiene el permiso necesario.  
**Solución:** Regenera el token incluyendo `pages_manage_posts` en Graph API Explorer.

### Error: `(#10) Application does not have permission for this action`

**Causa:** La app no ha pasado la revisión de Meta para ese permiso.  
**Solución:** Usa cuentas con rol en la app (modo desarrollo) o envía a revisión.

### Error: `(#190) Invalid OAuth 2.0 Access Token`

**Causa:** Token expirado o inválido.  
**Solución:** Genera un nuevo token. Los User Tokens duran ~1 hora; usa Page Tokens o tokens de larga duración.

### Error: `Instagram account is not a Business account`

**Causa:** La cuenta de Instagram no es Business/Creator o no está vinculada.  
**Solución:** Convierte a cuenta profesional y vincula con la página de Facebook.

### Error: `(#100) The parameter image_url is required`

**Causa:** Instagram requiere imagen para publicar (no acepta solo texto).  
**Solución:** Incluye `image_url` con una URL pública accesible en la petición de media.

### Error: `Media ID is not available`

**Causa:** El contenedor de media aún se está procesando.  
**Solución:** Espera 5-30 segundos entre crear el contenedor y publicarlo. Implementa retry con delay.

### Token expira frecuentemente

**Solución para producción:**
1. Usa Page Access Tokens (no expiran si se obtienen de un token de larga duración).
2. Implementa refresh automático con `fb_exchange_token`.
3. Considera usar System User Tokens para apps de negocio.

### La publicación no aparece en Instagram

**Verificaciones:**
1. ¿La imagen URL es accesible públicamente (no localhost)?
2. ¿El aspect ratio de la imagen es válido (1:1, 4:5, o 1.91:1)?
3. ¿El caption no excede 2,200 caracteres?
4. ¿Máximo 30 hashtags?

---

## Recursos Adicionales

- [Documentación Meta Graph API](https://developers.facebook.com/docs/graph-api/)
- [Guía de publicación en Pages](https://developers.facebook.com/docs/pages-api/posts)
- [Guía de Instagram Content Publishing](https://developers.facebook.com/docs/instagram-api/guides/content-publishing)
- [Graph API Explorer](https://developers.facebook.com/tools/explorer/)
- [Depurador de tokens de acceso](https://developers.facebook.com/tools/debug/accesstoken/)

---

## Checklist de Configuración

- [ ] App creada en Meta for Developers
- [ ] Permisos agregados (`pages_manage_posts`, `instagram_content_publish`, etc.)
- [ ] Page Access Token obtenido
- [ ] Instagram Business vinculado a la página
- [ ] `META_IG_USER_ID` obtenido
- [ ] Variables de entorno configuradas en `.env`
- [ ] Publicación de prueba en Facebook exitosa
- [ ] Publicación de prueba en Instagram exitosa
- [ ] (Producción) Revisión de app enviada y aprobada
