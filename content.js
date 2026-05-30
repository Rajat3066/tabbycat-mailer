  
// Detect if this is a Tabbycat page and extract info
function getTabbycatInfo() {
  // Detect Tabbycat by looking for its specific DOM elements
  const isCatTab = document.querySelector('nav') && 
                   document.querySelector('a[href*="privateurls"]') ||
                   document.title.toLowerCase().includes('tabbycat') ||
                   document.querySelector('.admin-sidebar') ||
                   window.location.href.includes('privateurls');

  if (!isCatTab) return null;

  // Extract tournament slug from URL
  // URL pattern: /SLUG/admin/... or /SLUG/...
  const match = window.location.pathname.match(/^\/([^\/]+)\//);
  const slug = match ? match[1] : null;
  const baseURL = window.location.origin;

  return { slug, baseURL };
}

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getInfo') {
    const info = getTabbycatInfo();
    sendResponse(info);
  }

  if (request.action === 'fetchParticipants') {
    const info = getTabbycatInfo();
    if (!info) {
      sendResponse({ error: 'Not a Tabbycat page' });
      return true;
    }

    const { slug, baseURL } = info;
    console.log('Slug:', slug);
    console.log('BaseURL:', baseURL);
    console.log('Speakers URL:', `${baseURL}/api/v1/tournaments/${slug}/speakers/`);
    console.log('Adjudicators URL:', `${baseURL}/api/v1/tournaments/${slug}/adjudicators/`);

    // Fetch both speakers and adjudicators
    Promise.all([
      fetch(`${baseURL}/api/v1/tournaments/${slug}/speakers`, {
        credentials: 'include'
      }).then(r => r.json()),
      fetch(`${baseURL}/api/v1/tournaments/${slug}/adjudicators`, {
        credentials: 'include'
      }).then(r => r.json())
    ])
    .then(([speakers, adjudicators]) => {
      const participants = [];

      speakers.forEach(s => {
        if (s.email && s.url_key) {
          participants.push({
            name: s.name,
            email: s.email,
            url_key: s.url_key,
            private_url: `${baseURL}/${slug}/privateurls/${s.url_key}/`,
            role: 'Speaker'
          });
        }
      });

      adjudicators.forEach(a => {
        if (a.email && a.url_key) {
          participants.push({
            name: a.name,
            email: a.email,
            url_key: a.url_key,
            private_url: `${baseURL}/${slug}/privateurls/${a.url_key}/`,
            role: 'Adjudicator'
          });
        }
      });

      sendResponse({ participants });
    })
    .catch(err => {
      sendResponse({ error: err.message });
    });

    return true; // Keep message channel open for async
  }
});