import { emailBrand } from "../brand";
import { renderEmailHtml, renderEmailText, type EmailTemplateInput, type RenderedEmail } from "../render";

export type EmailTemplateId =
  | "membership-invitation"
  | "invitation-reminder"
  | "invitation-accepted"
  | "membership-approved"
  | "membership-rejected"
  | "membership-status-changed"
  | "membership-application-received"
  | "membership-application-under-review"
  | "membership-activated"
  | "password-recovery"
  | "password-changed"
  | "login-security-notification"
  | "contact-enquiry-acknowledgement"
  | "admin-new-membership-application"
  | "admin-new-contact-enquiry"
  | "admin-invitation-delivery-failure"
  | "admin-membership-workflow"
  | "event-published"
  | "event-updated"
  | "event-cancelled"
  | "project-published"
  | "project-updated"
  | "news-published"
  | "news-updated"
  | "announcement-published"
  | "announcement-updated";

export type TemplateMeta = {
  id: EmailTemplateId;
  name: string;
  category: "Authentication" | "Membership" | "Administration" | "Public communication";
  recipient: string;
  trigger: string;
  subject: string;
  preheader: string;
  variables: string[];
  workflowStatus: "implemented" | "template-ready";
};

function base(input: EmailTemplateInput & { subject: string }): RenderedEmail {
  return {
    subject: input.subject,
    preheader: input.preheader,
    html: renderEmailHtml(input),
    text: renderEmailText(input),
  };
}

export function membershipInvitationTemplate(vars: {
  recipientEmail: string;
  acceptUrl: string;
  expiresInDays?: number;
  invitedBy?: string;
}): RenderedEmail {
  return base({
    subject: `Invitation to the ${emailBrand.clubName} member area`,
    preheader: "A club administrator has invited you to set up your member account.",
    eyebrow: "Membership invitation",
    title: "You are invited to join the member area",
    intro: [
      `A club administrator has invited ${vars.recipientEmail} to join the ${emailBrand.clubName} digital member area.`,
      "Use the secure button below to confirm your email address and complete your account setup.",
    ],
    sections: [
      {
        title: "What happens next",
        bullets: [
          "Confirm your invited email address and create your password.",
          "Your membership will remain pending until a club administrator approves access.",
          "For your security, this invitation link is intended only for the invited recipient.",
        ],
        details: [
          { label: "Invited email", value: vars.recipientEmail },
          { label: "Invitation expires", value: `${vars.expiresInDays ?? 7} days after issue` },
          ...(vars.invitedBy ? [{ label: "Invited by", value: vars.invitedBy }] : []),
        ],
        tone: "info",
      },
    ],
    primaryCta: { label: "Accept invitation", url: vars.acceptUrl },
    note: [
      "If the button does not work, copy and paste this secure link into your browser:",
      vars.acceptUrl,
    ],
    footerNote: "This is an automated invitation message. If you did not expect it, no action is required and no account will become active without administrator approval.",
  });
}

export function invitationReminderTemplate(vars: {
  recipientEmail: string;
  acceptUrl: string;
  expiresAt?: string;
}): RenderedEmail {
  return base({
    subject: `Reminder: your ${emailBrand.clubName} member invitation`,
    preheader: "Your member invitation is still waiting for you.",
    eyebrow: "Invitation reminder",
    title: "Your invitation is still available",
    intro: [
      `This is a friendly reminder that an invitation for ${vars.recipientEmail} to join the ${emailBrand.clubName} member area is still available.`,
      "If you still wish to join, please use the secure link below to complete your account setup.",
    ],
    sections: [
      {
        title: "Invitation details",
        details: [
          { label: "Invited email", value: vars.recipientEmail },
          ...(vars.expiresAt ? [{ label: "Expires", value: vars.expiresAt }] : []),
        ],
        tone: "info",
      },
    ],
    primaryCta: { label: "Complete invitation", url: vars.acceptUrl },
    note: ["If you no longer need this invitation, you can ignore this message.", vars.acceptUrl],
  });
}

export function invitationAcceptedTemplate(vars: {
  recipientName: string;
  statusUrl: string;
}): RenderedEmail {
  return base({
    subject: `Your ${emailBrand.clubName} invitation has been accepted`,
    preheader: "Your account is set up and your membership is awaiting review.",
    eyebrow: "Invitation accepted",
    title: "Your invitation has been accepted",
    intro: [
      `Dear ${vars.recipientName},`,
      `Your invitation to the ${emailBrand.clubName} member area has been accepted and your account has been created.`,
      "Your membership is now pending administrator review. You can sign in at any time to check its status.",
    ],
    sections: [
      {
        title: "What happens next",
        bullets: [
          "A club administrator will review your membership.",
          "Member-only features remain unavailable until your membership is approved.",
          "If you need help, contact the club using the details below.",
        ],
        tone: "info",
      },
    ],
    primaryCta: { label: "Check membership status", url: vars.statusUrl },
    footerNote: "This is an automated account notification. No membership has been approved by this message.",
  });
}

