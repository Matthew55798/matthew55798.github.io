// Robust toc.html parser: tokenize ul/li/a then build tree with an explicit stack.
const fs = require('fs');

function cleanTitle(s) {
  return s.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ')
    .replace(/&\w+;/g, (m) => ({ '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }[m] || m)).trim();
}

function parseTocHtml(html) {
  const firstUl = html.indexOf('<ul');
  const lastUl = html.lastIndexOf('</ul>');
  // skip the outermost <ul> tag itself so tokenize starts with <li>
  const body = html.slice(firstUl + 4, lastUl + 5);

  // tokenize
  const tokens = [];
  const re = /<ul>|<\/ul>|<li>|<\/li>|<a(?=[\s>])[^>]*>|<\/a>/gi;
  let m;
  let last = 0;
  while ((m = re.exec(body)) !== null) {
    if (m.index > last) {
      const text = body.slice(last, m.index);
      if (text.trim()) tokens.push({ type: 'text', text });
    }
    const tag = m[0].toLowerCase();
    if (tag === '<ul>') tokens.push({ type: 'ulOpen' });
    else if (tag === '</ul>') tokens.push({ type: 'ulClose' });
    else if (tag === '<li>') tokens.push({ type: 'liOpen' });
    else if (tag === '</li>') tokens.push({ type: 'liClose' });
    else if (tag === '</a>') tokens.push({ type: 'aClose' });
    else {
      const hrefM = m[0].match(/href="([^"]*)"/i);
      tokens.push({ type: 'aOpen', href: hrefM ? hrefM[1].trim() : '' });
    }
    last = m.index + m[0].length;
  }
  if (last < body.length && body.slice(last).trim()) {
    tokens.push({ type: 'text', text: body.slice(last) });
  }

  // parse: tree = array of li nodes; each li: {href,title,children:[]}
  const root = [];            // top-level li list (inside root ul)
  const stack = [{ kind: 'ul', children: root }]; // stack of containers
  let cur = null;             // current li being filled
  let inAnchor = false;

  for (const t of tokens) {
    switch (t.type) {
      case 'ulOpen': {
        const ul = { kind: 'ul', children: [] };
        // ul is child of cur li if cur exists
        if (cur) cur.children.push(ul);
        stack.push(ul);
        break;
      }
      case 'ulClose':
        while (stack.length > 1 && stack[stack.length - 1].kind !== 'ul') stack.pop();
        if (stack.length > 1) stack.pop();
        // after leaving a ul, we're back inside parent li (if any)
        cur = topLi(stack);
        break;
      case 'liOpen': {
        const li = { kind: 'li', href: '', title: '', children: [] };
        const container = stack[stack.length - 1];
        container.children.push(li);
        stack.push(li);
        cur = li;
        inAnchor = false;
        break;
      }
      case 'liClose':
        while (stack.length > 1 && stack[stack.length - 1].kind !== 'li') stack.pop();
        if (stack.length > 1) stack.pop();
        cur = topLi(stack);
        inAnchor = false;
        break;
      case 'aOpen': {
        if (cur) { cur.href = t.href; cur.title = ''; }
        inAnchor = true;
        break;
      }
      case 'aClose':
        inAnchor = false;
        break;
      case 'text':
        if (cur && inAnchor) cur.title += t.text;
        else if (cur && !inAnchor) cur.title += t.text;
        break;
    }
  }

  function topLi(stack) {
    for (let k = stack.length - 1; k >= 0; k--) {
      if (stack[k].kind === 'li') return stack[k];
    }
    return null;
  }

  function conv(container) {
    const out = [];
    for (const c of container.children) {
      if (c.kind === 'li') {
        out.push({
          href: c.href || '',
          title: cleanTitle(c.title || ''),
          children: c.children.filter((x) => x.kind === 'ul').flatMap((u) => conv(u)),
        });
      }
    }
    return out;
  }
  return conv(stack[0]);
}

module.exports = { parseTocHtml };