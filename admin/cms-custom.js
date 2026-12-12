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


// Homepage visual canvas. The editable canvas lives in Decap's right preview pane;
// the left editor pane keeps the section list and property controls.
(function () {
  if (!window.CMS || !window.h || !window.createClass) return;
  var h = window.h;
  var createClass = window.createClass;
  var previewCss = [
    '.vbe-preview-shell{padding:14px;background:#0b1020;color:#e5e7eb;font-family:Inter,system-ui,sans-serif;min-height:100%}',
    '.vbe-preview-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 12px}',
    '.vbe-preview-top strong{font-size:11px;letter-spacing:1.4px;color:#93c5fd}',
    '.vbe-preview-actions{display:flex;gap:5px;flex-wrap:wrap}',
    '.vbe-preview-actions button{border:1px solid #344967;background:#15233b;color:#dbeafe;border-radius:7px;padding:7px 10px;cursor:pointer;font:12px system-ui,sans-serif}',
    '.vbe-preview-actions button.active{background:#1d4ed8;border-color:#3b82f6;color:#fff}',
    '.vbe-preview-viewport{margin:0 auto;max-width:100%;border:1px solid #263653;border-radius:10px;overflow:hidden;background:#0b1020;box-shadow:0 12px 35px #0005;transition:width .2s}',
    '.vbe-preview-viewport iframe{display:block;width:100%;height:calc(100vh - 245px);min-height:560px;border:0;background:#0b1020}',
    '@media(max-width:700px){.vbe-preview-shell{padding:8px}.vbe-preview-viewport iframe{height:620px;min-height:450px}}'
  ].join('');
  window.CMS.registerPreviewStyle(previewCss, { raw: true });

  var PageBuilderPreview = createClass({
    getInitialState: function () { return { view: 'desktop', selectedIndex: 0 }; },
    componentDidMount: function () {
      var self = this;
      this._host = window.parent && window.parent !== window ? window.parent : window;
      this._viewListener = function (event) {
        var next = event && event.detail && event.detail.view;
        if (['desktop', 'tablet', 'mobile'].indexOf(next) !== -1) self.setState({ view: next });
      };
      this._selectedListener = function (event) {
        var index = event && event.detail && event.detail.index;
        if (typeof index === 'number') self.setState({ selectedIndex: index });
      };
      this._host.addEventListener('vbe-preview-view', this._viewListener);
      this._host.addEventListener('vbe-selected-section', this._selectedListener);
      this.updateCanvas();
    },
    componentDidUpdate: function () { this.updateCanvas(); },
    componentWillUnmount: function () {
      if (this._viewListener && this._host) this._host.removeEventListener('vbe-preview-view', this._viewListener);
      if (this._selectedListener && this._host) this._host.removeEventListener('vbe-selected-section', this._selectedListener);
    },
    getSections: function () {
      var raw = this.props.entry && this.props.entry.getIn(['data', 'sections']);
      return raw && raw.toJS ? raw.toJS() : [];
    },
    updateCanvas: function () {
      var frame = this._frame;
      if (!frame || !frame.contentDocument) return;
      try {
        var doc = frame.contentDocument;
        var main = doc.querySelector('#main');
        if (!main) return;
        var host = this._host || (window.parent && window.parent !== window ? window.parent : window);
        var renderer = host.VBEPreview && host.VBEPreview.renderDraftSection;
        if (typeof renderer !== 'function') return;
        var sections = this.getSections();
        main.className = 'page-builder';
        main.innerHTML = sections.map(function (section, index) {
          return renderer(section, index, this.state.view);
        }, this).join('') || '<div class="container section"><p>Your page is empty. Add a section from the editor panel.</p></div>';
        var oldStyle = doc.getElementById('vbe-draft-preview-style');
        if (oldStyle) oldStyle.remove();
        var style = doc.createElement('style');
        style.id = 'vbe-draft-preview-style';
        style.textContent = '.page-builder-section{cursor:pointer;transition:outline .12s}.page-builder-section.vbe-selected{outline:3px solid #2563eb;outline-offset:-3px}.page-builder-section:hover{outline:2px dashed #60a5fa;outline-offset:-2px}';
        doc.head.appendChild(style);
        var selectedNode = main.querySelector('[data-vbe-section="' + this.state.selectedIndex + '"]');
        if (selectedNode) selectedNode.classList.add('vbe-selected');
        if (!main.__vbeClickBound) {
          main.addEventListener('click', function (event) {
            var node = event.target.closest('[data-vbe-section]');
            if (!node) return;
            event.preventDefault();
            event.stopPropagation();
            var index = Number(node.getAttribute('data-vbe-section'));
            if (isFinite(index) && host) {
              host.dispatchEvent(new host.CustomEvent('vbe-draft-select-section', { detail: { index: index } }));
            }
          }, true);
          main.__vbeClickBound = true;
        }
        main.querySelectorAll('a').forEach(function (link) {
          link.addEventListener('click', function (event) { event.preventDefault(); });
        });
      } catch (error) {
        console.warn('Visual page canvas could not be updated:', error);
      }
    },
    render: function () {
      var self = this;
      var sections = this.getSections();
      var width = this.state.view === 'mobile' ? '375px' : this.state.view === 'tablet' ? '768px' : '100%';
      return h('div', { className: 'vbe-preview-shell' },
        h('div', { className: 'vbe-preview-top' },
          h('strong', null, 'EDITABLE VISUAL CANVAS · ' + sections.length + ' SECTIONS'),
          h('div', { className: 'vbe-preview-actions' },
            ['desktop', 'tablet', 'mobile'].map(function (view) {
              return h('button', { type: 'button', key: view, className: self.state.view === view ? 'active' : '', onClick: function () { self.setState({ view: view }); var host = self._host || (window.parent && window.parent !== window ? window.parent : window); host.dispatchEvent(new host.CustomEvent('vbe-preview-view', { detail: { view: view } })); } }, view[0].toUpperCase() + view.slice(1));
            })
          )
        ),
        h('div', { className: 'vbe-preview-viewport', style: { width: width } },
          h('iframe', { ref: function (node) { self._frame = node; }, title: 'Editable homepage visual canvas', src: '/', onLoad: function () { self.updateCanvas(); }, sandbox: 'allow-same-origin' })
        )
      );
    }
  });

  window.CMS.registerPreviewTemplate('home', PageBuilderPreview);
})();