export function membershipApprovedTemplate(vars: { recipientName: string; signInUrl: string }): RenderedEmail {
  return base({
    subject: `Your ${emailBrand.clubName} membership has been approved`,
    preheader: "Your member access is now active.",
    eyebrow: "Membership update",
    title: "Your membership has been approved",
    intro: [
      `Dear ${vars.recipientName},`,
      `We are pleased to let you know that your membership for the ${emailBrand.clubName} member area has been approved.`,
      "You can now sign in using the email address that received this message.",
    ],
    sections: [
      { title: "Next step", body: ["Sign in to access the member area and stay connected with club updates."], tone: "success" },
    ],
    primaryCta: { label: "Sign in to member area", url: vars.signInUrl },
    footerNote: "This is an automated membership notification. If you need assistance, please contact the club using the official contact details below.",
  });
}

export function membershipRejectedTemplate(vars: { recipientName: string; contactUrl: string }): RenderedEmail {
  return base({
    subject: `Update on your ${emailBrand.clubName} membership request`,
    preheader: "There is an update regarding your membership request.",
    eyebrow: "Membership update",
    title: "An update on your membership request",
    intro: [
      `Dear ${vars.recipientName},`,
      `Thank you for your interest in ${emailBrand.clubName}. After review, your membership request could not be approved at this time.`,
      "If you believe this decision was made in error or would like guidance on next steps, please contact the club directly.",
    ],
    primaryCta: { label: "Contact the club", url: vars.contactUrl },
    note: ["Please do not share sensitive personal information by email unless requested through an official club process."],
  });
}

export function membershipStatusChangedTemplate(vars: {
  recipientName: string;
  status: string;
  message: string;
  contactUrl: string;
}): RenderedEmail {
  return base({
    subject: `Your ${emailBrand.clubName} membership status has changed`,
    preheader: `Your membership status is now: ${vars.status}.`,
    eyebrow: "Membership update",
    title: "Your membership status has changed",
    intro: [`Dear ${vars.recipientName},`, vars.message],
    sections: [{ title: "Current status", details: [{ label: "Status", value: vars.status }], tone: "info" }],
    primaryCta: { label: "Contact the club", url: vars.contactUrl },
  });
}

export function membershipApplicationReceivedTemplate(vars: { recipientName: string; contactUrl: string }): RenderedEmail {
  return base({
    subject: `We received your ${emailBrand.clubName} membership enquiry`,
    preheader: "Thank you for reaching out to the club.",
    eyebrow: "Membership enquiry",
    title: "We have received your enquiry",
    intro: [
      `Dear ${vars.recipientName},`,
      `Thank you for contacting ${emailBrand.clubName}. We have received your membership enquiry.`,
      "A club representative will review your message and follow up using the appropriate official channel.",
    ],
    primaryCta: { label: "Visit club website", url: vars.contactUrl },
    note: ["This acknowledgement confirms receipt only. It does not confirm membership approval."],
  });
}

export function membershipApplicationUnderReviewTemplate(vars: { recipientName: string }): RenderedEmail {
  return base({
    subject: `Your ${emailBrand.clubName} membership is under review`,
    preheader: "Your membership details are currently being reviewed.",
    eyebrow: "Membership review",
    title: "Your membership is under review",
    intro: [
      `Dear ${vars.recipientName},`,
      `Your ${emailBrand.clubName} membership account has been created and is currently under review by a club administrator.`,
      "You will receive another message when a decision has been made.",
    ],
    sections: [{ title: "What this means", body: ["No member-only access is granted until an administrator approves the account."], tone: "info" }],
  });
}

export function membershipActivatedTemplate(vars: { recipientName: string; signInUrl: string }): RenderedEmail {
  return base({
    subject: `Your ${emailBrand.clubName} member account is active`,
    preheader: "Your member account is ready to use.",
    eyebrow: "Account activated",
    title: "Your member account is active",
    intro: [`Dear ${vars.recipientName},`, `Your ${emailBrand.clubName} member account is now active.`],
    primaryCta: { label: "Sign in", url: vars.signInUrl },
  });
}

