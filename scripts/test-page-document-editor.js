#!/usr/bin/env node
'use strict';

const fs = require('fs');
const vm = require('vm');
const assert = require('assert');

const source = fs.readFileSync('admin/page-document-builder.js', 'utf8');
const hooks = [];
let hookIndex = 0;
let registeredBuilder = null;

const React = {
  Fragment: 'fragment',
  createElement(type, props, ...children) {
    return { type, props: props || {}, children };
  },
  useState(initial) {
    const index = hookIndex++;
    if (!(index in hooks)) hooks[index] = initial;
    return [hooks[index], value => { hooks[index] = typeof value === 'function' ? value(hooks[index]) : value; }];
  },
  useEffect() {},
  useRef(initial) {
    const index = hookIndex++;
    if (!(index in hooks)) hooks[index] = { current: initial };
    return hooks[index];
  }
};

const document = {
  getElementById() { return null; },
  createElement(tag) { return { tag, style: {}, set textContent(value) { this.text = value; } }; },
  head: { appendChild() {} }
};
const window = {
  React,
  CMS: { registerWidget(name, label, component) { registeredBuilder = component; } },
  Immutable: null,
  location: { hash: '' }
};
vm.runInNewContext(source, { window, document, CMS: window.CMS, URL, Math, JSON, Object, Array, String, Number, Boolean });

assert.strictEqual(typeof registeredBuilder, 'function', 'editor widget must register');

function render(nodes, onChange) {
  hookIndex = 0;
  hooks.length = 0;
  return registeredBuilder({ value: nodes, onChange });
}
function findNodeElement(tree, predicate) {
  if (!tree || typeof tree !== 'object') return null;
  if (typeof tree.type === 'function') return findNodeElement(tree.type(tree.props), predicate);
  if (predicate(tree)) return tree;
  for (const child of tree.children || []) {
    if (Array.isArray(child)) {
      for (const item of child) {
        const found = findNodeElement(item, predicate);
        if (found) return found;
      }
    } else {
      const found = findNodeElement(child, predicate);
      if (found) return found;
    }
  }
  return null;
}
function dropOn(tree, targetTitle, draggedId) {
  const target = findNodeElement(tree, el => el.props && el.props.title === targetTitle);
  assert(target, 'drop target should exist: ' + targetTitle);
  target.props.onDrop({
    preventDefault() {},
    stopPropagation() {},
    dataTransfer: { getData() { return draggedId; } }
  });
}

const grid = { id: 'grid-001', type: 'grid', props: {}, style: {}, children: [
  { id: 'column-01', type: 'column', props: {}, style: {}, children: [] }
] };
const heading = { id: 'heading-1', type: 'heading', props: { text: 'Title', level: 2 }, style: {}, children: [] };
let changes = [];
let tree = render([grid, heading], value => changes.push(value));
dropOn(tree, 'Select grid', 'heading-1');
assert.strictEqual(changes.length, 0, 'grid must reject heading nodes; otherwise saved YAML fails validation');

const secondColumn = { id: 'column-02', type: 'column', props: {}, style: {}, children: [] };
tree = render([grid, heading, secondColumn], value => changes.push(value));
dropOn(tree, 'Select grid', 'column-02');
assert.strictEqual(changes.length, 1, 'grid should accept a column node');
assert.deepStrictEqual(changes[0][0].children.map(node => node.id), ['column-01', 'column-02']);

changes = [];
tree = render([grid, heading], value => changes.push(value));
dropOn(tree, 'Select column', 'grid-001');
assert.strictEqual(changes.length, 0, 'an ancestor cannot be dropped into its own descendant');

console.log('Visual editor interaction tests passed (valid grid nesting, invalid child rejection, cycle prevention).');
