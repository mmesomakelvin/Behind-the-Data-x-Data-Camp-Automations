# AI Agents Fellowship Refund Email Automation

This project is connected to the AI Agents refund spreadsheet through Apps Script ID
`1dBUmflfwyh_vCXMHaThFvLo7tTxhuUW-efDawfA0xYk3FcjkBELJpQqY`.
It confirms the commitment deposit refund in an email to the fellow after a completed bank transfer is marked `Refund = Yes`.

The refund tab must have `Email`, `Name`, `Account Number`, `Bank`, `Account Name` and `Refund` headings.
`Email address`, `Full Name` and `Bank Name` also work for the corresponding columns. Portfolio status is optional.

## Preview and test

1. Refresh the spreadsheet and open **AI Agents Fellowship Refund** > **Open Refund Buttons**.
2. Save your own test email address.
3. Click **Preview Refund Email** or **Send Test Refund Email** to check the wording.

These actions do not send an email to a fellow or update the refund rows.

## Record and notify completed refunds

1. Click **Setup Refund Email Automation**. This adds the refund Yes/No dropdown, the tracking columns, and one automatic edit trigger.
2. After making each bank transfer, mark that fellow's `Refund` cell `Yes`. The automatic trigger sends the notification for that row.
3. For existing Yes rows, click **Count Refund Emails Waiting**, then **LIVE: Send Refund Emails Marked Yes** and confirm.

The script appends three tracking columns: `Refund Email Status`, `Refund Email Error`, and `Refund Email Sent At`.
`Sent` and `Sending` rows are skipped. `Error` rows can be retried. If a row stays on `Sending`, check the sender's Sent folder before changing its status.
The script leaves bank account details and refund decisions in the spreadsheet. Setup, preview, counting, and publishing do not send refund confirmations.

## Push

```powershell
.\scripts\clasp-project.ps1 -Project AI_Agents_Refund -Action push
```
