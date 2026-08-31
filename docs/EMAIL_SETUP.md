# Emails transaccionales (Resend)

Sistek envía correos automáticos cuando `RESEND_API_KEY` está configurada. Sin la clave, la app sigue funcionando y las invitaciones muestran el enlace para copiar manualmente.

## Configuración

1. Crea cuenta en [Resend](https://resend.com)
2. Verifica tu dominio (o usa `onboarding@resend.dev` solo para pruebas)
3. Añade a `backend/.env`:

```env
RESEND_API_KEY=re_xxxxxxxx
EMAIL_FROM=Sistek <noreply@tudominio.com>
FRONTEND_URL=https://app.tudominio.com
```

## Correos enviados

| Evento | Cuándo |
|--------|--------|
| **Bienvenida** | Registro de cuenta nueva (owner, no invitados) |
| **Invitación al equipo** | Admin/owner invita desde `/app/equipo` |
| **Fin de prueba** | 3 días antes de `trial_ends_at` (cron diario `EMAIL_CRON`) |

## Probar en desarrollo

Con la API key de Resend y `EMAIL_FROM=onboarding@resend.dev`, solo puedes enviar a tu propio email verificado en Resend.

```bash
cd backend
npm run dev
```

Registra un usuario o invita a un correo permitido por Resend.

## Cron de recordatorios

Por defecto `EMAIL_CRON=0 9 * * *` (9:00 AM UTC del servidor). Ajusta según tu zona horaria.

La organización debe tener `trial_ends_at` definido y `trial_reminder_sent_at` vacío. El recordatorio se envía una sola vez al owner.
