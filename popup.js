const preview = document.getElementById('preview');
const copyBtn = document.getElementById('copy-btn');
let currentMarkdown = '';

// Get markdown from content script
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
  chrome.tabs.sendMessage(tabs[0].id, { action: 'getMarkdown' });
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.markdown !== undefined) {
    currentMarkdown = msg.markdown;
    if (currentMarkdown) {
      preview.textContent = currentMarkdown;
      preview.classList.remove('empty');
      copyBtn.disabled = false;
    }
  }
});

copyBtn.addEventListener('click', () => {
  if (!currentMarkdown) return;
  navigator.clipboard.writeText(currentMarkdown).then(() => {
    copyBtn.textContent = '✅ Copied!';
    setTimeout(() => { copyBtn.textContent = '📋 Copy Markdown'; }, 1500);
  });
});
