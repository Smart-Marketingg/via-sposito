/* Via Sposito - shared client store for website forms + the /admin CRM.
   Visitor submissions: POST form-encoded to the Apps Script endpoint (no-cors).
   Admin: readable form-encoded POSTs; session token in sessionStorage (or localStorage when "keep me signed in"). */
(function(){
  var SESSION_KEY = 'vs-crm-session';
  var LOCAL_KEY = 'vs-crm-local-submissions';
  var mem = { records: [], demo: false };

  function endpoint(){ return (typeof window.FN_FORM_ENDPOINT === 'string' && /^https:\/\//.test(window.FN_FORM_ENDPOINT)) ? window.FN_FORM_ENDPOINT : ''; }
  function rid(){
    var a = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function(b){ return ('0'+b.toString(16)).slice(-2); }).join('');
  }
  function encode(obj){
    return Object.keys(obj).filter(function(k){ return obj[k] !== undefined && obj[k] !== null; })
      .map(function(k){ return encodeURIComponent(k)+'='+encodeURIComponent(String(obj[k])); }).join('&');
  }
  function session(){
    try{ return JSON.parse(sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY) || 'null'); }catch(e){ return null; }
  }
  function saveSession(s, remember){
    try{ sessionStorage.removeItem(SESSION_KEY); localStorage.removeItem(SESSION_KEY); }catch(e){}
    if(!s) return;
    try{ (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(s)); }catch(e){}
  }
  function post(params){
    var url = endpoint();
    if(!url) return Promise.reject(new Error('No endpoint configured'));
    return fetch(url, {
      method:'POST', mode:'cors', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', redirect:'follow',
      headers:{ 'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8' },
      body: encode(params)
    }).then(function(r){ return r.text(); }).then(function(t){
      var j; try{ j = JSON.parse(t); }catch(e){ throw new Error('Unexpected response from endpoint'); }
      if(j && j.ok === false){ var err = new Error(j.error || 'Request failed'); err.code = j.code; throw err; }
      return j;
    });
  }
  function auth(params){
    var s = session();
    if(!s || !s.token) return Promise.reject(Object.assign(new Error('Not signed in'), {code:'NOAUTH'}));
    return post(Object.assign({ token:s.token }, params)).catch(function(e){
      if(e.code === 'NOAUTH' || /session/i.test(e.message||'')){ saveSession(null); e.code = 'NOAUTH'; }
      throw e;
    });
  }

  /* ---------- visitor submissions ---------- */
  function submit(form, fields){
    var meta = fields.__meta || {}; delete fields.__meta;
    var id = rid();
    var params = { id:id, formType:form, location:meta.location || '', formId:meta.formId || '', pageUrl:location.href, submittedAt:new Date().toISOString(), website: fields.website || '' };
    delete fields.website;
    Object.keys(fields).forEach(function(k){ if(k.indexOf('resume') === 0 || typeof fields[k] === 'string') params[k] = fields[k]; });
    var url = endpoint();
    if(!url){
      // Testing only: no endpoint configured, keep locally so the CRM preview can show it.
      try{ var arr = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]'); arr.unshift(normalize(Object.assign({}, params, {status:'New', notes:'[]'}))); localStorage.setItem(LOCAL_KEY, JSON.stringify(arr.slice(0,200))); }catch(e){}
      return Promise.resolve({ ok:true, id:id, local:true });
    }
    try{
      fetch(url, { method:'POST', mode:'no-cors', credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', headers:{ 'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8' }, body: encode(params), keepalive:true });
    }catch(e){}
    return Promise.resolve({ ok:true, id:id });
  }

  /* ---------- record shape ---------- */
  var META = { id:1, formType:1, location:1, formId:1, pageUrl:1, submittedAt:1, website:1, resumeName:1, resumeType:1, resumeData:1, resumeUrl:1, status:1, notes:1 };
  function pick(fields, re){ var hit=''; Object.keys(fields).some(function(k){ if(re.test(k) && String(fields[k]||'').trim()){ hit=String(fields[k]).trim(); return true; } return false; }); return hit; }
  function normalize(raw){
    var f = raw.fields || {};
    if(!raw.fields){ Object.keys(raw).forEach(function(k){ if(!META[k]) f[k] = raw[k]; }); }
    var notes = raw.notes; if(typeof notes === 'string'){ try{ notes = JSON.parse(notes || '[]'); }catch(e){ notes = []; } }
    return {
      id: String(raw.id || ''), form: formKey(raw.formType || raw.form || ''), location: raw.location || f['Preferred Location'] || f['Location'] || '',
      formId: raw.formId || '', page: raw.pageUrl || raw.page || '', submittedAt: raw.submittedAt || '',
      name: raw.name || pick(f, /^name$|full ?name/i), email: raw.email || pick(f, /e-?mail/i), phone: raw.phone || pick(f, /phone/i),
      topic: raw.topic || pick(f, /reason|event type|position|service/i), message: raw.message || pick(f, /^message$|^details$|^about$|tell us/i),
      resumeName: raw.resumeName || '', resumeUrl: raw.resumeUrl || '', status: STATUSES.indexOf(raw.status) > -1 ? raw.status : 'New', notes: Array.isArray(notes) ? notes : [], fields: f
    };
  }
  var STATUSES = ['New','Contacted','Scheduled','Won','Closed'];
  function formKey(t){ t = String(t).toLowerCase(); if(/private|cater/.test(t)) return 'Private Events'; if(/career|team|appl/.test(t)) return 'Careers'; return 'Contact'; }

  /* ---------- demo data ---------- */
  function demoRecords(){
    var now = Date.now(), d = function(h){ return new Date(now - h*3600e3).toISOString(); };
    return [
      { id:'demo1', formType:'Private Events', location:'Colts Neck', submittedAt:d(3), status:'New', notes:'[]', fields:{ 'Name':'Marianna DeLuca','Phone':'732-555-0142','Email':'marianna.deluca@example.com','Event Date':'2026-11-14','Event Time':'18:30','Event Type':'Rehearsal Dinner','Guests':'38','Preferred Location':'Colts Neck','Service':'Private Event','Details':'Looking at the back room for a rehearsal dinner the night before our wedding. Family-style would be ideal. Two guests are gluten-free.' } },
      { id:'demo2', formType:'Contact', location:'Red Bank', submittedAt:d(9), status:'Contacted', notes:JSON.stringify([{at:d(7),text:'Left voicemail, will try again tomorrow.'}]), fields:{ 'Name':'Tom Baxter','Phone':'908-555-0188','Email':'tbaxter@example.com','Reason for Inquiry':'Large Party','Message':'Do you take parties of 14 on a Saturday night in Red Bank? Anniversary dinner.' } },
      { id:'demo3', formType:'Careers', location:'Old Bridge', submittedAt:d(26), status:'Scheduled', notes:JSON.stringify([{at:d(20),text:'Interview set for Thursday 2pm with Chef.'}]), fields:{ 'Name':'Luis Ortega','Phone':'732-555-0117','Email':'luis.ortega@example.com','Position':'Line Cook / Chef','Location':'Old Bridge','Availability':'Full-time','Years of Experience':'6','About':'Six years on the line, two at an Italian scratch kitchen in Freehold. Comfortable with fresh pasta and wood-fired ovens.' }, resumeName:'Luis-Ortega-Resume.pdf', resumeUrl:'https://drive.google.com/file/d/demo/view' },
      { id:'demo4', formType:'Private Events', location:'Old Bridge', submittedAt:d(52), status:'Won', notes:JSON.stringify([{at:d(40),text:'Deposit received. Menu B, 60 guests.'}]), fields:{ 'Name':'Priya Natarajan','Phone':'848-555-0163','Email':'priya.n@example.com','Event Date':'2026-12-06','Event Time':'13:00','Event Type':'Corporate Holiday Lunch','Guests':'60','Preferred Location':'Old Bridge','Service':'Private Event','Details':'Office holiday lunch. Need a buffet option and a few vegetarian entrees.' } },
      { id:'demo5', formType:'Contact', location:'Colts Neck', submittedAt:d(80), status:'Closed', notes:'[]', fields:{ 'Name':'Dana Whitfield','Email':'dana.w@example.com','Reason for Inquiry':'Gift Cards','Message':'Can gift cards bought online be used at all three locations?' } },
      { id:'demo6', formType:'Careers', location:'Colts Neck', submittedAt:d(120), status:'New', notes:'[]', fields:{ 'Name':'Sofia Greco','Phone':'732-555-0101','Email':'sofia.greco@example.com','Position':'Bartender','Location':'Colts Neck','Availability':'Part-time','Years of Experience':'3','About':'Three years behind the bar in Asbury Park. Strong on classic cocktails and Italian wine.' } }
    ].map(normalize);
  }

  /* ---------- admin ---------- */
  var store = {
    STATUSES: STATUSES,
    hasEndpoint: function(){ return !!endpoint(); },
    endpoint: endpoint,
    submit: submit,
    normalize: normalize,
    formKey: formKey,
    session: session,
    isDemo: function(){ return mem.demo; },
    startDemo: function(){ mem.demo = true; mem.records = demoRecords(); var local=[]; try{ local = JSON.parse(localStorage.getItem(LOCAL_KEY)||'[]'); }catch(e){} mem.records = local.map(normalize).concat(mem.records); return Promise.resolve(mem.records.slice()); },
    requestLink: function(email, remember){
      return post({ action:'requestLink', email:String(email||'').trim().toLowerCase(), remember: remember ? '1' : '0', origin: location.origin });
    },
    redeem: function(token){
      return post({ action:'redeem', t:token }).then(function(j){
        var s = { token:j.token, email:j.email, exp:j.exp, remember:!!j.remember };
        saveSession(s, !!j.remember); return s;
      });
    },
    pull: function(){
      if(mem.demo) return Promise.resolve(mem.records.slice());
      return auth({ action:'list' }).then(function(j){ mem.records = (j.records||[]).map(normalize); return mem.records.slice(); });
    },
    update: function(id, patch){
      var rec = mem.records.filter(function(r){ return r.id===id; })[0];
      if(rec){ if(patch.status) rec.status = patch.status; if(patch.notes) rec.notes = patch.notes; if(patch.location!==undefined) rec.location = patch.location; }
      if(mem.demo) return Promise.resolve({ ok:true });
      var p = { action:'update', id:id }; if(patch.status) p.status = patch.status; if(patch.notes) p.notes = JSON.stringify(patch.notes); if(patch.location!==undefined) p.location = patch.location;
      return auth(p);
    },
    remove: function(id){
      mem.records = mem.records.filter(function(r){ return r.id!==id; });
      if(mem.demo) return Promise.resolve({ ok:true });
      return auth({ action:'delete', id:id });
    },
    logout: function(){
      var s = session(); saveSession(null); mem.records = []; mem.demo = false;
      if(s && s.token && endpoint()) return post({ action:'logout', token:s.token }).catch(function(){ return {ok:true}; });
      return Promise.resolve({ ok:true });
    }
  };
  window.CRMStore = store;
})();
