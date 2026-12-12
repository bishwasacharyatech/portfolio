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
