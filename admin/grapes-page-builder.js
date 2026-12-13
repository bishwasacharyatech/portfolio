(function () {
  'use strict';
  if (!window.CMS || !window.h || !window.createClass || !window.grapesjs) {
    console.error('Custom page builder: Decap CMS or GrapesJS did not load.');
    return;
  }

  var h = window.h;
  var createClass = window.createClass;
  var Immutable = window.Immutable;
  var ALLOWED_TAGS = 'main div section nav header footer h1 h2 h3 h4 h5 h6 p span strong em a img ul ol li figure figcaption details summary textarea label select option hr br'.split(' ');
  var ALLOWED_ATTRS = ['id', 'class', 'href', 'src', 'alt', 'title', 'target', 'rel', 'placeholder', 'value'];
  var ALLOWED_STYLES = 'border-top display width height min-width max-width min-height max-height padding margin color background background-color border border-width border-style border-color border-radius box-shadow font-family font-size font-weight line-height letter-spacing text-align text-decoration text-transform position top right bottom left z-index object-fit object-position gap flex flex-direction flex-wrap justify-content align-items grid-template-columns overflow opacity'.split(' ');
  var VOID_TAGS = ['img', 'hr', 'br'];

  function toPlain(value) {
    if (value && typeof value.toJS === 'function') return value.toJS();
    return value || {};
  }

  function safeUrl(value) {
    if (typeof value !== 'string' || value.length > 2048 || /[\s\x00-\x1f\\]/.test(value)) return false;
    if (value.charAt(0) === '/') return value.indexOf('//') !== 0 && value.split('/').indexOf('..') === -1;
    if (value.charAt(0) === '#') return true;
    if (value.indexOf('./') === 0) return value.split('/').indexOf('..') === -1;
    if (/^https:\/\//i.test(value)) {
      try { var u = new URL(value); return !!u.hostname && !u.username && !u.password; } catch (e) { return false; }
    }
    if (/^mailto:/i.test(value)) return /^mailto:[^@\s]+@[^@\s]+$/i.test(value);
    if (/^tel:/i.test(value)) return /^tel:\+?[0-9().-]{3,32}$/i.test(value);
    return /^[A-Za-z0-9][A-Za-z0-9._\/-]*$/.test(value) && value.split('/').indexOf('..') === -1;
  }

  function safeStyleValue(value) {
    return typeof value === 'string' && value.length <= 180 &&
      !/[;{}<>"'\\\\]/.test(value) &&
      !/(url|expression|javascript|@import|behavior|binding)/i.test(value);
  }

  function textFromMarkup(value) {
    var parsed = new DOMParser().parseFromString(String(value || ''), 'text/html');
    return parsed.body.textContent || '';
  }

  function nodeFromComponent(component, depth, counter) {
    if (depth > 14) throw new Error('The page is nested too deeply.');
    counter.count += 1;
    if (counter.count > 350) throw new Error('The page contains too many elements (maximum 350).');

    var type = component.get('type');
    var tag = String(component.get('tagName') || '').toLowerCase();
    var content = component.get('content') || '';

    if (type === 'textnode' || !tag) {
      return { type: 'text', text: textFromMarkup(content).slice(0, 5000) };
    }
    if (ALLOWED_TAGS.indexOf(tag) === -1) throw new Error('Unsupported element detected: ' + tag);

    var rawAttrs = component.getAttributes ? (component.getAttributes() || {}) : {};
    var attrs = {};
    Object.keys(rawAttrs).forEach(function (key) {
      key = key.toLowerCase();
      if (ALLOWED_ATTRS.indexOf(key) === -1) return;
      var value = String(rawAttrs[key] == null ? '' : rawAttrs[key]);
      if (key === 'href' || key === 'src') {
        if (!safeUrl(value)) throw new Error('Unsafe link or image URL: ' + value);
      }
      if (key === 'target' && value !== '_self' && value !== '_blank') throw new Error('Invalid link target.');
      if (key === 'class' && !/^[A-Za-z0-9 _-]{0,240}$/.test(value)) throw new Error('Invalid CSS class name.');
      if (key === 'id' && !/^[A-Za-z][A-Za-z0-9_-]{0,80}$/.test(value)) throw new Error('Invalid element ID.');
      attrs[key] = value.slice(0, 2048);
    });

    if (component.getClasses) {
      var classes = component.getClasses().map(function (item) {
        return typeof item === 'string' ? item : (item && item.get ? item.get('name') : '');
      }).filter(function (name) { return /^[A-Za-z0-9_-]{1,60}$/.test(name); });
      if (classes.length) attrs['class'] = Array.from(new Set((attrs['class'] || '').split(/\s+/).concat(classes).filter(Boolean))).join(' ');
    }

    var rawStyle = component.getStyle ? (component.getStyle() || {}) : {};
    var style = {};
    Object.keys(rawStyle).forEach(function (key) {
      key = key.toLowerCase();
      if (ALLOWED_STYLES.indexOf(key) === -1) return;
      var value = String(rawStyle[key]);
      if (!safeStyleValue(value)) throw new Error('Unsafe CSS value for ' + key + '.');
      style[key] = value;
    });

    var children = [];
    var childModels = component.components ? component.components().models : [];
    childModels.forEach(function (child) {
      children.push(nodeFromComponent(child, depth + 1, counter));
    });

    var node = { tag: tag, attributes: attrs, style: style, children: children };
    if (children.length === 0 && content) node.text = textFromMarkup(content).slice(0, 5000);
    if (tag === 'img' && (!attrs.src || !Object.prototype.hasOwnProperty.call(attrs, 'alt'))) {
      throw new Error('Every image needs a source URL and alternative text.');
    }
    if (tag === 'a' && attrs.target === '_blank' && !(attrs.rel || '').split(/\s+/).includes('noopener')) {
      attrs.rel = 'noopener noreferrer';
    }
    if (VOID_TAGS.indexOf(tag) !== -1 && children.length) throw new Error('Void elements cannot contain children.');
    return node;
  }

  function componentFromNode(node) {
    if (node.type === 'text') return { type: 'text', content: node.text || '' };
    var item = {
      tagName: node.tag,
      attributes: node.attributes || {},
      style: node.style || {},
      components: []
    };
    if (node.text) item.components.push({ type: 'text', content: node.text });
    (node.children || []).forEach(function (child) { item.components.push(componentFromNode(child)); });
    return item;
  }

  function defaultContent() {
    return {
      version: 1,
      nodes: [
        {
          tag: 'nav',
          attributes: { class: 'container' },
          style: { display: 'flex', 'align-items': 'center', 'justify-content': 'space-between', gap: '18px', padding: '18px 6%', 'max-width': '1200px', margin: '0 auto' },
          children: [
            { tag: 'a', attributes: { href: '/', class: 'brand' }, style: { 'font-size': '18px', 'font-weight': '800', 'text-decoration': 'none' }, children: [{ type: 'text', text: 'Your Website' }] },
            { tag: 'div', attributes: {}, style: { display: 'flex', gap: '16px', 'flex-wrap': 'wrap' }, children: [
              { tag: 'a', attributes: { href: '/' }, children: [{ type: 'text', text: 'Home' }] },
              { tag: 'a', attributes: { href: '/about.html' }, children: [{ type: 'text', text: 'About' }] },
              { tag: 'a', attributes: { href: '/projects.html' }, children: [{ type: 'text', text: 'Projects' }] },
              { tag: 'a', attributes: { href: '/contact.html' }, children: [{ type: 'text', text: 'Contact' }] }
            ] }
          ]
        },
        {
          tag: 'main',
          attributes: { id: 'page-content', class: 'builder-main' },
          style: { 'max-width': '1200px', margin: '0 auto', padding: '48px 6%' },
          children: [
            { tag: 'section', attributes: { class: 'builder-intro' }, style: { padding: '48px 0' }, children: [
              { tag: 'h1', attributes: {}, style: { 'font-size': '42px', 'font-weight': '800', 'line-height': '1.1' }, children: [{ type: 'text', text: 'Your new page' }] },
              { tag: 'p', attributes: {}, style: { 'font-size': '18px', 'line-height': '1.7', 'max-width': '720px' }, children: [{ type: 'text', text: 'Select an element, edit its properties, or drag a new element from the left panel.' }] },
              { tag: 'a', attributes: { href: '/contact.html', class: 'btn btn-primary' }, style: { display: 'inline-block', padding: '12px 20px', 'border-radius': '8px' }, children: [{ type: 'text', text: 'Contact' }] }
            ] }
          ]
        },
        {
          tag: 'footer',
          attributes: { class: 'site-footer' },
          style: { padding: '28px 6%', 'text-align': 'center', 'border-top': '1px solid #dbe3ee', color: '#64748b' },
          children: [{ type: 'text', text: '© Your Website. All rights reserved.' }]
        }
      ]
    };
  }

  function GrapesPageBuilder(props) {
    var root = props.root;
    var data = toPlain(props.value);
    var needsInitialContent = !data || data.version !== 1 || !Array.isArray(data.nodes);
    if (needsInitialContent) data = defaultContent();

    var editor = window.grapesjs.init({
      container: root.querySelector('.gpb-canvas'),
      height: '650px',
      width: 'auto',
      fromElement: false,
      storageManager: false,
      noticeOnUnload: false,
      selectorManager: { componentFirst: true },
      blockManager: { appendTo: root.querySelector('.gpb-blocks') },
      traitManager: { appendTo: root.querySelector('.gpb-traits') },
      styleManager: {
        appendTo: root.querySelector('.gpb-styles'),
        sectors: [
          { name: 'Size & spacing', open: true, buildProps: ['display', 'width', 'height', 'max-width', 'min-height', 'margin', 'padding', 'gap'] },
          { name: 'Typography', open: false, buildProps: ['font-family', 'font-size', 'font-weight', 'line-height', 'letter-spacing', 'color', 'text-align', 'text-decoration'] },
          { name: 'Appearance', open: false, buildProps: ['background-color', 'border', 'border-radius', 'box-shadow', 'opacity', 'object-fit'] },
          { name: 'Position', open: false, buildProps: ['position', 'top', 'right', 'bottom', 'left', 'z-index'] }
        ]
      },
      deviceManager: {
        devices: [
          { name: 'Desktop', width: '' },
          { name: 'Tablet', width: '768px', widthMedia: '992px' },
          { name: 'Mobile', width: '375px', widthMedia: '600px' }
        ]
      },
      canvas: { styles: ['/assets/style.css'] },
      panels: { defaults: [] },
      assetManager: { assets: [] },
      plugins: [],
      pluginsOpts: {}
    });

    function addBlock(id, label, category, content) {
      editor.BlockManager.add(id, { label: label, category: category, content: content, attributes: { title: label } });
    }

    addBlock('pb-navbar', 'Navbar', 'Layout', {
      tagName: 'nav', attributes: { class: 'container' }, style: { display: 'flex', 'align-items': 'center', 'justify-content': 'space-between', gap: '18px', padding: '18px 24px' },
      components: [
        { tagName: 'a', attributes: { href: '/', class: 'brand' }, components: [{ type: 'text', content: 'Your logo' }] },
        { tagName: 'div', style: { display: 'flex', gap: '16px', 'flex-wrap': 'wrap' }, components: [
          { tagName: 'a', attributes: { href: '/' }, components: [{ type: 'text', content: 'Home' }] },
          { tagName: 'a', attributes: { href: '/about.html' }, components: [{ type: 'text', content: 'About' }] },
          { tagName: 'a', attributes: { href: '/projects.html' }, components: [{ type: 'text', content: 'Projects' }] },
          { tagName: 'a', attributes: { href: '/contact.html' }, components: [{ type: 'text', content: 'Contact' }] }
        ] }
      ]
    });
    addBlock('pb-heading', 'Heading', 'Basic elements', { tagName: 'h2', style: { 'font-size': '32px', 'font-weight': '800', 'line-height': '1.2' }, components: [{ type: 'text', content: 'Your heading' }] });
    addBlock('pb-text', 'Text', 'Basic elements', { tagName: 'p', style: { 'font-size': '16px', 'line-height': '1.7' }, components: [{ type: 'text', content: 'Write your paragraph here.' }] });
    addBlock('pb-image', 'Image', 'Media', { tagName: 'img', attributes: { src: 'https://placehold.co/1200x700/e8eef7/24344d?text=Replace+image', alt: 'Describe this image' }, style: { width: '100%', 'max-width': '900px', 'object-fit': 'cover' } });
    addBlock('pb-thumbnail', 'Thumbnail', 'Media', { tagName: 'img', attributes: { src: 'https://placehold.co/480x320/e8eef7/24344d?text=Thumbnail', alt: 'Thumbnail description', class: 'thumbnail' }, style: { width: '240px', height: '160px', 'object-fit': 'cover', 'border-radius': '12px' } });
    addBlock('pb-button', 'Button / Link', 'Basic elements', { tagName: 'a', attributes: { href: '/contact.html', class: 'btn btn-primary' }, style: { display: 'inline-block', padding: '12px 20px', 'border-radius': '8px' }, components: [{ type: 'text', content: 'Button label' }] });
    addBlock('pb-footer', 'Footer', 'Layout', { tagName: 'footer', attributes: { class: 'site-footer' }, style: { padding: '28px 24px', 'text-align': 'center' }, components: [{ type: 'text', content: '© Your name. All rights reserved.' }] });
    addBlock('pb-dropdown', 'Dropdown', 'Basic elements', { tagName: 'details', style: { padding: '14px', border: '1px solid #cbd5e1', 'border-radius': '8px' }, components: [
      { tagName: 'summary', components: [{ type: 'text', content: 'Open this dropdown' }] },
      { tagName: 'p', components: [{ type: 'text', content: 'Dropdown content goes here.' }] }
    ] });
    addBlock('pb-textarea', 'Textarea', 'Form elements', { tagName: 'label', style: { display: 'block', 'max-width': '520px' }, components: [
      { type: 'text', content: 'Message' },
      { tagName: 'textarea', attributes: { placeholder: 'Write a message...' }, style: { display: 'block', width: '100%', 'min-height': '120px', padding: '12px', 'margin-top': '8px' } }
    ] });
    addBlock('pb-section', 'Section', 'Layout', { tagName: 'section', style: { padding: '48px 6%', 'max-width': '1200px', margin: '0 auto' }, components: [{ tagName: 'h2', components: [{ type: 'text', content: 'Section heading' }] }, { tagName: 'p', components: [{ type: 'text', content: 'Section content' }] }] });
    addBlock('pb-container', 'Container', 'Layout', { tagName: 'div', style: { width: '100%', 'max-width': '1100px', padding: '24px', margin: '0 auto' }, components: [{ type: 'text', content: 'Container content' }] });
    addBlock('pb-hero', 'Hero section', 'Sections', {
      tagName: 'section', style: { padding: '76px 7%', 'max-width': '1200px', margin: '0 auto', 'text-align': 'center', background: '#f1f5f9', color: '#0f172a', 'border-radius': '18px' },
      components: [
        { tagName: 'p', style: { 'font-size': '13px', 'font-weight': '700', 'text-transform': 'uppercase', 'letter-spacing': '2px' }, components: [{ type: 'text', content: 'A short introduction' }] },
        { tagName: 'h1', style: { 'font-size': 'clamp(36px, 6vw, 64px)', 'font-weight': '800', 'line-height': '1.08', margin: '12px 0' }, components: [{ type: 'text', content: 'Your main headline' }] },
        { tagName: 'p', style: { 'font-size': '18px', 'line-height': '1.7', 'max-width': '680px', margin: '0 auto 24px' }, components: [{ type: 'text', content: 'Explain what this page is about in one or two sentences.' }] },
        { tagName: 'a', attributes: { href: '/contact.html', class: 'btn btn-primary' }, style: { display: 'inline-block', padding: '13px 22px', 'border-radius': '8px' }, components: [{ type: 'text', content: 'Get in touch' }] }
      ]
    });
    addBlock('pb-columns', 'Two columns', 'Sections', {
      tagName: 'section', style: { display: 'flex', 'flex-wrap': 'wrap', gap: '24px', padding: '32px 6%', 'max-width': '1200px', margin: '0 auto' },
      components: [
        { tagName: 'div', style: { flex: '1 1 280px', padding: '20px' }, components: [{ tagName: 'h2', components: [{ type: 'text', content: 'Left column' }] }, { tagName: 'p', components: [{ type: 'text', content: 'Add text, images, or links here.' }] }] },
        { tagName: 'div', style: { flex: '1 1 280px', padding: '20px' }, components: [{ tagName: 'h2', components: [{ type: 'text', content: 'Right column' }] }, { tagName: 'p', components: [{ type: 'text', content: 'Add another piece of content here.' }] }] }
      ]
    });
    addBlock('pb-card', 'Content card', 'Sections', {
      tagName: 'div', style: { padding: '24px', background: '#ffffff', color: '#172033', border: '1px solid #dbe3ee', 'border-radius': '14px', 'box-shadow': '0 8px 24px rgba(15,23,42,0.08)', 'max-width': '360px' },
      components: [{ tagName: 'h3', components: [{ type: 'text', content: 'Card heading' }] }, { tagName: 'p', style: { 'line-height': '1.65' }, components: [{ type: 'text', content: 'A short description for this card.' }] }, { tagName: 'a', attributes: { href: '/projects.html' }, components: [{ type: 'text', content: 'Learn more' }] }]
    });
    addBlock('pb-cta', 'Call to action', 'Sections', {
      tagName: 'section', style: { padding: '36px', background: '#172554', color: '#ffffff', 'border-radius': '14px', 'text-align': 'center' },
      components: [{ tagName: 'h2', style: { 'font-size': '30px' }, components: [{ type: 'text', content: 'Ready to take the next step?' }] }, { tagName: 'p', components: [{ type: 'text', content: 'Add a short sentence that explains what visitors should do next.' }] }, { tagName: 'a', attributes: { href: '/contact.html', class: 'btn btn-primary' }, style: { display: 'inline-block', padding: '12px 20px', background: '#60a5fa', color: '#0b1020', 'border-radius': '8px' }, components: [{ type: 'text', content: 'Contact me' }] }]
    });
    addBlock('pb-figure', 'Image with caption', 'Media', {
      tagName: 'figure', style: { margin: '20px 0', 'max-width': '760px' },
      components: [{ tagName: 'img', attributes: { src: 'https://placehold.co/1200x700/e8eef7/24344d?text=Choose+an+image', alt: 'Describe the image' }, style: { display: 'block', width: '100%', 'border-radius': '12px' } }, { tagName: 'figcaption', style: { 'font-size': '13px', color: '#64748b', 'margin-top': '8px' }, components: [{ type: 'text', content: 'Write an image caption.' }] }]
    });
    addBlock('pb-list', 'Bullet list', 'Basic elements', {
      tagName: 'ul', style: { padding: '0 0 0 24px', 'line-height': '1.8' },
      components: [{ tagName: 'li', components: [{ type: 'text', content: 'First item' }] }, { tagName: 'li', components: [{ type: 'text', content: 'Second item' }] }, { tagName: 'li', components: [{ type: 'text', content: 'Third item' }] }]
    });
    addBlock('pb-divider', 'Divider', 'Basic elements', { tagName: 'hr', style: { border: '0', 'border-top': '1px solid #cbd5e1', margin: '28px 0' } });
    addBlock('pb-link', 'Text link', 'Basic elements', { tagName: 'a', attributes: { href: '/about.html' }, style: { color: '#2563eb', 'text-decoration': 'underline' }, components: [{ type: 'text', content: 'Edit this link' }] });

    editor.on('component:add', function (component) {
      if (component && component.get && component.get('tagName')) component.set('resizable', true);
    });

    var initialNodes = data.nodes.map(componentFromNode);
    editor.setComponents(initialNodes);
    editor.refresh();

    var status = root.querySelector('.gpb-status');
    var destroyed = false;
    var lastValue = JSON.stringify(data);
    var saveTimer = null;

    function updateStatus(message, error) {
      if (!status) return;
      status.textContent = message;
      status.className = 'gpb-status' + (error ? ' is-error' : '');
    }

    function commit() {
      if (destroyed) return;
      try {
        var models = editor.getWrapper().components().models;
        var nodes = [];
        var counter = { count: 0 };
        models.forEach(function (model) { nodes.push(nodeFromComponent(model, 1, counter)); });
        if (!nodes.length) throw new Error('Add at least one element before saving this page.');
        var next = { version: 1, nodes: nodes };
        var serialized = JSON.stringify(next);
        if (serialized !== lastValue) {
          lastValue = serialized;
          props.onChange(Immutable && Immutable.fromJS ? Immutable.fromJS(next) : next);
        }
        updateStatus('Editor changes are ready. Save the CMS entry to create a draft.', false);
      } catch (error) {
        updateStatus(error.message || 'This element cannot be saved safely.', true);
      }
    }

    function queueCommit() {
      if (saveTimer) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(commit, 350);
    }

    editor.on('update', queueCommit);
    if (needsInitialContent) {
      lastValue = '';
      commit();
    }
    updateStatus('Canvas ready. Drag elements from the left; select an element to edit it. Save the CMS entry to create a draft.', false);
    editor.on('component:selected', function (component) {
      if (component && component.get && component.get('tagName') === 'img') {
        updateStatus('Image selected. Edit its source and alt text in Traits.', false);
      }
    });

    root.querySelectorAll('[data-gpb-command]').forEach(function (button) {
      button.addEventListener('click', function () {
        var command = button.getAttribute('data-gpb-command');
        if (command === 'undo') editor.runCommand('core:undo');
        if (command === 'redo') editor.runCommand('core:redo');
        if (command === 'desktop') editor.setDevice('Desktop');
        if (command === 'tablet') editor.setDevice('Tablet');
        if (command === 'mobile') editor.setDevice('Mobile');
        if (command === 'duplicate') {
          var selected = editor.getSelected();
          if (selected && selected.collection) {
            var copy = selected.clone();
            selected.collection.add(copy, { at: selected.index() + 1 });
            editor.select(copy);
          }
        }
        if (command === 'delete') {
          var active = editor.getSelected();
          if (active && active.parent && active.parent()) {
            active.remove();
            editor.select(null);
          }
        }
      });
    });

    return {
      destroy: function () {
        destroyed = true;
        if (saveTimer) window.clearTimeout(saveTimer);
        editor.destroy();
      }
    };
  }

  var widget = createClass({
    getInitialState: function () { return { status: 'Loading visual editor…' }; },
    render: function () {
      return h('div', { className: 'gpb-root', ref: function (node) { this._rootEl = node; }.bind(this) },
        h('div', { className: 'gpb-toolbar' },
          h('strong', null, 'VISUAL PAGE BUILDER'),
          h('div', { className: 'gpb-toolbar-actions' },
            h('button', { type: 'button', 'data-gpb-command': 'undo' }, 'Undo'),
            h('button', { type: 'button', 'data-gpb-command': 'redo' }, 'Redo'),
            h('button', { type: 'button', 'data-gpb-command': 'desktop' }, 'Desktop'),
            h('button', { type: 'button', 'data-gpb-command': 'tablet' }, 'Tablet'),
            h('button', { type: 'button', 'data-gpb-command': 'mobile' }, 'Mobile'),
            h('button', { type: 'button', 'data-gpb-command': 'duplicate' }, 'Duplicate'),
            h('button', { type: 'button', 'data-gpb-command': 'delete' }, 'Delete selected')
          )
        ),
        h('div', { className: 'gpb-workspace' },
          h('aside', { className: 'gpb-panel gpb-left' }, h('h3', null, 'ELEMENTS'), h('div', { className: 'gpb-blocks' })),
          h('div', { className: 'gpb-canvas' }),
          h('aside', { className: 'gpb-panel gpb-right' },
            h('h3', null, 'PROPERTIES'),
            h('div', { className: 'gpb-traits' }),
            h('div', { className: 'gpb-styles' })
          )
        ),
        h('p', { className: 'gpb-status' }, this.state.status)
      );
    },
    componentDidMount: function () {
      var root = this._rootEl;
      this._instance = GrapesPageBuilder({ root: root, value: this.props.value, onChange: this.props.onChange });
    },
    componentWillUnmount: function () {
      if (this._instance) this._instance.destroy();
    }
  });

  window.CMS.registerWidget('grapes_page_builder', widget);
})();
