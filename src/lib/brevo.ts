// Transaktions-Mails über Brevo (EU-Anbieter). Ohne BREVO_API_KEY ist der
// Mail-Versand deaktiviert — die App funktioniert trotzdem.

export function mailEnabled(): boolean {
  return Boolean(process.env.BREVO_API_KEY);
}

export function mailFrom(): { name: string; email: string } {
  return {
    name: "Launchpad",
    email: process.env.MAIL_FROM ?? "alerts@launchpad.earth",
  };
}

export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  const key = process.env.BREVO_API_KEY;
  if (!key) throw new Error("BREVO_API_KEY fehlt");
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "api-key": key,
    },
    body: JSON.stringify({
      sender: mailFrom(),
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });
  if (!res.ok) {
    throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 300)}`);
  }
}