export function passwordRecoveryTemplate(vars: { resetUrl: string; recipientEmail?: string }): RenderedEmail {
  return base({
    subject: `Reset your ${emailBrand.clubName} password`,
    preheader: "Use this secure link to reset your password.",
    eyebrow: "Account security",
    title: "Reset your password",
    intro: [
      "We received a request to reset the password for your Rotary Club of Rudramati Kathmandu member account.",
      "If you made this request, use the secure button below to choose a new password.",
    ],
    sections: [
      {
        title: "Security information",
        bullets: [
          "This link is time-limited and can be used only as intended.",
          "If you did not request a password reset, you can ignore this email.",
          "Your password will not change unless you complete the reset process.",
        ],
        ...(vars.recipientEmail ? { details: [{ label: "Account email", value: vars.recipientEmail }] } : {}),
        tone: "warning",
      },
    ],
    primaryCta: { label: "Reset password", url: vars.resetUrl },
    note: ["If the button does not work, copy and paste this link into your browser:", vars.resetUrl],
    footerNote: "This is an automated security message. Club administrators will never ask you to share your password by email.",
  });
}

export function passwordChangedTemplate(vars: { recipientName?: string; signInUrl: string; changedAt?: string }): RenderedEmail {
  return base({
    subject: `Your ${emailBrand.clubName} password was changed`,
    preheader: "Your account password was updated.",
    eyebrow: "Account security",
    title: "Your password was changed",
    intro: [
      vars.recipientName ? `Dear ${vars.recipientName},` : "Hello,",
      "This message confirms that the password for your Rotary Club of Rudramati Kathmandu member account was changed.",
      "If you made this change, no further action is needed.",
    ],
    sections: [
      {
        title: "Did not make this change?",
        body: ["If you did not change your password, contact the club administrator immediately and reset your password from the sign-in page."],
        details: vars.changedAt ? [{ label: "Changed at", value: vars.changedAt }] : undefined,
        tone: "warning",
      },
    ],
    primaryCta: { label: "Go to sign in", url: vars.signInUrl },
  });
}

export function loginSecurityNotificationTemplate(vars: { recipientName?: string; time: string; signInUrl: string }): RenderedEmail {
  return base({
    subject: `New sign-in to your ${emailBrand.clubName} account`,
    preheader: "A new sign-in to your account was detected.",
    eyebrow: "Account security",
    title: "New sign-in detected",
    intro: [
      vars.recipientName ? `Dear ${vars.recipientName},` : "Hello,",
      "A new sign-in to your Rotary Club of Rudramati Kathmandu member account was detected.",
    ],
    sections: [
      { title: "Sign-in details", details: [{ label: "Time", value: vars.time }], tone: "info" },
      { title: "Was this you?", body: ["If this was you, no action is needed. If not, reset your password and contact the club administrator."], tone: "warning" },
    ],
    primaryCta: { label: "Review account access", url: vars.signInUrl },
  });
}

export function contactEnquiryAcknowledgementTemplate(vars: { recipientName: string; messageSummary?: string }): RenderedEmail {
  return base({
    subject: `We received your message to ${emailBrand.clubName}`,
    preheader: "Thank you for contacting Rotary Club of Rudramati Kathmandu.",
    eyebrow: "Contact enquiry",
    title: "Thank you for getting in touch",
    intro: [
      `Dear ${vars.recipientName},`,
      `Thank you for contacting ${emailBrand.clubName}. We have received your message and appreciate your interest.`,
      "A club representative will respond through an appropriate official channel when available.",
    ],
    sections: vars.messageSummary ? [{ title: "Your message", body: [vars.messageSummary], tone: "default" }] : undefined,
    note: ["This is an automated acknowledgement. Please do not include passwords or sensitive personal information in email replies."],
  });
}

export function adminNewMembershipApplicationTemplate(vars: { applicantName: string; applicantEmail: string; adminUrl: string; submittedAt: string }): RenderedEmail {
  return base({
    subject: `New membership request: ${vars.applicantName}`,
    preheader: "A new membership request requires administrator review.",
    eyebrow: "Administrative notification",
    title: "New membership request received",
    intro: ["A new membership-related request has been submitted and may require review."],
    sections: [
      {
        title: "Request details",
        details: [
          { label: "Name", value: vars.applicantName },
          { label: "Email", value: vars.applicantEmail },
          { label: "Submitted", value: vars.submittedAt },
        ],
        tone: "info",
      },
    ],
    primaryCta: { label: "Review in admin area", url: vars.adminUrl },
    footerNote: "This is an internal administrative notification. Do not forward it to unauthorized recipients.",
  });
}

