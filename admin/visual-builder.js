/* Visual Website Editor for Decap CMS.
 * Keeps page data in the existing YAML content files.
 */
(function () {
  'use strict';
  if (!window.CMS || !window.h || !window.createClass) {
    console.error('Visual Website Editor: Decap CMS widget APIs are unavailable.');
    return;
  }

  // Decap CMS exposes h/createClass, but does not expose its React runtime.
  // Run the existing hook-style renderer inside a Decap-compatible class
  // component so state/effects use the CMS's own React renderer.
  var h = window.h;
  var createClass = window.createClass;
  var Immutable = window.Immutable;
  var currentInstance = null;
  var hookCursor = 0;
  var React = {
    createElement: h,
    Fragment: function VBEFragment(props) { return h('div', {style:{display:'contents'}}, props.children); },
    useState: function(initialValue) {
      var instance = currentInstance;
      var index = hookCursor++;
      var hooks = instance.__hookState || (instance.__hookState = []);
      if (!(index in hooks)) hooks[index] = typeof initialValue === 'function' ? initialValue() : initialValue;
      var setValue = function(nextValue) {
        instance.setState(function() {
          var nextHooks = (instance.__hookState || []).slice();
          nextHooks[index] = typeof nextValue === 'function' ? nextValue(nextHooks[index]) : nextValue;
          instance.__hookState = nextHooks;
          return { __hookRevision: (instance.state.__hookRevision || 0) + 1 };
        });
      };
      return [hooks[index], setValue];
    },
    useRef: function(initialValue) {
      var instance = currentInstance;
      var index = hookCursor++;
      var hooks = instance.__hookState || (instance.__hookState = []);
      if (!(index in hooks)) hooks[index] = { current: initialValue };
      return hooks[index];
    },
    useEffect: function(effect, dependencies) {
      var instance = currentInstance;
      var index = hookCursor++;
      var hooks = instance.__hookState || (instance.__hookState = []);
      var previous = hooks[index];
      var changed = !previous || !dependencies || dependencies.some(function(value, i) {
        return !previous.dependencies || previous.dependencies[i] !== value;
      }) || (previous && previous.dependencies && previous.dependencies.length !== dependencies.length);
      if (changed) {
        var record = { dependencies: dependencies ? dependencies.slice() : null, cleanup: previous && previous.cleanup };
        hooks[index] = record;
        instance.__pendingEffects.push(function() {
          if (typeof record.cleanup === 'function') record.cleanup();
          record.cleanup = effect();
        });
      }
    }
  };
  var useState = React.useState;

  function plain(value) {
    if (value && typeof value.toJS === 'function') return value.toJS();
    return value || [];
  }
  function saveValue(value, onChange) {
    onChange(Immutable && Immutable.fromJS ? Immutable.fromJS(value) : value);
  }

  var sectionTypes = [
    ['hero', 'Hero', 'Intro with image and buttons'],
    ['feature_cards', 'Feature cards', 'Cards in a responsive grid'],
    ['certificate_list', 'Certificates', 'Featured certificates from your collection'],
    ['cta', 'Call to action', 'A highlighted contact or action panel'],
    ['text', 'Text content', 'Rich text and headings'],
    ['image_banner', 'Image banner', 'Wide image with caption'],
    ['stats', 'Statistics', 'Numbers and short explanations'],
    ['timeline', 'Timeline', 'Milestones and learning progress'],
    ['testimonials', 'Testimonials', 'Quotes and attribution'],
    ['faq', 'FAQ', 'Questions and answers'],
    ['logo_grid', 'Logo / tool grid', 'A grid of tools, platforms or technologies'],
    ['gallery', 'Image gallery', 'A responsive image collection'],
    ['component', 'Reusable component', 'Place a shared component from the global library']
  ];

  var fields = {
    hero: [
      ['eyebrow','Small heading'],['greeting','Greeting'],['name','Name'],['tagline','Tagline'],
      ['description','Introduction','textarea'],['photo','Profile image','image'],['photo_alt','Image alt text'],
      ['photo_caption','Image caption'],['primary_label','Primary button text'],['primary_url','Primary button URL','url'],
      ['secondary_label','Secondary button text'],['secondary_url','Secondary button URL','url'],
      ['status','Availability'],['location','Location'],['education','Education']
    ],
    feature_cards: [['eyebrow','Small heading'],['title','Heading'],['highlight','Highlighted heading'],['description','Description','textarea']],
    certificate_list: [['eyebrow','Small heading'],['title','Heading'],['highlight','Highlighted heading'],['button_label','Button text'],['button_url','Button URL','url']],
    cta: [['eyebrow','Small heading'],['title','Heading'],['description','Description','textarea'],['button_label','Button text'],['button_url','Button URL','url']],
    text: [['eyebrow','Small heading'],['title','Heading'],['body','Body (Markdown)','textarea']],
    image_banner: [['image','Image','image'],['alt','Alt text'],['caption','Caption']],
    stats: [['title','Heading']],
    timeline: [['eyebrow','Small heading'],['title','Heading']],
    testimonials: [['eyebrow','Small heading'],['title','Heading'],['description','Description','textarea']],
    faq: [['eyebrow','Small heading'],['title','Heading'],['description','Description','textarea']],
    logo_grid: [['eyebrow','Small heading'],['title','Heading'],['description','Description','textarea']],
    gallery: [['eyebrow','Small heading'],['title','Heading'],['description','Description','textarea']],
    component: [['component_id','Choose a reusable component','component']]
  };

  var itemFields = {
    feature_cards: [['icon','Icon'],['kicker','Small label'],['title','Card title'],['description','Description','textarea']],
    stats: [['label','Label'],['value','Value'],['description','Description']],
    timeline: [['period','Period'],['title','Title'],['description','Description','textarea']],
    testimonials: [['quote','Quote','textarea'],['name','Person'],['role','Role / organization']],
    faq: [['question','Question'],['answer','Answer','textarea']],
    logo_grid: [['name','Name'],['detail','Short detail'],['icon','Icon / emoji']],
    gallery: [['image','Image','image'],['alt','Alt text'],['caption','Caption']]
  };

  function defaults(type) {
    var base = { type: type, enabled: true, style: {} };
    if (type === 'hero') return Object.assign(base,{ greeting:"Hi, I'm",name:'Your name',tagline:'Your headline',description:'Write a short introduction.' });
    if (type === 'feature_cards') return Object.assign(base,{title:'What I do',items:[{title:'First feature',description:'Describe it.'}]});
    if (type === 'certificate_list') return Object.assign(base,{title:'Certificates'});
    if (type === 'cta') return Object.assign(base,{title:'Let’s work together',description:'Add a short message.',button_label:'Contact me',button_url:'contact.html'});
    if (type === 'text') return Object.assign(base,{title:'Section heading',body:'Write your content here.'});
    if (type === 'image_banner') return Object.assign(base,{image:'',alt:'',caption:''});
    if (type === 'component') return Object.assign(base,{component_id:''});
    if (type === 'stats') return Object.assign(base,{title:'By the numbers',items:[{label:'Projects',value:'0',description:'Add a description'}]});
    if (type === 'timeline') return Object.assign(base,{title:'My journey',items:[{period:'2026',title:'Milestone',description:'Describe this milestone.'}]});
    if (type === 'testimonials') return Object.assign(base,{title:'What people say',items:[{quote:'Add a testimonial.',name:'Name',role:'Role'}]});
    if (type === 'faq') return Object.assign(base,{title:'Frequently asked questions',items:[{question:'Your question?',answer:'Your answer.'}]});
    if (type === 'logo_grid') return Object.assign(base,{title:'Tools and technologies',items:[{name:'Linux',detail:'Operating system',icon:'⌘'}]});
    return Object.assign(base,{title:'Gallery',items:[{image:'',alt:'',caption:''}]});
  }

  function injectStyles() {
    if (document.getElementById('visual-builder-styles')) return;
    var css = [
      '.vbe-fragment{display:contents}',
      '.vbe{display:grid;grid-template-columns:minmax(0,1fr) 420px;min-height:760px;background:#0b1020;color:#e5e7eb;border:1px solid #263653;border-radius:14px;overflow:visible;font:13px/1.5 Inter,system-ui,sans-serif}',
      '.vbe-inspector{grid-column:2;border-left:1px solid #263653;max-height:calc(100vh - 150px);overflow:auto}',
      '.vbe-main{position:relative;grid-column:1;grid-row:1;z-index:1;width:auto;min-width:0;overflow:auto;border:0;box-shadow:none}',
      '.vbe-frame{width:100%!important;min-height:0!important;height:calc(100vh - 190px);overflow:auto}',
      '.vbe-frame iframe{height:calc(100vh - 235px)!important}',
      '.vbe *{box-sizing:border-box}.vbe button,.vbe input,.vbe textarea,.vbe select{font:inherit}.vbe button{cursor:pointer}',
      '.vbe-side,.vbe-inspector{grid-column:2;padding:16px;background:#101a2d;min-width:0}.vbe-side{border-left:1px solid #263653}.vbe-inspector{border-left:1px solid #263653}',
      '.vbe-label{font-size:10px;letter-spacing:1.4px;color:#8ea6c6;font-weight:800;text-transform:uppercase;margin:0 0 12px}',
      '.vbe-section-list{display:flex;flex-direction:column;gap:7px}.vbe-section-row{display:flex;gap:5px;align-items:center;padding:8px;border:1px solid #293b59;border-radius:9px;background:#14213a}',
      '.vbe-section-row.active{border-color:#60a5fa;background:#172d50}.vbe-pick{flex:1;text-align:left;background:none;border:0;color:#e5e7eb;padding:3px}.vbe-row-actions{display:flex;gap:2px}.vbe-row-actions button{border:0;background:transparent;color:#9fb2cc;padding:4px}',
      '.vbe-add{margin-top:14px;width:100%;padding:9px;border:1px dashed #466187;border-radius:9px;background:#14213a;color:#bfdbfe}',
      '.vbe-main{padding:14px;min-width:0;background:#0b1220}.vbe-toolbar{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:12px}',
      '.vbe-toolbar button,.vbe-action{border:1px solid #344967;background:#15233b;color:#dbeafe;border-radius:7px;padding:7px 10px}.vbe-toolbar button.active{background:#1d4ed8;border-color:#3b82f6;color:white}',
      '.vbe-frame{margin:0 auto;background:#f7f9fc;color:#172033;min-height:650px;border-radius:9px;overflow:hidden;box-shadow:0 12px 35px #0005;transition:width .2s;max-width:100%}',
      '.vbe-canvas-head{padding:30px 24px;background:#111827;color:#f8fafc}.vbe-canvas-head small{color:#93c5fd;letter-spacing:1px;text-transform:uppercase}.vbe-canvas-head h2{font-size:26px;margin:8px 0}.vbe-canvas-head p{color:#cbd5e1;margin:0}',
      '.vbe-canvas-section{position:relative;margin:12px;padding:22px;border:1px solid #e2e8f0;border-radius:10px;background:white;color:#172033;min-height:90px;cursor:pointer}',
      '.vbe-canvas-section.selected{outline:2px solid #2563eb;outline-offset:1px}.vbe-canvas-section.disabled{opacity:.45}.vbe-canvas-section h3{margin:5px 0 8px;font-size:18px}.vbe-canvas-section p{margin:4px 0;color:#64748b;line-height:1.5}',
      '.vbe-canvas-tag{font-size:9px;letter-spacing:1px;text-transform:uppercase;color:#2563eb;font-weight:800}.vbe-canvas-items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}.vbe-canvas-item{padding:12px;border:1px solid #e2e8f0;border-radius:7px;background:#f8fafc;min-width:0;cursor:grab}.vbe-canvas-item:active{cursor:grabbing}.vbe-canvas-item.selected{outline:2px solid #2563eb;background:#eff6ff}.vbe-canvas-item b{display:block}.vbe-canvas-item span{display:block;color:#64748b;font-size:11px;margin-top:4px}.vbe-canvas-item small{display:block;color:#2563eb;font-size:9px;margin-top:8px}',
      '.vbe-field{display:block;margin:0 0 12px}.vbe-field span{display:block;font-size:11px;color:#b8c8df;margin-bottom:5px}.vbe-field input,.vbe-field textarea,.vbe-field select{width:100%;padding:8px 9px;border:1px solid #354967;border-radius:7px;background:#0b1425;color:#f1f5f9;outline:none}.vbe-field textarea{min-height:76px;resize:vertical}.vbe-field input:focus,.vbe-field textarea:focus{border-color:#60a5fa}',
      '.vbe-inspector h3{font-size:14px;margin:0 0 14px}.vbe-muted{font-size:11px;color:#8ea3bf}.vbe-item-edit{border:1px solid #293b59;border-radius:8px;padding:10px;margin:10px 0}.vbe-danger{color:#fecaca!important;border-color:#7f1d1d!important}.vbe-empty{padding:28px;text-align:center;color:#94a3b8;border:1px dashed #3a4d6c;border-radius:9px}',
      '.vbe-check{display:flex;align-items:center;gap:8px;margin:10px 0;color:#cbd5e1}.vbe-check input{accent-color:#3b82f6}',
      '@media(max-width:1050px){.vbe{grid-template-columns:minmax(0,1fr) 360px}.vbe-main{grid-column:1;grid-row:1;position:relative;width:auto;min-width:0;max-height:none}.vbe-side,.vbe-inspector{grid-column:2}.vbe-frame{height:650px}.vbe-frame iframe{height:600px!important}}',
      '@media(max-width:650px){.vbe{display:flex;flex-direction:column}.vbe-main{order:1}.vbe-side{order:2}.vbe-inspector{order:3}.vbe-side,.vbe-inspector{border:0;border-bottom:1px solid #263653;grid-column:auto}.vbe-section-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.vbe-canvas-items{grid-template-columns:repeat(2,minmax(0,1fr))}.vbe-frame{min-height:450px;height:450px}.vbe-frame iframe{height:400px!important}}'
    ].join('');
    var style = document.createElement('style'); style.id = 'visual-builder-styles'; style.textContent = css; document.head.appendChild(style);
  }


  function escapePreview(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function(ch) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }
  function renderDraftSection(section, index, view) {
    var s = section || {}, items = Array.isArray(s.items) ? s.items : [];
    var e = escapePreview, style = Object.assign({}, s.style || {});
    if (view && view !== 'desktop') {
      ['width','maxWidth','minHeight','padding','margin','fontSize','lineHeight','letterSpacing'].forEach(function(key) {
        var responsiveKey = view + key.charAt(0).toUpperCase() + key.slice(1);
        if (style[responsiveKey] !== undefined && style[responsiveKey] !== '') style[key] = style[responsiveKey];
      });
    }
    function safeCssValue(value) {
      var text = String(value == null ? '' : value).trim();
      if (!text || /[;{}<>"'()]/.test(text) || text.indexOf(String.fromCharCode(92)) !== -1 || /[\\r\\n]/.test(text) || /(?:url|expression|javascript|@import)/i.test(text)) return null;
      return text;
    }
    var inline = ['background','color','textAlign','borderRadius','width','maxWidth','minHeight','padding','margin','position','top','zIndex','fontSize','fontWeight','lineHeight','letterSpacing','boxShadow','opacity']
      .filter(function(k){return safeCssValue(style[k]) !== null;})
      .map(function(k){return (k === 'textAlign' ? 'text-align' : k === 'borderRadius' ? 'border-radius' : k === 'maxWidth' ? 'max-width' : k === 'minHeight' ? 'min-height' : k === 'zIndex' ? 'z-index' : k.replace(/[A-Z]/g,function(c){return '-'+c.toLowerCase();}))+':'+e(safeCssValue(style[k]));}).join(';');
    var out = '', cards = function(list, fn){return '<div class="grid grid-3">'+list.map(fn).join('')+'</div>';};
    var heading = function(){return '<div class="section-head reveal"><div>'+(s.eyebrow?'<div class="eyebrow">'+e(s.eyebrow)+'</div>':'')+(s.title?'<h2>'+e(s.title)+' '+(s.highlight?'<span class="accent">'+e(s.highlight)+'</span>':'')+'</h2>':'')+'</div>'+(s.description?'<p>'+e(s.description)+'</p>':'')+'</div>';};
    if (s.enabled === false) return '';
    switch(s.type) {
      case 'hero':
        out='<section class="container hero"><div class="hero-copy"><div class="eyebrow">'+e(s.eyebrow)+'</div><h1>'+e(s.greeting)+' <span class="gradient-text">'+e(s.name)+'</span><span>'+e(s.tagline)+'</span></h1><p class="lead">'+e(s.description)+'</p><div class="hero-actions">'+(s.primary_url?'<a class="btn btn-primary" href="'+e(s.primary_url)+'">'+e(s.primary_label||'Learn more')+'</a>':'')+(s.secondary_url?'<a class="btn btn-secondary" href="'+e(s.secondary_url)+'">'+e(s.secondary_label||'Learn more')+'</a>':'')+'</div><div class="hero-meta">'+(s.status?'<span><i class="status-dot"></i>'+e(s.status)+'</span>':'')+(s.location?'<span>⌖ '+e(s.location)+'</span>':'')+(s.education?'<span>⌘ '+e(s.education)+'</span>':'')+'</div></div>'+(s.photo?'<figure class="hero-photo"><img src="'+e(s.photo)+'" alt="'+e(s.photo_alt)+'"><figcaption class="hero-photo-badge">'+e(s.photo_caption)+'</figcaption></figure>':'')+'</section>'; break;
      case 'feature_cards':
        out='<section class="section section-tight"><div class="container">'+heading()+cards(items,function(it){return '<article class="card reveal"><div class="card-icon">'+e(it.icon)+'</div><div class="card-kicker">'+e(it.kicker)+'</div><h3>'+e(it.title)+'</h3><p>'+e(it.description)+'</p></article>';})+'</div></section>'; break;
      case 'certificate_list':
        out='<section class="section"><div class="container">'+heading()+'<div class="card certificate-card"><div class="certificate-info"><h3>Featured certificates</h3><p>Certificate records are shown from your Certificates collection on the published page.</p><a class="btn btn-secondary btn-small" href="certifications.html">'+e(s.button_label||'View all')+'</a></div></div></div></section>'; break;
      case 'cta':
        out='<section class="section section-tight"><div class="container"><div class="card reveal cta-row"><div><div class="eyebrow">'+e(s.eyebrow)+'</div><h2 class="cta-title">'+e(s.title)+'</h2><p class="muted cta-text">'+e(s.description)+'</p></div><a class="btn btn-primary" href="'+e(s.button_url||'contact.html')+'">'+e(s.button_label||'Contact')+'</a></div></div></section>'; break;
      case 'text':
        out='<section class="section"><div class="container prose">'+(s.eyebrow?'<div class="eyebrow">'+e(s.eyebrow)+'</div>':'')+'<h2>'+e(s.title)+'</h2><p>'+e(s.body).replace(/\n/g,'<br>')+'</p></div></section>'; break;
      case 'image_banner':
        out='<section class="section"><div class="container"><figure class="card" style="padding:0;overflow:hidden">'+(s.image?'<img src="'+e(s.image)+'" alt="'+e(s.alt)+'" style="display:block;width:100%;max-height:560px;object-fit:cover">':'')+'<figcaption style="padding:16px 20px">'+e(s.caption)+'</figcaption></figure></div></section>'; break;
      case 'stats':
        out='<section class="section section-tight"><div class="container"><h2>'+e(s.title)+'</h2>'+cards(items,function(it){return '<article class="card"><div class="card-kicker">'+e(it.label)+'</div><h3>'+e(it.value)+'</h3><p>'+e(it.description)+'</p></article>';})+'</div></section>'; break;
      case 'timeline':        out='<section class="section"><div class="container"><div class="eyebrow">'+e(s.eyebrow)+'</div><h2>'+e(s.title)+'</h2><div class="timeline">'+items.map(function(it){return '<article class="timeline-item"><div class="card-kicker">'+e(it.period)+'</div><h3>'+e(it.title)+'</h3><p>'+e(it.description)+'</p></article>';}).join('')+'</div></div></section>'; break;
      case 'testimonials':
        out='<section class="section"><div class="container"><div class="eyebrow">'+e(s.eyebrow)+'</div><h2>'+e(s.title)+'</h2>'+cards(items,function(it){return '<article class="card"><p>“'+e(it.quote)+'”</p><h3>'+e(it.name)+'</h3><span class="card-kicker">'+e(it.role)+'</span></article>';})+'</div></section>'; break;
      case 'faq':
        out='<section class="section"><div class="container"><div class="eyebrow">'+e(s.eyebrow)+'</div><h2>'+e(s.title)+'</h2>'+items.map(function(it){return '<details class="card" style="margin:12px 0;padding:18px"><summary><strong>'+e(it.question)+'</strong></summary><p>'+e(it.answer)+'</p></details>';}).join('')+'</div></section>'; break;
      case 'logo_grid':
        out='<section class="section section-tight"><div class="container"><div class="eyebrow">'+e(s.eyebrow)+'</div><h2>'+e(s.title)+'</h2><p>'+e(s.description)+'</p>'+cards(items,function(it){return '<article class="card"><div class="card-icon">'+e(it.icon)+'</div><h3>'+e(it.name)+'</h3><p>'+e(it.detail)+'</p></article>';})+'</div></section>'; break;
      case 'gallery':
        out='<section class="section"><div class="container"><div class="eyebrow">'+e(s.eyebrow)+'</div><h2>'+e(s.title)+'</h2><p>'+e(s.description)+'</p>'+cards(items,function(it){return '<figure class="card" style="padding:0;overflow:hidden">'+(it.image?'<img src="'+e(it.image)+'" alt="'+e(it.alt)+'" style="display:block;width:100%;height:auto">':'')+'<figcaption style="padding:12px">'+e(it.caption)+'</figcaption></figure>';})+'</div></section>'; break;
      case 'component':
        out='<section class="section"><div class="container"><div class="card"><h2>Reusable component</h2><p>'+e(s.component_id||'Choose a component in the inspector.')+'</p></div></div></section>'; break;
      default: out='<section class="section"><div class="container"><p>'+e(s.title||s.type||'Section')+'</p></div></section>';
    }
    return '<div class="page-builder-section page-builder-section-'+index+'" data-vbe-section="'+index+'" style="'+inline+'">'+out+'</div>';
  }

  function VisualBuilderControl(props) {
    injectStyles();
    var sections = plain(props.value);
    if (!Array.isArray(sections)) sections = [];
    var state = useState(0), selected = state[0], setSelected = state[1];
    var viewState = useState('desktop'), view = viewState[0], setView = viewState[1];
    var dragState = useState(null), dragIndex = dragState[0], setDragIndex = dragState[1];
    var itemState = useState(null), selectedItem = itemState[0], setSelectedItem = itemState[1];
    var itemDragState = useState(null), itemDragIndex = itemDragState[0], setItemDragIndex = itemDragState[1];
    var componentOptionsState = useState([]), componentOptions = componentOptionsState[0], setComponentOptions = componentOptionsState[1];
    var componentStatusState = useState('loading'), componentStatus = componentStatusState[0], setComponentStatus = componentStatusState[1];
    var componentSearchState = useState(''), componentSearch = componentSearchState[0], setComponentSearch = componentSearchState[1];
    React.useEffect(function() {
      var cancelled = false;
      var manifestUrl = new URL('../assets/data/reusable-components.json', window.location.href).toString();
      fetch(manifestUrl, { credentials: 'same-origin', cache: 'no-store' })
        .then(function(response) {
          if (!response.ok) throw new Error('Could not load the component library.');
          return response.json();
        })
        .then(function(payload) {
          if (cancelled) return;
          var list = payload && Array.isArray(payload.components) ? payload.components : [];
          list = list.filter(function(item) {
            return item && typeof item.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.id);
          }).sort(function(a,b) { return String(a.name || a.title || a.id).localeCompare(String(b.name || b.title || b.id)); });
          setComponentOptions(list);
          setComponentStatus('ready');
        })
        .catch(function() {
          if (!cancelled) setComponentStatus('error');
        });
      return function() { cancelled = true; };
    }, []);
    var historyTimer = React.useRef(null);
    var undoState = useState([]), undoStack = undoState[0], setUndoStack = undoState[1];
    var redoState = useState([]), redoStack = redoState[0], setRedoStack = redoState[1];
    var active = sections[selected] || null;
    var previewFrame = React.useRef(null);
    var previewReadyState = useState(false), previewReady = previewReadyState[0], setPreviewReady = previewReadyState[1];
    function updateLivePreview() {
      var frame = previewFrame.current;
      if (!frame || !previewReady) return;
      try {
        var doc = frame.contentDocument;
        var main = doc && doc.querySelector('#main');
        if (!main) return;
        main.className = 'page-builder';
        main.innerHTML = sections.map(function(section,index){return renderDraftSection(section,index,view);}).join('') || '<div class="container section"><p>Your page is empty. Add a section from the left panel.</p></div>';
        var oldStyle = doc.getElementById('vbe-draft-preview-style');
        if (oldStyle) oldStyle.remove();
        var style = doc.createElement('style');
        style.id = 'vbe-draft-preview-style';
        style.textContent = '.page-builder-section{cursor:pointer;transition:outline .12s}.page-builder-section.vbe-selected{outline:3px solid #2563eb;outline-offset:-3px}.page-builder-section:hover{outline:2px dashed #60a5fa;outline-offset:-2px}';
        doc.head.appendChild(style);
        var selectedNode = main.querySelector('[data-vbe-section="'+selected+'"]');
        if (selectedNode) selectedNode.classList.add('vbe-selected');
        if (!main.__vbeClickBound) {
          main.addEventListener('click', function(event) {
            var node = event.target.closest('[data-vbe-section]');
            if (!node) return;
            event.preventDefault();
            event.stopPropagation();
            var index = Number(node.getAttribute('data-vbe-section'));
            if (isFinite(index)) {
              var event = new CustomEvent('vbe-draft-select-section', {detail:{index:index}});
              window.dispatchEvent(event);
            }
          }, true);
          main.__vbeClickBound = true;
        }
        main.querySelectorAll('a').forEach(function(link){link.addEventListener('click',function(event){event.preventDefault();});});
      } catch (error) {
        console.warn('Visual page preview could not be updated:', error);
      }
    }
    React.useEffect(function(){
      function selectDraftSection(event) {
        if (event.detail && typeof event.detail.index === 'number') { setSelected(event.detail.index); setSelectedItem(null); }
      }
      window.addEventListener('vbe-draft-select-section', selectDraftSection);
      return function(){ window.removeEventListener('vbe-draft-select-section', selectDraftSection); };
    }, []);
    React.useEffect(function(){ updateLivePreview(); }, [sections, selected, previewReady, view]);


    var historySections = React.useRef(sections), historyUndo = React.useRef(undoStack), historyRedo = React.useRef(redoStack);
    historySections.current = sections; historyUndo.current = undoStack; historyRedo.current = redoStack;
    function commit(next) {
      if (!historyTimer.current) { var nextUndo = historyUndo.current.concat([historySections.current]).slice(-50); historyUndo.current = nextUndo; setUndoStack(nextUndo); }
      if (historyTimer.current) clearTimeout(historyTimer.current);
      historyTimer.current = setTimeout(function(){ historyTimer.current = null; }, 650);
      historyRedo.current = []; setRedoStack([]); historySections.current = next; saveValue(next, props.onChange);
    }
    function undo() {
      var stack = historyUndo.current; if (!stack.length) return;
      if (historyTimer.current) { clearTimeout(historyTimer.current); historyTimer.current = null; }
      var previous = stack[stack.length - 1], current = historySections.current;
      historyUndo.current = stack.slice(0, -1); setUndoStack(historyUndo.current);
      historyRedo.current = historyRedo.current.concat([current]).slice(-50); setRedoStack(historyRedo.current);
      historySections.current = previous; setSelectedItem(null); saveValue(previous, props.onChange);
    }
    function redo() {
      var stack = historyRedo.current; if (!stack.length) return;
      if (historyTimer.current) { clearTimeout(historyTimer.current); historyTimer.current = null; }
      var next = stack[stack.length - 1], current = historySections.current;
      historyRedo.current = stack.slice(0, -1); setRedoStack(historyRedo.current);
      historyUndo.current = historyUndo.current.concat([current]).slice(-50); setUndoStack(historyUndo.current);
      historySections.current = next; setSelectedItem(null); saveValue(next, props.onChange);
    }
    function patch(index, key, value) {
      var next = sections.map(function (s,i) { return i === index ? Object.assign({},s,(function(){var o={};o[key]=value;return o;})()) : s; });
      commit(next);
    }
    function responsiveStyleKey(key) {
      var responsiveKeys = ['width','maxWidth','minHeight','padding','margin','fontSize','lineHeight','letterSpacing'];
      return view !== 'desktop' && responsiveKeys.indexOf(key) !== -1
        ? view + key.charAt(0).toUpperCase() + key.slice(1)
        : key;
    }
    function styleValue(key) {
      var style = active && active.style || {};
      var responsiveKey = responsiveStyleKey(key);
      return style[responsiveKey] !== undefined && style[responsiveKey] !== '' ? style[responsiveKey] : (style[key] || '');
    }
    function patchStyle(key,value) {
      if (!active) return;
      var targetKey = responsiveStyleKey(key);
      patch(selected,'style',Object.assign({},active.style || {},(function(){var o={};o[targetKey]=value;return o;})()));
    }
    function previewStyle(section) {
      var result = Object.assign({}, section.style || {});
      var keys = ['width','maxWidth','minHeight','padding','margin','fontSize','lineHeight','letterSpacing'];
      if (view !== 'desktop') {
        keys.forEach(function(key) {
          var responsiveKey = view + key.charAt(0).toUpperCase() + key.slice(1);
          if (result[responsiveKey] !== undefined && result[responsiveKey] !== '') result[key] = result[responsiveKey];
        });
      }
      keys.forEach(function(key) {
        delete result['tablet' + key.charAt(0).toUpperCase() + key.slice(1)];
        delete result['mobile' + key.charAt(0).toUpperCase() + key.slice(1)];
      });
      return result;
    }
    function add(type) { var next=sections.concat([defaults(type)]); commit(next); setSelected(next.length-1); setSelectedItem(null); }
    function remove(index) { var next=sections.filter(function(_,i){return i!==index;});commit(next);setSelected(Math.max(0,Math.min(index,next.length-1)));setSelectedItem(null); }
    function move(from,to) { if(to<0||to>=sections.length)return;var next=sections.slice();var item=next.splice(from,1)[0];next.splice(to,0,item);commit(next);setSelected(to);setSelectedItem(null); }
    function duplicate(index) { var next=sections.slice();next.splice(index+1,0,JSON.parse(JSON.stringify(sections[index])));commit(next);setSelected(index+1);setSelectedItem(null); }
    function itemPatch(index,itemIndex,key,value) { var items=(sections[index].items||[]).map(function(it,i){return i===itemIndex?Object.assign({},it,(function(){var o={};o[key]=value;return o;})()):it;});patch(index,'items',items); }
    function itemAdd(index) { var type=sections[index].type;var schema=itemFields[type]||[];var item={};schema.forEach(function(f){item[f[0]]='';});var next=(sections[index].items||[]).concat([item]);patch(index,'items',next);setSelectedItem(next.length-1); }
    function itemRemove(index,itemIndex) { patch(index,'items',(sections[index].items||[]).filter(function(_,i){return i!==itemIndex;}));setSelectedItem(null); }
    function itemMove(index,from,to) { var items=(sections[index].items||[]).slice();if(to<0||to>=items.length)return;var item=items.splice(from,1)[0];items.splice(to,0,item);patch(index,'items',items);setSelectedItem(to); }
    function itemDuplicate(index,itemIndex) { var items=(sections[index].items||[]).slice();items.splice(itemIndex+1,0,JSON.parse(JSON.stringify(items[itemIndex])));patch(index,'items',items);setSelectedItem(itemIndex+1); }

    function fieldControl(field, value, onValue) {
      var key=field[0], label=field[1], kind=field[2]||'text';
      var inputProps={value:value==null?'':value,onChange:function(e){onValue(e.target.value);}};
      if (kind === 'component') {
        var query = componentSearch.trim().toLowerCase();
        var filtered = componentOptions.filter(function(item) {
          return [item.id,item.name,item.title,item.type].join(' ').toLowerCase().indexOf(query) !== -1;
        });
        var currentComponent = componentOptions.filter(function(item) { return item.id === value; })[0];
        var visibleOptions = filtered.slice();
        if (currentComponent && !filtered.some(function(item) { return item.id === value; })) {
          visibleOptions.unshift(currentComponent);
        }
        return h('div',{className:'vbe-field',key:key},
          h('span',null,label),
          h('input',{type:'search',value:componentSearch,placeholder:'Search published components…',onChange:function(e){setComponentSearch(e.target.value);}}),
          h('select',{value:currentComponent ? value : '',disabled:componentStatus!=='ready'||!componentOptions.length,onChange:function(e){onValue(e.target.value);},style:{marginTop:7}},
            h('option',{value:''},componentStatus==='loading'?'Loading library…':componentStatus==='error'?'Library could not be loaded':'Choose a published component…'),
            visibleOptions.map(function(item){return h('option',{key:item.id,value:item.id},(item.name||item.title||item.id)+' · '+item.type+' · '+item.id);})
          ),
          h('input',{type:'text',value:value||'',placeholder:'Or enter component ID (e.g. contact-panel)',pattern:'[a-z0-9]+(?:-[a-z0-9]+)*',onChange:function(e){onValue(e.target.value.trim().toLowerCase());},style:{marginTop:7}}),
          h('small',{className:'vbe-muted'},componentStatus==='error'?'The published library index could not be loaded. You can still enter a component ID manually.':componentStatus==='loading'?'Loading published components; you can also enter an ID manually.':'Choose a published component or enter its file slug. A component must exist in the published library before the live page can render it.')
        );
      }
      var control=kind==='textarea'?h('textarea',inputProps):h('input',Object.assign({type:kind==='url'?'url':kind==='image'?'text':'text',placeholder:kind==='image'?'Image path, e.g. /assets/photo.jpg':''},inputProps));
      return h('label',{className:'vbe-field',key:key},h('span',null,label),control);
    }
    function renderItems(section,index) {
      var schema=itemFields[section.type];if(!schema)return null;
      var items=section.items||[];
      return h('div',null,
        h('div',{className:'vbe-label'},'CONTENT ITEMS'),
        items.map(function(item,itemIndex){
          return h('div',{className:'vbe-item-edit',key:itemIndex},
            h('div',{style:{display:'flex',justifyContent:'space-between',alignItems:'center'}},
              h('strong',null,'Item '+(itemIndex+1)),
              h('button',{type:'button',className:'vbe-action vbe-danger',onClick:function(){itemRemove(index,itemIndex);}},'Remove')
            ),
            schema.map(function(field){return fieldControl(field,item[field[0]],function(v){itemPatch(index,itemIndex,field[0],v);});})
          );
        }),
        h('button',{type:'button',className:'vbe-action',onClick:function(){itemAdd(index);}},'+ Add item')
      );
    }

    function renderPreview(section,index) {
      var sharedComponent = section.type === 'component' ? componentOptions.filter(function(item){return item.id === section.component_id;})[0] : null;
      var title=section.type === 'component' ? (sharedComponent && (sharedComponent.name||sharedComponent.title) || section.component_id || 'Choose a reusable component') : section.title||section.name||section.greeting||section.tagline||section.eyebrow||section.type.replace(/_/g,' ');
      var description=section.type==='component' ? (sharedComponent ? (sharedComponent.title||sharedComponent.type+' · '+sharedComponent.id) : 'Shared component reference: '+(section.component_id||'Choose a component in the inspector.')) : section.description||section.tagline||section.caption||section.body||'';
      var items=section.items||[];
      var itemNodes=items.slice(0,6).map(function(item,i){return h('div',{className:'vbe-canvas-item'+(selected===index && selectedItem===i?' selected':''),key:i,draggable:true,
        onDragStart:function(e){e.stopPropagation();setItemDragIndex(i);},
        onDragOver:function(e){e.preventDefault();e.stopPropagation();},
        onDrop:function(e){e.preventDefault();e.stopPropagation();if(itemDragIndex!==null)itemMove(index,itemDragIndex,i);setItemDragIndex(null);},
        onClick:function(e){e.stopPropagation();setSelected(index);setSelectedItem(i);}},
        h('b',null,item.title||item.value||item.label||item.name||item.question||item.period||item.icon||'Item'),
        h('span',null,item.description||item.detail||item.answer||item.role||item.caption||item.quote||''),
        h('small',null,'Select item to edit')
      );});
      return h('section',{key:index,className:'vbe-canvas-section'+(selected===index?' selected':'')+(section.enabled===false?' disabled':''),onClick:function(){setSelected(index);setSelectedItem(null);},style:previewStyle(section)},
        h('div',{className:'vbe-canvas-tag'},(index+1)+' · '+section.type.replace(/_/g,' ')+(section.enabled===false?' · hidden':'')),
        h('h3',null,title),
        description?h('p',null,String(description).slice(0,220)):null,
        section.photo||section.image?h('p',{className:'vbe-muted'},'Image: '+(section.photo||section.image)):null,
        itemNodes.length?h('div',{className:'vbe-canvas-items'},itemNodes):null
      );
    }

    var selectedFields=active?(fields[active.type]||[]):[];
    var width=view==='mobile'?'375px':view==='tablet'?'768px':'100%';
    var typeButtons=sectionTypes.map(function(t){return h('button',{type:'button',className:'vbe-add',key:t[0],onClick:function(){add(t[0]);}},'+ '+t[1]);});
    return h('div',{className:'vbe'},
      h('aside',{className:'vbe-side'},
        h('div',{className:'vbe-label'},'PAGE STRUCTURE'),
        h('div',{className:'vbe-section-list'},
          sections.map(function(section,index){
            return h('div',{className:'vbe-section-row'+(selected===index?' active':''),key:index,draggable:true,
              onDragStart:function(){setDragIndex(index);},
              onDragOver:function(e){e.preventDefault();},
              onDrop:function(e){e.preventDefault();if(dragIndex!==null)move(dragIndex,index);setDragIndex(null);}},
              h('button',{type:'button',className:'vbe-pick',onClick:function(){setSelected(index);setSelectedItem(null);}},(index+1)+'. '+(section.type||'section').replace(/_/g,' ')),
              h('div',{className:'vbe-row-actions'},
                h('button',{type:'button',title:'Move up',onClick:function(){move(index,index-1);}},'↑'),
                h('button',{type:'button',title:'Move down',onClick:function(){move(index,index+1);}},'↓')
              )
            );
          })
        ),
        h('div',{style:{marginTop:18},className:'vbe-label'},'ADD SECTION'),
        typeButtons
      ),
      h('main',{className:'vbe-main'},
        h('div',{className:'vbe-toolbar'},
          h('strong',null,'Page layout preview'),
          h('div',{style:{display:'flex',gap:5,flexWrap:'wrap'}},
            h('button',{type:'button',disabled:!undoStack.length,onClick:undo,title:'Undo last change'},'↶ Undo'),
            h('button',{type:'button',disabled:!redoStack.length,onClick:redo,title:'Redo change'},'↷ Redo'),
            ['desktop','tablet','mobile'].map(function(v){return h('button',{type:'button',key:v,className:view===v?'active':'',onClick:function(){setView(v);}},v[0].toUpperCase()+v.slice(1));})
          )
        ),
        h('div',{className:'vbe-frame',style:{width:width,overflow:'hidden',minHeight:680}},
          h('div',{style:{padding:'7px 10px',background:'#111a2d',color:'#a9bdd8',fontSize:11}},'Live site preview · draft changes update here · not published'),
          h('iframe',{ref:previewFrame,title:'Live website draft preview',src:'/',onLoad:function(){setPreviewReady(false);setTimeout(function(){setPreviewReady(true);},0);},style:{display:'block',width:'100%',height:760,border:0,background:'#0d1117'},sandbox:'allow-same-origin'})
        )
      ),
      h('aside',{className:'vbe-inspector'},
        h('div',{className:'vbe-label'},'PROPERTIES'),
        active?h(React.Fragment,{className:'vbe-fragment'},
          selectedItem!==null && itemFields[active.type] && active.items && active.items[selectedItem]
            ? h(React.Fragment,null,
                h('h3',null,'Edit '+(active.type||'section').replace(/_/g,' ')+' item '+(selectedItem+1)),
                itemFields[active.type].map(function(field){return fieldControl(field,active.items[selectedItem][field[0]],function(v){itemPatch(selected,selectedItem,field[0],v);});}),
                h('div',{style:{display:'flex',gap:6,flexWrap:'wrap',marginTop:14}},
                  h('button',{type:'button',className:'vbe-action',disabled:selectedItem===0,onClick:function(){itemMove(selected,selectedItem,selectedItem-1);}},'Move up'),
                  h('button',{type:'button',className:'vbe-action',disabled:selectedItem===active.items.length-1,onClick:function(){itemMove(selected,selectedItem,selectedItem+1);}},'Move down'),
                  h('button',{type:'button',className:'vbe-action',onClick:function(){itemDuplicate(selected,selectedItem);}},'Duplicate item'),
                  h('button',{type:'button',className:'vbe-action vbe-danger',onClick:function(){itemRemove(selected,selectedItem);}},'Delete item')
                ),
                h('button',{type:'button',className:'vbe-action',style:{marginTop:12},onClick:function(){setSelectedItem(null);}},'Back to section settings')
              )
            : h(React.Fragment,null,
                h('h3',null,(active.type||'Section').replace(/_/g,' ').replace(/\\b\\w/g,function(c){return c.toUpperCase();})),
                h('label',{className:'vbe-check'},h('input',{type:'checkbox',checked:active.enabled!==false,onChange:function(e){patch(selected,'enabled',e.target.checked);}}),'Show this section'),
                selectedFields.map(function(field){return fieldControl(field,active[field[0]],function(v){patch(selected,field[0],v);});}),
                renderItems(active,selected),
                h('div',{className:'vbe-label',style:{marginTop:20}},'SECTION DESIGN'),
                fieldControl(['background','Background color','text'],(active.style||{}).background,function(v){patchStyle('background',v);}),
                fieldControl(['color','Text color','text'],(active.style||{}).color,function(v){patchStyle('color',v);}),
                h('label',{className:'vbe-field'},h('span',null,'Text alignment'),h('select',{value:(active.style||{}).textAlign||'left',onChange:function(e){patchStyle('textAlign',e.target.value);}},['left','center','right'].map(function(v){return h('option',{key:v,value:v},v);}))),
                h('label',{className:'vbe-field'},h('span',null,'Corner radius'),h('select',{value:(active.style||{}).borderRadius||'12px',onChange:function(e){patchStyle('borderRadius',e.target.value);}},['0px','8px','12px','20px','28px'].map(function(v){return h('option',{key:v,value:v},v);}))),
                h('div',{className:'vbe-label',style:{marginTop:18}},'ADVANCED LAYOUT · '+view.toUpperCase()),
                fieldControl(['width','Width (e.g. 100%)','text'],styleValue('width'),function(v){patchStyle('width',v);}),
                fieldControl(['maxWidth','Maximum width (e.g. 1200px)','text'],styleValue('maxWidth'),function(v){patchStyle('maxWidth',v);}),
                fieldControl(['minHeight','Minimum height (e.g. 320px)','text'],styleValue('minHeight'),function(v){patchStyle('minHeight',v);}),
                fieldControl(['padding','Padding (e.g. 24px 5%)','text'],styleValue('padding'),function(v){patchStyle('padding',v);}),
                fieldControl(['margin','Margin (e.g. 0 auto 32px)','text'],styleValue('margin'),function(v){patchStyle('margin',v);}),
                h('label',{className:'vbe-field'},h('span',null,'Position'),h('select',{value:(active.style||{}).position||'static',onChange:function(e){patchStyle('position',e.target.value);}},['static','relative','absolute','sticky'].map(function(v){return h('option',{key:v,value:v},v);}))),
                fieldControl(['top','Top offset','text'],(active.style||{}).top,function(v){patchStyle('top',v);}),
                fieldControl(['zIndex','Stack order (-1 to 10)','text'],(active.style||{}).zIndex,function(v){patchStyle('zIndex',v);}),
                h('div',{className:'vbe-label',style:{marginTop:18}},'TYPOGRAPHY & EFFECTS'),
                fieldControl(['fontSize','Font size (e.g. 18px)','text'],styleValue('fontSize'),function(v){patchStyle('fontSize',v);}),
                fieldControl(['fontWeight','Font weight (400–900)','text'],(active.style||{}).fontWeight,function(v){patchStyle('fontWeight',v);}),
                fieldControl(['lineHeight','Line height (e.g. 1.6)','text'],styleValue('lineHeight'),function(v){patchStyle('lineHeight',v);}),
                fieldControl(['letterSpacing','Letter spacing (e.g. 0.02em)','text'],styleValue('letterSpacing'),function(v){patchStyle('letterSpacing',v);}),
                fieldControl(['boxShadow','Box shadow (e.g. 0 8px 24px #0002)','text'],(active.style||{}).boxShadow,function(v){patchStyle('boxShadow',v);}),
                fieldControl(['opacity','Opacity (0–1)','text'],(active.style||{}).opacity,function(v){patchStyle('opacity',v);}),
                h('div',{style:{display:'flex',gap:6,flexWrap:'wrap',marginTop:14}},
                  h('button',{type:'button',className:'vbe-action',onClick:function(){duplicate(selected);}},'Duplicate'),
                  h('button',{type:'button',className:'vbe-action vbe-danger',onClick:function(){remove(selected);}},'Delete')
                )
              )
):h('div',{className:'vbe-empty'},'Select a section to edit its content and design.')
      )
    );
  }

  function VisualDesignControl(props) {
    injectStyles();
    var data=plain(props.value)||{};
    function update(key,value){var next=Object.assign({},data);next[key]=value;saveValue(next,props.onChange);}
    var designFields=[
      ['accent','Accent color','#60a5fa'],['surface','Card / surface color','#111a2d'],
      ['pageBackground','Page background','#0b1020'],['text','Main text color','#e5e7eb'],
      ['muted','Muted text color','#94a3b8'],['radius','Card corner radius','16px'],
      ['sectionSpacing','Section spacing','72px']
    ];
    return h('div',{className:'vbe',style:{display:'block',minHeight:0,padding:18}},
      h('div',{className:'vbe-label'},'GLOBAL DESIGN TOKENS'),
      h('p',{className:'vbe-muted'},'These values are shared by the page builder. Leave a value unchanged to keep the current site theme.'),
      h('div',{style:{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(190px,1fr))',gap:12}},
        designFields.map(function(f){return h('label',{className:'vbe-field',key:f[0]},
          h('span',null,f[1]),
          h('input',{type:f[0]==='radius'||f[0]==='sectionSpacing'?'text':'color',value:data[f[0]]||f[2],onChange:function(e){update(f[0],e.target.value);}})
        );})
      )
    );
  }

  var VisualBuilderWidget = createClass({
    getInitialState: function() {
      this.__hookState = [];
      this.__pendingEffects = [];
      return { __hookRevision: 0 };
    },
    render: function() {
      this.__pendingEffects = [];
      currentInstance = this;
      hookCursor = 0;
      try {
        return VisualBuilderControl(this.props);
      } finally {
        currentInstance = null;
      }
    },
    componentDidMount: function() { this.runPendingEffects(); },
    componentDidUpdate: function() { this.runPendingEffects(); },
    runPendingEffects: function() {
      var effects = this.__pendingEffects.splice(0);
      effects.forEach(function(run) { run(); });
    },
    componentWillUnmount: function() {
      (this.__hookState || []).forEach(function(hook) {
        if (hook && typeof hook.cleanup === 'function') hook.cleanup();
      });
    }
  });

  window.CMS.registerWidget('visual_page_builder', VisualBuilderWidget);
  var VisualDesignWidget = createClass({ render: function() { return VisualDesignControl(this.props); } });
  window.CMS.registerWidget('visual_design_tokens', VisualDesignWidget);
})();