import React from 'react';
import { createRoot } from 'react-dom/client';

function Card() {
  const stamp = new Date().toLocaleTimeString();
  const buildTime = typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : 'n/a';
  return React.createElement(
    'div',
    { style: { padding: 12, border: '1px solid #999', borderRadius: 8, background: '#fafafa' } },
    React.createElement('strong', null, 'Remote 1 Widget (React shared)'),
    React.createElement('div', null, `Build time: ${buildTime}`),
    React.createElement('div', null, `Loaded at: ${stamp}`),
  );
}

export default function mountRemoteWidget(el) {
  let root = el.__mfReactRoot;
  if (!root) {
    root = createRoot(el);
    el.__mfReactRoot = root;
  }
  root.render(React.createElement(Card));
}
