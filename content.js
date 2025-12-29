/**
 * Email Feedback Assistant - Content Script
 * Detects Gmail compose windows and extracts email content for AI feedback
 */

(function() {
  'use strict';

  // State management
  let feedbackButton = null;
  let feedbackPanel = null;
  let isAnalyzing = false;
  let currentComposeBox = null;

  // Gmail selectors (these may need updating if Gmail changes their DOM)
  const SELECTORS = {
    composeBox: 'div[role="dialog"][aria-label*="New Message"], div[role="dialog"][aria-label*="Reply"], div.nH.Hd[role="main"]',
    composeBody: 'div[role="textbox"][aria-label*="Message Body"], div[aria-label*="Message Body"][contenteditable="true"], div.Am.Al.editable',
    subjectField: 'input[name="subjectbox"], input[aria-label*="Subject"]',
    toField: 'input[aria-label="To recipients"], input[name="to"], span.agP.aFw input',
    ccField: 'input[aria-label="Cc recipients"], input[name="cc"]',
    bccField: 'input[aria-label="Bcc recipients"], input[name="bcc"]',
    sendButton: 'div[role="button"][aria-label*="Send"], div[data-tooltip*="Send"]'
  };

  /**
   * Initialize the extension
   */
  function init() {
    console.log('Email Feedback Assistant: Initializing...');

    // Watch for compose windows
    observeDOM();

    // Initial check for existing compose windows
    setTimeout(checkForComposeWindows, 1000);
  }

  /**
   * Observe DOM changes to detect new compose windows
   */
  function observeDOM() {
    const observer = new MutationObserver((mutations) => {
      // Debounce the checks
      clearTimeout(window.emailFeedbackDebounce);
      window.emailFeedbackDebounce = setTimeout(checkForComposeWindows, 300);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * Check for compose windows and add feedback button
   */
  function checkForComposeWindows() {
    // Find all compose dialogs
    const composeBoxes = document.querySelectorAll(SELECTORS.composeBox);

    composeBoxes.forEach((composeBox) => {
      // Check if we've already added a button to this compose box
      if (composeBox.querySelector('.email-feedback-btn')) {
        return;
      }

      // Find the message body within this compose box
      const messageBody = composeBox.querySelector(SELECTORS.composeBody);
      if (!messageBody) {
        return;
      }

      // Add the feedback button
      addFeedbackButton(composeBox, messageBody);
    });
  }

  /**
   * Add the feedback button to a compose window
   */
  function addFeedbackButton(composeBox, messageBody) {
    // Create the floating feedback button
    const button = document.createElement('button');
    button.className = 'email-feedback-btn';
    button.innerHTML = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        <path d="M12 7v2"></path>
        <path d="M12 13h.01"></path>
      </svg>
      <span>Get Feedback</span>
    `;
    button.title = 'Get AI feedback on your email';

    button.addEventListener('click', () => {
      currentComposeBox = composeBox;
      handleFeedbackRequest(composeBox);
    });

    // Find the toolbar area or append near the send button
    const toolbar = composeBox.querySelector('table.cf.gJ');
    if (toolbar) {
      const buttonContainer = document.createElement('div');
      buttonContainer.className = 'email-feedback-btn-container';
      buttonContainer.appendChild(button);
      toolbar.parentNode.insertBefore(buttonContainer, toolbar);
    } else {
      // Fallback: add near the message body
      messageBody.parentNode.insertBefore(button, messageBody);
    }

    feedbackButton = button;
  }

  /**
   * Extract email content from compose window
   */
  function extractEmailContent(composeBox) {
    const content = {
      to: '',
      cc: '',
      bcc: '',
      subject: '',
      body: '',
      isReply: false
    };

    // Get recipients
    const toField = composeBox.querySelector(SELECTORS.toField);
    if (toField) {
      content.to = toField.value || toField.textContent || '';
    }

    const ccField = composeBox.querySelector(SELECTORS.ccField);
    if (ccField) {
      content.cc = ccField.value || '';
    }

    const bccField = composeBox.querySelector(SELECTORS.bccField);
    if (bccField) {
      content.bcc = bccField.value || '';
    }

    // Get subject
    const subjectField = composeBox.querySelector(SELECTORS.subjectField);
    if (subjectField) {
      content.subject = subjectField.value || '';
      // Check if this is a reply
      content.isReply = content.subject.toLowerCase().startsWith('re:') ||
                        content.subject.toLowerCase().startsWith('fwd:');
    }

    // Get message body
    const bodyField = composeBox.querySelector(SELECTORS.composeBody);
    if (bodyField) {
      content.body = bodyField.innerText || bodyField.textContent || '';
    }

    // Try to get quoted/original message for context
    const quotedMessage = composeBox.querySelector('div.gmail_quote, blockquote');
    if (quotedMessage) {
      content.quotedMessage = quotedMessage.innerText || '';
      content.isReply = true;
    }

    return content;
  }

  /**
   * Handle feedback request
   */
  async function handleFeedbackRequest(composeBox) {
    if (isAnalyzing) {
      return;
    }

    const emailContent = extractEmailContent(composeBox);

    // Validate we have content to analyze
    if (!emailContent.body.trim()) {
      showFeedbackPanel({
        error: true,
        message: 'Please write some content in your email first.'
      });
      return;
    }

    isAnalyzing = true;
    updateButtonState(true);
    showFeedbackPanel({ loading: true });

    try {
      // Send message to background script for API call
      const response = await chrome.runtime.sendMessage({
        type: 'ANALYZE_EMAIL',
        emailContent: emailContent
      });

      if (response.error) {
        showFeedbackPanel({
          error: true,
          message: response.error
        });
      } else {
        showFeedbackPanel({
          feedback: response.feedback
        });
      }
    } catch (error) {
      console.error('Email Feedback Assistant: Error analyzing email', error);
      showFeedbackPanel({
        error: true,
        message: 'Failed to analyze email. Please check your API key in the extension settings.'
      });
    } finally {
      isAnalyzing = false;
      updateButtonState(false);
    }
  }

  /**
   * Update button state during analysis
   */
  function updateButtonState(analyzing) {
    if (!feedbackButton) return;

    if (analyzing) {
      feedbackButton.classList.add('analyzing');
      feedbackButton.innerHTML = `
        <svg class="spinner" width="20" height="20" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="60" stroke-dashoffset="20"/>
        </svg>
        <span>Analyzing...</span>
      `;
    } else {
      feedbackButton.classList.remove('analyzing');
      feedbackButton.innerHTML = `
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          <path d="M12 7v2"></path>
          <path d="M12 13h.01"></path>
        </svg>
        <span>Get Feedback</span>
      `;
    }
  }

  /**
   * Show the feedback panel
   */
  function showFeedbackPanel(data) {
    // Remove existing panel
    if (feedbackPanel) {
      feedbackPanel.remove();
    }

    // Create panel
    feedbackPanel = document.createElement('div');
    feedbackPanel.className = 'email-feedback-panel';

    let content = '';

    if (data.loading) {
      content = `
        <div class="feedback-header">
          <h3>Analyzing Your Email</h3>
          <button class="close-btn" aria-label="Close">&times;</button>
        </div>
        <div class="feedback-loading">
          <div class="loading-spinner"></div>
          <p>Claude is analyzing your email...</p>
        </div>
      `;
    } else if (data.error) {
      content = `
        <div class="feedback-header">
          <h3>Error</h3>
          <button class="close-btn" aria-label="Close">&times;</button>
        </div>
        <div class="feedback-error">
          <p>${escapeHtml(data.message)}</p>
        </div>
      `;
    } else if (data.feedback) {
      content = `
        <div class="feedback-header">
          <h3>Email Feedback</h3>
          <button class="close-btn" aria-label="Close">&times;</button>
        </div>
        <div class="feedback-content">
          ${formatFeedback(data.feedback)}
        </div>
        <div class="feedback-footer">
          <button class="refresh-btn">Analyze Again</button>
        </div>
      `;
    }

    feedbackPanel.innerHTML = content;

    // Add event listeners
    const closeBtn = feedbackPanel.querySelector('.close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        feedbackPanel.remove();
        feedbackPanel = null;
      });
    }

    const refreshBtn = feedbackPanel.querySelector('.refresh-btn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        if (currentComposeBox) {
          handleFeedbackRequest(currentComposeBox);
        }
      });
    }

    // Append to body
    document.body.appendChild(feedbackPanel);

    // Position the panel
    positionPanel();
  }

  /**
   * Position the feedback panel
   */
  function positionPanel() {
    if (!feedbackPanel || !currentComposeBox) return;

    const composeRect = currentComposeBox.getBoundingClientRect();

    // Position to the right of the compose window if there's space
    if (window.innerWidth - composeRect.right > 350) {
      feedbackPanel.style.left = (composeRect.right + 10) + 'px';
      feedbackPanel.style.top = composeRect.top + 'px';
    } else {
      // Otherwise position at the right edge of the viewport
      feedbackPanel.style.right = '20px';
      feedbackPanel.style.top = '100px';
      feedbackPanel.style.left = 'auto';
    }
  }

  /**
   * Format feedback for display
   */
  function formatFeedback(feedback) {
    // Convert markdown-like formatting to HTML
    let formatted = escapeHtml(feedback);

    // Convert headers
    formatted = formatted.replace(/^### (.+)$/gm, '<h4>$1</h4>');
    formatted = formatted.replace(/^## (.+)$/gm, '<h3>$1</h3>');

    // Convert bold
    formatted = formatted.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Convert bullet points
    formatted = formatted.replace(/^[•\-\*] (.+)$/gm, '<li>$1</li>');
    formatted = formatted.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

    // Convert numbered lists
    formatted = formatted.replace(/^\d+\. (.+)$/gm, '<li>$1</li>');

    // Convert newlines to paragraphs
    formatted = formatted.split('\n\n').map(p => {
      if (p.startsWith('<h') || p.startsWith('<ul') || p.startsWith('<ol')) {
        return p;
      }
      return `<p>${p}</p>`;
    }).join('');

    // Clean up empty paragraphs
    formatted = formatted.replace(/<p><\/p>/g, '');
    formatted = formatted.replace(/<p>\s*<\/p>/g, '');

    return formatted;
  }

  /**
   * Escape HTML to prevent XSS
   */
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
