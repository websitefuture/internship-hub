// "Approve and send" sends from the student's own Gmail, which needs Google's approval for the
// gmail.send permission first (Google Cloud: enable the Gmail API, add the scope to the consent
// screen, submit for verification). Until then Google shows students a scary "unverified app"
// warning, so it stays off and drafts open in Gmail ready to send instead. Switch to true, or set
// NEXT_PUBLIC_GMAIL_SEND=1, once Google has approved it.
export const GMAIL_SEND = process.env.NEXT_PUBLIC_GMAIL_SEND === "1";
export const GMAIL_SCOPE = "https://www.googleapis.com/auth/gmail.send";
export const SENDS_PER_DAY = 15;
