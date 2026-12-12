(function () {
  'use strict';
  const status = document.getElementById('status'), pageSelect = document.getElementById('pageSelect');
  const KEY_PREFIX = 'bishwas-admin-visual-draft-v1:';
  const editor = grapesjs.init({
    container: '#editor', height: '100%', fromElement: false, storageManager: false,
    selectorManager: { componentFirst: true }, panels: { defaults: [] },
    blockManager: { appendTo: '#blocks' }, layerManager: { appendTo: '#layers' },
    styleManager: {
      appendTo: '#styles', sectors: [
        { name: 'Layout', open: true, buildProps: ['display', 'position', 'top', 'right', 'bottom', 'left', 'width', 'height', 'max-width', 'min-height', 'margin', 'padding', 'flex-direction', 'justify-content', 'align-items', 'gap', 'grid-template-columns'] },
        { name: 'Typography', open: false, buildProps: ['font-family', 'font-size', 'font-weight', 'letter-spacing', 'color', 'line-height', 'text-align', 'text-decoration'] },
        { name: 'Decorations', open: false, buildProps: ['background-color', 'background', 'border', 'border-radius', 'box-shadow', 'opacity'] },
        { name: 'Effects', open: false, buildProps: ['transition', 'transform'] }
      ]
    },
    deviceManager: { devices: [{ name: 'Desktop', width: '' }, { name: 'Tablet', width: '768px', widthMedia: '992px' }, { name: 'Mobile', width: '375px', widthMedia: '480px' }] },
    canvas: { styles: ['/assets/style.css'] }, components: ''
  });
  const bm = editor.BlockManager;
  [
    ['section', 'Section', '<section style="padding:64px 7%;background:#f3f6fb;color:#172033"><h2>Section heading</h2><p>Introduce this section.</p></section>'],
    ['container', 'Container', '<div style="max-width:1100px;margin:0 auto;padding:24px"><h2>Container</h2><p>Place content inside this container.</p></div>'],
    ['columns', 'Two columns', '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;padding:32px"><div><h2>Left column</h2><p>Content goes here.</p></div><div><h2>Right column</h2><p>Content goes here.</p></div></div>'],
    ['heading', 'Heading', '<h2 style="font-size:36px;line-height:1.15">Your heading</h2>'],
    ['text', 'Text', '<p style="font-size:16px;line-height:1.7">Write your paragraph here.</p>'],
    ['image', 'Image', '<img src="/assets/profile.jpg" alt="Replace image" style="width:100%;height:auto;border-radius:12px">'],
    ['button', 'Button', '<a href="#" style="display:inline-block;padding:12px 20px;background:#2563eb;color:white;border-radius:8px;text-decoration:none">Button label</a>'],
    ['spacer', 'Spacer', '<div style="height:40px"></div>']
  ].forEach(([id, label, content]) => bm.add(id, { label, category: 'Basic elements', content, attributes: { title: label } }));

  // Treat fetched page markup as untrusted before placing it in the editor canvas.
  function sanitizeImportedMarkup(markup) {
    const parsed = new DOMParser().parseFromString(markup, 'text/html');
    parsed.querySelectorAll('script,iframe,object,embed,svg,math,style,base,meta,link').forEach(node => node.remove());
    parsed.querySelectorAll('*').forEach(node => {
      [...node.attributes].forEach(attribute => {
        const name = attribute.name.toLowerCase(), value = attribute.value.trim();
        if (name.startsWith('on') || name === 'srcdoc' || name === 'formaction' || name === 'srcset') {
          node.removeAttribute(attribute.name); return;
        }
        if (['href', 'src', 'xlink:href', 'action'].includes(name)) {
          const safe = /^(https:\/\/|mailto:|tel:|\/(?!\/)|\.\/|\.\.\/|#)/i.test(value) ||
            (name === 'src' && node.tagName === 'IMG' && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(value));
          if (!safe) node.removeAttribute(attribute.name);
        }
        // FIXED: Also strip position:fixed and high z-index to prevent overlay attacks
        if (name === 'style' && /(url\s*\(|expression\s*\(|javascript:|@import|-moz-binding|behavior\s*:|position\s*:\s*fixed|z-index\s*:\s*\d{3,})/i.test(value)) {
          node.removeAttribute(attribute.name);
        }
      });
    });
    return parsed.body.innerHTML;
  }

  async function loadPage() {
    const path = pageSelect.value; status.textContent = 'Loading ' + path + '…';
    try {
      const response = await fetch(path, { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const source = await response.text(), doc = new DOMParser().parseFromString(source, 'text/html');
      doc.querySelectorAll('script,iframe,object,embed').forEach(el => el.remove());
      const body = doc.body ? sanitizeImportedMarkup(doc.body.innerHTML) : '';
      if (!body.trim()) throw new Error('No page body found');
      editor.setComponents(body);
      editor.setStyle('');
      status.textContent = 'Loaded ' + (pageSelect.options[pageSelect.selectedIndex].text);
    } catch (error) { status.textContent = 'Could not load page'; alert('Unable to load this page into the editor. ' + error.message); }
  }
  const devices = { desktop: 'Desktop', tablet: 'Tablet', mobile: 'Mobile' };
  Object.keys(devices).forEach(id => document.getElementById(id).addEventListener('click', () => {
    editor.setDevice(devices[id]);
    document.querySelectorAll('#desktop,#tablet,#mobile').forEach(b => b.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  }));
  document.getElementById('reload').addEventListener('click', loadPage);
  pageSelect.addEventListener('change', loadPage);
  document.getElementById('save').addEventListener('click', () => {
    try { localStorage.setItem(KEY_PREFIX + pageSelect.value, JSON.stringify(editor.getProjectData())); status.textContent = 'Draft saved on this device'; }
    catch (e) { status.textContent = 'Save failed'; alert('Could not save draft: ' + e.message); }
  });
  document.getElementById('load').addEventListener('click', () => {
    const raw = localStorage.getItem(KEY_PREFIX + pageSelect.value);
    if (!raw) { status.textContent = 'No local draft for this page'; return; }
    try { editor.loadProjectData(JSON.parse(raw)); status.textContent = 'Local draft loaded'; }
    catch (e) { status.textContent = 'Draft load failed'; alert('Could not load draft: ' + e.message); }
  });
  document.getElementById('export').addEventListener('click', () => {
    const html = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/assets/style.css"><style>' + editor.getCss() + '</style></head><body>' + editor.getHtml() + '</body></html>';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = 'visual-draft-' + pageSelect.value.replace(/[^a-z0-9]+/gi, '-') + '.html'; a.click(); URL.revokeObjectURL(a.href);
  });
  editor.on('component:selected style:property:update component:update', () => { status.textContent = 'Unsaved edits'; });
  loadPage();
})();