export function adminNewContactEnquiryTemplate(vars: { name: string; email: string; subject: string; adminUrl: string }): RenderedEmail {
  return base({
    subject: `New contact enquiry: ${vars.subject}`,
    preheader: "A new public contact enquiry was received.",
    eyebrow: "Administrative notification",
    title: "New contact enquiry",
    intro: ["A new public enquiry was submitted through the club website."],
    sections: [{ title: "Enquiry details", details: [{ label: "Name", value: vars.name }, { label: "Email", value: vars.email }, { label: "Subject", value: vars.subject }], tone: "info" }],
    primaryCta: { label: "Open admin area", url: vars.adminUrl },
  });
}

export function adminInvitationDeliveryFailureTemplate(vars: { recipientEmail: string; invitationId: string; adminUrl: string; errorSummary: string }): RenderedEmail {
  return base({
    subject: `Invitation delivery failed for ${vars.recipientEmail}`,
    preheader: "An invitation email could not be delivered.",
    eyebrow: "Administrative alert",
    title: "Invitation delivery failed",
    intro: ["The system could not confirm delivery of a membership invitation email. Review the invitation before retrying."],
    sections: [
      { title: "Delivery details", details: [{ label: "Recipient", value: vars.recipientEmail }, { label: "Invitation ID", value: vars.invitationId }, { label: "Error", value: vars.errorSummary }], tone: "warning" },
      { title: "Recommended action", bullets: ["Confirm the recipient address is correct.", "Check SMTP/provider configuration and delivery logs.", "Reissue the invitation only after the issue is understood."], tone: "default" },
    ],
    primaryCta: { label: "Review invitations", url: vars.adminUrl },
  });
}

export function adminMembershipWorkflowTemplate(vars: { title: string; message: string; adminUrl: string; details?: { label: string; value: string }[] }): RenderedEmail {
  return base({
    subject: `Club admin: ${vars.title}`,
    preheader: vars.message,
    eyebrow: "Administrative notification",
    title: vars.title,
    intro: [vars.message],
    sections: vars.details?.length ? [{ title: "Details", details: vars.details, tone: "info" }] : undefined,
    primaryCta: { label: "Open admin area", url: vars.adminUrl },
  });
}

function contentChangeTemplate(input: {
  recipientName: string;
  title: string;
  eyebrow: string;
  heading: string;
  preheader: string;
  intro: string;
  statusLabel: string;
  details: { label: string; value: string }[];
  contentUrl: string;
  ctaLabel: string;
  tone: "info" | "warning" | "success";
  footerNote: string;
}): RenderedEmail {
  return base({
    subject: `${input.title} | ${emailBrand.shortName}`,
    preheader: input.preheader,
    eyebrow: input.eyebrow,
    title: input.heading,
    intro: [`Dear ${input.recipientName},`, input.intro],
    sections: [
      {
        title: input.statusLabel,
        details: [{ label: "Title", value: input.title }, ...input.details],
        tone: input.tone,
      },
    ],
    primaryCta: { label: input.ctaLabel, url: input.contentUrl },
    footerNote: input.footerNote,
  });
}

export function eventPublishedTemplate(vars: {
  recipientName: string;
  title: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "New club event",
    heading: "A new event has been published",
    preheader: `${vars.title} is now on the club calendar.`,
    intro: "A new Rotary Club of Rudramati Kathmandu event has been published for members.",
    statusLabel: "Event details",
    details: [
      { label: "Starts", value: vars.startsAt },
      ...(vars.endsAt ? [{ label: "Ends", value: vars.endsAt }] : []),
      ...(vars.location ? [{ label: "Location", value: vars.location }] : []),
    ],
    contentUrl: vars.contentUrl,
    ctaLabel: "View event",
    tone: "success",
    footerNote: "This is an automated club event notification.",
  });
}

export function eventUpdatedTemplate(vars: {
  recipientName: string;
  title: string;
  startsAt: string;
  endsAt?: string;
  location?: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "Event updated",
    heading: "A published event has been updated",
    preheader: `${vars.title} has new details.`,
    intro: "A published club event has been updated. Review the current details before attending.",
    statusLabel: "Updated event details",
    details: [
      { label: "Starts", value: vars.startsAt },
      ...(vars.endsAt ? [{ label: "Ends", value: vars.endsAt }] : []),
      ...(vars.location ? [{ label: "Location", value: vars.location }] : []),
    ],
    contentUrl: vars.contentUrl,
    ctaLabel: "View updated event",
    tone: "info",
    footerNote: "This is an automated club event notification.",
  });
}

