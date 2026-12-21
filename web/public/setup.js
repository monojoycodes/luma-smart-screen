'use strict';
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var put = function (id, t) { var el = $(id); if (el) el.textContent = t; };
  var sections = ['intro', 'device', 'link', 'approve', 'remote', 'connect', 'access', 'finish'];
  var steps = ['intro', 'device', 'connect', 'access', 'finish'];
  var shareKeys = ['photos', 'mail', 'googleCalendar', 'tasks', 'important'];
  var shareLabels = {
    photos: 'Google Photos',
    mail: 'Gmail',
    googleCalendar: 'Calendar',
    tasks: 'Tasks',
    important: 'Important notifications'
  };

  var state = null;
  var current = 'intro';
  var userName = '';
  var pairKey = '';
  var pairTimer = null;
  var pickTimer = null;
  var pollTimer = null;
  var pendingApproveCode = sessionStorage.getItem('pendingTV') || '';
  var importedCount = 0;

  try { userName = sessionStorage.getItem('lumaSetupName') || ''; } catch (e) {}

  function api(path, body) {
    return fetch(path, body ? {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    } : { cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (data) {
        if (!r.ok) {
          var err = new Error(String(r.status));
          err.status = r.status;
          err.data = data;
          throw err;
        }
        return data;
      });
    });
  }

  function showError(msg) {
    put('error', msg || '');
  }

  function stopPairPoll() {
    if (pairTimer) { clearInterval(pairTimer); pairTimer = null; }
  }

  function stopPickPoll() {
    if (pickTimer) { clearInterval(pickTimer); pickTimer = null; }
  }

  function buildJourney() {
    var box = $('journey');
    box.textContent = '';
    steps.forEach(function (id) {
      var bar = document.createElement('i');
      bar.dataset.step = id;
      box.appendChild(bar);
    });
  }

  function updateJourney(id) {
    var idx = steps.indexOf(id);
    if (idx < 0) {
      idx = id === 'link' ? 1 : id === 'approve' ? 1 : id === 'remote' ? 1 : 0;
    }
    Array.from($('journey').children).forEach(function (el, i) {
      el.classList.toggle('on', i <= idx);
    });
  }

  function show(id) {
    showError('');
    if (id !== 'link') stopPairPoll();
    if (id !== 'finish') {stopPickPoll();$('pick').disabled=false;$('pickerLink').hidden=true;}
    current = id;
    sections.forEach(function (s) {
      $(s).hidden = s !== id;
    });
    updateJourney(id);
    window.scrollTo(0,0);
    updateRequestBanner();
    const first=$(id).querySelector('input,button');
    if(first&&first.type!=='file'&&!first.disabled)first.focus({preventScroll:true});

    if(id==='finish')$('done').focus({preventScroll:true});
    if (id === 'intro') {
      $('name').value = userName || (state && state.name) || '';
      $('skipName').hidden = !(state && state.local && state.name);
      $('codeStart').hidden = !(state && state.local);
    }
    if (id === 'device') {
      put('who', userName || (state && state.name) || 'friend');
    }
    if (id === 'connect') {
      updateConnectUI();
    }
    if (id === 'access') {
      updateAccessUI();
      if(!state.name&&!userName){show('intro');return}
    }
    if (id === 'finish') {
      updateFinishUI();
    }
  }

  function isLocal() {
    return !!(state && state.local);
  }

  function isPaired() {
    return !!(state && !state.pair);
  }

  function updateHeader() {
    var exit = $('exit');
    exit.hidden = !isPaired() || !!(state && state.setupRequired);
  }

  function updateConnectUI() {
    var signedIn = !!(state && state.email);
    var hasGoogle = !!(state && state.google && state.google.length);
    var ready = !!(state && state.clientReady);
    $('registration').hidden = ready;
    $('disconnectSetup').hidden = !signedIn && !hasGoogle;
    if (signedIn) {
      put('account', 'Signed in as ' + state.email + '. Continue to choose what Luma can show.');
      put('signin', 'Switch Google account');
      put('continue', 'Continue with ' + state.email + ' →');
    } else if (hasGoogle) {
      put('account', 'Google is connected. Sign in again to confirm your account, or continue to review display permissions.');
      put('signin', 'Sign in with Google');
      put('continue', 'Review display permissions →');
    } else {
      put('account', 'Sign in to identify your Google account. You’ll choose what to share next.');
      put('signin', 'Sign in with Google');
      put('continue', 'Continue without Google →');
    }
    $('pairPC').hidden = !isLocal();
  }

  function updateAccessUI() {
    var sharing = (state && state.sharing) || {};
    shareKeys.forEach(function (k) {
      var available=state.email||(state.google||[]).includes(k==='important'?'mail':k);
      $(k).disabled=!available&&(k==='photos'||k==='important'||k==='mail'&&state.inboxStatus!=='connected');
      if(k==='photos')$(k).disabled=true;
      $(k).checked = !$(k).disabled&&sharing[k] === true;
    });
    put('sharingHint',state.email?'Only selected content appears on this PC and paired TVs.':'Sign in to enable Google services. Local tasks and linked calendars work without Google.');
    updateConsentNote();
  }

  function selectedSharing() {
    var out = {};
    shareKeys.forEach(function (k) { out[k] = !!$(k).checked; });
    return out;
  }

  function needsGoogleScopes(sharing) {
    if (!state || !state.email) return [];
    var granted = state.google || [];
    var need = [];
    if (sharing.photos && !granted.includes('photos')) need.push('photos');
    if ((sharing.mail || sharing.important) && !granted.includes('mail')) need.push('mail');
    if (sharing.googleCalendar && !granted.includes('googleCalendar') && !state.feedSet) need.push('googleCalendar');
    if (sharing.tasks && !granted.includes('tasks')) need.push('tasks');
    return need;
  }

  function updateConsentNote() {
    var sharing = selectedSharing();
    var chosen = shareKeys.filter(function (k) { return sharing[k]; });
    if (!chosen.length) {
      put('consent', 'Nothing personal will be shown on Luma — just the clock, greetings, quotes, and local weather.');
      put('save', 'Save choices →');
      return;
    }
    if (state && state.email) {
      var missing = needsGoogleScopes(sharing);
      if (missing.length) {
        put('consent', 'Google will ask for read-only access to the selected services. Unchecking a service hides it here. Manage prior grants in your Google account.');
        put('save', 'Save & approve on Google →');
      } else {
        put('consent', 'These choices apply to all displays. To revoke previous grants, use your Google account settings.');
        put('save', 'Save choices →');
      }
    } else {
      var note = 'Without Google sign-in, Calendar can use a private iCal link and Tasks stay local.';
      if (sharing.photos) note += ' Google Photos requires signing in with Google.';
      put('consent', note);
      put('save', 'Save choices →');
    }
  }

  function updateFinishUI() {
    var sharing = (state && state.sharing) || {};
    var available={tasks:true,mail:state.inboxStatus==='connected',googleCalendar:state.feedSet};
    (state.google||[]).forEach(function(k){available[k]=true});
    available.important=(state.google||[]).includes('mail');
    var missing=shareKeys.filter(k=>sharing[k]&&!available[k]).map(k=>shareLabels[k]);
    var enabled = shareKeys.filter(function (k) { return sharing[k]&&available[k]; }).map(function (k) { return shareLabels[k]; });
    put('summary', enabled.length
      ? 'Enabled for Luma · ' + enabled.join(', ') + '. Everything else stays hidden.'
      : 'Luma is set to ambient mode only (clock, weather, greetings, and quotes).');

    if(missing.length)put('summary',$('summary').textContent+' Still needs access · '+missing.join(', ')+'.');
    if(state.declined&&state.declined.length)showError('Google approved only some permissions. Review your choices to retry.');
    var canPick = false && !!(isLocal() && sharing.photos && state && state.google && state.google.includes('photos'));
    $('pickArea').hidden = !canPick;
    if (canPick) {
      var count = importedCount || (state && state.photos) || 0;
      put('pickStatus', count ? count + ' photo' + (count === 1 ? '' : 's') + ' saved on this PC for your displays.' : 'Pick up to 12 photos to display on Luma.');
    }

    put('pairSummary', pendingApproveCode?'Check that your TV shows '+pendingApproveCode+'. Pairing shares your selected content with that TV.':state.paired?state.paired+' paired display(s) will sync these choices.':'');
    put('done',pendingApproveCode?'Approve TV '+pendingApproveCode+' →':'Open Luma →');
    $('cancelPair').hidden=!pendingApproveCode;
  }

  function startTVPairing() {
    show('link');
    $('renew').hidden = true;
    $('qr').hidden = true;
    put('pin', '······');
    put('waiting', 'Creating pairing code…');
    api('/setup/start', { name: userName }).then(function (r) {
      if(current!=='link')return;pairKey = r.key;
      $('qr').src = r.qr;
      $('qr').hidden = false;
      put('pin', r.code);
      put('waiting', 'Waiting for PC approval · valid for 10 minutes');
      stopPairPoll();
      pairTimer = setInterval(function () {
        api('/setup/wait', { key: pairKey }).then(function (w) {
          if (w.paired) {
            stopPairPoll();
            put('waiting', 'Paired! Opening Luma…');
            setTimeout(function () { location.replace('/'); }, 500);
          } else if (w.expired) {
            stopPairPoll();
            put('waiting', 'Code expired. Generate a new one.');
            $('renew').hidden = false;
          }
        }).catch(function () {});
      }, 2000);
    }).catch(function (e) {
      put('waiting', e.status === 429 ? 'Too many requests. Wait a minute and try again.' : 'Could not create a pairing code.');
      $('renew').hidden = false;
    });
  }

  function updateRequestBanner() {
    var reqs = (state && state.local && state.pairRequests) || [];
    if (reqs.length && !pendingApproveCode && current !== 'approve') {
      $('request').hidden = false;
      put('viewRequest', 'Approve TV pairing request · ' + reqs[0]);
      $('viewRequest').onclick = function () {
        $('code').value = reqs[0];
        show('approve');
      };
    } else {
      $('request').hidden = true;
    }
  }

  function refreshState(initial) {
    return api('/state').then(function (s) {
      state = s;
      if (!userName && s.name) userName = s.name;
      updateHeader();
      updateRequestBanner();
      if(initial){if((!location.hash||location.hash==='#connect')&&s.name)userName=s.name;handleInitialRoute()}
      return s;
    }).catch(function () {
      if (initial) show('intro');
      showError('Cannot reach Luma right now. Make sure the server is running.');
    });
  }

  function handleInitialRoute() {
    var hash = location.hash || '';
    if (hash.indexOf('#link=') === 0) {
      var code = hash.slice(6).replace(/\D/g, '').slice(0, 6);
      history.replaceState(null, '', location.pathname);
      if (code.length === 6) {
        if (isLocal()) {
          $('code').value = code;
          show('approve');
          return;
        }
        api('/setup/request', { code: code }).then(function () {
          put('remoteHeading', 'Request sent to your PC');
          put('instructions', 'Open Luma on the computer running Luma to approve code ' + code + ' and finish setting up your TV.');
          show('remote');
        }).catch(function () {
          put('remoteHeading', 'Code not found or expired');
          put('instructions', 'Check the 6-digit code shown on your TV, or open the address below on the host PC.');
          show('remote');
        });
        return;
      }
    }

    if(hash==='#connect'&&isLocal()&&userName){show('connect');return}
    if (hash === '#access' && isLocal()) {
      history.replaceState(null, '', location.pathname);
      show('access');
      return;
    }

    if (hash === '#error' && isLocal()) {
      history.replaceState(null, '', location.pathname);
      show('connect');
      showError((state && state.oauthIssue) || 'Google sign-in did not complete. Please try again.');
      return;
    }

    if (hash === '#finish' && isLocal()) {
      history.replaceState(null, '', location.pathname);
      show('finish');
      return;
    }



    show('intro');
  }

  // Event wiring
  buildJourney();

  $('start').onsubmit = function (e) {
    e.preventDefault();
    var name = $('name').value.trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!name) return;
    userName = name;
    try { sessionStorage.setItem('lumaSetupName', name); } catch (err) {}
    show('device');
  };

  $('skipName').onclick = function () {
    if (state && state.name) {
      userName = state.name;
      try { sessionStorage.setItem('lumaSetupName', userName); } catch (err) {}
      show('device');
    }
  };

  $('codeStart').onclick = function () { show('approve'); };
  $('pairPC').onclick = function () { show('approve'); };

  $('tv').onclick = function () {
    startTVPairing();
  };

  $('pc').onclick = function () {
    if (isLocal()) {
      show('connect');
    } else {
      put('remoteHeading', 'Continue on the host PC');
      put('instructions', 'Open this address on the computer running Luma. Only that computer can change account access.');
      show('remote');
    }
  };

  $('renew').onclick = startTVPairing;

  Array.from(document.querySelectorAll('[data-back]')).forEach(function (btn) {
    btn.onclick = function () { show(btn.dataset.back); };
  });

  $('check').onsubmit = function (e) {
    e.preventDefault();
    var code = $('code').value.trim();
    if (!/^[0-9]{6}$/.test(code)) {
      showError('Enter the 6-digit code shown on your TV.');
      return;
    }
    showError('');
    api('/setup/check', { code: code }).then(function (info) {
      if (info.name && !userName) userName = info.name;
      pendingApproveCode=code;sessionStorage.setItem('pendingTV',code);
      if(userName)sessionStorage.setItem('lumaSetupName',userName);
      if(!userName){show('intro');return}
      if(state.configured){show('finish');return}
      show('connect');
      put('account', 'Finish setting up your PC to pair TV code ' + code + '.');
    }).catch(function (err) {
      if (err.status === 409) {
        pendingApproveCode = code;
        show('connect');
      } else if (err.status === 429) {
        showError('Too many attempts. Wait a minute and try again.');
      } else {
        showError('Code not found or expired. Check the code on your TV.');
      }
    });
  };

  $('signin').onclick = async function () {
    var btn = $('signin');
    btn.disabled = true;
    showError('');
    try {
      var r = await api('/authorize', {flow:'identity'});
      location.assign(r.url);
    } catch (e) {
      showError(e instanceof SyntaxError ? 'That file is not valid JSON.' : 'Google sign-in is not ready on this host yet.');
    } finally {
      btn.disabled = false;
    }
  };

  $('continue').onclick = function () {
    show('access');
  };

  $('disconnectSetup').onclick = function () {
    if (!confirm('Disconnect Google from Luma and remove any imported photos?')) return;
    api('/disconnect', {}).then(function () {
      importedCount = 0;
      return refreshState(false);
    }).then(function () {
      updateConnectUI();
    }).catch(function () {
      showError('Could not disconnect Google.');
    });
  };

  shareKeys.forEach(function (k) {
    $(k).onchange = updateConsentNote;
  });

  $('choose').onsubmit = async function (e) {
    e.preventDefault();
    var btn = $('save');
    btn.disabled = true;
    showError('');
    try {
      var sharing = selectedSharing();
      var name = userName || (state && state.name);if(!name){show('intro');return}
      await api('/setup/preferences', { name: name, sharing: sharing });
      await refreshState(false);

      var missing = needsGoogleScopes(sharing);
      if (missing.length) {
        var r = await api('/authorize', {
          flow: 'select',
          photos: sharing.photos,
          mail: !!(sharing.mail || sharing.important),
          googleCalendar: sharing.googleCalendar&&!state.feedSet,
          tasks: sharing.tasks
        });
        location.assign(r.url);
        return;
      }
      show('finish');
    } catch (err) {
      showError('Could not save your choices. Please try again.');
    } finally {
      btn.disabled = false;
    }
  };

  $('pick').onclick = function () {
    var btn = $('pick');
    btn.disabled = true;
    showError('');
    put('pickStatus', 'Opening Google Photos picker…');
    api('/setup/pick', {}).then(function (r) {
      var link = $('pickerLink');
      link.href = r.url;
      link.hidden = false;
      window.open(r.url, '_blank', 'noopener,noreferrer');
      put('pickStatus', 'Select up to 12 photos in the Google Photos tab, then return here.');
      stopPickPoll();
      var poll = function () {
        api('/setup/import', {}).then(function (res) {
          if(current!=='finish')return; if (res.count != null) {
            stopPickPoll();
            importedCount = res.count;
            link.hidden = true;
            btn.disabled = false;
            put('pickStatus', 'Imported ' + res.count + ' photo' + (res.count === 1 ? '' : 's') + ' to Luma.');
            refreshState(false);
          } else {
            pickTimer = setTimeout(poll, res.wait || 5000);
          }
        }).catch(function () {
          stopPickPoll();
          btn.disabled = false;
          put('pickStatus', 'No photos imported. Select photos and try again.');
        });
      };
      pickTimer = setTimeout(poll, r.wait || 5000);
    }).catch(function () {
      btn.disabled = false;
      put('pickStatus', 'Could not open Google Photos. Check that the Google Photos Picker API is enabled.');
    });
  };

  function clearPair(){
    sessionStorage.removeItem('pendingTV');pendingApproveCode='';
  }
  $('cancelPair').onclick=function(){clearPair();show('intro')};
  $('done').onclick = async function () {
    if(pendingApproveCode){
      $('done').disabled=true;
      try{await api('/setup/approve',{code:pendingApproveCode});clearPair()}
      catch(e){$('done').disabled=false;showError('Pairing failed. Check the code or get a new one on the TV.');return}
    }
    sessionStorage.removeItem('lumaSetupName');
    location.replace('/');
  };
  document.addEventListener('keydown',function(e){
    if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key))return;
    if(e.target.tagName==='INPUT'&&e.target.type!=='checkbox'&&['ArrowLeft','ArrowRight'].includes(e.key))return;
    const list=Array.from(document.querySelectorAll('main input,main button,main a,header a')).filter(el=>!el.disabled&&el.getClientRects().length);
    if(!list.length)return;
    e.preventDefault();
    const index=list.indexOf(document.activeElement),delta=['ArrowDown','ArrowRight'].includes(e.key)?1:-1;
    list[(index+delta+list.length)%list.length].focus()
  });
  document.querySelectorAll('b').forEach(el=>el.textContent=el.textContent.replace(':4317/',':'+location.port+'/'));
  refreshState(true);
  pollTimer = setInterval(function () {
    if (state && state.local) refreshState(false);
  }, 5000);
})();
