// Service worker for Tabbycat Mailer

chrome.runtime.onInstalled.addListener(() => {
  console.log('Tabbycat Mailer installed!');
});

// Keep service worker alive
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'ping') {
    sendResponse({ status: 'alive' });
  }
});