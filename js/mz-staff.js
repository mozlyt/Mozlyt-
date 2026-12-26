/* MOZLYT HQ staff, round 1 of the hiring flow: positions, staff sign-in and contracts.
   Owner: Positions (what each job is and which HQ screens it opens), Contracts, and on Members & Staff a
          "Sign-in & position" sheet to invite a person, give them a position, suspend or restore them, or mark them as left.
   Staff: sign in at admin.html with their own account and see My work (their position, contract and tasks)
          plus only the screens their position allows. The database enforces the same limits.
   Invitation link: admin.html?type=invite&token_hash=... signs the person in so they can choose a password. */
(function () {
  var RIGHTS = [['book', 'Bookings', 'See and update bookings'], ['ord', 'Orders', 'See and update orders'],
    ['fapp', 'Franchise requests', 'See franchise requests'], ['papp', 'Work with us', 'See Work with us applications']];
  var KIND = { permanent: 'Permanent', fixed_term: 'Fixed term', casual: 'Casual', internship: 'Internship' };
  var PER = { month: 'a month', week: 'a week', day: 'a day', hour: 'an hour' };
  var ST = { contact: 'No sign-in yet', invited: 'Invited', active: 'Can sign in', suspended: 'Suspended', left: 'Left' };
  var TS = { open: 'To do', in_progress: 'Started', submitted: 'Sent for review', done: 'Done' };
  var D = { pos: [], dep: [], mem: [], ctr: [] }, ACC = null, UI = null;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ui() { return UI || (UI = window.LZ && LZ.ui ? LZ.ui.for('MOZLYT HQ') : null); }
  function toast(t, bad) { var u = ui(); if (u) { if (bad) u.warn(t); else u.ok(t); } }
  function fail(e) { toast((e && (e.error || e.message)) || 'That did not work. Try again.', true); }
  function chk(r) { if (r && r.ok === false) throw new Error(r.error || 'That did not work. Try again.'); return r; }
  function day(d) { if (!d) return ''; try { return new Date(d + (String(d).length === 10 ? 'T12:00:00' : '')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } }
  function money(c) { if (c.pay_amount == null) return 'Pay not set'; return (c.pay_currency === 'GHS' ? 'GH₵' : c.pay_currency + ' ') + Number(c.pay_amount).toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) + ' ' + (PER[c.pay_period] || ''); }
  function depName(id) { var d = D.dep.filter(function (x) { return x.id === id; })[0]; return d ? d.name : ''; }
  function posName(id) { var p = D.pos.filter(function (x) { return x.id === id; })[0]; return p ? p.title : ''; }
  function load() { return Promise.all([MZ.q('hq_positions', 'select=*&order=sort.asc,title.asc'), MZ.q('hq_departments', 'select=id,name&order=sort.asc,id.asc'),
      MZ.q('hq_members', 'select=*&order=name.asc'), MZ.q('hq_contracts', 'select=*&order=start_date.desc,id.desc')])
    .then(function (r) { D.pos = r[0] || []; D.dep = r[1] || []; D.mem = r[2] || []; D.ctr = r[3] || []; }); }
  function css() {
    if ($('#mzs-css')) return; var s = document.createElement('style'); s.id = 'mzs-css';
    s.textContent = 'html body.mz-staff #dashView #dtabs [data-mzs-off],html body.mz-staff #dashView #hqTop [data-mzs-off],html body.mz-staff #hqTop [data-mzs-off],body.mz-staff [data-mzs-off]{display:none!important}.mzs-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}.mzs-tags{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.mzs-tag{font-size:12.5px;padding:3px 9px;border-radius:99px;background:#EEF2EF;color:#36475a}.mzs-tag.g{background:#E3F4EA;color:#14663f}.mzs-tag.o{background:#FFF1E0;color:#9A5B13}' +
      '.mzs-p{margin:6px 0 0;font-size:14.5px;line-height:1.55;white-space:pre-wrap}.mzs-k{font-size:12.5px;color:#5b6b7c;margin-top:10px;font-weight:600;text-transform:uppercase;letter-spacing:.04em}' +
      '.mzs-f{display:grid;gap:12px}.mzs-f label{display:grid;gap:5px;font-size:14px;font-weight:600}.mzs-f input,.mzs-f textarea,.mzs-f select{font:inherit;font-weight:400;padding:11px 12px;border:1px solid #cfd8d2;border-radius:10px;background:#fff;color:inherit}.mzs-f small{font-weight:400;color:#5b6b7c}' +
      '.mzs-2{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}.mzs-ck{display:flex!important;grid-template-columns:none;align-items:flex-start;gap:10px;font-weight:600}.mzs-ck input{width:20px;height:20px;margin-top:2px;flex:none}.mzs-ck span small{display:block}' +
      '.mzs-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.mzs-msg{margin:10px 0 0;padding:9px 12px;border-radius:10px;font-size:14px;background:#FDECEC;color:#B42318}.mzs-empty{padding:16px 2px;color:#4b5a6a}' +
      '.mzs-task{border-top:1px solid #eef2ef;padding:12px 0}.mzs-task:first-child{border-top:0}.mzs-task b{display:block}.mzs-sheet{border:2px solid #CDE8D8}';
    document.head.appendChild(s);
  }

  /* ================= owner: Positions ================= */
  function positions() {
    var P = $('#pane-pos'); if (!P) return; css(); P.innerHTML = head('Positions', 'Every job at MOZLYT: what it is for, the duties, what the person needs, and which HQ screens they can open.') + '<div class="card2">Loading…</div>';
    load().then(function () { drawPos(); }, function (e) { P.innerHTML = head('Positions', '') + '<div class="card2">' + esc(e.message) + '</div>'; });
  }
  function head(t, s) { return '<div class="ovhead"><h2>' + esc(t) + '</h2><p class="sub">' + esc(s) + '</p></div>'; }
  function drawPos(editId) {
    var P = $('#pane-pos'), holders = function (id) { return D.mem.filter(function (m) { return m.position_id === id && m.status !== 'left'; }); };
    var groups = {}; D.pos.forEach(function (p) { var k = depName(p.dept_id) || 'No department'; (groups[k] = groups[k] || []).push(p); });
    var h = head('Positions', 'Every job at MOZLYT: what it is for, the duties, what the person needs, and which HQ screens they can open.') +
      '<div class="mzs-btns" style="margin:0 0 14px"><button class="btn primary" type="button" data-pos-new>Add a position</button></div><div id="mzsPosForm"></div>';
    h += D.pos.length ? Object.keys(groups).map(function (g) {
      return '<h3 style="margin:18px 0 8px">' + esc(g) + '</h3>' + groups[g].map(function (p) {
        var hs = holders(p.id);
        return '<div class="card2" style="margin-bottom:12px"><div class="mzs-row"><div><b>' + esc(p.title) + '</b>' + (p.active ? '' : ' <span class="mzs-tag o">Not in use</span>') +
          (p.reports_to ? '<div class="m">Reports to ' + esc(posName(p.reports_to)) + '</div>' : '') + '</div><button class="b2 ghost" type="button" data-pos-edit="' + p.id + '">Edit</button></div>' +
          (p.purpose ? '<p class="mzs-p">' + esc(p.purpose) + '</p>' : '') +
          '<div class="mzs-tags">' + (p.rights.length ? p.rights.map(function (r) { var x = RIGHTS.filter(function (y) { return y[0] === r; })[0]; return '<span class="mzs-tag g">' + esc(x ? x[1] : r) + '</span>'; }).join('') : '<span class="mzs-tag">My work only</span>') + '</div>' +
          '<div class="m" style="margin-top:8px">' + (hs.length ? 'Held by ' + hs.map(function (m) { return esc(m.name); }).join(', ') : 'Nobody holds this position yet') + '</div></div>';
      }).join('');
    }).join('') : '<div class="card2 mzs-empty">No positions yet. Add the first one, for example Dispatch officer or Front desk.</div>';
    P.innerHTML = h;
    if (editId !== undefined) posForm(editId);
  }
  function posForm(id) {
    var p = D.pos.filter(function (x) { return x.id === id; })[0] || { title: '', dept_id: null, reports_to: null, purpose: '', duties: '', requirements: '', equipment: '', rights: [], active: true };
    var F = $('#mzsPosForm'); if (!F) return;
    F.innerHTML = '<div class="card2 mzs-sheet" style="margin-bottom:14px"><h3 style="margin:0 0 12px">' + (p.id ? 'Edit ' + esc(p.title) : 'New position') + '</h3><form class="mzs-f" id="mzsPF">' +
      '<label>Position name<input name="title" required maxlength="80" value="' + esc(p.title) + '" placeholder="For example Dispatch officer"></label>' +
      '<div class="mzs-2"><label>Department<select name="dept_id" aria-label="Department"><option value="">No department</option>' + D.dep.map(function (d) { return '<option value="' + d.id + '"' + (d.id === p.dept_id ? ' selected' : '') + '>' + esc(d.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>Reports to<select name="reports_to" aria-label="Reports to"><option value="">The owner</option>' + D.pos.filter(function (x) { return x.id !== p.id; }).map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.reports_to ? ' selected' : '') + '>' + esc(x.title) + '</option>'; }).join('') + '</select></label></div>' +
      '<label>What this position is for<textarea name="purpose" rows="2" maxlength="300">' + esc(p.purpose) + '</textarea></label>' +
      '<label>Duties<textarea name="duties" rows="4" maxlength="2000" placeholder="One duty per line">' + esc(p.duties) + '</textarea></label>' +
      '<label>Requirements<textarea name="requirements" rows="3" maxlength="2000" placeholder="Skills, experience or papers the person needs">' + esc(p.requirements) + '</textarea></label>' +
      '<label>Equipment the person gets<textarea name="equipment" rows="2" maxlength="1000" placeholder="One item per line">' + esc(p.equipment) + '</textarea></label>' +
      '<div><div class="mzs-k" style="margin:0 0 8px">HQ screens this position can open</div><div style="display:grid;gap:10px">' + RIGHTS.map(function (r) {
        return '<label class="mzs-ck"><input type="checkbox" name="r_' + r[0] + '"' + (p.rights.indexOf(r[0]) > -1 ? ' checked' : '') + '><span>' + esc(r[1]) + '<small>' + esc(r[2]) + '</small></span></label>'; }).join('') +
      '<small style="font-weight:400;color:#5b6b7c">Everyone also gets My work, with their own position, contract and tasks.</small></div></div>' +
      (p.id ? '<label class="mzs-ck"><input type="checkbox" name="active"' + (p.active ? ' checked' : '') + '><span>In use<small>Untick to stop using this position. People in it keep My work but lose its screens.</small></span></label>' : '') +
      '<p class="mzs-msg" id="mzsPM" hidden></p><div class="mzs-btns"><button class="btn primary" type="submit">' + (p.id ? 'Save changes' : 'Add position') + '</button><button class="b2 ghost" type="button" data-pos-cancel>Cancel</button></div></form></div>';
    F.scrollIntoView({ block: 'start' });
    $('#mzsPF').onsubmit = function (e) {
      e.preventDefault(); var f = e.target, b = $('button[type=submit]', f), msg = $('#mzsPM');
      var row = { title: f.title.value.trim(), dept_id: f.dept_id.value ? +f.dept_id.value : null, reports_to: f.reports_to.value ? +f.reports_to.value : null, purpose: f.purpose.value.trim(),
        duties: f.duties.value.trim(), requirements: f.requirements.value.trim(), equipment: f.equipment.value.trim(), rights: RIGHTS.filter(function (r) { return f['r_' + r[0]].checked; }).map(function (r) { return r[0]; }) };
      if (p.id) row.active = f.active.checked;
      if (row.title.length < 2) { msg.hidden = false; msg.textContent = 'Give the position a name.'; return; }
      if (D.pos.some(function (x) { return x.id !== p.id && x.title.trim().toLowerCase() === row.title.toLowerCase(); })) { msg.hidden = false; msg.textContent = 'There is already a position called ' + row.title + '.'; return; }
      b.disabled = true;
      (p.id ? MZ.update('hq_positions', 'id=eq.' + p.id, row) : MZ.insert('hq_positions', row)).then(function () { toast(p.id ? 'Position saved.' : 'Position added.'); return load(); })
        .then(function () { drawPos(); }, function (er) { b.disabled = false; msg.hidden = false; msg.textContent = er.message; });
    };
  }

  /* ================= owner: Contracts ================= */
  function contracts() {
    var P = $('#pane-ctr'); if (!P) return; css(); P.innerHTML = head('Contracts', 'Each person\'s employment contract: type, start date, pay and notice.') + '<div class="card2">Loading…</div>';
    load().then(drawCtr, function (e) { P.innerHTML = '<div class="card2">' + esc(e.message) + '</div>'; });
  }
  function ctrCard(c, withName) {
    var m = D.mem.filter(function (x) { return x.id === c.member_id; })[0] || {};
    var tag = c.status === 'active' ? '<span class="mzs-tag g">Active</span>' : c.status === 'draft' ? '<span class="mzs-tag o">Draft, not started</span>' : '<span class="mzs-tag">Ended ' + esc(day(c.ended_on)) + '</span>';
    return '<div class="card2" style="margin-bottom:12px"><div class="mzs-row"><div><b>' + (withName ? esc(m.name || 'Person') + ' · ' : '') + esc(KIND[c.kind]) + '</b><div class="m">' + esc(posName(c.position_id) || 'No position') + '</div></div>' + tag + '</div>' +
      '<div class="mzs-2" style="margin-top:10px"><div><div class="mzs-k">Starts</div>' + esc(day(c.start_date)) + '</div><div><div class="mzs-k">Ends</div>' + (c.end_date ? esc(day(c.end_date)) : 'No end date') + '</div>' +
      '<div><div class="mzs-k">Pay</div>' + esc(money(c)) + '</div><div><div class="mzs-k">Probation</div>' + (c.probation_months ? c.probation_months + (c.probation_months === 1 ? ' month' : ' months') : 'None') + '</div></div>' +
      (c.hours_per_week || c.notice ? '<p class="mzs-p">' + [c.hours_per_week ? c.hours_per_week + ' hours a week' : '', c.notice ? 'Notice: ' + esc(c.notice) : ''].filter(Boolean).join(' · ') + '</p>' : '') +
      (c.ended_reason && c.status === 'ended' ? '<p class="mzs-p">Ended because: ' + esc(c.ended_reason) + '</p>' : '') +
      (c.status === 'draft' ? '<div class="mzs-btns"><button class="btn primary" type="button" data-ctr-start="' + c.id + '">Start contract</button><button class="b2 ghost" type="button" data-ctr-edit="' + c.id + '">Edit</button><button class="b2 ghost" type="button" data-ctr-del="' + c.id + '">Delete draft</button></div>' :
        c.status === 'active' ? '<div class="mzs-btns"><button class="b2 ghost" type="button" data-ctr-end="' + c.id + '">End contract</button></div>' : '') + '</div>';
  }
  function drawCtr(editId, forMember) {
    var P = $('#pane-ctr'), live = D.mem.filter(function (m) { return m.status !== 'left'; });
    var h = head('Contracts', 'Each person\'s employment contract: type, start date, pay and notice.') +
      '<div class="mzs-btns" style="margin:0 0 14px"><button class="btn primary" type="button" data-ctr-new>New contract</button></div><div id="mzsCtrForm"></div>';
    var act = D.ctr.filter(function (c) { return c.status !== 'ended'; }), old = D.ctr.filter(function (c) { return c.status === 'ended'; });
    var none = live.filter(function (m) { return !D.ctr.some(function (c) { return c.member_id === m.id && c.status === 'active'; }); });
    h += act.length ? act.map(function (c) { return ctrCard(c, true); }).join('') : '<div class="card2 mzs-empty">No contracts yet.</div>';
    if (none.length) h += '<div class="card2" style="margin-top:12px"><b>People without an active contract</b><div class="m" style="margin-top:6px">' + none.map(function (m) { return esc(m.name); }).join(', ') + '</div></div>';
    if (old.length) h += '<h3 style="margin:20px 0 8px">Ended contracts</h3>' + old.map(function (c) { return ctrCard(c, true); }).join('');
    P.innerHTML = h;
    if (editId !== undefined || forMember) ctrForm(editId, forMember);
  }
  function ctrForm(id, forMember) {
    var c = D.ctr.filter(function (x) { return x.id === id; })[0], live = D.mem.filter(function (m) { return m.status !== 'left'; });
    if (!c) { var m0 = D.mem.filter(function (m) { return m.id === forMember; })[0]; c = { member_id: forMember || null, position_id: m0 ? m0.position_id : null, kind: 'permanent', start_date: new Date().toISOString().slice(0, 10), end_date: null, probation_months: 3, pay_amount: null, pay_currency: 'GHS', pay_period: 'month', hours_per_week: 40, notice: '', notes: '' }; }
    var F = $('#mzsCtrForm'); if (!F) return;
    if (!live.length) { F.innerHTML = '<div class="card2 mzs-empty">Add people on Members & Staff first, then make their contracts here.</div>'; return; }
    var opt = function (o, v) { return Object.keys(o).map(function (k) { return '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(o[k]) + '</option>'; }).join(''); };
    F.innerHTML = '<div class="card2 mzs-sheet" style="margin-bottom:14px"><h3 style="margin:0 0 12px">' + (c.id ? 'Edit draft contract' : 'New contract') + '</h3><form class="mzs-f" id="mzsCF">' +
      '<div class="mzs-2"><label>Person<select name="member_id" aria-label="Person" required><option value="">Choose a person</option>' + live.map(function (m) { return '<option value="' + m.id + '"' + (m.id === c.member_id ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('') + '</select></label>' +
      '<label>Position<select name="position_id" aria-label="Position"><option value="">No position</option>' + D.pos.filter(function (p) { return p.active || p.id === c.position_id; }).map(function (p) { return '<option value="' + p.id + '"' + (p.id === c.position_id ? ' selected' : '') + '>' + esc(p.title) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="mzs-2"><label>Type<select name="kind" aria-label="Contract type">' + opt(KIND, c.kind) + '</select></label><label>Probation<select name="probation_months" aria-label="Probation">' + [0, 1, 2, 3, 4, 5, 6].map(function (n) { return '<option value="' + n + '"' + (n === c.probation_months ? ' selected' : '') + '>' + (n ? n + (n === 1 ? ' month' : ' months') : 'No probation') + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="mzs-2"><label>Start date<input type="date" name="start_date" required value="' + esc(c.start_date || '') + '"></label><label>End date<input type="date" name="end_date" value="' + esc(c.end_date || '') + '"><small>Needed for a fixed-term contract</small></label></div>' +
      '<div class="mzs-2"><label>Pay (GH₵)<input type="number" name="pay_amount" min="0" step="0.01" inputmode="decimal" value="' + (c.pay_amount == null ? '' : esc(c.pay_amount)) + '"></label><label>Paid<select name="pay_period" aria-label="Paid every">' + opt({ month: 'Monthly', week: 'Weekly', day: 'Daily', hour: 'Hourly' }, c.pay_period) + '</select></label></div>' +
      '<div class="mzs-2"><label>Hours a week<input type="number" name="hours_per_week" min="1" max="80" step="0.5" value="' + (c.hours_per_week == null ? '' : esc(c.hours_per_week)) + '"></label><label>Notice period<input name="notice" maxlength="200" value="' + esc(c.notice) + '" placeholder="For example 1 month"></label></div>' +
      '<label>Other terms<textarea name="notes" rows="3" maxlength="2000">' + esc(c.notes) + '</textarea></label>' +
      '<p class="mzs-msg" id="mzsCM" hidden></p><div class="mzs-btns"><button class="btn primary" type="submit">Save as draft</button><button class="b2 ghost" type="button" data-ctr-cancel>Cancel</button></div>' +
      '<small style="color:#5b6b7c">A draft changes nothing. Tap Start contract on it when the person starts.</small></form></div>';
    F.scrollIntoView({ block: 'start' });
    $('#mzsCF').onsubmit = function (e) {
      e.preventDefault(); var f = e.target, b = $('button[type=submit]', f), msg = $('#mzsCM'), num = function (v) { return v === '' ? null : Number(v); };
      var row = { member_id: +f.member_id.value || null, position_id: +f.position_id.value || null, kind: f.kind.value, probation_months: +f.probation_months.value, start_date: f.start_date.value,
        end_date: f.end_date.value || null, pay_amount: num(f.pay_amount.value), pay_currency: 'GHS', pay_period: f.pay_period.value, hours_per_week: num(f.hours_per_week.value), notice: f.notice.value.trim(), notes: f.notes.value.trim() };
      var bad = !row.member_id ? 'Choose the person this contract is for.' : !row.start_date ? 'Choose the start date.' : row.kind === 'fixed_term' && !row.end_date ? 'A fixed-term contract needs an end date.' :
        row.end_date && row.end_date < row.start_date ? 'The end date is before the start date.' : row.pay_amount != null && (isNaN(row.pay_amount) || row.pay_amount < 0) ? 'Pay must be a number.' : '';
      if (bad) { msg.hidden = false; msg.textContent = bad; return; }
      b.disabled = true;
      (c.id ? MZ.update('hq_contracts', 'id=eq.' + c.id + '&status=eq.draft', row) : MZ.insert('hq_contracts', row)).then(function () { toast('Draft contract saved.'); return load(); })
        .then(function () { drawCtr(); }, function (er) { b.disabled = false; msg.hidden = false; msg.textContent = er.message; });
    };
  }
  function ctrStart(id) {
    var c = D.ctr.filter(function (x) { return x.id === id; })[0], m = D.mem.filter(function (x) { return c && x.id === c.member_id; })[0]; if (!c || !m) return;
    var cur = D.ctr.filter(function (x) { return x.member_id === c.member_id && x.status === 'active'; })[0];
    ui().confirm({ title: 'Start ' + m.name + '\'s contract from ' + day(c.start_date) + '?', points: [KIND[c.kind] + ', ' + money(c) + '.', cur ? 'Their current contract ends the day before.' : 'This becomes their active contract.',
      c.position_id ? 'Their position becomes ' + posName(c.position_id) + '.' : 'Their position stays as it is.'], action: 'Start contract',
      run: function () { return MZ.rpc('hq_contract_activate', { p_id: id }).then(chk); }, done: 'Contract started.' }).then(function () { return load(); }).then(function () { refreshOpen(); });
  }
  function ctrEnd(id) {
    var c = D.ctr.filter(function (x) { return x.id === id; })[0], m = D.mem.filter(function (x) { return c && x.id === c.member_id; })[0]; if (!c || !m) return;
    ui().ask({ title: 'End ' + m.name + '\'s contract?', body: 'Their sign-in is not changed. To stop them signing in, use Sign-in & position on Members & Staff.',
      fields: [{ name: 'on', label: 'Last day', type: 'date', value: new Date().toISOString().slice(0, 10), required: true }, { name: 'why', label: 'Reason', type: 'textarea', required: true, min: 3 }],
      action: 'End contract', danger: true, run: function (v) { return MZ.rpc('hq_contract_end', { p_id: id, p_on: v.on, p_reason: v.why }).then(chk); }, done: 'Contract ended.' })
      .then(function () { return load(); }).then(function () { refreshOpen(); });
  }
  function ctrDel(id) {
    ui().confirm({ title: 'Delete this draft contract?', action: 'Delete draft', danger: true, irreversible: true,
      run: function () { return MZ.remove('hq_contracts', 'id=eq.' + id + '&status=eq.draft'); }, done: 'Draft deleted.' }).then(function () { return load(); }).then(function () { refreshOpen(); });
  }
  function refreshOpen() { var c = $('#pane-ctr'), p = $('#pane-pos'); if (c && !c.hidden) drawCtr(); if (p && !p.hidden) drawPos(); var s = $('#mzsSheet'); if (s && s.dataset.m) person(+s.dataset.m); }

  /* ================= owner: a person's sign-in and position (from Members & Staff) ================= */
  function person(id) {
    css();
    return load().then(function () {
      var m = D.mem.filter(function (x) { return x.id === id; })[0]; if (!m) return;
      var ov = $('#mzsSheet'); if (!ov) { ov = document.createElement('div'); ov.id = 'mzsSheet'; ov.style.cssText = 'position:fixed;inset:0;z-index:320;background:rgba(10,20,15,.55);display:flex;align-items:flex-end;justify-content:center'; document.body.appendChild(ov);
        ov.addEventListener('click', function (e) { if (e.target === ov) ov.remove(); }); }
      ov.dataset.m = id;
      var c = D.ctr.filter(function (x) { return x.member_id === id && x.status !== 'ended'; });
      var st = m.status || 'contact';
      var acts = st === 'contact' || st === 'invited' ? '<button class="btn primary" type="button" data-stf-invite="' + id + '">' + (st === 'invited' ? 'Send the invitation again' : 'Invite to sign in') + '</button>' : '';
      if (st === 'active') acts += '<button class="b2 ghost" type="button" data-stf-set="suspended">Suspend sign-in</button>';
      if (st === 'suspended') acts += '<button class="btn primary" type="button" data-stf-set="active">Restore sign-in</button>';
      if (st !== 'left') acts += '<button class="b2 ghost" type="button" data-stf-set="left">Mark as left</button>';
      ov.innerHTML = '<div class="card2" role="dialog" aria-label="Sign-in and position" style="width:100%;max-width:560px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;margin:0">' +
        '<div class="mzs-row"><div><h3 style="margin:0">' + esc(m.name) + '</h3><div class="m">' + esc([m.email, m.phone].filter(Boolean).join(' · ') || 'No email yet') + '</div></div><button class="b2 ghost" type="button" data-stf-close>Close</button></div>' +
        '<div class="mzs-tags"><span class="mzs-tag' + (st === 'active' ? ' g' : st === 'suspended' || st === 'invited' ? ' o' : '') + '">' + esc(ST[st]) + '</span>' + (m.joined_at ? '<span class="mzs-tag">Joined ' + esc(day(m.joined_at.slice(0, 10))) + '</span>' : '') + '</div>' +
        (st === 'invited' ? '<p class="mzs-p">Invitation sent ' + esc(day((m.invited_at || '').slice(0, 10))) + '. They become able to work in HQ the first time they sign in.</p>' : '') +
        '<form class="mzs-f" id="mzsSF" style="margin-top:14px"><label>Position<select name="position_id" aria-label="Position"><option value="">No position</option>' + D.pos.filter(function (p) { return p.active || p.id === m.position_id; }).map(function (p) { return '<option value="' + p.id + '"' + (p.id === m.position_id ? ' selected' : '') + '>' + esc(p.title) + '</option>'; }).join('') + '</select>' +
        '<small>The position decides which HQ screens this person can open.</small></label><div class="mzs-btns" style="margin-top:0"><button class="b2" type="submit">Save position</button></div></form>' +
        (!m.email && st === 'contact' ? '<p class="mzs-msg">Add this person\'s email in Settings, People before inviting them.</p>' : '') +
        '<div class="mzs-btns">' + acts + '</div>' +
        '<div class="mzs-k" style="margin-top:18px">Contract</div>' + (c.length ? c.map(function (x) { return ctrCard(x, false); }).join('') : '<p class="mzs-p">No contract yet.</p>') +
        '<div class="mzs-btns" style="margin-top:4px"><button class="b2 ghost" type="button" data-stf-ctr="' + id + '">' + (c.length ? 'Open Contracts' : 'Make a contract') + '</button></div></div>';
      $('#mzsSF', ov).onsubmit = function (e) { e.preventDefault(); var v = e.target.position_id.value;
        MZ.rpc('hq_member_set', { p_member: id, p_position: v ? +v : null, p_status: null }).then(chk).then(function () {
          if (!v && m.position_id) return MZ.update('hq_members', 'id=eq.' + id, { position_id: null }); }).then(function () { toast('Position saved.'); person(id); }, fail); };
    });
  }
  function invite(id) {
    var m = D.mem.filter(function (x) { return x.id === id; })[0]; if (!m) return;
    if (!m.email) return toast('Add ' + m.name + '\'s email in Settings, People first.', true);
    ui().confirm({ title: 'Invite ' + m.name + ' to sign in to MOZLYT HQ?', points: ['MOZLYT emails ' + m.email + ' a link to choose a password.', m.position_id ? 'They will see My work and the screens for ' + posName(m.position_id) + '.' : 'They will see My work only until you give them a position.'],
      action: 'Send invitation', run: function () { return MZ.fn('staff-invite', { member_id: id }).then(chk); }, done: 'Invitation sent to ' + m.email + '.' }).then(function () { person(id); });
  }
  function setStatus(id, st) {
    var m = D.mem.filter(function (x) { return x.id === id; })[0]; if (!m) return;
    var t = st === 'suspended' ? { title: 'Suspend ' + m.name + '\'s sign-in?', points: ['They cannot open MOZLYT HQ until you restore it.', 'Their position, contract and tasks stay as they are.'], action: 'Suspend sign-in', danger: true } :
      st === 'active' ? { title: 'Restore ' + m.name + '\'s sign-in?', points: ['They can open MOZLYT HQ again with the same position.'], action: 'Restore sign-in' } :
      { title: 'Mark ' + m.name + ' as left MOZLYT?', points: ['They can no longer sign in to MOZLYT HQ.', 'Their active contract ends today.', 'Their tasks and records are kept.'], action: 'Mark as left', danger: true };
    t.run = function () { return MZ.rpc('hq_member_set', { p_member: id, p_position: null, p_status: st }).then(chk); }; t.done = st === 'left' ? m.name + ' is marked as left.' : 'Saved.';
    ui().confirm(t).then(function () { person(id); });
  }

  /* ================= staff: My work ================= */
  function mywork() {
    var P = $('#pane-mywork'); if (!P || !ACC) return; css();
    var me = ACC.member || {}, p = ACC.position, c = ACC.contract;
    P.innerHTML = head('My work', 'Hello ' + (me.name || '').split(' ')[0] + '. Your position, your contract and the work given to you.') +
      '<div class="card2"><div class="mzs-row"><div><b>' + esc(p ? p.title : 'No position yet') + '</b><div class="m">' + esc([me.department, p && p.reports_to ? 'Reports to ' + p.reports_to : (p ? 'Reports to the owner' : '')].filter(Boolean).join(' · ')) + '</div></div></div>' +
      (p ? (p.purpose ? '<p class="mzs-p">' + esc(p.purpose) + '</p>' : '') + (p.duties ? '<div class="mzs-k">Duties</div><p class="mzs-p">' + esc(p.duties) + '</p>' : '') +
        (p.requirements ? '<div class="mzs-k">Requirements</div><p class="mzs-p">' + esc(p.requirements) + '</p>' : '') + (p.equipment ? '<div class="mzs-k">Equipment</div><p class="mzs-p">' + esc(p.equipment) + '</p>' : '') :
        '<p class="mzs-p">MOZLYT HQ has not given you a position yet. Ask the owner.</p>') + '</div>' +
      '<div class="card2" style="margin-top:14px"><b>My contract</b>' + (c ? '<div class="mzs-2" style="margin-top:10px"><div><div class="mzs-k">Type</div>' + esc(KIND[c.kind]) + '</div><div><div class="mzs-k">Started</div>' + esc(day(c.start_date)) + '</div>' +
        '<div><div class="mzs-k">Pay</div>' + esc(money(c)) + '</div><div><div class="mzs-k">Ends</div>' + (c.end_date ? esc(day(c.end_date)) : 'No end date') + '</div></div>' + (c.notice ? '<p class="mzs-p">Notice: ' + esc(c.notice) + '</p>' : '') : '<p class="mzs-p">No active contract yet.</p>') + '</div>' +
      '<div class="card2" style="margin-top:14px"><b>My tasks</b><div id="mzsTasks" style="margin-top:6px">Loading…</div></div>';
    MZ.rpc('hq_my_tasks').then(function (t) { drawTasks(t || []); }, function () { drawTasks([]); });
  }
  function drawTasks(T) {
    var B = $('#mzsTasks'); if (!B) return;
    B.innerHTML = T.length ? T.map(function (t) {
      var btn = t.status === 'open' ? '<button class="b2" type="button" data-tk-go="' + t.id + '">Start</button>' : t.status === 'in_progress' ? '<button class="btn primary" type="button" data-tk-send="' + t.id + '">Send for review</button>' : '';
      return '<div class="mzs-task"><div class="mzs-row"><div><b>' + esc(t.title) + '</b><div class="m">' + (t.due ? 'Due ' + esc(day(t.due)) : 'No due date') + '</div></div><span class="mzs-tag' + (t.status === 'done' ? ' g' : t.status === 'submitted' ? ' o' : '') + '">' + esc(TS[t.status] || t.status) + '</span></div>' +
        (t.details ? '<p class="mzs-p">' + esc(t.details) + '</p>' : '') + (t.note ? '<p class="mzs-p" style="color:#5b6b7c">Note: ' + esc(t.note) + '</p>' : '') + (btn ? '<div class="mzs-btns">' + btn + '</div>' : '') + '</div>';
    }).join('') : '<div class="mzs-empty">No tasks given to you yet.</div>';
  }
  function taskMove(id, st) {
    if (st === 'in_progress') return MZ.rpc('hq_my_task_update', { p_id: id, p_status: st }).then(chk).then(function () { toast('Task started.'); mywork(); }, fail);
    ui().ask({ title: 'Send this task for review?', fields: [{ name: 'note', label: 'Note for the owner (optional)', type: 'textarea' }], action: 'Send for review',
      run: function (v) { return MZ.rpc('hq_my_task_update', { p_id: id, p_status: st, p_note: v.note || null }).then(chk); }, done: 'Sent for review.' }).then(function () { mywork(); });
  }

  /* ================= switching HQ between owner and staff ================= */
  function owner() { document.body.classList.remove('mz-staff'); $$('.mzs-owner').forEach(function (b) { b.hidden = false; }); var w = $('#dtabs [data-t=mywork]'); if (w) w.hidden = true; }
  function enter(a) {
    ACC = a; var allow = ['mywork'].concat(a.rights || []);
    document.body.classList.add('mz-staff'); css();
    /* hidden, not removed: other HQ code still writes counts into these buttons. The style rule keeps them hidden whatever that code does. */
    $$('#dtabs button[data-t]').forEach(function (b) { if (allow.indexOf(b.dataset.t) < 0) b.setAttribute('data-mzs-off', ''); });
    $$('#dtabs .ngrp').forEach(function (g) { if (!g.querySelector('button[data-t]:not([data-mzs-off])')) g.setAttribute('data-mzs-off', ''); });
    $$('#hqTop [data-tt]').forEach(function (b) { if (allow.indexOf(b.dataset.tt) < 0) b.setAttribute('data-mzs-off', ''); });
    $$('#hqTop .tg').forEach(function (g) { if (!g.querySelector('[data-tt]:not([data-mzs-off])')) g.setAttribute('data-mzs-off', ''); });
    var w = $('#dtabs [data-t=mywork]'); if (w) { w.hidden = false; setTimeout(function () { w.click(); }, 0); }
    var h1 = $('#dashView .top2 h1'); if (h1) h1.textContent = 'MOZLYT HQ';
    var s = $('#dashView .top2 .sub'); if (s) s.textContent = a.position ? a.position.title : 'Staff';
  }
  function access() { return MZ.rpc('hq_my_access').catch(function () { return null; }); }

  /* the invitation link: sign in and choose a password */
  function landing() {
    var m = /[?&]type=invite&token_hash=([^&#]+)/.exec(location.search); if (!m) return false;
    var th = decodeURIComponent(m[1]);
    try { history.replaceState(null, '', location.pathname); } catch (e) { }
    var A = $('#authView'); if (!A) return true;
    css(); A.hidden = false;
    var box = document.createElement('div'); box.id = 'mzsJoin'; box.className = 'card2'; box.style.marginTop = '14px';
    box.innerHTML = '<h2 style="margin:0 0 8px">Welcome to MOZLYT HQ</h2><p class="mzs-p">Checking your invitation…</p>';
    A.querySelectorAll('.card2').forEach(function (c) { c.hidden = true; }); A.appendChild(box);
    var h = $('h1', A), sb = $('.sub', A); if (h) h.textContent = 'MOZLYT HQ'; if (sb) sb.textContent = 'You have been invited to join the MOZLYT team.';
    MZ.verifyInvite(th).then(function () {
      box.innerHTML = '<h2 style="margin:0 0 8px">Choose your password</h2><p class="mzs-p">You will use your email and this password to sign in to MOZLYT HQ.</p><form class="mzs-f" id="mzsPw" style="margin-top:12px">' +
        '<label>New password<input type="password" name="pw" minlength="8" required autocomplete="new-password"></label><label>Type it again<input type="password" name="pw2" minlength="8" required autocomplete="new-password"></label>' +
        '<p class="mzs-msg" hidden></p><div class="mzs-btns"><button class="btn primary" type="submit">Save password and open HQ</button></div></form>';
      $('#mzsPw').onsubmit = function (e) { e.preventDefault(); var f = e.target, msg = $('.mzs-msg', f), b = $('button', f);
        if (f.pw.value.length < 8) { msg.hidden = false; msg.textContent = 'Use at least 8 characters.'; return; }
        if (f.pw.value !== f.pw2.value) { msg.hidden = false; msg.textContent = 'The two passwords are not the same.'; return; }
        b.disabled = true; MZ.updatePassword(f.pw.value).then(function () { location.replace('/admin.html'); }, function (er) { b.disabled = false; msg.hidden = false; msg.textContent = er.message; }); };
    }, function () {
      box.innerHTML = '<h2 style="margin:0 0 8px">This invitation has expired</h2><p class="mzs-p">The link works once and for 24 hours. Ask MOZLYT HQ to send the invitation again.</p>';
    });
    return true;
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-pos-new],[data-pos-edit],[data-pos-cancel],[data-ctr-new],[data-ctr-edit],[data-ctr-cancel],[data-ctr-start],[data-ctr-end],[data-ctr-del],[data-stf],[data-stf-close],[data-stf-invite],[data-stf-set],[data-stf-ctr],[data-tk-go],[data-tk-send]');
    if (!t) return; var d = t.dataset;
    if (d.posNew != null) return posForm(null);
    if (d.posEdit) return posForm(+d.posEdit);
    if (d.posCancel != null) return drawPos();
    if (d.ctrNew != null) return ctrForm(null);
    if (d.ctrEdit) return ctrForm(+d.ctrEdit);
    if (d.ctrCancel != null) return drawCtr();
    if (d.ctrStart) return ctrStart(+d.ctrStart);
    if (d.ctrEnd) return ctrEnd(+d.ctrEnd);
    if (d.ctrDel) return ctrDel(+d.ctrDel);
    if (d.stf) return person(+d.stf);
    if (d.stfClose != null) { var s = $('#mzsSheet'); if (s) s.remove(); return; }
    if (d.stfInvite) return invite(+d.stfInvite);
    if (d.stfSet) return setStatus(+$('#mzsSheet').dataset.m, d.stfSet);
    if (d.stfCtr) { var mid = +d.stfCtr, sh = $('#mzsSheet'); if (sh) sh.remove(); var b = $('#dtabs [data-t=ctr]'); if (b) b.click();
      return load().then(function () { drawCtr(undefined, D.ctr.some(function (c) { return c.member_id === mid && c.status !== 'ended'; }) ? null : mid); }); }
    if (d.tkGo) return taskMove(+d.tkGo, 'in_progress');
    if (d.tkSend) return taskMove(+d.tkSend, 'submitted');
  });

  window.MZStaff = { access: access, enter: enter, owner: owner, positions: positions, contracts: contracts, mywork: mywork, person: person, landing: landing, _data: D };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', landing); else landing();
})();
