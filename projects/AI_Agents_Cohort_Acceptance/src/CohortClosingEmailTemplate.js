const COHORT_CLOSING_EMAIL_PARAGRAPHS = [
  "We are writing to let you know that the AI Agents Fellowship cohort has officially come to an end.",
  "Thank you for being a part of this cohort and for the time, effort and commitment you have invested throughout the programme. We are grateful that you chose to learn and grow with Behind the Data Academy.",
  "We hope the knowledge and experience you have gained will support you as you continue building and exploring the world of AI agents. We wish you every success in your next steps.",
  "Further information about the commitment-fee refund process will be shared separately.",
  "Thank you once again for being part of our community."
];

function getCohortClosingEmailPlainText(fullName) {
  return "Hello " + getPaymentConfirmationFirstName_(fullName) + ",\n\n" +
    COHORT_CLOSING_EMAIL_PARAGRAPHS.join("\n\n") +
    "\n\nWarm regards,\nAyoade Adegbite\nBehind the Data Academy";
}

function getCohortClosingEmailHtml(fullName) {
  const firstName = escapePaymentConfirmationHtml_(getPaymentConfirmationFirstName_(fullName));
  const paragraphs = COHORT_CLOSING_EMAIL_PARAGRAPHS.map(function (paragraph) {
    return '<p style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#374151;">' +
      escapePaymentConfirmationHtml_(paragraph) + '</p>';
  }).join("\n");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Thank you for being part of the AI Agents Fellowship</title>
</head>
<body style="margin:0;padding:0;background:#f3f5f9;font-family:Segoe UI,Arial,sans-serif;color:#1f2937;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border:1px solid #e5e7eb;border-radius:10px;overflow:hidden;">
          <tr>
            <td style="background:#111827;padding:24px 20px;text-align:center;">
              <img src="${PAYMENT_CONFIRMATION_LOGO_URL}" alt="Behind the Data Academy" width="200" style="display:block;margin:0 auto;max-width:200px;height:auto;" />
            </td>
          </tr>
          <tr>
            <td style="padding:30px 28px 16px;">
              <p style="margin:0 0 14px;font-size:18px;line-height:1.6;color:#111827;">Hello ${firstName},</p>
              ${paragraphs}
            </td>
          </tr>
          <tr>
            <td style="background:#111827;padding:22px 28px;color:#d1d5db;">
              <p style="margin:0 0 4px;font-size:13px;">Warm regards,</p>
              <p style="margin:0 0 2px;font-size:14px;color:#ffffff;font-weight:600;">Ayoade Adegbite</p>
              <p style="margin:0;font-size:13px;">Behind the Data Academy</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
