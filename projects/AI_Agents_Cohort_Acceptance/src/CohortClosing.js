const COHORT_CLOSING_CONFIG = {
  spreadsheetId: "13BI3_O8cBedejcv1-GlCbbHVlspZcCKD7XBv8rSDB9A",
  sheetId: 1856345302,
  subject: "Thank you for being part of the AI Agents Fellowship",
  statusColumn: "Cohort Closing Email Status",
  errorColumn: "Cohort Closing Email Error",
  sentAtColumn: "Cohort Closing Email Sent At"
};

function getCohortClosingSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet || spreadsheet.getId() !== COHORT_CLOSING_CONFIG.spreadsheetId) {
    throw new Error("Open the AI Agents cohort acceptance spreadsheet first.");
  }
  const sheet = spreadsheet.getSheetById(COHORT_CLOSING_CONFIG.sheetId);
  if (!sheet) throw new Error("The cohort acceptance responses tab could not be found.");
  return sheet;
}

function getCohortClosingData_(sheet, ensureTracking) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const columns = getConfirmationSourceColumnIndexes_(headers);
  const tracking = [
    COHORT_CLOSING_CONFIG.statusColumn,
    COHORT_CLOSING_CONFIG.errorColumn,
    COHORT_CLOSING_CONFIG.sentAtColumn
  ].map(function (label) {
    const index = findExactHeaderIndex_(headers, label);
    return index === -1 && ensureTracking ? appendHeaderColumn_(sheet, headers, label) : index;
  });
  if (ensureTracking) {
    styleConfirmationHelperHeaders_(sheet, tracking.map(function (index) { return index + 1; }));
  }
  const rows = sheet.getLastRow() > 1
    ? sheet.getRange(2, 1, sheet.getLastRow() - 1, headers.length).getValues()
    : [];
  return {
    statusIndex: tracking[0],
    errorIndex: tracking[1],
    sentAtIndex: tracking[2],
    pending: getPendingCohortClosingRows_(rows, columns, tracking[0])
  };
}

// This response tab is the list of paid fellows. Send once per email address.
function getPendingCohortClosingRows_(rows, columns, statusIndex) {
  const blockedEmails = new Set();
  rows.forEach(function (row) {
    const status = normalizeTrackingStatus_(row[statusIndex]);
    if (status === "sent" || status === "sending") {
      blockedEmails.add(normalizeEmail_(row[columns.emailIndex]));
    }
  });
  const pending = [];
  rows.forEach(function (row, index) {
    const email = normalizeEmail_(row[columns.emailIndex]);
    if (!isValidEmail_(email) || blockedEmails.has(email)) return;
    blockedEmails.add(email);
    pending.push({
      rowNumber: index + 2,
      email: email,
      fullName: String(row[columns.fullNameIndex] || "").trim()
    });
  });
  return pending;
}

function previewCohortClosingEmails() {
  const pending = getCohortClosingData_(getCohortClosingSheet_(), false).pending;
  const message = pending.length + " fellow(s) waiting for the cohort closing email.";
  logAndToast_(message);
  return message;
}

function sendCohortClosingTestEmail() {
  const email = getTestEmailRecipient_();
  sendCohortClosingEmail_(email, "Fellow", true);
  const message = "Cohort closing test email sent to: " + email;
  logAndToast_(message);
  return message;
}

function sendCohortClosingEmails() {
  const pending = getCohortClosingData_(getCohortClosingSheet_(), false).pending;
  if (!pending.length) return previewCohortClosingEmails();

  const ui = SpreadsheetApp.getUi();
  const answer = ui.alert(
    "Send cohort closing emails?",
    "This will email " + pending.length + " fellow(s) that the AI Agents Fellowship cohort has officially ended. Continue?",
    ui.ButtonSet.YES_NO
  );
  if (answer !== ui.Button.YES) return "Send cancelled.";

  const lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    const sheet = getCohortClosingSheet_();
    const data = getCohortClosingData_(sheet, true);
    // Only send to the email addresses included in the confirmed preview.
    const confirmedEmails = new Set(pending.map(function (fellow) { return fellow.email; }));
    let sent = 0;
    let failed = 0;
    data.pending.forEach(function (fellow) {
      if (!confirmedEmails.has(fellow.email)) return;
      const statusCell = sheet.getRange(fellow.rowNumber, data.statusIndex + 1);
      const errorCell = sheet.getRange(fellow.rowNumber, data.errorIndex + 1);
      const sentAtCell = sheet.getRange(fellow.rowNumber, data.sentAtIndex + 1);
      statusCell.setValue("Sending");
      errorCell.clearContent();
      sentAtCell.clearContent();
      SpreadsheetApp.flush();

      try {
        sendCohortClosingEmail_(fellow.email, fellow.fullName, false);
      } catch (error) {
        errorCell.setValue(truncateTrackingError_(error));
        statusCell.setValue("Failed");
        failed++;
        return;
      }

      sentAtCell.setValue(new Date());
      statusCell.setValue("Sent");
      SpreadsheetApp.flush();
      sent++;
    });
    const message = "Cohort closing emails: " + sent + " sent, " + failed + " failed.";
    logAndToast_(message);
    return message;
  } finally {
    lock.releaseLock();
  }
}

function sendCohortClosingEmail_(email, fullName, isTest) {
  GmailApp.sendEmail(
    email,
    (isTest ? "[TEST] " : "") + COHORT_CLOSING_CONFIG.subject,
    getCohortClosingEmailPlainText(fullName),
    {
      htmlBody: getCohortClosingEmailHtml(fullName),
      name: CONFIRMATION_CONFIG.senderName
    }
  );
}
