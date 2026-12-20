var AI_AGENTS_REFUND_CONFIG = {
  senderName: "Behind the Data Academy",
  subject: "Your AI Agents Fellowship Refund Has Been Processed",
  testEmailProperty: "AI_AGENTS_REFUND_TEST_EMAIL",
  editHandler: "handleAiAgentsRefundEdit",
  requiredHeaders: [
    "Email", "Name", "Account Number", "Bank", "Account Name", "Refund"
  ],
  emailHeader: "Email",
  nameHeader: "Name",
  refundHeader: "Refund",
  emailStatusHeader: "Refund Email Status",
  emailErrorHeader: "Refund Email Error",
  emailSentAtHeader: "Refund Email Sent At"
};

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu("AI Agents Fellowship Refund")
    .addItem("Open Refund Buttons", "openAiAgentsRefundButtons")
    .addItem("Setup Refund Email Automation", "setupAiAgentsRefundEmailAutomation")
    .addSeparator()
    .addItem("Set Test Email Recipient", "setAiAgentsRefundTestEmailRecipient")
    .addItem("Preview Refund Email", "previewAiAgentsRefundEmail")
    .addItem("Send Test Refund Email", "sendAiAgentsRefundTestEmail")
    .addSeparator()
    .addItem("Count Refund Emails Waiting", "countAiAgentsRefundEmailsWaiting")
    .addItem("LIVE: Send Refund Emails Marked Yes", "sendAiAgentsRefundEmailsLive")
    .addToUi();
}

function openAiAgentsRefundButtons() {
  const html = HtmlService.createHtmlOutputFromFile("AutomationButtons")
    .setTitle("AI Agents Fellowship Refund");
  SpreadsheetApp.getUi().showSidebar(html);
}

function setupAiAgentsRefundEmailAutomation() {
  return withAiAgentsRefundLock_(function () {
    prepareAiAgentsRefundSheet_();
    installAiAgentsRefundEditTrigger_();
    return toastAiAgentsRefund_("Refund email automation is ready. No email was sent.");
  });
}

function prepareAiAgentsRefundSheet_() {
  const sheet = getAiAgentsRefundSheet_();
  const headers = getAiAgentsRefundHeaders_(sheet);
  [
    AI_AGENTS_REFUND_CONFIG.emailStatusHeader,
    AI_AGENTS_REFUND_CONFIG.emailErrorHeader,
    AI_AGENTS_REFUND_CONFIG.emailSentAtHeader
  ].forEach(function (label) {
    if (findAiAgentsRefundHeaderIndex_(headers, label) !== -1) return;
    headers.push(label);
    sheet.getRange(1, headers.length).setValue(label);
  });

  const columns = getAiAgentsRefundColumns_(getAiAgentsRefundHeaders_(sheet));
  const validation = SpreadsheetApp.newDataValidation()
    .requireValueInList(["Yes", "No"], true)
    .setAllowInvalid(false)
    .build();
  sheet.getRange(2, columns.refundIndex + 1, Math.max(sheet.getMaxRows() - 1, 1), 1)
    .setDataValidation(validation);
  sheet.getRange(1, 1, 1, sheet.getLastColumn())
    .setFontWeight("bold")
    .setBackground("#0f2747")
    .setFontColor("#ffffff")
    .setWrap(true);
  sheet.setFrozenRows(1);
  return sheet;
}

function installAiAgentsRefundEditTrigger_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  let validTrigger = null;
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    const handler = trigger.getHandlerFunction();
    if (handler !== AI_AGENTS_REFUND_CONFIG.editHandler && handler !== "handleAefRefundEdit") return;
    const isCorrectTrigger =
      handler === AI_AGENTS_REFUND_CONFIG.editHandler &&
      trigger.getEventType() === ScriptApp.EventType.ON_EDIT &&
      trigger.getTriggerSource() === ScriptApp.TriggerSource.SPREADSHEETS &&
      trigger.getTriggerSourceId() === spreadsheet.getId();
    if (isCorrectTrigger && !validTrigger) {
      validTrigger = trigger;
      return;
    }
    ScriptApp.deleteTrigger(trigger);
  });
  if (validTrigger) return false;
  ScriptApp.newTrigger(AI_AGENTS_REFUND_CONFIG.editHandler)
    .forSpreadsheet(spreadsheet)
    .onEdit()
    .create();
  return true;
}

