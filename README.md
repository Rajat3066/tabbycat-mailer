# Tabbycat Mailer 🐱📧

A Chrome Extension that sends private URLs to participants in a [Tabbycat](https://tabbycat.readthedocs.io/) tournament via Gmail — for free, without Calico.

---

## What it does

Tabbycat generates unique private URLs for each speaker and adjudicator for ballot and feedback submission. Normally, sending these URLs requires Calico (a paid feature). This extension replaces Calico by:

- Fetching all speakers and adjudicators from your Tabbycat instance via the API
- Letting you write a custom email template with links (WhatsApp, Discord, clash forms, etc.)
- Sending personalized emails to each participant via your Gmail account

---

## Prerequisites

- Google Chrome browser
- Tabbycat running locally (via Docker) and exposed via a Cloudflare tunnel or similar
- A Gmail account to send emails from
- A Google Cloud account (free) to set up OAuth

---

## Step 1 — Google Cloud Setup (One Time Only)

### 1.1 Create a Google Cloud Project

1. Go to [https://console.cloud.google.com](https://console.cloud.google.com)
2. Click the project dropdown at the top left → **New Project**
3. Name it `Tabbycat Mailer` → Click **Create**

### 1.2 Enable Gmail API

1. In the search bar, search for **Gmail API**
2. Click on it → Click **Enable**

### 1.3 Set up OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Select **External** → Click **Create**
3. Fill in:
   - **App name:** `Tabbycat Mailer`
   - **User support email:** your email
   - **Developer contact email:** your email
4. Click **Save and Continue** through all steps
5. Click **Back to Dashboard**

### 1.4 Add Yourself as a Test User

1. Go to **OAuth consent screen** → **Audience**
2. Scroll to **Test users** → Click **Add Users**
3. Add your Gmail address
4. Click **Save**

> ⚠️ Anyone who wants to use this extension needs to be added as a test user by you. Just ask them for their Gmail and add it here.

### 1.5 Create OAuth Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **Create Credentials** → **OAuth Client ID**
3. Select **Chrome Extension** as the application type
4. Name it `Tabbycat Mailer`
5. For **Item ID**, paste your Chrome Extension ID (you'll get this in Step 2)
6. Click **Create**
7. Copy the **Client ID** (looks like `XXXXXXXXXX.apps.googleusercontent.com`)

---

## Step 2 — Install the Extension

### 2.1 Download the code

Download or clone this repository:

```bash
git clone https://github.com/YOUR_USERNAME/tabbycat-mailer.git
```

Or download the ZIP from GitHub and extract it.

### 2.2 Add your Client ID

Open `manifest.json` and replace the `client_id` value with your own:

```json
"oauth2": {
  "client_id": "YOUR_CLIENT_ID_HERE.apps.googleusercontent.com",
  "scopes": [
    "https://www.googleapis.com/auth/gmail.send",
    "https://www.googleapis.com/auth/userinfo.email",
    "https://www.googleapis.com/auth/userinfo.profile"
  ]
}
```

### 2.3 Load the extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer Mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `tabbycat-mailer` folder

### 2.4 Copy your Extension ID

After loading, you'll see a long ID under the extension name (like `dnjbhcflbcciobcckbdifompiplgcbmi`). Copy it.

### 2.5 Add Extension ID to Google Cloud

1. Go back to **Google Cloud Console** → **Credentials**
2. Click on your OAuth Client ID
3. Paste your Extension ID in the **Item ID** field
4. Click **Save**

---

## Step 3 — Using the Extension

### Before you start

- Make sure Tabbycat is running and accessible in your browser
- Make sure you're logged in as admin
- Navigate to the Private URLs page: `/{tournament-slug}/admin/privateurls/`
- Make sure all participants have email addresses assigned in Tabbycat

### Account Tab

1. Enter your **Event Name** (this will show as the sender name)
2. Click **Login with Google**
3. If you see an "unverified app" warning, click **Advanced** → **Go to Tabbycat Mailer (unsafe)**
4. Authorize the app

### Compose Tab

1. Write your **Email Subject**
2. Write your **Email Body** — paste all your links directly (WhatsApp, Discord, clash forms, etc.)
3. Use `{name}` where you want the participant's name to appear
4. Use `{private_url}` where you want their unique private URL to appear
5. Click **Save Template**

Example body:
```
Hi {name},

Welcome to Viv 2025! Here are all the links you need:

🔗 Your Private URL (for ballot & feedback): {private_url}
💬 WhatsApp Group: https://chat.whatsapp.com/xxxxx
🎮 Discord Server: https://discord.gg/xxxxx
📋 Clash Form: https://forms.gle/xxxxx

Please do not share your private URL with anyone.

See you at the tournament!
Tab Team
```

### Preview Tab

1. Click **Load Participants**
2. The extension will fetch all speakers and adjudicators from Tabbycat
3. Review the list — make sure emails and names look correct

### Send Tab

1. Click **Send All Emails**
2. Watch the progress bar and log
3. Done! ✅

---

## Troubleshooting

**"Could not establish connection" error**
- Make sure you're on the Tabbycat admin page
- Refresh the Tabbycat tab and try again

**"Page not found" when loading participants**
- Check that your Tabbycat URL is correct and the tunnel is running
- Make sure you're logged in as admin in Tabbycat

**Emails going to spam**
- Ask participants to check their spam folder
- Add a note in your email body: "If you received this in spam, please mark it as Not Spam"

**"You have reached a limit for sending mail"**
- Gmail free accounts have a 500 email/day limit
- Wait 24 hours or use a different Gmail account

**Login shows "Access blocked"**
- Your Gmail hasn't been added as a test user
- Contact the extension developer to add your Gmail

---

## Notes

- This extension uses Gmail API with OAuth2 — your Gmail password is never stored or shared
- Emails are sent from your own Gmail account
- The extension only requests permission to **send emails** — it cannot read your inbox
- Gmail free accounts can send up to **500 emails per day**

---

## Contributing

Pull requests are welcome! If you find a bug or want to add a feature, open an issue or PR.

---

Made with ❤️ for the debating community
