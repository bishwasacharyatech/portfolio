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

// Duplicating a nested block must regenerate IDs for every descendant, not just its root.
const nested = { id: 'section-01', type: 'section', props: {}, style: {}, children: [
  { id: 'column-01', type: 'column', props: {}, style: {}, children: [
    { id: 'heading-01', type: 'heading', props: { text: 'Nested', level: 2 }, style: {}, children: [] }
  ] }
] };
changes = [];
tree = render([nested], value => changes.push(value));
const duplicateButton = findNodeElement(tree, el => el.type === 'button' && el.children[0] === 'Duplicate');
assert(duplicateButton, 'duplicate action should be available for the selected container');
duplicateButton.props.onClick();
assert.strictEqual(changes.length, 1, 'duplicate action should commit one updated document');
const duplicatedDocument = changes[0];
const collectIds = (nodes, result = []) => {
  (nodes || []).forEach(node => { result.push(node.id); collectIds(node.children, result); });
  return result;
};
const duplicatedIds = collectIds(duplicatedDocument);
assert.strictEqual(new Set(duplicatedIds).size, duplicatedIds.length, 'duplicated nested blocks must have globally unique IDs');
assert.strictEqual(duplicatedDocument[1].children[0].children[0].id === 'heading-01', false, 'duplicated descendants must receive new IDs');

console.log('Visual editor interaction tests passed (grid nesting, invalid child rejection, cycle prevention, nested duplication IDs).');
