/**
 * Email Feedback Assistant - Options Page Script
 */

document.addEventListener('DOMContentLoaded', () => {
  // Load saved settings
  loadSettings();

  // Toggle API key visibility
  document.getElementById('toggle-visibility').addEventListener('click', toggleApiKeyVisibility);

  // Test connection
  document.getElementById('test-connection').addEventListener('click', testConnection);

  // Save settings
  document.getElementById('save-settings').addEventListener('click', saveSettings);

  // Auto-save on input change
  ['api-key', 'model', 'feedback-style'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      clearSaveMessage();
    });
  });
});

/**
 * Load saved settings from storage
 */
async function loadSettings() {
  try {
    const result = await chrome.storage.sync.get(['apiKey', 'model', 'feedbackStyle']);

    if (result.apiKey) {
      document.getElementById('api-key').value = result.apiKey;
    }

    if (result.model) {
      document.getElementById('model').value = result.model;
    }

    if (result.feedbackStyle) {
      document.getElementById('feedback-style').value = result.feedbackStyle;
    }
  } catch (error) {
    console.error('Error loading settings:', error);
  }
}

/**
 * Toggle API key visibility
 */
function toggleApiKeyVisibility() {
  const input = document.getElementById('api-key');
  const icon = document.getElementById('eye-icon');

  if (input.type === 'password') {
    input.type = 'text';
    icon.innerHTML = `
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    `;
  } else {
    input.type = 'password';
    icon.innerHTML = `
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    `;
  }
}

/**
 * Test the API connection
 */
async function testConnection() {
  const statusEl = document.getElementById('connection-status');
  const btn = document.getElementById('test-connection');
  const apiKey = document.getElementById('api-key').value.trim();

  if (!apiKey) {
    updateStatus('error', 'Please enter an API key first');
    return;
  }

  // Show loading state
  btn.disabled = true;
  btn.innerHTML = `
    <svg class="spinner" width="16" height="16" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="60" stroke-dashoffset="20"/>
    </svg>
    Testing...
  `;
  updateStatus('loading', 'Verifying API key...');

  // Save the API key first
  await chrome.storage.sync.set({ apiKey });

  try {
    const response = await chrome.runtime.sendMessage({ type: 'CHECK_API_KEY' });

    if (response.valid) {
      updateStatus('success', 'API key is valid! Connection successful.');
    } else {
      updateStatus('error', response.error || 'Invalid API key');
    }
  } catch (error) {
    updateStatus('error', 'Failed to verify API key');
  }

  // Reset button
  btn.disabled = false;
  btn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
      <polyline points="22 4 12 14.01 9 11.01"></polyline>
    </svg>
    Test Connection
  `;
}

/**
 * Update connection status display
 */
function updateStatus(type, message) {
  const statusEl = document.getElementById('connection-status');
  statusEl.className = `connection-status ${type}`;

  let icon = '?';
  if (type === 'success') icon = '✓';
  else if (type === 'error') icon = '✕';
  else if (type === 'loading') icon = '⟳';

  statusEl.innerHTML = `
    <span class="status-icon">${icon}</span>
    <span class="status-message">${message}</span>
  `;
}

/**
 * Save settings to storage
 */
async function saveSettings() {
  const apiKey = document.getElementById('api-key').value.trim();
  const model = document.getElementById('model').value;
  const feedbackStyle = document.getElementById('feedback-style').value;

  if (!apiKey) {
    showSaveMessage('Please enter an API key', 'error');
    return;
  }

  try {
    await chrome.storage.sync.set({
      apiKey,
      model,
      feedbackStyle
    });

    showSaveMessage('Settings saved successfully!', 'success');
  } catch (error) {
    console.error('Error saving settings:', error);
    showSaveMessage('Failed to save settings', 'error');
  }
}

/**
 * Show save message
 */
function showSaveMessage(message, type) {
  const messageEl = document.getElementById('save-message');
  messageEl.textContent = message;
  messageEl.className = `save-message ${type}`;

  // Auto-hide after 3 seconds
  setTimeout(() => {
    messageEl.className = 'save-message';
  }, 3000);
}

/**
 * Clear save message
 */
function clearSaveMessage() {
  document.getElementById('save-message').className = 'save-message';
}
