let participants = [];
let authToken = null;

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById(tab.dataset.tab).classList.add('active');
  });
});

// On popup open, check if already logged in
chrome.storage.local.get(['eventName', 'subject', 'body'], (data) => {
  if (data.eventName) {
    document.getElementById('eventNameLoggedIn').value = data.eventName;
    document.getElementById('eventName').value = data.eventName;
  }
  if (data.subject) document.getElementById('subject').value = data.subject;
  if (data.body) document.getElementById('body').value = data.body;
});

// Check existing auth
chrome.identity.getAuthToken({ interactive: false }, (token) => {
  if (token) {
    authToken = token;
    fetchUserInfo(token);
  }
});

// Login
document.getElementById('loginBtn').addEventListener('click', () => {
  const eventName = document.getElementById('eventName').value.trim();
  if (!eventName) {
    setStatus('authStatus', 'Please enter an event name first!', 'error');
    return;
  }
  chrome.storage.local.set({ eventName });

  setStatus('authStatus', 'Logging in...', '');
  chrome.identity.getAuthToken({ interactive: true }, (token) => {
    if (chrome.runtime.lastError) {
      setStatus('authStatus', 'Login failed: ' + chrome.runtime.lastError.message, 'error');
      return;
    }
    authToken = token;
    fetchUserInfo(token);
  });
});

// Logout
document.getElementById('logoutBtn').addEventListener('click', () => {
  chrome.identity.clearAllCachedAuthTokens(() => {
    authToken = null;
    document.getElementById('loggedIn').style.display = 'none';
    document.getElementById('loggedOut').style.display = 'block';
    setStatus('authStatus', 'Logged out!', 'success');
  });
});

// Save event name
document.getElementById('saveEventName').addEventListener('click', () => {
  const eventName = document.getElementById('eventNameLoggedIn').value.trim();
  if (!eventName) {
    setStatus('eventNameStatus', 'Please enter an event name!', 'error');
    return;
  }
  chrome.storage.local.set({ eventName }, () => {
    setStatus('eventNameStatus', 'Saved!', 'success');
  });
});

// Fetch user info to show account details
function fetchUserInfo(token) {
  fetch('https://www.googleapis.com/oauth2/v1/userinfo?alt=json', {
    headers: { Authorization: `Bearer ${token}` }
  })
  .then(r => r.json())
  .then(info => {
    document.getElementById('loggedOut').style.display = 'none';
    document.getElementById('loggedIn').style.display = 'block';
    document.getElementById('accountName').textContent = info.name;
    document.getElementById('accountEmail').textContent = info.email;
  })
  .catch(() => {
    setStatus('authStatus', 'Failed to fetch account info.', 'error');
  });
}

// Save compose
document.getElementById('saveCompose').addEventListener('click', () => {
  const subject = document.getElementById('subject').value.trim();
  const body = document.getElementById('body').value.trim();
  if (!subject || !body) {
    setStatus('composeStatus', 'Please fill in subject and body!', 'error');
    return;
  }
  chrome.storage.local.set({ subject, body }, () => {
    setStatus('composeStatus', 'Template saved!', 'success');
  });
});

// Load participants
document.getElementById('loadParticipants').addEventListener('click', async () => {
  setStatus('previewStatus', 'Loading participants...', '');
  document.getElementById('participantList').innerHTML = '';

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  // Inject content script manually first
  await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['content.js']
  });

  chrome.tabs.sendMessage(tab.id, { action: 'fetchParticipants' }, (response) => {
    if (chrome.runtime.lastError) {
      setStatus('previewStatus', 'Error: ' + chrome.runtime.lastError.message, 'error');
      return;
    }
    if (response.error) {
      setStatus('previewStatus', 'Error: ' + response.error, 'error');
      return;
    }

    participants = response.participants;

    if (participants.length === 0) {
      setStatus('previewStatus', 'No participants found with email and URL key.', 'error');
      return;
    }

    setStatus('previewStatus', `Found ${participants.length} participants!`, 'success');

    const list = document.getElementById('participantList');
    participants.forEach(p => {
      const card = document.createElement('div');
      card.className = 'participant-card';
      card.innerHTML = `
        <div class="p-name">${p.name}</div>
        <div class="p-email">${p.email}</div>
        <div class="p-role">${p.role} · ${p.private_url}</div>
      `;
      list.appendChild(card);
    });
  });
});

// Send emails
document.getElementById('sendEmails').addEventListener('click', async () => {
  if (!authToken) {
    setStatus('sendStatus', 'Please login first in the Account tab!', 'error');
    return;
  }

  if (participants.length === 0) {
    setStatus('sendStatus', 'No participants loaded! Go to Preview tab first.', 'error');
    return;
  }

  const { subject, body, eventName } = await getStorage(['subject', 'body', 'eventName']);

  if (!subject || !body) {
    setStatus('sendStatus', 'Email template not set! Go to Compose tab.', 'error');
    return;
  }

  const sendBtn = document.getElementById('sendEmails');
  sendBtn.disabled = true;

  const log = document.getElementById('sendLog');
  log.innerHTML = '';

  let sent = 0;

  for (const p of participants) {
    const personalizedBody = body
      .replace(/{name}/g, p.name)
      .replace(/{private_url}/g, p.private_url);

    const personalizedSubject = subject
      .replace(/{name}/g, p.name)
      .replace(/{private_url}/g, p.private_url);

    try {
      await sendEmail(authToken, p.email, personalizedSubject, personalizedBody, eventName);
      sent++;
      addLog(log, `✓ Sent to ${p.name} (${p.email})`, 'success');
    } catch (err) {
      addLog(log, `✗ Failed for ${p.name}: ${err.message}`, 'error');
    }

    const progress = Math.round(((sent) / participants.length) * 100);
    document.getElementById('progressFill').style.width = progress + '%';

    await delay(300);
  }

  setStatus('sendStatus', `Done! Sent ${sent}/${participants.length} emails.`, 'success');
  sendBtn.disabled = false;
});

// Send a single email via Gmail API
function sendEmail(token, to, subject, body, fromName) {
  const from = fromName || 'Tabbycat Mailer';

  const emailLines = [
    `From: ${from} <me>`,
    `To: ${to}`,
    `Subject: ${subject}`,
    `Content-Type: text/plain; charset=utf-8`,
    ``,
    body
  ];

  const email = emailLines.join('\r\n');
  const encoded = btoa(unescape(encodeURIComponent(email)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  return fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: encoded })
  }).then(r => {
    if (!r.ok) return r.json().then(e => { throw new Error(e.error.message); });
    return r.json();
  });
}

// Helpers
function setStatus(id, message, type) {
  const el = document.getElementById(id);
  el.textContent = message;
  el.className = 'status ' + type;
}

function addLog(container, message, type) {
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.textContent = message;
  container.appendChild(entry);
  container.scrollTop = container.scrollHeight;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getStorage(keys) {
  return new Promise(resolve => {
    chrome.storage.local.get(keys, resolve);
  });
}