const BRAND_PRIMARY = '#0066CC';
const BRAND_TEXT = '#333333';
const BRAND_MUTED = '#6b7280';

function layout(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="utf-8"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#F5F7FA;font-family:Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:${BRAND_TEXT}">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px">
    <tr><td align="center">
      <table width="100%" style="max-width:560px;background:#fff;border-radius:8px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,.08)">
        <tr><td>
          <p style="margin:0 0 24px;font-size:20px;font-weight:700;color:${BRAND_PRIMARY}">Sistek Honduras</p>
          ${body}
          <p style="margin:32px 0 0;font-size:12px;color:${BRAND_MUTED}">© Sistek Honduras — Gestión de redes sociales con IA</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function button(href: string, label: string): string {
  return `<p style="margin:24px 0">
    <a href="${href}" style="display:inline-block;background:${BRAND_PRIMARY};color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:600">${label}</a>
  </p>`;
}

export function welcomeEmailHtml(name: string, appUrl: string): string {
  return layout(
    'Bienvenido a Sistek',
    `<h1 style="margin:0 0 16px;font-size:22px">¡Hola, ${escapeHtml(name)}!</h1>
     <p style="margin:0 0 16px;line-height:1.6">Tu cuenta está lista. Empieza a generar contenido con IA, programar publicaciones y gestionar la marca de tu organización.</p>
     ${button(appUrl, 'Ir al panel')}
     <p style="margin:0;font-size:14px;color:${BRAND_MUTED}">Si no creaste esta cuenta, ignora este correo.</p>`,
  );
}

export function teamInviteEmailHtml(params: {
  organizationName: string;
  inviterName: string;
  role: string;
  inviteLink: string;
  expiresAt: string;
}): string {
  const expires = new Date(params.expiresAt).toLocaleDateString('es-HN', {
    dateStyle: 'long',
  });
  return layout(
    'Invitación al equipo',
    `<h1 style="margin:0 0 16px;font-size:22px">Te invitaron a ${escapeHtml(params.organizationName)}</h1>
     <p style="margin:0 0 16px;line-height:1.6">
       <strong>${escapeHtml(params.inviterName)}</strong> te invitó como <strong>${escapeHtml(params.role)}</strong> en Sistek Honduras.
     </p>
     ${button(params.inviteLink, 'Aceptar invitación')}
     <p style="margin:0;font-size:14px;color:${BRAND_MUTED}">Este enlace expira el ${expires}.</p>`,
  );
}

export function trialEndingEmailHtml(params: {
  organizationName: string;
  trialEndsAt: string;
  billingUrl: string;
}): string {
  const ends = new Date(params.trialEndsAt).toLocaleDateString('es-HN', {
    dateStyle: 'long',
  });
  return layout(
    'Tu prueba termina pronto',
    `<h1 style="margin:0 0 16px;font-size:22px">Tu prueba está por terminar</h1>
     <p style="margin:0 0 16px;line-height:1.6">
       El periodo de prueba de <strong>${escapeHtml(params.organizationName)}</strong> finaliza el <strong>${ends}</strong>.
       Actualiza a Pro para seguir generando contenido con IA sin interrupciones.
     </p>
     ${button(params.billingUrl, 'Ver planes y facturación')}
     <p style="margin:0;font-size:14px;color:${BRAND_MUTED}">¿Preguntas? Responde a este correo o contacta a soporte.</p>`,
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function roleLabelEs(role: string): string {
  const map: Record<string, string> = {
    admin: 'Administrador',
    editor: 'Editor',
    viewer: 'Visualizador',
  };
  return map[role] ?? role;
}