// Keep the copied project's existing edit trigger working until setup replaces it.
function handleAefRefundEdit(e) {
  return handleAiAgentsRefundEdit(e);
}

function handleAiAgentsRefundEdit(e) {
  if (!e || !e.range) return;
  if (e.range.getRow() < 2 || e.range.getNumRows() !== 1 || e.range.getNumColumns() !== 1) return;
  const sheet = e.range.getSheet();
  const headers = getAiAgentsRefundHeaders_(sheet);
  const isRefundSheet = AI_AGENTS_REFUND_CONFIG.requiredHeaders.every(function (label) {
    return findAiAgentsRefundHeaderIndex_(headers, label) !== -1;
  });
  if (!isRefundSheet) return;

  const refundIndex = findAiAgentsRefundHeaderIndex_(headers, AI_AGENTS_REFUND_CONFIG.refundHeader);
  if (e.range.getColumn() !== refundIndex + 1) return;
  const newValue = e.value == null ? e.range.getValue() : e.value;
  if (normalizeAiAgentsRefundValue_(newValue) !== "yes") return;

  return withAiAgentsRefundLock_(function () {
    if (findAiAgentsRefundHeaderIndex_(getAiAgentsRefundHeaders_(sheet), AI_AGENTS_REFUND_CONFIG.emailStatusHeader) === -1) return;
    return processAiAgentsRefundRow_(sheet, e.range.getRow());
  });
}

function getAiAgentsRefundSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = spreadsheet.getSheets();
  for (let index = 0; index < sheets.length; index++) {
    const headers = getAiAgentsRefundHeaders_(sheets[index]);
    const containsAllRequiredHeaders = AI_AGENTS_REFUND_CONFIG.requiredHeaders.every(function (label) {
      return findAiAgentsRefundHeaderIndex_(headers, label) !== -1;
    });
    if (containsAllRequiredHeaders) return sheets[index];
  }
  throw new Error(
    "The refund sheet could not be found. It must contain these headings: " +
    AI_AGENTS_REFUND_CONFIG.requiredHeaders.join(", ") + "."
  );
}

function getAiAgentsRefundHeaders_(sheet) {
  const lastColumn = sheet.getLastColumn();
  if (!lastColumn) return [];
  return sheet.getRange(1, 1, 1, lastColumn).getValues()[0];
}

function getAiAgentsRefundColumns_(headers) {
  const columns = {
    emailIndex: findAiAgentsRefundHeaderIndex_(headers, AI_AGENTS_REFUND_CONFIG.emailHeader),
    nameIndex: findAiAgentsRefundHeaderIndex_(headers, AI_AGENTS_REFUND_CONFIG.nameHeader),
    refundIndex: findAiAgentsRefundHeaderIndex_(headers, AI_AGENTS_REFUND_CONFIG.refundHeader),
    emailStatusIndex: findAiAgentsRefundHeaderIndex_(headers, AI_AGENTS_REFUND_CONFIG.emailStatusHeader),
    emailErrorIndex: findAiAgentsRefundHeaderIndex_(headers, AI_AGENTS_REFUND_CONFIG.emailErrorHeader),
    emailSentAtIndex: findAiAgentsRefundHeaderIndex_(headers, AI_AGENTS_REFUND_CONFIG.emailSentAtHeader)
  };
  const missing = Object.keys(columns).filter(function (key) { return columns[key] === -1; });
  if (missing.length) {
    throw new Error("Refund email columns are incomplete. Run Setup Refund Email Automation.");
  }
  return columns;
}

function findAiAgentsRefundHeaderIndex_(headers, wanted) {
  const normalizedWanted = normalizeAiAgentsRefundValue_(wanted);
  const exactIndex = headers.findIndex(function (header) {
    return normalizeAiAgentsRefundValue_(header) === normalizedWanted;
  });
  if (exactIndex !== -1) return exactIndex;
  const alternatives = { email: "email address", name: "full name", bank: "bank name" };
  return headers.findIndex(function (header) {
    return normalizeAiAgentsRefundValue_(header) === alternatives[normalizedWanted];
  });
}

