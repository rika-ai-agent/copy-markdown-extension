// HTML to Markdown converter (lightweight, no dependencies)
function htmlToMarkdown(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return nodeToMarkdown(doc.body).trim();
}

function nodeToMarkdown(node) {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent;
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return '';

  const tag = node.tagName.toLowerCase();
  const children = Array.from(node.childNodes).map(nodeToMarkdown).join('');

  switch (tag) {
    case 'h1': return `\n# ${children.trim()}\n\n`;
    case 'h2': return `\n## ${children.trim()}\n\n`;
    case 'h3': return `\n### ${children.trim()}\n\n`;
    case 'h4': return `\n#### ${children.trim()}\n\n`;
    case 'h5': return `\n##### ${children.trim()}\n\n`;
    case 'h6': return `\n###### ${children.trim()}\n\n`;
    
    case 'p': return `\n${children.trim()}\n\n`;
    case 'br': return '\n';
    case 'hr': return '\n---\n\n';
    
    case 'strong':
    case 'b':
      return `**${children.trim()}**`;
    
    case 'em':
    case 'i':
      return `*${children.trim()}*`;
    
    case 'code':
      if (node.parentElement?.tagName?.toLowerCase() === 'pre') {
        return children;
      }
      return `\`${children.trim()}\``;
    
    case 'pre': {
      const lang = node.querySelector('code')?.className?.match(/language-(\w+)/)?.[1] || '';
      return `\n\`\`\`${lang}\n${children.trim()}\n\`\`\`\n\n`;
    }
    
    case 'a': {
      const href = node.getAttribute('href');
      if (href && href !== '#') {
        const absUrl = new URL(href, document.location.href).href;
        return `[${children.trim()}](${absUrl})`;
      }
      return children;
    }
    
    case 'img': {
      const alt = node.getAttribute('alt') || '';
      const src = node.getAttribute('src');
      if (src) {
        const absUrl = new URL(src, document.location.href).href;
        return `![${alt}](${absUrl})`;
      }
      return '';
    }
    
    case 'ul': return `\n${children}\n`;
    case 'ol': return `\n${children}\n`;
    
    case 'li': {
      const parent = node.parentElement?.tagName?.toLowerCase();
      const prefix = parent === 'ol' 
        ? `${Array.from(node.parentElement.children).indexOf(node) + 1}. `
        : '- ';
      return `${prefix}${children.trim()}\n`;
    }
    
    case 'blockquote':
      return `\n${children.trim().split('\n').map(l => `> ${l}`).join('\n')}\n\n`;
    
    case 'table': return `\n${children}\n`;
    case 'thead':
    case 'tbody': return children;
    case 'tr': {
      const cells = Array.from(node.children).map(c => nodeToMarkdown(c).trim());
      const row = `| ${cells.join(' | ')} |`;
      // Add header separator after first row in thead
      if (node.parentElement?.tagName?.toLowerCase() === 'thead') {
        const sep = `| ${cells.map(() => '---').join(' | ')} |`;
        return `${row}\n${sep}\n`;
      }
      return `${row}\n`;
    }
    case 'th':
    case 'td': return children;
    
    case 'del':
    case 's':
      return `~~${children.trim()}~~`;
    
    case 'sup': return `^${children.trim()}`;
    case 'sub': return `~${children.trim()}`;
    
    case 'div':
    case 'section':
    case 'article':
    case 'main':
    case 'span':
      return children;
    
    default:
      return children;
  }
}

function getSelectionHtml() {
  const sel = window.getSelection();
  if (!sel.rangeCount) return '';
  
  const container = document.createElement('div');
  for (let i = 0; i < sel.rangeCount; i++) {
    container.appendChild(sel.getRangeAt(i).cloneContents());
  }
  return container.innerHTML;
}

function showToast(message) {
  const existing = document.querySelector('.cmd-toast');
  if (existing) existing.remove();
  
  const toast = document.createElement('div');
  toast.className = 'cmd-toast';
  toast.textContent = message;
  document.body.appendChild(toast);
  
  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 300);
  }, 1500);
}

// Listen for messages from background script
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === 'copyAsMarkdown') {
    const html = getSelectionHtml();
    if (!html) {
      showToast('No text selected');
      return;
    }
    
    const markdown = htmlToMarkdown(html);
    navigator.clipboard.writeText(markdown).then(() => {
      showToast('✅ Copied as Markdown!');
    }).catch(() => {
      showToast('❌ Copy failed');
    });
  }
  
  if (msg.action === 'getMarkdown') {
    const html = getSelectionHtml();
    const markdown = html ? htmlToMarkdown(html) : '';
    chrome.runtime.sendMessage({ markdown });
  }
});

// Keyboard shortcut: Ctrl+Shift+M
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey && e.shiftKey && e.key === 'M') {
    e.preventDefault();
    const html = getSelectionHtml();
    if (!html) {
      showToast('No text selected');
      return;
    }
    const markdown = htmlToMarkdown(html);
    navigator.clipboard.writeText(markdown).then(() => {
      showToast('✅ Copied as Markdown!');
    }).catch(() => {
      showToast('❌ Copy failed');
    });
  }
});
