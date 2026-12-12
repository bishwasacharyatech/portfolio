// Live preview for the Certificates form in the admin dashboard.
(function () {
  if (!window.CMS) { return; }
  var h = window.h || (window.React && window.React.createElement);
  if (!h) { console.warn('Preview skipped: no render helper found.'); return; }

  var css = [
    'body{margin:0;padding:24px;background:#0b1020;color:#e5e7eb;font-family:Inter,system-ui,sans-serif}',
    '.cp{max-width:420px;background:#111a33;border:1px solid #22305a;border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px}',
    '.cp-th{height:200px;border-radius:12px;background:linear-gradient(135deg,#1e3a8a,#0b1020);display:grid;place-items:center;color:#93c5fd;font-size:13px;overflow:hidden}',
    '.cp-th img{width:100%;height:100%;object-fit:cover}',
    '.cp-kind{font-size:11px;letter-spacing:1.2px;color:#93c5fd;font-weight:700}',
    '.cp-title{font-size:18px;font-weight:700;color:#f8fafc;line-height:1.3}',
    '.cp-meta{font-size:13px;color:#94a3b8;line-height:1.5}',
    '.cp-row{display:flex;gap:8px;flex-wrap:wrap}',
    '.cp-btn{height:36px;padding:0 14px;border-radius:18px;display:inline-flex;align-items:center;font-size:13px;background:#1b2850;color:#e5e7eb}'
  ].join('\n');
  window.CMS.registerPreviewStyle(css, { raw: true });

  function CertificatePreview(props) {
    var entry = props.entry;
    var get = function (key) { return entry.getIn(['data', key]); };

    var thumb = get('thumbnail');
    var url = '';
    if (thumb) {
      var asset = props.getAsset(thumb);
      url = asset ? String(asset) : '';
      if (url === 'undefined') { url = ''; }
    }

    var details = get('details');
    var lines = details && details.toJS ? details.toJS() : [];
    var parts = [get('issuer')].concat(lines).filter(Boolean);

    var kids = [
      h('div', { className: 'cp-th', key: 'th' },
        url ? h('img', { src: url, alt: '' }) : 'Your thumbnail appears here'),
      h('div', { className: 'cp-kind', key: 'kind' }, get('type') || 'CERTIFICATE'),
      h('div', { className: 'cp-title', key: 'title' }, get('title') || 'Certificate title'),
      h('div', { className: 'cp-meta', key: 'meta' }, parts.join(' \u00b7 '))
    ];

    var buttons = [];
    if (get('file')) { buttons.push(h('span', { className: 'cp-btn', key: 'view' }, 'View certificate')); }
    if (get('verify_url')) { buttons.push(h('span', { className: 'cp-btn', key: 'verify' }, get('verify_label') || 'Verify Certificate')); }
    if (buttons.length) { kids.push(h('div', { className: 'cp-row', key: 'row' }, buttons)); }

    return h('div', { className: 'cp' }, kids);
  }

  window.CMS.registerPreviewTemplate('certificates', CertificatePreview);
})();


// Section-based homepage preview.
(function () {
  if (!window.CMS) return;
  var h = window.h || (window.React && window.React.createElement);
  if (!h) return;

  var style = [
    '.pb-preview{padding:28px;background:#0b1020;color:#e5e7eb;font-family:Inter,system-ui,sans-serif;min-height:100vh}',
    '.pb-top{max-width:900px;margin:0 auto 22px;display:flex;justify-content:space-between;align-items:center;gap:12px}',
    '.pb-top small{color:#94a3b8;letter-spacing:1.5px;font-size:10px;font-weight:700}',
    '.pb-section{max-width:900px;margin:0 auto 14px;padding:22px;border:1px solid #263653;border-radius:14px;background:#111a2d}',
    '.pb-section h2{margin:6px 0 9px;color:#f8fafc;font-size:20px}',
    '.pb-section p{margin:5px 0;color:#a8b6ca;font-size:13px;line-height:1.6}',
    '.pb-type{font-size:10px;color:#60a5fa;letter-spacing:1.4px;font-weight:800;text-transform:uppercase}',
    '.pb-items{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px;margin-top:14px}',
    '.pb-item{padding:12px;border:1px solid #263653;border-radius:10px;background:#0d1628}',
    '.pb-item strong{display:block;color:#e5e7eb;font-size:13px}',
    '.pb-item span{display:block;color:#94a3b8;font-size:11px;margin-top:4px}',
    '.pb-empty{padding:32px;text-align:center;border:1px dashed #42516b;border-radius:12px;color:#94a3b8}'
  ].join('');
  window.CMS.registerPreviewStyle(style, { raw: true });

  function PageBuilderPreview(props) {
    var raw = props.entry.getIn(['data', 'sections']);
    var sections = raw && raw.toJS ? raw.toJS() : [];
    var nodes = [
      h('div', { className: 'pb-top', key: 'top' },
        h('div', null,
          h('small', null, 'WEBSITE STUDIO'),
          h('h2', { style: { margin: '5px 0 0', color: '#f8fafc' } }, 'Homepage structure')
        ),
        h('span', { className: 'pb-type' }, sections.length + ' SECTIONS')
      )
    ];

    sections.forEach(function (section, index) {
      var type = section.type || 'section';
      var label = type.replace(/_/g, ' ');
      var title = section.title || section.name || section.greeting || section.eyebrow || 'Untitled section';
      var description = section.description || section.tagline || section.caption || '';
      var children = [
        h('div', { className: 'pb-type', key: 'type' }, (index + 1) + ' / ' + label),
        h('h2', { key: 'title' }, title),
        description ? h('p', { key: 'description' }, description) : null
      ];
      var items = section.items || [];
      if (items.length) {
        children.push(h('div', { className: 'pb-items', key: 'items' },
          items.map(function (item, itemIndex) {
            return h('div', { className: 'pb-item', key: itemIndex },
              h('strong', null, item.title || item.value || item.label || 'Item'),
              h('span', null, item.description || item.detail || item.kicker || '')
            );
          })
        ));
      }
      nodes.push(h('section', { className: 'pb-section', key: index }, children));
    });

    if (!sections.length) {
      nodes.push(h('div', { className: 'pb-empty', key: 'empty' }, 'Add a section in the editor to begin building this page.'));
    }
    return h('div', { className: 'pb-preview' }, nodes);
  }

  // FIXED: The registration ID must match the file name defined in config.yml (home), not the collection name
  window.CMS.registerPreviewTemplate('home', PageBuilderPreview);
})();