export function eventCancelledTemplate(vars: {
  recipientName: string;
  title: string;
  startsAt?: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "Event cancelled",
    heading: "A club event has been cancelled",
    preheader: `${vars.title} has been cancelled.`,
    intro: "A published club event has been cancelled. Please do not attend for this event.",
    statusLabel: "Cancelled event",
    details: vars.startsAt ? [{ label: "Originally scheduled", value: vars.startsAt }] : [],
    contentUrl: vars.contentUrl,
    ctaLabel: "View club calendar",
    tone: "warning",
    footerNote: "This is an automated club event notification.",
  });
}

export function projectPublishedTemplate(vars: {
  recipientName: string;
  title: string;
  summary: string;
  location?: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "New club project",
    heading: "A new project has been published",
    preheader: `${vars.title} is now available.`,
    intro: "A new Rotary Club of Rudramati Kathmandu project has been published.",
    statusLabel: "Project details",
    details: [
      { label: "Summary", value: vars.summary },
      ...(vars.location ? [{ label: "Location", value: vars.location }] : []),
    ],
    contentUrl: vars.contentUrl,
    ctaLabel: "View project",
    tone: "success",
    footerNote: "This is an automated club project notification.",
  });
}

export function projectUpdatedTemplate(vars: {
  recipientName: string;
  title: string;
  summary: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "Project updated",
    heading: "A published project has been updated",
    preheader: `${vars.title} has updated information.`,
    intro: "A published club project has been updated.",
    statusLabel: "Updated project",
    details: [{ label: "Summary", value: vars.summary }],
    contentUrl: vars.contentUrl,
    ctaLabel: "View updated project",
    tone: "info",
    footerNote: "This is an automated club project notification.",
  });
}

export function newsPublishedTemplate(vars: {
  recipientName: string;
  title: string;
  summary: string;
  category?: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "New club news",
    heading: "A new article has been published",
    preheader: `${vars.title} is now available.`,
    intro: "A new Rotary Club of Rudramati Kathmandu news article has been published.",
    statusLabel: "Article details",
    details: [
      { label: "Summary", value: vars.summary },
      ...(vars.category ? [{ label: "Category", value: vars.category }] : []),
    ],
    contentUrl: vars.contentUrl,
    ctaLabel: "Read article",
    tone: "success",
    footerNote: "This is an automated club news notification.",
  });
}

export function newsUpdatedTemplate(vars: {
  recipientName: string;
  title: string;
  summary: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "News updated",
    heading: "A published article has been updated",
    preheader: `${vars.title} has updated information.`,
    intro: "A published club news article has been updated.",
    statusLabel: "Updated article",
    details: [{ label: "Summary", value: vars.summary }],
    contentUrl: vars.contentUrl,
    ctaLabel: "Read updated article",
    tone: "info",
    footerNote: "This is an automated club news notification.",
  });
}

export function announcementPublishedTemplate(vars: {
  recipientName: string;
  title: string;
  body: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "New announcement",
    heading: "A new club announcement has been published",
    preheader: `${vars.title} is now available.`,
    intro: "A new Rotary Club of Rudramati Kathmandu announcement has been published.",
    statusLabel: "Announcement",
    details: [{ label: "Message", value: vars.body }],
    contentUrl: vars.contentUrl,
    ctaLabel: "View announcements",
    tone: "success",
    footerNote: "This is an automated club announcement notification.",
  });
}

export function announcementUpdatedTemplate(vars: {
  recipientName: string;
  title: string;
  body: string;
  contentUrl: string;
}): RenderedEmail {
  return contentChangeTemplate({
    recipientName: vars.recipientName,
    title: vars.title,
    eyebrow: "Announcement updated",
    heading: "A published announcement has been updated",
    preheader: `${vars.title} has updated information.`,
    intro: "A published club announcement has been updated.",
    statusLabel: "Updated announcement",
    details: [{ label: "Message", value: vars.body }],
    contentUrl: vars.contentUrl,
    ctaLabel: "View updated announcement",
    tone: "info",
    footerNote: "This is an automated club announcement notification.",
  });
}