function getPendingAiAgentsRefundRows_(sheet) {
  const headers = getAiAgentsRefundHeaders_(sheet);
  const columns = getAiAgentsRefundColumns_(headers);
  const participantIndexes = AI_AGENTS_REFUND_CONFIG.requiredHeaders.map(function (label) {
    return findAiAgentsRefundHeaderIndex_(headers, label);
  });
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const rows = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
  const pending = [];
  rows.forEach(function (row, offset) {
    const hasParticipantData = participantIndexes.some(function (columnIndex) {
      return String(row[columnIndex] == null ? "" : row[columnIndex]).trim() !== "";
    });
    if (!hasParticipantData) return;
    if (normalizeAiAgentsRefundValue_(row[columns.refundIndex]) !== "yes") return;
    const status = normalizeAiAgentsRefundValue_(row[columns.emailStatusIndex]);
    if (status === "sent" || status === "sending") return;
    pending.push(offset + 2);
  });
  return pending;
}

function setAiAgentsRefundTestEmailRecipient() {
  const ui = SpreadsheetApp.getUi();
  const response = ui.prompt(
    "Set test email recipient",
    "Enter the email address that should receive refund test emails.",
    ui.ButtonSet.OK_CANCEL
  );
  if (response.getSelectedButton() !== ui.Button.OK) {
    return toastAiAgentsRefund_("The test email address was not changed.");
  }
  const email = String(response.getResponseText() || "").trim();
  return saveAiAgentsRefundTestEmailRecipient(email);
}

function saveAiAgentsRefundTestEmailRecipient(value) {
  const email = String(value || "").trim();
  if (!isValidAiAgentsRefundEmail_(email)) throw new Error("Enter a valid test email address.");
  PropertiesService.getScriptProperties().setProperty(AI_AGENTS_REFUND_CONFIG.testEmailProperty, email);
  return toastAiAgentsRefund_("Test email recipient saved: " + email);
}

function previewAiAgentsRefundEmail() {
  const html = HtmlService.createHtmlOutput(
    getAiAgentsRefundEmailHtml("Fellow")
  ).setWidth(720).setHeight(700);
  SpreadsheetApp.getUi().showModalDialog(html, "AI Agents Fellowship Refund Email Preview");
}

function sendAiAgentsRefundTestEmail() {
  const recipient = getAiAgentsRefundTestEmailRecipient_();
  GmailApp.sendEmail(
    recipient,
    "[TEST] " + AI_AGENTS_REFUND_CONFIG.subject,
    getAiAgentsRefundEmailPlainText("Fellow"),
    {
      htmlBody: getAiAgentsRefundEmailHtml("Fellow"),
      name: AI_AGENTS_REFUND_CONFIG.senderName
    }
  );
  return toastAiAgentsRefund_("Test refund email sent to: " + recipient);
}

function getAiAgentsRefundTestEmailRecipient_() {
  const email = String(
    PropertiesService.getScriptProperties().getProperty(AI_AGENTS_REFUND_CONFIG.testEmailProperty) || ""
  ).trim();
  if (!isValidAiAgentsRefundEmail_(email)) {
    throw new Error("Set a test email recipient before sending a test.");
  }
  return email;
}

function countAiAgentsRefundEmailsWaiting() {
  return withAiAgentsRefundLock_(function () {
    const sheet = prepareAiAgentsRefundSheet_();
    const count = getPendingAiAgentsRefundRows_(sheet).length;
    toastAiAgentsRefund_("Refund emails waiting to be sent: " + count + ".");
    return count;
  });
}

