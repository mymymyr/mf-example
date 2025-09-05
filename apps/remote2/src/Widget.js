import React from 'react';
import { createRoot } from 'react-dom/client';

function Card({ title }) {
  const stamp = new Date().toLocaleTimeString();
  const buildTime = typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : 'n/a';
  return React.createElement(
    'div',
    { style: { padding: 12, border: '1px solid #999', borderRadius: 8, background: '#eef9ff' } },
    React.createElement('strong', null, title),
    React.createElement('div', null, `Build time232: ${buildTime}`),
    React.createElement('div', null, `Loaded at: ${stamp}`),
  );
}

export default function mount(el) {
  let root = el.__mfReactRoot;
  if (!root) {
    root = createRoot(el);
    el.__mfReactRoot = root;
  }
  root.render(React.createElement(Card, { title: 'Remote 2 Widget (React shared)' }));
}