export const templateCatalog: TemplateMeta[] = [
  { id: "membership-invitation", name: "Membership invitation", category: "Membership", recipient: "Invited prospective member", trigger: "Admin creates or reissues invitation (Supabase invite/magic-link email)", subject: `Invitation to the ${emailBrand.clubName} member area`, preheader: "A club administrator has invited you to set up your member account.", variables: ["recipientEmail", "acceptUrl", "expiresInDays", "invitedBy"], workflowStatus: "implemented" },
  { id: "invitation-reminder", name: "Invitation reminder", category: "Membership", recipient: "Invited prospective member", trigger: "Admin manually sends reminder (future workflow)", subject: `Reminder: your ${emailBrand.clubName} member invitation`, preheader: "Your member invitation is still waiting for you.", variables: ["recipientEmail", "acceptUrl", "expiresAt"], workflowStatus: "template-ready" },
  { id: "invitation-accepted", name: "Invitation accepted", category: "Membership", recipient: "Invited member", trigger: "Invitation successfully accepted (auth action)", subject: `Your ${emailBrand.clubName} invitation has been accepted`, preheader: "Your account is set up and your membership is awaiting review.", variables: ["recipientName", "statusUrl"], workflowStatus: "implemented" },
  { id: "membership-approved", name: "Membership approved", category: "Membership", recipient: "Approved member", trigger: "Admin approves membership (persisted decision)", subject: `Your ${emailBrand.clubName} membership has been approved`, preheader: "Your member access is now active.", variables: ["recipientName", "signInUrl"], workflowStatus: "implemented" },
  { id: "membership-rejected", name: "Membership rejected/declined", category: "Membership", recipient: "Applicant/member", trigger: "Admin declines membership (persisted decision)", subject: `Update on your ${emailBrand.clubName} membership request`, preheader: "There is an update regarding your membership request.", variables: ["recipientName", "contactUrl"], workflowStatus: "implemented" },
  { id: "membership-status-changed", name: "Membership status changed", category: "Membership", recipient: "Member", trigger: "Admin revokes membership (persisted decision)", subject: `Your ${emailBrand.clubName} membership status has changed`, preheader: "Your membership status has changed.", variables: ["recipientName", "status", "message", "contactUrl"], workflowStatus: "implemented" },
  { id: "membership-application-received", name: "Membership application received", category: "Membership", recipient: "Applicant", trigger: "Public application submission (not implemented)", subject: `We received your ${emailBrand.clubName} membership enquiry`, preheader: "Thank you for reaching out to the club.", variables: ["recipientName", "contactUrl"], workflowStatus: "template-ready" },
  { id: "membership-application-under-review", name: "Membership under review", category: "Membership", recipient: "Pending member", trigger: "Invitation accepted / pending state", subject: `Your ${emailBrand.clubName} membership is under review`, preheader: "Your membership details are currently being reviewed.", variables: ["recipientName"], workflowStatus: "template-ready" },
  { id: "membership-activated", name: "Membership activated", category: "Membership", recipient: "Member", trigger: "Account becomes active", subject: `Your ${emailBrand.clubName} member account is active`, preheader: "Your member account is ready to use.", variables: ["recipientName", "signInUrl"], workflowStatus: "template-ready" },
  { id: "password-recovery", name: "Password reset", category: "Authentication", recipient: "Account owner", trigger: "User requests password reset (Supabase recovery email)", subject: `Reset your ${emailBrand.clubName} password`, preheader: "Use this secure link to reset your password.", variables: ["resetUrl", "recipientEmail"], workflowStatus: "implemented" },
  { id: "password-changed", name: "Password changed confirmation", category: "Authentication", recipient: "Account owner", trigger: "Password updated (Supabase/Auth hook needed)", subject: `Your ${emailBrand.clubName} password was changed`, preheader: "Your account password was updated.", variables: ["recipientName", "signInUrl", "changedAt"], workflowStatus: "template-ready" },
  { id: "login-security-notification", name: "Login/security notification", category: "Authentication", recipient: "Account owner", trigger: "New sign-in detected (needs auth hook)", subject: `New sign-in to your ${emailBrand.clubName} account`, preheader: "A new sign-in to your account was detected.", variables: ["recipientName", "time", "signInUrl"], workflowStatus: "template-ready" },
  { id: "contact-enquiry-acknowledgement", name: "Contact enquiry acknowledgement", category: "Public communication", recipient: "Public contact", trigger: "Contact form submission (no backend form currently)", subject: `We received your message to ${emailBrand.clubName}`, preheader: "Thank you for contacting Rotary Club of Rudramati Kathmandu.", variables: ["recipientName", "messageSummary"], workflowStatus: "template-ready" },
  { id: "admin-new-membership-application", name: "Admin: new membership application", category: "Administration", recipient: "Club administrators", trigger: "New membership application/request", subject: "New membership request", preheader: "A new membership request requires administrator review.", variables: ["applicantName", "applicantEmail", "adminUrl", "submittedAt"], workflowStatus: "template-ready" },
  { id: "admin-new-contact-enquiry", name: "Admin: new contact enquiry", category: "Administration", recipient: "Club administrators", trigger: "New contact enquiry submitted", subject: "New contact enquiry", preheader: "A new public contact enquiry was received.", variables: ["name", "email", "subject", "adminUrl"], workflowStatus: "template-ready" },
  { id: "admin-invitation-delivery-failure", name: "Admin: invitation delivery failure", category: "Administration", recipient: "Club administrators", trigger: "Invitation creation or reissue delivery fails", subject: "Invitation delivery failed", preheader: "An invitation email could not be delivered.", variables: ["recipientEmail", "invitationId", "adminUrl", "errorSummary"], workflowStatus: "implemented" },
  { id: "admin-membership-workflow", name: "Admin: membership workflow notification", category: "Administration", recipient: "Club administrators", trigger: "Important membership workflow event", subject: "Club admin notification", preheader: "Administrative notification.", variables: ["title", "message", "adminUrl", "details"], workflowStatus: "template-ready" },
  { id: "event-published", name: "Event published", category: "Public communication", recipient: "Active approved members", trigger: "Published event created or published from draft", subject: "Event published", preheader: "A new event is on the club calendar.", variables: ["title", "startsAt", "endsAt", "location", "contentUrl"], workflowStatus: "implemented" },
  { id: "event-updated", name: "Event updated", category: "Public communication", recipient: "Active approved members", trigger: "Published event materially changed", subject: "Event updated", preheader: "A published event changed.", variables: ["title", "startsAt", "endsAt", "location", "contentUrl"], workflowStatus: "implemented" },
  { id: "event-cancelled", name: "Event cancelled", category: "Public communication", recipient: "Active approved members", trigger: "Published event archived or deleted", subject: "Event cancelled", preheader: "A published event was cancelled.", variables: ["title", "startsAt", "contentUrl"], workflowStatus: "implemented" },
  { id: "project-published", name: "Project published", category: "Public communication", recipient: "Active approved members", trigger: "Published project created or published from draft", subject: "Project published", preheader: "A new club project is available.", variables: ["title", "summary", "location", "contentUrl"], workflowStatus: "implemented" },
  { id: "project-updated", name: "Project updated", category: "Public communication", recipient: "Active approved members", trigger: "Published project materially changed", subject: "Project updated", preheader: "A published project changed.", variables: ["title", "summary", "contentUrl"], workflowStatus: "implemented" },
  { id: "news-published", name: "News published", category: "Public communication", recipient: "Active approved members", trigger: "Published news article created or published from draft", subject: "News published", preheader: "A new club article is available.", variables: ["title", "summary", "category", "contentUrl"], workflowStatus: "implemented" },
  { id: "news-updated", name: "News updated", category: "Public communication", recipient: "Active approved members", trigger: "Published news article materially changed", subject: "News updated", preheader: "A published article changed.", variables: ["title", "summary", "contentUrl"], workflowStatus: "implemented" },
  { id: "announcement-published", name: "Announcement published", category: "Public communication", recipient: "Active approved members", trigger: "Published announcement created or published from draft", subject: "Announcement published", preheader: "A new club announcement is available.", variables: ["title", "body", "contentUrl"], workflowStatus: "implemented" },
  { id: "announcement-updated", name: "Announcement updated", category: "Public communication", recipient: "Active approved members", trigger: "Published announcement materially changed", subject: "Announcement updated", preheader: "A published announcement changed.", variables: ["title", "body", "contentUrl"], workflowStatus: "implemented" },
];