function sendAiAgentsRefundEmailsLive() {
  const sheet = withAiAgentsRefundLock_(prepareAiAgentsRefundSheet_);
  const pendingRows = getPendingAiAgentsRefundRows_(sheet);
  if (!pendingRows.length) {
    return toastAiAgentsRefund_("No refund emails are waiting to be sent.");
  }

  const ui = SpreadsheetApp.getUi();
  const answer = ui.alert(
    "Send refund emails?",
    "This will send refund emails to " + pendingRows.length +
      " participant(s) currently marked Yes. Continue?",
    ui.ButtonSet.YES_NO
  );
  if (answer !== ui.Button.YES) return toastAiAgentsRefund_("Live sending was cancelled.");

  return withAiAgentsRefundLock_(function () {
    const currentRows = getPendingAiAgentsRefundRows_(sheet);
    const summary = { sent: 0, invalid: 0, errors: 0, trackingErrors: 0, skipped: 0 };
    currentRows.forEach(function (rowNumber) {
      const result = processAiAgentsRefundRow_(sheet, rowNumber);
      if (result === "sent") summary.sent++;
      else if (result === "invalid") summary.invalid++;
      else if (result === "error") summary.errors++;
      else if (result === "tracking-error") summary.trackingErrors++;
      else summary.skipped++;
    });
    toastAiAgentsRefund_(
      "Refund email run complete. Sent: " + summary.sent +
      ". Invalid email: " + summary.invalid +
      ". Other errors: " + summary.errors +
      ". Sent but needs tracking review: " + summary.trackingErrors +
      ". Skipped: " + summary.skipped + "."
    );
    return summary;
  });
}

function processAiAgentsRefundRow_(sheet, rowNumber) {
  const columns = getAiAgentsRefundColumns_(getAiAgentsRefundHeaders_(sheet));
  const row = sheet.getRange(rowNumber, 1, 1, sheet.getLastColumn()).getValues()[0];
  if (normalizeAiAgentsRefundValue_(row[columns.refundIndex]) !== "yes") return "skipped";
  const currentStatus = normalizeAiAgentsRefundValue_(row[columns.emailStatusIndex]);
  if (currentStatus === "sent" || currentStatus === "sending") return "skipped";

  const email = String(row[columns.emailIndex] || "").trim();
  const fullName = String(row[columns.nameIndex] || "").trim();
  const statusCell = sheet.getRange(rowNumber, columns.emailStatusIndex + 1);
  const errorCell = sheet.getRange(rowNumber, columns.emailErrorIndex + 1);
  const sentAtCell = sheet.getRange(rowNumber, columns.emailSentAtIndex + 1);

  statusCell.setValue("Sending");
  errorCell.setValue("");
  sentAtCell.setValue("");
  if (SpreadsheetApp.flush) SpreadsheetApp.flush();

  if (!isValidAiAgentsRefundEmail_(email)) {
    statusCell.setValue("Error");
    errorCell.setValue("A valid email address is required.");
    return "invalid";
  }

  try {
    GmailApp.sendEmail(
      email,
      AI_AGENTS_REFUND_CONFIG.subject,
      getAiAgentsRefundEmailPlainText(fullName),
      {
        htmlBody: getAiAgentsRefundEmailHtml(fullName),
        name: AI_AGENTS_REFUND_CONFIG.senderName
      }
    );
  } catch (error) {
    statusCell.setValue("Error");
    errorCell.setValue(getAiAgentsRefundErrorMessage_(error));
    return "error";
  }

  try {
    errorCell.setValue("");
    sentAtCell.setValue(new Date());
    statusCell.setValue("Sent");
    if (SpreadsheetApp.flush) SpreadsheetApp.flush();
    return "sent";
  } catch (trackingError) {
    console.error(
      "Refund email was accepted by Gmail for row " + rowNumber +
      ", but its tracking could not be completed: " + getAiAgentsRefundErrorMessage_(trackingError)
    );
    try {
      errorCell.setValue(
        "Email was sent, but tracking needs review: " + getAiAgentsRefundErrorMessage_(trackingError)
      );
    } catch (ignoredError) {
      console.error("The tracking warning could not be written for row " + rowNumber + ".");
    }
    return "tracking-error";
  }
}

function withAiAgentsRefundLock_(callback) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) {
    throw new Error("Another refund email run is already in progress. Please try again shortly.");
  }
  try {
    return callback();
  } finally {
    try {
      if (SpreadsheetApp.flush) SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
  }
}

function isValidAiAgentsRefundEmail_(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());
}

function getAiAgentsRefundErrorMessage_(error) {
  if (error && error.message) return String(error.message);
  return String(error || "Unknown email error");
}

function normalizeAiAgentsRefundValue_(value) {
  return String(value == null ? "" : value).trim().toLowerCase();
}

function toastAiAgentsRefund_(message) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (spreadsheet && spreadsheet.toast) spreadsheet.toast(message, "AI Agents Fellowship Refund", 8);
  console.log(message);
  return message;
}
