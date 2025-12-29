/**
 * Email Feedback Assistant - Background Service Worker
 * Handles Claude API communication for email analysis
 */

// API Configuration
const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
const DEFAULT_MODEL = 'claude-sonnet-4-20250514';

/**
 * Listen for messages from content script
 */
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'ANALYZE_EMAIL') {
    handleAnalyzeEmail(request.emailContent)
      .then(sendResponse)
      .catch(error => {
        console.error('Background: Error analyzing email', error);
        sendResponse({ error: error.message });
      });
    return true; // Keep the message channel open for async response
  }

  if (request.type === 'CHECK_API_KEY') {
    checkApiKey()
      .then(sendResponse)
      .catch(error => {
        sendResponse({ valid: false, error: error.message });
      });
    return true;
  }
});

/**
 * Handle email analysis request
 */
async function handleAnalyzeEmail(emailContent) {
  // Get API key from storage
  const result = await chrome.storage.sync.get(['apiKey', 'model', 'feedbackStyle']);
  const apiKey = result.apiKey;
  const model = result.model || DEFAULT_MODEL;
  const feedbackStyle = result.feedbackStyle || 'balanced';

  if (!apiKey) {
    return {
      error: 'API key not configured. Please click the extension icon and go to Settings to add your Claude API key.'
    };
  }

  // Build the prompt
  const prompt = buildPrompt(emailContent, feedbackStyle);

  try {
    const response = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 1500,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (response.status === 401) {
        return { error: 'Invalid API key. Please check your API key in the extension settings.' };
      }
      if (response.status === 429) {
        return { error: 'Rate limit exceeded. Please wait a moment and try again.' };
      }
      return { error: errorData.error?.message || `API error: ${response.status}` };
    }

    const data = await response.json();
    const feedback = data.content[0]?.text || 'No feedback generated.';

    return { feedback };
  } catch (error) {
    console.error('API call failed:', error);
    return { error: 'Failed to connect to Claude API. Please check your internet connection.' };
  }
}

/**
 * Build the analysis prompt based on email content and style
 */
function buildPrompt(emailContent, feedbackStyle) {
  const { to, cc, bcc, subject, body, isReply, quotedMessage } = emailContent;

  let styleInstructions = '';
  switch (feedbackStyle) {
    case 'concise':
      styleInstructions = 'Be brief and focus only on the most important improvements. Use bullet points.';
      break;
    case 'detailed':
      styleInstructions = 'Provide comprehensive feedback with specific examples and suggested rewrites where helpful.';
      break;
    case 'balanced':
    default:
      styleInstructions = 'Provide clear, actionable feedback with a good balance of brevity and detail.';
  }

  let contextInfo = '';
  if (isReply && quotedMessage) {
    contextInfo = `
This is a reply to the following email:
---
${quotedMessage.substring(0, 1000)}${quotedMessage.length > 1000 ? '...' : ''}
---
`;
  }

  return `You are an expert email communication coach. Analyze the following email and provide feedback to help improve its effectiveness, clarity, and professionalism.

${styleInstructions}

## Email Details

**To:** ${to || 'Not specified'}
${cc ? `**CC:** ${cc}` : ''}
${bcc ? `**BCC:** ${bcc}` : ''}
**Subject:** ${subject || 'No subject'}
**Type:** ${isReply ? 'Reply' : 'New email'}

## Email Content

${body}

${contextInfo}

## Instructions

Please analyze this email and provide feedback on:

### Overall Assessment
Give a brief overall assessment of the email's effectiveness.

### Tone & Professionalism
Evaluate the tone. Is it appropriate for the context? Is it too formal, too casual, or just right?

### Clarity & Structure
Is the message clear? Is it well-organized? Are there any confusing parts?

### Actionability
If the email requires action from the recipient, is it clear what they need to do and by when?

### Suggestions for Improvement
Provide specific, actionable suggestions to improve this email. If helpful, include example rewrites for key sentences.

### Potential Issues
Flag any potential problems (e.g., missing information, possible misinterpretations, tone issues, typos).

Format your response with clear headers and bullet points for easy scanning. Focus on the most impactful improvements first.`;
}

/**
 * Check if the API key is valid
 */
async function checkApiKey() {
  const result = await chrome.storage.sync.get(['apiKey']);
  const apiKey = result.apiKey;

  if (!apiKey) {
    return { valid: false, error: 'No API key configured' };
  }

  try {
    // Make a minimal API call to verify the key
    const response = await fetch(CLAUDE_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: DEFAULT_MODEL,
        max_tokens: 10,
        messages: [{ role: 'user', content: 'Hi' }]
      })
    });

    if (response.status === 401) {
      return { valid: false, error: 'Invalid API key' };
    }

    return { valid: true };
  } catch (error) {
    return { valid: false, error: 'Failed to verify API key' };
  }
}

/**
 * Handle extension installation
 */
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Open options page on first install
    chrome.runtime.openOptionsPage();
  }
});