export function getTemplatePreview(id: EmailTemplateId): RenderedEmail {
  // Reserved example domain: preview-only test data, never a configured club domain.
  const site = "https://example.org";
  switch (id) {
    case "membership-invitation":
      return membershipInvitationTemplate({ recipientEmail: "member@example.org", acceptUrl: `${site}/auth/callback?invitation=example-token`, expiresInDays: 7 });
    case "invitation-reminder":
      return invitationReminderTemplate({ recipientEmail: "member@example.org", acceptUrl: `${site}/auth/callback?invitation=example-token`, expiresAt: "20 December 2026" });
    case "invitation-accepted":
      return invitationAcceptedTemplate({ recipientName: "Asha Shrestha", statusUrl: `${site}/pending-approval` });
    case "membership-approved":
      return membershipApprovedTemplate({ recipientName: "Asha Shrestha", signInUrl: `${site}/login` });
    case "membership-rejected":
      return membershipRejectedTemplate({ recipientName: "Asha Shrestha", contactUrl: `${site}/contact` });
    case "membership-status-changed":
      return membershipStatusChangedTemplate({ recipientName: "Asha Shrestha", status: "Revoked", message: "Your member access has been changed by a club administrator. If you need clarification, please contact the club.", contactUrl: `${site}/contact` });
    case "membership-application-received":
      return membershipApplicationReceivedTemplate({ recipientName: "Asha Shrestha", contactUrl: `${site}/membership` });
    case "membership-application-under-review":
      return membershipApplicationUnderReviewTemplate({ recipientName: "Asha Shrestha" });
    case "membership-activated":
      return membershipActivatedTemplate({ recipientName: "Asha Shrestha", signInUrl: `${site}/login` });
    case "password-recovery":
      return passwordRecoveryTemplate({ resetUrl: `${site}/auth/callback?flow=recovery&type=recovery`, recipientEmail: "member@example.org" });
    case "password-changed":
      return passwordChangedTemplate({ recipientName: "Asha Shrestha", signInUrl: `${site}/login`, changedAt: "18 December 2026, 10:00 AM NPT" });
    case "login-security-notification":
      return loginSecurityNotificationTemplate({ recipientName: "Asha Shrestha", time: "18 December 2026, 10:00 AM NPT", signInUrl: `${site}/login` });
    case "contact-enquiry-acknowledgement":
      return contactEnquiryAcknowledgementTemplate({ recipientName: "Asha Shrestha", messageSummary: "I would like to learn more about visiting an upcoming club meeting." });
    case "admin-new-membership-application":
      return adminNewMembershipApplicationTemplate({ applicantName: "Asha Shrestha", applicantEmail: "asha@example.org", adminUrl: `${site}/admin/members`, submittedAt: "18 December 2026, 10:00 AM NPT" });
    case "admin-new-contact-enquiry":
      return adminNewContactEnquiryTemplate({ name: "Asha Shrestha", email: "asha@example.org", subject: "Membership enquiry", adminUrl: `${site}/admin/members` });
    case "admin-invitation-delivery-failure":
      return adminInvitationDeliveryFailureTemplate({ recipientEmail: "member@example.org", invitationId: "invitation-id-placeholder", adminUrl: `${site}/admin/members`, errorSummary: "SMTP/provider returned a temporary delivery error." });
    case "admin-membership-workflow":
      return adminMembershipWorkflowTemplate({ title: "Membership approved", message: "A member account was approved by an administrator.", adminUrl: `${site}/admin/members`, details: [{ label: "Member", value: "Asha Shrestha" }, { label: "Status", value: "Active" }] });
    case "event-published":
      return eventPublishedTemplate({ recipientName: "Asha Shrestha", title: "Community health camp", startsAt: "Saturday, 10 January 2027, 9:00 AM NPT", location: "Kathmandu", contentUrl: `${site}/events/community-health-camp` });
    case "event-updated":
      return eventUpdatedTemplate({ recipientName: "Asha Shrestha", title: "Community health camp", startsAt: "Saturday, 10 January 2027, 10:00 AM NPT", location: "Kathmandu", contentUrl: `${site}/events/community-health-camp` });
    case "event-cancelled":
      return eventCancelledTemplate({ recipientName: "Asha Shrestha", title: "Community health camp", startsAt: "Saturday, 10 January 2027, 10:00 AM NPT", contentUrl: `${site}/events` });
    case "project-published":
      return projectPublishedTemplate({ recipientName: "Asha Shrestha", title: "Clean water initiative", summary: "A community water access project in Kathmandu.", location: "Kathmandu", contentUrl: `${site}/projects/clean-water-initiative` });
    case "project-updated":
      return projectUpdatedTemplate({ recipientName: "Asha Shrestha", title: "Clean water initiative", summary: "Updated project milestones and location details.", contentUrl: `${site}/projects/clean-water-initiative` });
    case "news-published":
      return newsPublishedTemplate({ recipientName: "Asha Shrestha", title: "Club service update", summary: "A summary of recent club service activity.", category: "Club News", contentUrl: `${site}/news/club-service-update` });
    case "news-updated":
      return newsUpdatedTemplate({ recipientName: "Asha Shrestha", title: "Club service update", summary: "Updated details about recent club activity.", contentUrl: `${site}/news/club-service-update` });
    case "announcement-published":
      return announcementPublishedTemplate({ recipientName: "Asha Shrestha", title: "Weekly meeting reminder", body: "The weekly club meeting starts at 6:30 PM.", contentUrl: `${site}/announcements` });
    case "announcement-updated":
      return announcementUpdatedTemplate({ recipientName: "Asha Shrestha", title: "Weekly meeting reminder", body: "The updated meeting time is 7:00 PM.", contentUrl: `${site}/announcements` });
  }
}
