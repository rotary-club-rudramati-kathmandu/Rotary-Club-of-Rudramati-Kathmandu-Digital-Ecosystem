import { emailBrand, getBrandAssets } from "./brand";

export type EmailCta = {
  label: string;
  url: string;
};

export type EmailDetail = {
  label: string;
  value: string;
};

export type EmailSection = {
  title?: string;
  body?: string[];
  bullets?: string[];
  details?: EmailDetail[];
  tone?: "default" | "info" | "warning" | "success";
};

export type EmailTemplateInput = {
  preheader: string;
  eyebrow?: string;
  title: string;
  intro: string[];
  sections?: EmailSection[];
  primaryCta?: EmailCta;
  secondaryCta?: EmailCta;
  note?: string[];
  footerNote?: string;
};

export type RenderedEmail = {
  subject: string;
  preheader: string;
  html: string;
  text: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderParagraphs(lines: string[], color: string = emailBrand.colors.body) {
  return lines
    .map(
      (line) =>
        `<p style="margin:0 0 16px;font-family:${emailBrand.fonts.sans};font-size:16px;line-height:1.7;color:${color};">${escapeHtml(line)}</p>`,
    )
    .join("");
}

function renderDetails(details: EmailDetail[] = []) {
  if (details.length === 0) return "";
  const rows = details
    .map(
      (d) => `
        <tr>
          <td style="padding:10px 0;border-top:1px solid ${emailBrand.colors.border};font-family:${emailBrand.fonts.sans};font-size:13px;line-height:1.6;color:${emailBrand.colors.muted};font-weight:700;vertical-align:top;width:160px;">${escapeHtml(d.label)}</td>
          <td style="padding:10px 0;border-top:1px solid ${emailBrand.colors.border};font-family:${emailBrand.fonts.sans};font-size:14px;line-height:1.6;color:${emailBrand.colors.text};vertical-align:top;">${escapeHtml(d.value)}</td>
        </tr>`,
    )
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:8px 0 4px;">${rows}</table>`;
}

function renderSection(section: EmailSection) {
  const toneBg = {
    default: emailBrand.colors.surface,
    info: "#eef5ff",
    warning: "#fff8eb",
    success: "#eef8f4",
  }[section.tone ?? "default"];
  const toneBorder = {
    default: emailBrand.colors.border,
    info: "#cfe0f7",
    warning: "#f2deb8",
    success: "#cfe6da",
  }[section.tone ?? "default"];

  const bullets = section.bullets?.length
    ? `<ul style="margin:0 0 8px;padding-left:20px;font-family:${emailBrand.fonts.sans};font-size:15px;line-height:1.7;color:${emailBrand.colors.body};">${section.bullets
        .map((b) => `<li style="margin:0 0 8px;">${escapeHtml(b)}</li>`)
        .join("")}</ul>`
    : "";

  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 20px;">
      <tr>
        <td style="background:${toneBg};border:1px solid ${toneBorder};border-radius:8px;padding:18px 20px;">
          ${section.title ? `<p style="margin:0 0 10px;font-family:${emailBrand.fonts.sans};font-size:13px;line-height:1.4;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${emailBrand.colors.royal};">${escapeHtml(section.title)}</p>` : ""}
          ${section.body ? renderParagraphs(section.body) : ""}
          ${bullets}
          ${renderDetails(section.details)}
        </td>
      </tr>
    </table>`;
}

function renderButton(cta: EmailCta, variant: "primary" | "secondary") {
  const bg = variant === "primary" ? emailBrand.colors.royal : emailBrand.colors.white;
  const fg = variant === "primary" ? emailBrand.colors.white : emailBrand.colors.royal;
  const border = variant === "primary" ? emailBrand.colors.royal : emailBrand.colors.royal;
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 12px 12px 0;display:inline-block;">
      <tr>
        <td align="center" style="border-radius:4px;background:${bg};border:2px solid ${border};">
          <a href="${escapeHtml(cta.url)}" target="_blank" style="display:inline-block;padding:14px 24px;font-family:${emailBrand.fonts.sans};font-size:15px;line-height:1.2;font-weight:700;color:${fg};text-decoration:none;">${escapeHtml(cta.label)}</a>
        </td>
      </tr>
    </table>`;
}

export function renderEmailHtml(input: EmailTemplateInput): string {
  const { logoUrl, siteUrl } = getBrandAssets();
  const preheader = escapeHtml(input.preheader);
  const year = new Date().getFullYear();

  const sections = (input.sections ?? []).map(renderSection).join("");
  const ctas = [input.primaryCta ? renderButton(input.primaryCta, "primary") : "", input.secondaryCta ? renderButton(input.secondaryCta, "secondary") : ""]
    .filter(Boolean)
    .join("");

  const note = input.note?.length
    ? `<div style="margin-top:8px;">${renderParagraphs(input.note, emailBrand.colors.muted).replaceAll('font-size:16px;', 'font-size:14px;')}</div>`
    : "";

  return `<!doctype html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="x-apple-disable-message-reformatting" />
    <meta name="color-scheme" content="light" />
    <meta name="supported-color-schemes" content="light" />
    <title>${escapeHtml(input.title)}</title>
  </head>
  <body style="margin:0;padding:0;background:${emailBrand.colors.paper};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${preheader}&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${emailBrand.colors.paper};margin:0;padding:0;width:100%;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;border-collapse:separate;">
            <tr>
              <td style="padding:0 0 14px 4px;">
                <p style="margin:0;font-family:${emailBrand.fonts.sans};font-size:12px;line-height:1.5;color:${emailBrand.colors.muted};">Official communication from ${escapeHtml(emailBrand.clubName)}</p>
              </td>
            </tr>
            <tr>
              <td style="background:${emailBrand.colors.white};border:1px solid ${emailBrand.colors.border};border-radius:10px;overflow:hidden;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="background:${emailBrand.colors.navy};padding:24px 28px;border-bottom:4px solid ${emailBrand.colors.gold};">
                      <table role="presentation" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        <tr>
                          <td style="vertical-align:middle;padding-right:16px;">
                            <img src="${escapeHtml(logoUrl)}" width="56" height="56" alt="${escapeHtml(emailBrand.clubName)} logo" style="display:block;width:56px;height:56px;border-radius:50%;background:#ffffff;border:2px solid ${emailBrand.colors.gold};" />
                          </td>
                          <td style="vertical-align:middle;">
                            <p style="margin:0 0 4px;font-family:${emailBrand.fonts.sans};font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${emailBrand.colors.gold};">Rotary Club</p>
                            <p style="margin:0;font-family:Georgia,'Times New Roman',Times,serif;font-size:24px;line-height:1.25;font-weight:700;color:${emailBrand.colors.white};">Rudramati Kathmandu</p>
                            <p style="margin:6px 0 0;font-family:${emailBrand.fonts.sans};font-size:13px;line-height:1.4;color:#d7e3f3;">${escapeHtml(emailBrand.location)}</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:32px 28px 12px;">
                      ${input.eyebrow ? `<p style="margin:0 0 14px;font-family:${emailBrand.fonts.sans};font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:${emailBrand.colors.royal};">${escapeHtml(input.eyebrow)}</p>` : ""}
                      <h1 style="margin:0 0 18px;font-family:Georgia,'Times New Roman',Times,serif;font-size:30px;line-height:1.25;font-weight:700;color:${emailBrand.colors.navy};">${escapeHtml(input.title)}</h1>
                      ${renderParagraphs(input.intro)}
                      ${sections}
                      ${ctas ? `<div style="margin:8px 0 8px;">${ctas}</div>` : ""}
                      ${note}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:0 28px 28px;">
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
                        <tr>
                          <td style="border-top:1px solid ${emailBrand.colors.border};padding-top:20px;">
                            <p style="margin:0 0 8px;font-family:${emailBrand.fonts.sans};font-size:13px;line-height:1.7;color:${emailBrand.colors.muted};"><strong style="color:${emailBrand.colors.text};">${escapeHtml(emailBrand.clubName)}</strong><br />${escapeHtml(emailBrand.location)}</p>
                            <p style="margin:0 0 8px;font-family:${emailBrand.fonts.sans};font-size:13px;line-height:1.7;color:${emailBrand.colors.muted};">Contact: <a href="mailto:${escapeHtml(emailBrand.contactEmail)}" style="color:${emailBrand.colors.royal};text-decoration:underline;">${escapeHtml(emailBrand.contactEmail)}</a>${siteUrl ? ` &nbsp;|&nbsp; <a href="${escapeHtml(siteUrl)}" style="color:${emailBrand.colors.royal};text-decoration:underline;">Visit website</a>` : ""}</p>
                            <p style="margin:0 0 8px;font-family:${emailBrand.fonts.sans};font-size:12px;line-height:1.7;color:${emailBrand.colors.muted};">${escapeHtml(input.footerNote ?? "This is an automated message from the club’s digital system. Please do not reply to this email unless a monitored reply address is provided in the message.")}</p>
                            <p style="margin:0;font-family:${emailBrand.fonts.sans};font-size:12px;line-height:1.7;color:${emailBrand.colors.muted};">© ${year} ${escapeHtml(emailBrand.clubName)}. All rights reserved.</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 6px 0;">
                <p style="margin:0;font-family:${emailBrand.fonts.sans};font-size:11px;line-height:1.7;color:#6f7a89;text-align:center;">If an action button does not work, copy and paste the link into your browser. If you did not expect this message, you can safely ignore it or contact the club.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export function renderEmailText(input: EmailTemplateInput): string {
  const { siteUrl } = getBrandAssets();
  const lines: string[] = [
    emailBrand.clubName,
    emailBrand.location,
    "",
    input.title,
    "",
    ...input.intro,
    "",
  ];

  for (const section of input.sections ?? []) {
    if (section.title) lines.push(section.title.toUpperCase());
    if (section.body) lines.push(...section.body);
    for (const bullet of section.bullets ?? []) lines.push(`- ${bullet}`);
    for (const detail of section.details ?? []) lines.push(`${detail.label}: ${detail.value}`);
    lines.push("");
  }

  if (input.primaryCta) lines.push(`${input.primaryCta.label}: ${input.primaryCta.url}`);
  if (input.secondaryCta) lines.push(`${input.secondaryCta.label}: ${input.secondaryCta.url}`);
  if (input.note?.length) lines.push("", ...input.note);
  lines.push("", `Contact: ${emailBrand.contactEmail}`);
  if (siteUrl) lines.push(`Website: ${siteUrl}`);
  lines.push("", input.footerNote ?? "This is an automated message from the club’s digital system.");
  return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}
