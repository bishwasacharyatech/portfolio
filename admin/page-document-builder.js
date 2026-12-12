/* Nested visual page editor widget for Decap CMS. Data remains in YAML and is saved by Decap's Git backend. */
(function () {
  'use strict';
  if (!window.CMS || !window.React) return;
  var React = window.React, h = React.createElement, useState = React.useState, useEffect = React.useEffect, useRef = React.useRef;
  var Immutable = window.Immutable;
  var TYPES = [
    ['section','Section'],['container','Container'],['grid','Grid'],['columns','Columns'],['column','Column'],
    ['card','Card'],['heading','Heading'],['text','Text'],['image','Image'],['button','Button'],
    ['spacer','Spacer'],['divider','Divider'],['list','List'],['collection','Dynamic collection'],['contact_details','Contact details'],['contact_form','Contact form'],['resume_content','Resume content'],['component','Shared component']
  ];
  var CONTAINERS = ['section','container','grid','columns','column','card'];
  var VARIANTS = ['page-hero','section','section-tight','container','split','section-head','grid-2','grid-3','card','hero','hero-photo','card-icon','cta-row','prose','lead','eyebrow','accent','gradient-text','muted','hero-actions','info-list','info-row','primary','secondary'];
  function plain(v) { return v && typeof v.toJS === 'function' ? v.toJS() : (v || []); }
  function id() { return 'node-' + Math.random().toString(36).slice(2,10); }
  function safePreviewUrl(value) {
    if (typeof value !== 'string' || !value) return false;
    for (var i=0;i<value.length;i++) {
      var code=value.charCodeAt(i);
      if (code<=32 || code===127 || value.charAt(i)==='\\') return false;
    }
    if (value.charAt(0)==='/') return value.indexOf('//')!==0 && value.split('/').indexOf('..')===-1;
    if (value.indexOf('./')===0) return value.split('/').indexOf('..')===-1;
    if (value.charAt(0)==='#') return true;
    if (value.slice(0,8).toLowerCase()==='https://') {
      try { var u=new URL(value); return u.protocol==='https:' && !!u.hostname && !u.username && !u.password; }
      catch(e) { return false; }
    }
    if (value.slice(0,7).toLowerCase()==='mailto:') return /^[^@]+@[^@]+$/.test(value.slice(7));
    if (value.slice(0,4).toLowerCase()==='tel:') return /^\+?[0-9().-]{3,32}$/.test(value.slice(4));
    return /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value) && value.split('/').indexOf('..')===-1;
  }
  function defaults(type) {
    var n = {id:id(),type:type,props:{},style:{},children:[]};
    if (type==='heading') { n.props={text:'New heading',level:2}; }
    if (type==='text') n.props={text:'Write your text here.'};
    if (type==='image') n.props={src:'',alt:'',caption:''};
    if (type==='button') n.props={label:'Learn more',href:'/'};
    if (type==='columns') n.props={columns:2};
    if (type==='spacer') n.props={height:'24px'};
    if (type==='list') n.props={items:['First item','Second item']};
    if (type==='collection') n.props={collection:'posts',limit:6,showDescription:true,showTags:true,showDate:true};
    if (type==='component') n.props={component_id:''};
    return n;
  }
  function walk(nodes, fn, parent) {
    return (nodes || []).map(function(n) {
      var next = fn(n,parent) || n;
      if (next.children) next.children = walk(next.children,fn,next.id);
      return next;
    });
  }
  function patchTree(nodes, target, patch) {
    return (nodes || []).map(function(n) {
      if (n.id===target) return Object.assign({},n,patch);
      return Object.assign({},n,{children:patchTree(n.children,target,patch)});
    });
  }
  function findNode(nodes,target) {
    for (var i=0;i<(nodes||[]).length;i++) {
      var n=nodes[i]; if(n.id===target)return n;
      var child=findNode(n.children,target); if(child)return child;
    }
    return null;
  }
  function removeNode(nodes,target) {
    return (nodes||[]).filter(function(n){return n.id!==target;}).map(function(n){return Object.assign({},n,{children:removeNode(n.children,target)});});
  }
  function insertAt(nodes,target,node,before) {
    var out=[];
    (nodes||[]).forEach(function(n) {
      if(n.id===target && before) out.push(node);
      out.push(Object.assign({},n,{children:insertAt(n.children,target,node,before)}));
      if(n.id===target && !before) out.push(node);
    });
    return out;
  }
  function NodeEditor(props) {
    var n=props.node, selected=props.selected, select=props.select, drop=props.drop, drag=props.drag;
    var previewStyle=Object.assign({},n.style||{},(n.responsive&&n.responsive[props.view])||{});
    if(n.type==='grid'||n.type==='columns'){previewStyle.display='grid';if(n.type==='columns')previewStyle.gridTemplateColumns='repeat('+(n.props.columns||2)+',minmax(0,1fr))';}
    if(n.hidden)previewStyle.opacity='.3';
    return h('div',{className:'pde-node-wrap'},
      h('div',{className:'pde-canvas-node'+(selected?' is-selected':'')+' '+((n.props&&n.props.variant)||''),draggable:!n.locked,
        onClick:function(e){e.stopPropagation();select(n.id);},
        onDragStart:function(e){if(n.locked){e.preventDefault();return;}e.dataTransfer.setData('text/plain',n.id);drag(n.id);},
        style:previewStyle,
        onDragOver:function(e){e.preventDefault();},
        onDrop:function(e){e.preventDefault();e.stopPropagation();drop(e.dataTransfer.getData('text/plain'),n.id);},
        title:'Select '+n.type},
        h('div',{className:'pde-node-label'},(n.name||n.type)+' · '+n.type+(n.hidden?' · hidden':'')+(n.locked?' · locked':'')),
        n.type==='heading'?h('div',{className:'pde-preview-heading'},n.props.text||'Heading'):
        n.type==='text'?h('p',null,n.props.text||'Text block'):
        n.type==='image'?h('div',{className:'pde-placeholder'},n.props.src?'Image: '+n.props.src:'Image placeholder'):
        n.type==='button'?h('span',{className:'pde-preview-button'},n.props.label||'Button'):
        n.type==='collection'?h('div',{className:'pde-placeholder'},'Dynamic collection: '+(n.props.collection||'posts')):
        n.type==='contact_details'?h('div',{className:'pde-placeholder'},'Contact details from existing CMS data'):
        n.type==='contact_form'?h('div',{className:'pde-placeholder'},'Contact form · existing form handler'):
        n.type==='resume_content'?h('div',{className:'pde-placeholder'},'Resume content · existing CMS data'):
        n.type==='spacer'?h('div',{style:{height:'18px'}}):
        n.type==='divider'?h('hr'):
        n.type==='list'?h('ul',null,(n.props.items||[]).map(function(x,i){return h('li',{key:i},x);})):
        h('div',{className:'pde-children'},(n.children||[]).map(function(c){return h(NodeEditor,{key:c.id,node:c,selected:selected,select:select,drop:drop,drag:drag,view:props.view});}))
      )
    );
  }
  function Builder(props) {
    var initial=plain(props.value);
    if(!Array.isArray(initial))initial=[];
    var s=useState(initial), nodes=s[0], setNodes=s[1];
    var ss=useState(initial[0]&&initial[0].id||null), selected=ss[0], setSelected=ss[1];
    var vs=useState('desktop'), view=vs[0], setView=vs[1];
    var ds=useState(null), dragging=ds[0], setDragging=ds[1];
    var hs=useState([]), history=hs[0], setHistory=hs[1];
    var rs=useState([]), redoStack=rs[0], setRedoStack=rs[1];
    var pathOptions=[['/','Home'],['/about.html','About'],['/skills.html','Skills'],['/projects.html','Projects'],['/labs.html','Labs'],['/learning.html','Learning'],['/certifications.html','Certifications'],['/resume.html','Resume'],['/contact.html','Contact'],['/blog.html','Blog']];
    function pathFromHash(){var m=(window.location.hash||'').match(/entries\/([^/?#]+)/);var slug=m&&m[1];var found=pathOptions.filter(function(p){return p[1].toLowerCase()===String(slug||'').toLowerCase()||p[0].replace(/^\//,'').replace('.html','')===slug;})[0];return found?found[0]:'/';}
    var ps=useState(pathFromHash()),previewPath=ps[0],setPreviewPath=ps[1];
    var iframeRef=useRef(null),[previewError,setPreviewError]=useState('');
    // Decap can replace a field value when switching entries or restoring a draft.
    // Keep the widget state aligned without overwriting in-progress local edits.
    useEffect(function(){
      var incoming=plain(props.value);
      if(!Array.isArray(incoming))incoming=[];
      if(JSON.stringify(incoming)!==JSON.stringify(nodes)){
        setNodes(incoming);
        if(selected&&!findNode(incoming,selected))setSelected(incoming[0]&&incoming[0].id||null);
        setHistory([]);
        setRedoStack([]);
      }
    },[props.value]);
    var active=findNode(nodes,selected);
    function applyLivePreview(){
      var frame=iframeRef.current,doc;
      try{doc=frame&&frame.contentDocument;}catch(e){setPreviewError('Preview must be hosted on the same domain as /admin/.');return;}
      if(!doc||!doc.body)return;
      setPreviewError('');
      function makeNode(n){
        var tag='div';
        if(n.type==='section'||n.type==='contact_details'||n.type==='contact_form')tag='section';
        else if(n.type==='heading')tag='h'+Math.max(1,Math.min(6,Number(n.props.level)||2));
        else if(n.type==='text')tag='p';
        else if(n.type==='image')tag='figure';
        else if(n.type==='button')tag='a';
        else if(n.type==='divider')tag='hr';
        else if(n.type==='list')tag='ul';
        else if(n.type==='card')tag='article';
        var el=doc.createElement(tag);el.id=n.id;el.className='pd-node pde-unsaved-node '+(n.props&&n.props.variant||'');
        if(n.type==='section')el.classList.add('pd-section');
        if(n.type==='container')el.classList.add('pd-container');
        if(n.type==='grid'||n.type==='columns'){el.classList.add('pd-grid');el.style.display='grid';if(n.type==='columns')el.style.gridTemplateColumns='repeat('+(n.props.columns||2)+',minmax(0,1fr))';}
        if(n.type==='card')el.classList.add('pd-card','card');
        if(n.type==='image'){var img=doc.createElement('img');img.style.maxWidth='100%';img.style.height='auto';el.appendChild(img);var cap=doc.createElement('figcaption');el.appendChild(cap);}
        return el;
      }
      var expectedIds=Object.create(null);
      function sync(list,parent){
        (list||[]).forEach(function(n){
          expectedIds[n.id]=true;
          var el=doc.getElementById(n.id);
          if(!el){el=makeNode(n);}
          if(!el.hasAttribute('data-pde-original-style'))el.setAttribute('data-pde-original-style',el.getAttribute('style')||'');
          el.setAttribute('data-pde-managed','true');
          el.style.cssText=el.getAttribute('data-pde-original-style')||'';
          if(el.parentNode!==parent||parent.lastElementChild!==el)parent.appendChild(el);
          el.style.outline=selected===n.id?'2px solid #2563eb':'';
          el.style.outlineOffset=selected===n.id?'2px':'';
          Object.keys(n.style||{}).forEach(function(k){try{el.style[k]=n.style[k];}catch(e){}});
          var bp=n.responsive&&n.responsive[view]||{};
          Object.keys(bp).forEach(function(k){try{el.style[k]=bp[k];}catch(e){}});
          el.style.display=n.hidden?'none':(el.style.display||'');
          if(n.type==='heading'||n.type==='text')el.textContent=n.props.text||'';
          else if(n.type==='button'){
            el.textContent=n.props.label||'';
            if(safePreviewUrl(n.props.href))el.setAttribute('href',n.props.href);
            else el.removeAttribute('href');
          }
          else if(n.type==='image'){
            var img=el.querySelector('img');
            if(img&&safePreviewUrl(n.props.src))img.setAttribute('src',n.props.src);
            else if(img)img.removeAttribute('src');
            if(img)img.setAttribute('alt',n.props.alt||'');
            var cap=el.querySelector('figcaption');if(cap)cap.textContent=n.props.caption||'';
          }
          else if(n.type==='list'){
            el.textContent='';
            (n.props.items||[]).forEach(function(item){var li=doc.createElement('li');li.textContent=item;el.appendChild(li);});
          }
          if(n.children&&n.children.length)sync(n.children,el);
        });
      }
      var root=doc.querySelector('main.page-document')||doc.querySelector('main#main')||doc.body;
      sync(nodes,root);
      Array.prototype.forEach.call(root.querySelectorAll('[data-pde-managed="true"]'),function(el){
        if(!expectedIds[el.id])el.remove();
      });
    }
    useEffect(function(){applyLivePreview();});
    function bindPreviewClicks(){
      var frame=iframeRef.current,doc;
      try{doc=frame&&frame.contentDocument;}catch(e){setPreviewError('Preview must be hosted on the same domain as /admin/.');return;}
      if(!doc)return;
      if(doc.__pdeClickHandler)doc.removeEventListener('click',doc.__pdeClickHandler,true);
      doc.__pdeClickHandler=function(e){
        var target=e.target&&e.target.closest?e.target.closest('[id]'):null;
        if(!target)return;
        var match=findNode(nodes,target.id);
        if(match){e.preventDefault();e.stopPropagation();setSelected(match.id);}
      };
      doc.addEventListener('click',doc.__pdeClickHandler,true);
      applyLivePreview();
    }
    function commit(next) { setHistory(history.concat([nodes]).slice(-50)); setRedoStack([]); setNodes(next); props.onChange(Immutable&&Immutable.fromJS?Immutable.fromJS(next):next); }
    function undo() { if(!history.length)return; var prev=history[history.length-1]; setHistory(history.slice(0,-1)); setRedoStack(redoStack.concat([nodes]).slice(-50)); setNodes(prev); props.onChange(Immutable&&Immutable.fromJS?Immutable.fromJS(prev):prev); }
    function redo() { if(!redoStack.length)return; var next=redoStack[redoStack.length-1]; setRedoStack(redoStack.slice(0,-1)); setHistory(history.concat([nodes]).slice(-50)); setNodes(next); props.onChange(Immutable&&Immutable.fromJS?Immutable.fromJS(next):next); }
    function patch(idValue,part,key,value) {
      var n=findNode(nodes,idValue); if(!n || (n.locked && !(part==='node' && key==='locked')))return;
      var changed=Object.assign({},n); changed[part]=Object.assign({},n[part]||{}); changed[part][key]=value;
      commit(patchTree(nodes,idValue,changed));
    }
    function add(type,parent) {
      var n=defaults(type), next;
      var parentNode=parent?findNode(nodes,parent):null;
      if(parentNode && ['grid','columns'].indexOf(parentNode.type)!==-1 && ['column','card'].indexOf(type)===-1) parent=null;
      if(parent && CONTAINERS.indexOf((findNode(nodes,parent)||{}).type)!==-1) {
        next=patchTree(nodes,parent,(function(){var p=findNode(nodes,parent);return Object.assign({},p,{children:(p.children||[]).concat([n])});})());
      } else next=nodes.concat([n]);
      commit(next);setSelected(n.id);
    }
    function duplicate() {
      if(!active || active.locked)return;
      var copy=JSON.parse(JSON.stringify(active));
      // Every node ID must remain globally unique after duplicating a nested subtree.
      (function regenerateIds(node){node.id=id();(node.children||[]).forEach(regenerateIds);})(copy);
      var parentId=null;
      function locate(list,parent){(list||[]).some(function(item){if(item.id===selected){parentId=parent;return true;}return locate(item.children,item.id);});}
      locate(nodes,null);
      var next=parentId?patchTree(nodes,parentId,(function(){var p=findNode(nodes,parentId);return Object.assign({},p,{children:p.children.concat([copy])});})()):nodes.concat([copy]);
      commit(next);setSelected(copy.id);
    }
    function remove() {if(!selected || (active&&active.locked))return;commit(removeNode(nodes,selected));setSelected(null);}
    function containsNode(node,targetId){return (node.children||[]).some(function(child){return child.id===targetId||containsNode(child,targetId);});}
    function parentOf(targetId) {
      var result=null;
      function scan(list,parent) {
        (list||[]).some(function(n) {
          if(n.id===targetId){result=parent;return true;}
          return scan(n.children,n.id);
        });
      }
      scan(nodes,null);
      return result;
    }
    function reorder(dragId,targetId) {
      if(!dragId||!targetId||dragId===targetId)return;
      var dragged=findNode(nodes,dragId);
      if(!dragged || dragged.locked || containsNode(dragged,targetId))return;
      var target=findNode(nodes,targetId);
      if(!target || target.locked)return;
      var targetParent=parentOf(targetId);
      var destinationIsContainer=CONTAINERS.indexOf(target.type)!==-1;
      if(!destinationIsContainer && !targetParent && !target)return;
      if(destinationIsContainer && ['grid','columns'].indexOf(target.type)!==-1 && ['column','card'].indexOf(dragged.type)===-1)return;
      if(!destinationIsContainer && targetParent) {
        var parentNode=findNode(nodes,targetParent);
        if(parentNode && ['grid','columns'].indexOf(parentNode.type)!==-1 && ['column','card'].indexOf(dragged.type)===-1)return;
      }
      if(!destinationIsContainer && CONTAINERS.indexOf(target.type)===-1 && target.children && target.children.length)return;
      var next=removeNode(nodes,dragId);
      var remainingTarget=findNode(next,targetId);
      if(!remainingTarget)return;
      if(destinationIsContainer) next=patchTree(next,targetId,Object.assign({},remainingTarget,{children:(remainingTarget.children||[]).concat([dragged])}));
      else next=insertAt(next,targetId,dragged,true);
      commit(next);setSelected(dragId);setDragging(null);
    }
    function renderTree(list,depth) {
      return (list||[]).map(function(n){
        return h('div',{key:n.id,className:'pde-tree-row',style:{paddingLeft:(depth*12)+'px'}},
          h('button',{type:'button',className:selected===n.id?'active':'',onClick:function(){setSelected(n.id);}},(n.name||n.type)+'  ·  '+n.type),
          h('div',{className:'pde-tree-children'},renderTree(n.children,depth+1))
        );
      });
    }
    function field(label,key,part,kind) {
      var value=(active&&active[part]&&active[part][key])||'';
      return h('label',{className:'pde-field',key:part+'-'+key},h('span',null,label),
        kind==='textarea'?h('textarea',{disabled:!!active.locked,value:Array.isArray(value)?value.join('\n'):value,onChange:function(e){patch(selected,part,key,key==='items'?e.target.value.split('\n').map(function(x){return x.trim();}).filter(Boolean):e.target.value);}}):
        h('input',{disabled:!!active.locked,type:kind==='number'?'number':'text',value:value,onChange:function(e){patch(selected,part,key,kind==='number'?Number(e.target.value):e.target.value);}}));
    }
    var propertyFields=[];
    if(active){
      if(['heading','text'].indexOf(active.type)!==-1) propertyFields.push(field('Text','text','props','textarea'));
      if(active.type==='heading') propertyFields.push(field('Heading level (1–6)','level','props','number'));
      if(active.type==='image'){propertyFields.push(field('Image path','src','props'));propertyFields.push(field('Alt text','alt','props'));propertyFields.push(field('Caption','caption','props'));}
      if(active.type==='button'){propertyFields.push(field('Button label','label','props'));propertyFields.push(field('Destination URL','href','props'));}
      if(active.type==='spacer')propertyFields.push(field('Height','height','props'));
      if(active.type==='columns')propertyFields.push(field('Columns','columns','props','number'));
      if(active.type==='list') propertyFields.push(field('List items (one per line)','items','props','textarea'));
      if(active.type==='collection'){
        propertyFields.push(h('label',{className:'pde-field',key:'collection-source'},h('span',null,'Collection source'),h('select',{disabled:!!active.locked,value:active.props.collection||'posts',onChange:function(e){patch(selected,'props','collection',e.target.value);}},['posts','projects','labs','certificates'].map(function(v){return h('option',{key:v,value:v},v);}))));
        propertyFields.push(field('Maximum items','limit','props','number'));
        ['showDescription','showTags','showStatus','showDate','showFilters','featuredOnly'].forEach(function(k){propertyFields.push(h('label',{className:'pde-field',key:k},h('input',{type:'checkbox',disabled:!!active.locked,checked:!!active.props[k],onChange:function(e){patch(selected,'props',k,e.target.checked);}}),' '+k));});
      }
      if(active.type==='component')propertyFields.push(field('Shared component ID','component_id','props'));
      propertyFields.push(h('label',{className:'pde-field',key:'variant-field'},h('span',null,'Approved style variant'),
        h('select',{disabled:!!active.locked,value:active.props.variant||'',onChange:function(e){patch(selected,'props','variant',e.target.value);}},
          h('option',{value:''},'Default'),
          VARIANTS.map(function(v){return h('option',{key:v,value:v},v);})
        )));
      propertyFields.push(h('h4',{key:'layout-title'},'Layout & appearance'));
      ['display','position','width','height','minWidth','maxWidth','minHeight','maxHeight','margin','marginTop','marginRight','marginBottom','marginLeft','padding','paddingTop','paddingRight','paddingBottom','paddingLeft','gap','rowGap','columnGap','gridTemplateColumns','flexDirection','justifyContent','alignItems','alignSelf','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','textAlign','color','background','border','borderWidth','borderStyle','borderColor','borderRadius','boxShadow','opacity','overflow','objectFit','transform','transition','filter','textDecoration','cursor'].forEach(function(k){propertyFields.push(field(k,k,'style'));});
      propertyFields.push(h('h4',{key:'responsive-title'},'Responsive override · '+view));
      if(view!=='desktop') ['width','maxWidth','minHeight','padding','paddingTop','paddingRight','paddingBottom','paddingLeft','margin','marginTop','marginRight','marginBottom','marginLeft','gap','fontSize','lineHeight','transform'].forEach(function(k){
        var responsive=Object.assign({},active.responsive||{}), current=Object.assign({},responsive[view]||{});
        propertyFields.push(h('label',{className:'pde-field',key:'responsive-'+k},h('span',null,k),h('input',{value:current[k]||'',onChange:function(e){var r=Object.assign({},active.responsive||{}),bp=Object.assign({},r[view]||{});bp[k]=e.target.value;r[view]=bp;patch(selected,'responsive',view,r[view]);}})));
      });
    }
    return h('div',{className:'pde'},
      h('div',{className:'pde-topbar'},
        h('strong',null,'Page canvas'),
        h('div',null,['desktop','tablet','mobile'].map(function(v){return h('button',{key:v,type:'button',className:view===v?'active':'',onClick:function(){setView(v);}},v); })),
        h('div',null,h('button',{type:'button',disabled:!history.length,onClick:undo},'Undo'),h('button',{type:'button',disabled:!redoStack.length,onClick:redo},'Redo')),
        h('span',{className:'pde-note'},'Unsaved preview · the public site is unchanged until you save and publish.')
      ),
      h('div',{className:'pde-layout'},
        h('aside',{className:'pde-panel'},h('h3',null,'Navigator'),renderTree(nodes,0),h('h3',null,'Add element'),h('div',{className:'pde-add-grid'},TYPES.map(function(t){return h('button',{key:t[0],type:'button',onClick:function(){add(t[0],selected);}},'+ '+t[1]);}))),
        h('section',{className:'pde-workspace'},
          h('div',{className:'pde-preview-toolbar'},
            h('strong',null,'Actual website preview'),
            h('select',{value:previewPath,onChange:function(e){setPreviewPath(e.target.value);}},pathOptions.map(function(p){return h('option',{key:p[0],value:p[0]},p[1]);})),
            h('span',null,'Viewport'),
            h('button',{type:'button',className:view==='desktop'?'active':'',onClick:function(){setView('desktop');}},'Desktop'),
            h('button',{type:'button',className:view==='tablet'?'active':'',onClick:function(){setView('tablet');}},'Tablet'),
            h('button',{type:'button',className:view==='mobile'?'active':'',onClick:function(){setView('mobile');}},'Mobile')
          ),
          previewError?h('p',{className:'pde-preview-error'},previewError):null,
          h('div',{className:'pde-live-frame-wrap '+view},
            h('iframe',{key:previewPath,ref:iframeRef,title:'Actual website page preview',src:previewPath,onLoad:bindPreviewClicks,onError:function(){setPreviewError('The selected page could not be loaded in the preview. Check the route and same-origin access.');},style:{width:'100%',height:'760px',border:'0',background:'#fff'}})
          ),
          h('details',{className:'pde-structure-fallback'},h('summary',null,'Structure editor · add, move, nest and reorder blocks'),h('div',{className:'pde-canvas '+view,onDragOver:function(e){e.preventDefault();},onDrop:function(e){e.preventDefault();var target=e.target.closest('[data-node-id]');if(target)reorder(e.dataTransfer.getData('text/plain'),target.getAttribute('data-node-id'));}},
            nodes.map(function(n){return h('div',{key:n.id,'data-node-id':n.id},h(NodeEditor,{node:n,selected:selected,select:setSelected,drop:function(d,t){reorder(d,t);},drag:setDragging,view:view}));})
          ))
        ),
        h('aside',{className:'pde-panel pde-inspector'},h('h3',null,'Inspector'),
          active?h(React.Fragment,null,h('p',{className:'pde-selected'},active.type+' · '+active.id),
            h('label',{className:'pde-field'},h('span',null,'Element name'),h('input',{disabled:!!active.locked,value:active.name||'',onChange:function(e){commit(patchTree(nodes,selected,Object.assign({},active,{name:e.target.value})));}})),
            propertyFields,
            h('div',{className:'pde-flags'},
              h('label',null,h('input',{type:'checkbox',checked:!!active.hidden,disabled:!!active.locked,onChange:function(e){commit(patchTree(nodes,selected,Object.assign({},active,{hidden:e.target.checked})));}}),' Hidden on site'),
              h('label',null,h('input',{type:'checkbox',checked:!!active.locked,onChange:function(e){var changed=Object.assign({},active,{locked:e.target.checked});commit(patchTree(nodes,selected,changed));}}),' Lock element')
            ),
            h('div',{className:'pde-actions'},h('button',{type:'button',disabled:!!active.locked,onClick:duplicate},'Duplicate'),h('button',{type:'button',disabled:!!active.locked,className:'danger',onClick:remove},'Delete'))
          ):h('p',{className:'pde-note'},'Select an element on the canvas or in the navigator.'))
      )
    );
  }
  function inject() {
    if(document.getElementById('pde-styles'))return;
    var css='.pde-preview-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px;background:#101a2d;color:#dbeafe}.pde-preview-toolbar select,.pde-preview-toolbar button{background:#172944;color:#dbeafe;border:1px solid #365071;border-radius:6px;padding:7px}.pde-live-frame-wrap{margin:12px auto;background:#fff;overflow:auto;border:1px solid #365071;max-width:100%}.pde-live-frame-wrap.tablet{width:768px;max-width:100%}.pde-live-frame-wrap.mobile{width:390px;max-width:100%}.pde-live-frame-wrap.desktop{width:100%}.pde-preview-error{color:#fecaca;padding:8px 12px}.pde-structure-fallback{margin:12px;background:#101a2d;color:#dbeafe;padding:10px;border-radius:8px}.pde-structure-fallback summary{cursor:pointer}.pde{background:#0b1020;color:#e5e7eb;border:1px solid #263653;border-radius:12px;overflow:hidden;font:13px/1.5 system-ui,sans-serif}.pde *{box-sizing:border-box}.pde button,.pde input,.pde textarea{font:inherit}.pde button{cursor:pointer}.pde-topbar{display:flex;gap:10px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:12px 16px;background:#101a2d;border-bottom:1px solid #263653}.pde-topbar button,.pde-actions button,.pde-add-grid button{background:#172944;color:#dbeafe;border:1px solid #365071;border-radius:6px;padding:7px 9px}.pde button.active{background:#1d4ed8;color:white;border-color:#60a5fa}.pde-note{color:#91a4bf;font-size:11px}.pde-layout{display:grid;grid-template-columns:220px minmax(300px,1fr) 270px;min-height:700px}.pde-panel{padding:14px;background:#101a2d;overflow:auto}.pde-panel:first-child{border-right:1px solid #263653}.pde-inspector{border-left:1px solid #263653}.pde-panel h3{font-size:13px;margin:0 0 10px}.pde-panel h4{font-size:12px;margin:18px 0 8px;color:#93c5fd}.pde-tree-row{margin:3px 0}.pde-tree-row>button{width:100%;text-align:left;background:#14213a;color:#dbeafe;border:1px solid #293d5c;border-radius:5px;padding:6px}.pde-tree-row>button.active{border-color:#60a5fa;background:#1c3559}.pde-tree-children{margin-left:7px;border-left:1px solid #354967}.pde-add-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}.pde-add-grid button{font-size:11px}.pde-workspace{padding:16px;min-width:0;background:#080e19;overflow:auto}.pde-canvas{margin:0 auto;min-height:620px;background:#f8fafc;color:#172033;box-shadow:0 10px 35px #0008;border-radius:8px;padding-bottom:30px;transition:width .2s}.pde-canvas.desktop{width:100%;max-width:100%}.pde-canvas.tablet{width:768px;max-width:100%}.pde-canvas.mobile{width:390px;max-width:100%}.pde-canvas-banner{padding:30px;background:#111827;color:#f8fafc}.pde-canvas-banner h2{margin:8px 0}.pde-canvas-banner p{color:#cbd5e1}.pde-canvas-node{position:relative;margin:8px;padding:16px;border:1px dashed #aab7c8;border-radius:7px;min-height:38px;background:#fff;color:#172033;cursor:pointer}.pde-canvas-node.is-selected{outline:2px solid #2563eb;outline-offset:1px}.pde-node-label{font-size:9px;text-transform:uppercase;letter-spacing:.7px;color:#2563eb;margin-bottom:7px}.pde-preview-heading{font-size:24px;font-weight:750}.pde-canvas-node p{white-space:pre-wrap}.pde-children{padding-left:12px;border-left:1px solid #dbe3ed}.pde-placeholder{padding:18px;background:#eef2f7;color:#64748b}.pde-preview-button{display:inline-block;padding:8px 12px;background:#2563eb;color:#fff;border-radius:6px}.pde-field{display:block;margin:0 0 10px}.pde-field span{display:block;color:#b6c7de;font-size:11px;margin-bottom:4px}.pde-field input,.pde-field textarea,.pde-field select{width:100%;background:#091426;color:#f8fafc;border:1px solid #344967;border-radius:6px;padding:8px}.pde-field textarea{min-height:80px}.pde-selected{color:#93c5fd}.pde-flags{display:grid;gap:8px;margin-top:14px;color:#b6c7de;font-size:11px}.pde-flags label{display:flex;gap:7px;align-items:center}.pde-actions{display:flex;gap:7px;margin-top:16px}.pde-actions .danger{border-color:#7f1d1d;color:#fecaca}@media(max-width:1000px){.pde-layout{grid-template-columns:190px minmax(250px,1fr)}.pde-inspector{grid-column:1/-1;border-left:0;border-top:1px solid #263653}}@media(max-width:620px){.pde-layout{display:block}.pde-panel{border:0!important;border-bottom:1px solid #263653}.pde-workspace{padding:8px}}';
    var style=document.createElement('style');style.id='pde-styles';style.textContent=css;document.head.appendChild(style);
  }
  CMS.registerWidget('page_document_builder','Page document builder',Builder);
  inject();
})();
