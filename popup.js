/**
 * Email Feedback Assistant - Popup Script
 */

document.addEventListener('DOMContentLoaded', () => {
  // Check API status
  checkApiStatus();

  // Settings button
  document.getElementById('open-settings').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  // Help link
  document.getElementById('help-link').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://github.com/anthropics/claude-api#readme' });
  });
});

/**
 * Check and display API status
 */
async function checkApiStatus() {
  const statusEl = document.getElementById('api-status');
  const dotEl = statusEl.querySelector('.status-dot');
  const textEl = statusEl.querySelector('.status-text');

  // First check if API key exists
  const result = await chrome.storage.sync.get(['apiKey']);

  if (!result.apiKey) {
    dotEl.className = 'status-dot warning';
    textEl.textContent = 'API key not configured';
    statusEl.classList.add('clickable');
    statusEl.addEventListener('click', () => {
      chrome.runtime.openOptionsPage();
    });
    return;
  }

  // Verify API key
  try {
    const response = await chrome.runtime.sendMessage({ type: 'CHECK_API_KEY' });

    if (response.valid) {
      dotEl.className = 'status-dot success';
      textEl.textContent = 'Ready to analyze emails';
    } else {
      dotEl.className = 'status-dot error';
      textEl.textContent = response.error || 'Invalid API key';
      statusEl.classList.add('clickable');
      statusEl.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
      });
    }
  } catch (error) {
    dotEl.className = 'status-dot error';
    textEl.textContent = 'Error checking API status';
  }
}
