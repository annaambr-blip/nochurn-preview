/* FAU site forms.
   Submissions are stored in the association's WordPress, plugin Forminator
   (wp-admin > Forminator > Submissions): report form = "PDF" (id 847),
   membership form = "Контактная форма" (id 829).
   FORMS_PAGE is a WordPress page that contains both Forminator forms; it is used
   only to get a fresh security token (nonce) before sending. */
(function(){
  var FORMS_PAGE='/fau-forms/';
  var AJAX='/wp-admin/admin-ajax.php';
  var FALLBACK_EMAIL='contact@fintech-association.com';

  function open(id){var m=document.getElementById(id);if(!m)return;m.hidden=false;document.body.style.overflow='hidden';var i=m.querySelector('input');if(i)setTimeout(function(){i.focus()},50)}
  function close(m){m.hidden=true;document.body.style.overflow=''}
  document.querySelectorAll('[data-modal]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();open(a.getAttribute('data-modal'))})});
  document.querySelectorAll('.modal').forEach(function(m){
    m.addEventListener('click',function(e){if(e.target===m||e.target.classList.contains('mx'))close(m)});
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')document.querySelectorAll('.modal:not([hidden])').forEach(close)});
  if(location.hash==='#get-report')open('m-report');
  if(location.hash==='#apply')open('m-member');

  function token(formId){
    return fetch(FORMS_PAGE+'?nc='+Date.now(),{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(h){
      var d=new DOMParser().parseFromString(h,'text/html');var f=d.getElementById('forminator-module-'+formId);
      if(!f)throw 0;return{nonce:f.querySelector('[name=forminator_nonce]').value,page:(f.querySelector('[name=page_id]')||{}).value||''};
    });
  }
  function send(form){
    var id=form.getAttribute('data-form-id');
    return token(id).then(function(t){
      var fd=new FormData(form);
      fd.append('forminator_nonce',t.nonce);fd.append('form_id',id);fd.append('page_id',t.page);
      fd.append('form_type','default');fd.append('current_url',location.href);fd.append('render_id','0');
      fd.append('referer_url',document.referrer||'');fd.append('_wp_http_referer',FORMS_PAGE);
      fd.append('action','forminator_submit_form_custom-forms');
      return fetch(AJAX,{method:'POST',body:fd,credentials:'same-origin'}).then(function(r){return r.json()}).then(function(j){if(!j||!j.success)throw 0});
    });
  }
  document.querySelectorAll('form.fx').forEach(function(form){
    form.addEventListener('submit',function(e){
      e.preventDefault();
      var err=form.querySelector('.ferr');err.hidden=true;
      var bad=[].slice.call(form.querySelectorAll('[required]')).filter(function(i){return !i.value.trim()||(i.type==='email'&&!/^\S+@\S+\.\S+$/.test(i.value))});
      if(bad.length){err.textContent='Please fill in the required fields.';err.hidden=false;bad[0].focus();return}
      var b=form.querySelector('.fsend');b.disabled=true;b.textContent='Sending…';
      var kind=form.getAttribute('data-kind');var box=form.parentNode;
      function done(){form.hidden=true;box.querySelector('.fdone').hidden=false}
      send(form).then(done).catch(function(){
        if(kind==='report'){done();return}   // never block the report download
        b.disabled=false;b.textContent='Send application';
        err.innerHTML='Something went wrong. Please write to us at <a href="mailto:'+FALLBACK_EMAIL+'">'+FALLBACK_EMAIL+'</a>.';err.hidden=false;
      });
    });
  });
})();