// Draft preview for the remaining Website Pages entries.
// These pages have different YAML schemas, so render their actual draft fields
// as page-specific content blocks instead of forcing them into the homepage schema.
(function () {
  if (!window.CMS || !window.h || !window.createClass) return;
  var h = window.h;
  var createClass = window.createClass;
  var css = [
    '.vbe-site-preview{padding:18px;background:#0b1020;color:#e5e7eb;min-height:100%;font-family:Inter,system-ui,sans-serif}',
    '.vbe-site-preview-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px}',
    '.vbe-site-preview-head strong{font-size:11px;letter-spacing:1.3px;color:#93c5fd}',
    '.vbe-site-preview-page{max-width:1100px;margin:0 auto;background:#f8fafc;color:#172033;min-height:65vh;border-radius:12px;overflow:hidden;box-shadow:0 12px 35px #0005}',
    '.vbe-site-preview-hero{padding:38px 7%;background:#111827;color:#f8fafc}',
    '.vbe-site-preview-hero small,.vbe-site-preview-kicker{color:#60a5fa;text-transform:uppercase;letter-spacing:1.2px;font-size:10px;font-weight:800}',
    '.vbe-site-preview-hero h1{font-size:clamp(25px,4vw,42px);margin:10px 0}',
    '.vbe-site-preview-hero p{color:#cbd5e1;max-width:760px;line-height:1.6}',
    '.vbe-site-preview-section{padding:24px 7%;border-bottom:1px solid #e2e8f0}',
    '.vbe-site-preview-section h2{font-size:21px;margin:5px 0 12px}',
    '.vbe-site-preview-section p{line-height:1.6;color:#475569;white-space:pre-wrap}',
    '.vbe-site-preview-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-top:12px}',
    '.vbe-site-preview-item{padding:13px;border:1px solid #dbe3ef;border-radius:9px;background:white}',
    '.vbe-site-preview-item b{display:block;margin-bottom:5px}.vbe-site-preview-item span{font-size:12px;color:#64748b;white-space:pre-wrap}',
    '.vbe-site-preview-empty{padding:30px;color:#64748b;text-align:center}',
    '@media(max-width:650px){.vbe-site-preview{padding:8px}.vbe-site-preview-hero,.vbe-site-preview-section{padding:22px 18px}}'
  ].join('');
  window.CMS.registerPreviewStyle(css, { raw: true });

  function toPlain(value) {
    if (value && typeof value.toJS === 'function') return value.toJS();
    return value;
  }
  function text(value) {
    if (value == null || typeof value === 'boolean') return '';
    if (Array.isArray(value)) return value.map(text).filter(Boolean).join(' · ');
    if (typeof value === 'object') return '';
    return String(value);
  }
  function titleCase(value) {
    return String(value || '').replace(/_/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }
  function itemCard(item, index) {
    if (item == null) return null;
    if (typeof item !== 'object') return h('div', { className: 'vbe-site-preview-item', key: index }, h('span', null, text(item)));
    var entries = Object.keys(item).filter(function (key) { return text(item[key]) !== ''; });
    var heading = item.title || item.name || item.label || item.question || item.category || item.period || item.number || ('Item ' + (index + 1));
    var body = entries.filter(function (key) { return key !== 'title' && key !== 'name' && key !== 'label' && key !== 'question' && key !== 'category' && key !== 'period' && key !== 'number'; })
      .map(function (key) { return titleCase(key) + ': ' + text(item[key]); }).join(' · ');
    return h('div', { className: 'vbe-site-preview-item', key: index },
      h('b', null, text(heading)),
      body ? h('span', null, body) : null);
  }
  function PageDraftPreview(props) {
    var data = toPlain(props.entry && props.entry.get('data')) || {};
    var pageName = (props.entry && props.entry.get('slug')) || 'Website page';
    var hero = data.hero || {};
    var heroTitle = [hero.title || hero.greeting, hero.highlight || hero.name, hero.tagline].filter(Boolean).join(' ');
    var heroDescription = hero.lead || hero.description || '';
    var blocks = Object.keys(data).filter(function (key) {
      return key !== 'title' && key !== 'description' && key !== 'hero' && data[key] != null;
    });
    return h('div', { className: 'vbe-site-preview' },
      h('div', { className: 'vbe-site-preview-head' },
        h('strong', null, 'WEBSITE PAGE · LIVE DRAFT CONTENT'),
        h('span', { style: { color: '#94a3b8', fontSize: '11px' } }, titleCase(pageName))),
      h('div', { className: 'vbe-site-preview-page' },
        h('header', { className: 'vbe-site-preview-hero' },
          h('small', null, text(hero.eyebrow) || titleCase(pageName)),
          h('h1', null, heroTitle || text(data.title) || titleCase(pageName)),
          heroDescription ? h('p', null, text(heroDescription)) : null),
        blocks.length ? blocks.map(function (key) {
          var value = data[key];
          var object = value && typeof value === 'object' && !Array.isArray(value);
          var heading = object ? (value.title || value.heading || value.eyebrow || titleCase(key)) : titleCase(key);
          var description = object ? (value.description || value.lead || value.note || '') : '';
          var list = Array.isArray(value) ? value : object ? (value.items || value.steps || value.paragraphs || value.groups || []) : [];
          var scalarLines = object ? Object.keys(value).filter(function (field) {
            return !['title','heading','eyebrow','description','lead','note','items','steps','paragraphs','groups','buttons','button'].includes(field) && text(value[field]);
          }).map(function (field) { return titleCase(field) + ': ' + text(value[field]); }) : [];
          return h('section', { className: 'vbe-site-preview-section', key: key },
            h('div', { className: 'vbe-site-preview-kicker' }, titleCase(key)),
            h('h2', null, text(heading)),
            description ? h('p', null, text(description)) : null,
            scalarLines.length ? h('p', null, scalarLines.join(' · ')) : null,
            list.length ? h('div', { className: 'vbe-site-preview-grid' }, list.map(itemCard)) : null,
            !list.length && !scalarLines.length && !description && !object ? h('p', null, text(value)) : null);
        }) : h('div', { className: 'vbe-site-preview-empty' }, 'Add page content in the editor to see it here.'))));
  }
  window.CMS.registerPreviewTemplate('site_pages', PageDraftPreview);
})();
