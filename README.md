# Gmail Email Feedback Assistant

A Chrome extension that uses Claude AI to provide intelligent feedback on your emails before you send them. Get suggestions to improve clarity, tone, professionalism, and effectiveness.

![Gmail Email Feedback](https://img.shields.io/badge/Gmail-Extension-red?logo=gmail)
![Claude AI](https://img.shields.io/badge/Powered%20by-Claude%20AI-purple)
![License](https://img.shields.io/badge/License-MIT-green)

## Features

- **Real-time Email Analysis**: Click the "Get Feedback" button while composing an email in Gmail
- **Comprehensive Feedback**: Get suggestions on tone, clarity, structure, and actionability
- **Context-Aware**: Analyzes the full context including replies and quoted messages
- **Customizable**: Choose between concise, balanced, or detailed feedback styles
- **Privacy-Focused**: Your API key is stored locally; emails are only sent to Claude for analysis

## Installation

### Step 1: Download the Extension

```bash
git clone https://github.com/MastertouchoutdoorLiving/Gmail.git
cd Gmail
```

Or download as ZIP from the repository page.

### Step 2: Generate Icons (if needed)

```bash
node generate-icons.js
```

### Step 3: Load in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `Gmail` folder you downloaded

### Step 4: Configure API Key

1. Click the extension icon in Chrome toolbar
2. Click **Settings**
3. Enter your Claude API key from [Anthropic Console](https://console.anthropic.com/account/keys)
4. Click **Save Settings**

## Usage

1. **Open Gmail**: Go to [mail.google.com](https://mail.google.com)

2. **Compose an Email**: Click "Compose" or reply to an email

3. **Write Your Draft**: Write your email as usual

4. **Get Feedback**: Click the purple **"Get Feedback"** button that appears in the compose window

5. **Review Suggestions**: A panel will appear with AI-powered suggestions including:
   - Overall assessment
   - Tone & professionalism evaluation
   - Clarity & structure feedback
   - Actionability analysis
   - Specific improvement suggestions
   - Potential issues to address

6. **Refine Your Email**: Use the suggestions to improve your email before sending

## Configuration Options

### Feedback Style

| Style | Description |
|-------|-------------|
| **Balanced** (Default) | Clear, actionable feedback with a good balance of brevity and detail |
| **Concise** | Quick bullet points focusing on the most important improvements |
| **Detailed** | Comprehensive analysis with specific examples and suggested rewrites |

### Claude Model

| Model | Best For |
|-------|----------|
| **Claude Sonnet 4** (Recommended) | Best balance of speed and quality |
| **Claude 3.5 Sonnet** | Previous generation balanced model |
| **Claude 3 Haiku** | Fastest responses, good for quick checks |
| **Claude 3 Opus** | Most capable model for complex emails |

## Requirements

- Google Chrome browser (version 88 or later)
- Claude API key from [Anthropic](https://console.anthropic.com)
- Gmail account

## Privacy & Security

- Your Claude API key is stored locally in Chrome's secure storage
- Email content is only sent to Claude's API for analysis
- No data is stored on external servers
- The extension only activates on Gmail (mail.google.com)

## Project Structure

```
Gmail/
├── manifest.json        # Extension configuration
├── background.js        # Service worker for API calls
├── content.js           # Gmail integration script
├── content-styles.css   # Styles for injected UI
├── popup.html           # Extension popup
├── popup.js
├── popup.css
├── options.html         # Settings page
├── options.js
├── options.css
├── icons/               # Extension icons
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
├── generate-icons.js    # Icon generation script
└── README.md
```

## Troubleshooting

### "API key not configured" error
- Click the extension icon and go to Settings
- Enter your Claude API key and save

### "Invalid API key" error
- Verify your API key at [console.anthropic.com](https://console.anthropic.com)
- Make sure you've copied the complete key

### Feedback button not appearing
- Refresh the Gmail page
- Ensure you're composing an email (not just viewing)
- Try disabling and re-enabling the extension

### Rate limit errors
- Wait a moment and try again
- Consider using a smaller model (Haiku) for faster responses

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - Feel free to modify and distribute.

## Support

For issues or feature requests, please open an issue in the repository.
