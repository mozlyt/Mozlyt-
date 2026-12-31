(function(){
/* MOZLYT shop: the working parts of the Ghana shop (gh/shop.html) and of every seller shop (store.html).
   Both pages hold the same markup and call MZShop.start(settings); a change here reaches both shops.
   settings: slug (shop for orders, delivery and payment), name (who customers write to), whatsapp, listKey (saved list),
   ret ('gh' sends paying customers back to the Ghana shop), store (seller shop), canPay (online payment is open),
   cleanUrl (address to keep after a payment), track (seller ad pixels), load(paint) (where the products come from). */
window.MZShop={start:function(C){C=C||{};
  var SLUG=C.slug||'mozlyt-gh',NAME=C.name||'MOZLYT',STORE=!!C.store,LK=C.listKey||'mz-gh-list';
  function trk(n,d){if(C.track&&window.MZ&&MZ.track){try{MZ.track(n,d||{})}catch(x){}}}
  var WA=C.whatsapp||"233538729743",CATS=[{"id": "massage", "title": "Massage tools and recovery", "tint": "t1", "icon": "massage"}, {"id": "fitness", "title": "Fitness equipment", "tint": "t3", "icon": "fit"}, {"id": "nutrition", "title": "Nutrition", "tint": "t5", "icon": "nut"}, {"id": "skincare", "title": "Skincare and beauty", "tint": "t4", "icon": "skin"}, {"id": "cooking", "title": "Cooking tools", "tint": "t2", "icon": "cook"}, {"id": "fashion", "title": "Fashion", "tint": "t6", "icon": "fash"}, {"id": "gifts", "title": "Gift packages", "tint": "t7", "icon": "gift"}];
  var shelves=document.getElementById('shelves'),chips=document.querySelector('.chips .wrap'),empty=document.getElementById('empty'),
      bar=document.getElementById('listbar'),cnt=document.getElementById('lcount'),send=document.getElementById('lsend'),toast=document.getElementById('toast'),
      q=document.getElementById('q'),list=[],ALL={},t,NS='http://www.w3.org/2000/svg';
  function say(s,act,fn,ms){toast.textContent=s;toast.classList.toggle('act',!!act);if(act){var ab=document.createElement('button');ab.type='button';ab.textContent=act;ab.onclick=function(){toast.classList.remove('show');fn()};toast.appendChild(ab)}toast.classList.add('show');clearTimeout(t);t=setTimeout(function(){toast.classList.remove('show')},ms||(act?4000:1500))}
  function grp(){var o=[],m={};list.forEach(function(n){if(m[n])m[n].q++;else{m[n]={n:n,q:1};o.push(m[n])}});return o}
  function qn(g){return (g.q>1?g.q+' x ':'')+g.n}
  function lines(){return grp().map(function(g,i){return (i+1)+'. '+qn(g)}).join('\n')}
  function msg(){return "Hello "+NAME+", I would like prices and availability for:\n"+lines()+"\n\nMy area: "}
  function payTotal(){var b=document.getElementById('shipPay'),n=document.getElementById('shipPayNote');if(!b)return;var t=0,ok=list.length>0;list.forEach(function(nm){var o=ALL[nm],pr=o&&o.p?o.p.price:'';var a=/^[\d.,\s]+$/.test(pr||'')?parseFloat(String(pr).replace(/[,\s]/g,'')):0;if(a>0)t+=a;else ok=false});
    if((C.canPay!==false)&&ok&&t>0){t=Math.round(t*100)/100;b.style.display='block';n.style.display='block';b.textContent='Checkout - '+priceText(String(t));if(STORE){b.href='#';b.removeAttribute('target')}else b.href='/pay.html?amount='+encodeURIComponent(t)+'&item='+encodeURIComponent(grp().map(qn).join(', ').slice(0,110))}else{b.style.display='none';n.style.display='none'}}
  var GT=null,GP=null,GS=0;
  function ghItems(){return grp().map(function(g){var nm=g.n,o=ALL[nm],pr=o&&o.p?o.p.price:'',a=/^[\d.,\s]+$/.test(pr||'')?parseFloat(String(pr).replace(/[,\s]/g,'')):0;return{product_id:nm,name:nm,qty:g.q,price:a>0?a:0}})}
  function ghSend(items){if(!window.MZ||!MZ.loggedIn||!MZ.loggedIn())return;var go=function(a){if(a&&a.joined&&a.phone)MZ.rpc('shop_touch',{p_slug:SLUG,p_name:a.name||'',p_phone:a.phone,p_email:a.email||'',p_items:items,p_marketing:null}).catch(function(){})};if(GP)go(GP);else MZ.rpc('get_my_account',{p_slug:SLUG}).then(function(a){GP=a;go(a)},function(){})}
  function ghTouch(){if(list.length)GS=1;if(!GS)return;clearTimeout(GT);GT=setTimeout(function(){ghSend(ghItems())},2000)}
  function ghDone(){clearTimeout(GT);GS=0;ghSend([])}
  function refresh(){try{localStorage.setItem(LK,JSON.stringify(list))}catch(x){}try{ghTouch()}catch(x){}cnt.textContent=list.length;var bc=document.getElementById('bnCartN');if(bc){bc.textContent=list.length;bc.hidden=!list.length}var cb=document.getElementById('mzCartN');if(cb){cb.textContent=list.length;cb.hidden=!list.length}bar.classList.toggle('show',list.length>0);document.body.classList.toggle('has-list',list.length>0);var L=lines();var y=document.getElementById('shipYes'),no=document.getElementById('shipNo');if(y){y.href='https://wa.me/'+WA+'?text='+encodeURIComponent('Hello '+NAME+', I would like to buy and I request shipment for:\n'+L+'\n\nMy delivery area: ');no.href='https://wa.me/'+WA+'?text='+encodeURIComponent('Hello '+NAME+', please send me the price and availability for:\n'+L)}}
  var RATES=[];
  function fmtKg(w){w=Number(w);return (Math.round(w*100)/100)+' kg'}
  function loadRates(){if(!window.MZ||!MZ.rpc)return setTimeout(loadRates,600);MZ.rpc('country_delivery_rates',{p_country:MZ.cc}).then(function(r){RATES=r||[]},function(){})}
  loadRates();
  function shipEst(){var box=document.getElementById('shipEst');if(!box)return;if(!list.length){box.style.display='none';return}
    var tot=0,rows=grp().map(function(g){var nm=g.n,o=ALL[nm],p=o&&o.p,w=(p&&p.weight>0?Number(p.weight):1)*g.q;tot+=w;return '<div style="display:flex;justify-content:space-between;gap:10px"><span>'+qn(g).replace(/[<>&]/g,'')+'</span><span>'+fmtKg(w)+'</span></div>'}).join('');
    var VL={bike:'Motorbike rider',bicycle:'Bicycle',walk:'On foot (walking)',car:'Car',pickup:'Pickup truck',truck:'Truck',personal:'Personal delivery'},vs=[];RATES.forEach(function(r){var v=r.vehicle||'bike';if(vs.indexOf(v)<0)vs.push(v)});
    var opts=vs.map(function(v){var rs=RATES.filter(function(r){return(r.vehicle||'bike')===v}),f=null;for(var i=0;i<rs.length;i++){if(Number(rs[i].up_to_kg)>=tot){f=Number(rs[i].fee);break}}return{v:v,fee:f}});
    var okv=opts.filter(function(o){return o.fee!=null}).sort(function(a,b){return a.fee-b.fee});
    var msg='';if(RATES.length){msg=okv.length?'Shipping for '+fmtKg(tot)+': '+opts.map(function(o){return '<b>'+VL[o.v]+'</b> '+(o.fee!=null?'GH\u20B5 '+o.fee.toLocaleString('en-US',{maximumFractionDigits:2}):'<span style="color:#9aa7a0">too heavy</span>')}).join(' &middot; ')+'<br><span style="color:#5C6864">Cheapest option for your order: <b>'+VL[okv[0].v]+'</b>. You choose at checkout.</span>':'<span style="color:#b3261e">'+fmtKg(tot)+' is too heavy for the delivery options available. Please ask us on WhatsApp.</span>'}
    var tbl='';
    box.innerHTML='<div class="blk" style="font-weight:700;margin-bottom:4px;display:block">Weight of your items</div>'+rows+'<div style="display:flex;justify-content:space-between;gap:10px;border-top:1px solid #dfe7e1;margin-top:4px;padding-top:4px;font-weight:700"><span>Total weight</span><span>'+fmtKg(tot)+'</span></div>'+(msg?'<div class="blk" style="margin-top:6px;display:block">'+msg+'</div>':'')+tbl;box.style.display='block'}
  function shipCart(){var c={},ok=list.length>0;list.forEach(function(nm){var o=ALL[nm],p=o&&o.p,pr=p?p.price:'',a=/^[\d.,\s]+$/.test(pr||'')?parseFloat(String(pr).replace(/[,\s]/g,'')):0;if(!p||!p.pid||!(a>0)){ok=false;return}c[p.pid]=(c[p.pid]||0)+1});return ok?c:null}
  function shipMode(){var y=document.getElementById('shipYes'),h=document.querySelector('#shipMain h3'),p=document.querySelector('#shipMain>p'),n=document.getElementById('shipPayNote');if(!y||!h||!p)return;var c=(C.canPay!==false)?shipCart():null;
    if(STORE){var no=document.getElementById('shipNo');y.style.display=c?'':'none';if(no)no.textContent='Order on WhatsApp';
      if(c){h.textContent='Do you want it shipped?';p.textContent='Request shipment: the delivery charge is worked out from the weight of your items and added to the price, and you pay everything in one go with card or Mobile Money.';y.textContent='Request shipment and pay';y.href='#';y.removeAttribute('target');y.dataset.cart=JSON.stringify(c);if(n)n.textContent='Pay for the items only and arrange delivery or pickup with the seller.'}
      else{h.textContent='Send your order';p.textContent='Send your order and the seller confirms the price, delivery and payment with you on WhatsApp.';delete y.dataset.cart}
      return}
    if(c){h.textContent='Do you want it shipped?';p.textContent='Request shipment: we work out the delivery charge from the weight of your items, add it to the price, and you pay everything in one go with card or Mobile Money.';y.textContent='Request shipment and pay';y.href='#';y.removeAttribute('target');y.dataset.cart=JSON.stringify(c);if(n)n.textContent='Pay for the items only and collect or arrange delivery with us on WhatsApp.'}
    else{h.textContent='Do you want it shipped?';p.textContent='Request shipment and we reply on WhatsApp with the price, delivery fee and time. You pay only after we confirm.';y.textContent='Request shipment';y.target='_blank';delete y.dataset.cart}}
  (function(){
  var sy=document.getElementById('shipYes'),fm=document.getElementById('shipForm'),mainEl=document.getElementById('shipMain'),vehEl=document.getElementById('sfVeh'),sumEl=document.getElementById('sfSum'),errEl=document.getElementById('sfErr'),payBtn=document.getElementById('sfPay'),SFO=[],SFP=[],SFV='',SFI=[];
  var VL={bike:'Motorbike rider',bicycle:'Bicycle',walk:'On foot (walking)',car:'Car',pickup:'Pickup truck',truck:'Truck',personal:'Personal delivery'};
  function money(n){return 'GH₵ '+Number(n).toLocaleString('en-US',{maximumFractionDigits:2})}
  function itemsTotal(){var t=0;list.forEach(function(nm){var o=ALL[nm],p=o&&o.p,a=p&&/^[\d.,\s]+$/.test(p.price||'')?parseFloat(String(p.price).replace(/[,\s]/g,'')):0;t+=a});return t}
  var SFM='pay';
  function isPP(){return/^pp\d+$/.test(SFV)}
  function isSelf(){return SFV==='self'}
  function cur(){if(isSelf())return{self:true,fee:0};if(isPP()){var q=SFP.filter(function(x){return'pp'+x.id===SFV})[0];return q?{pickup:true,fee:Number(q.fee||0),id:q.id,name:q.name,address:q.address,kind:q.kind}:undefined}return SFO.filter(function(o){return o.vehicle===SFV&&o.ok})[0]}
  function drawSum(){var o=cur(),it=itemsTotal();sumEl.innerHTML=o?'Items: <b>'+money(it)+'</b><br>'+(o.self?'Delivery: <b>arranged with the seller</b>':o.pickup?'Pickup at '+String(o.name).replace(/[<>&]/g,'')+': <b>'+(o.fee>0?money(o.fee):'free')+'</b>':'Delivery ('+VL[o.vehicle]+', '+o.weight+' kg): <b>'+money(o.fee)+'</b>')+'<br>'+(SFM==='wa'?'Total':'Total to pay')+': <b>'+money(it+Number(o.fee))+'</b>':'';payBtn.disabled=!o;payBtn.style.opacity=o?1:.5;payBtn.textContent=SFM==='wa'?'Send my order':o?'Pay '+money(it+Number(o.fee))+' now':'Pay now'}
  var PKL={shop:'At the shop',office:'At the office',bus_stop:'At the bus stop',other:'Pickup point'};
  function esc2(t){return String(t==null?'':t).replace(/[<>&"]/g,function(c){return{'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]})}
  function drawVeh(){if(!SFO.length&&!SFP.length&&!STORE){vehEl.textContent='Delivery is not available right now. Please use "Just ask the price".';return}
    var h=SFO.length?'<div style="font-weight:700;margin:2px 0 4px">Delivered to you</div>':'';
    h+=SFO.map(function(o){return '<label class="sv"'+(o.ok?'':' style="opacity:.55"')+'><input type="radio" name="sfv" value="'+o.vehicle+'"'+(o.ok?'':' disabled')+(o.ok&&SFV===o.vehicle?' checked':'')+'> <span>'+VL[o.vehicle]+' &middot; '+(o.ok?money(o.fee):'too heavy for this option')+'</span></label>'}).join('');
    if(SFP.length)h+='<div style="font-weight:700;margin:10px 0 4px">Collect it yourself</div>'+SFP.map(function(q){return '<label class="sv"><input type="radio" name="sfv" value="pp'+q.id+'"'+(SFV==='pp'+q.id?' checked':'')+'> <span>'+esc2(PKL[q.kind]||'Pickup')+': '+esc2(q.name)+(q.address?' ('+esc2(q.address)+')':'')+' &middot; '+(Number(q.fee)>0?money(q.fee):'free')+'</span></label>'}).join('');
    if(STORE)h+='<div style="font-weight:700;margin:10px 0 4px">Or</div><label class="sv"><input type="radio" name="sfv" value="self"'+(SFV==='self'?' checked':'')+'> <span>Arrange delivery or pickup with the seller</span></label>';
    vehEl.innerHTML=h;
    [].forEach.call(vehEl.querySelectorAll('input'),function(r){r.onchange=function(){SFV=r.value;drawSum()}})}
  function loadOpts(pre){SFO=[];SFV='';vehEl.textContent='Working out the delivery charge...';sumEl.innerHTML='';drawSum();
    var c=shipCart();if(!c)return;SFI=Object.keys(c).map(function(k){return{product_id:Number(k),qty:c[k]}});
    Promise.all([MZ.rpc('delivery_options',{p_slug:SLUG,p_items:SFI}),MZ.rpc('delivery_points_for',{p_slug:SLUG}).catch(function(){return[]})]).then(function(rr){SFO=rr[0]||[];SFP=rr[1]||[];var ok=SFO.filter(function(o){return o.ok}).sort(function(a,b){return a.fee-b.fee});SFV=pre||(ok.length?ok[0].vehicle:(SFP.length?'pp'+SFP[0].id:(STORE?'self':'')));drawVeh();drawSum();if(!STORE&&!ok.length&&SFO.length&&!SFP.length){errEl.textContent='This order is too heavy for the delivery options available. Please use "Just ask the price".';errEl.style.display='block'}},function(){if(STORE){SFV='self';drawVeh();drawSum();return}vehEl.textContent='Could not work out the delivery charge. Please try again.'})}
  function openForm(mode,pre){SFM=mode;mainEl.style.display='none';fm.style.display='block';errEl.style.display='none';var t=fm.querySelector('h3');if(t)t.textContent=mode==='wa'?'Your order':'Delivery and payment';loadOpts(pre)}
  if(sy)sy.addEventListener('click',function(e){if(!sy.dataset.cart||!window.MZ)return;e.preventDefault();e.stopPropagation();openForm('pay')});
  if(STORE){var spb=document.getElementById('shipPay'),snb=document.getElementById('shipNo');
    if(spb)spb.addEventListener('click',function(e){if(!window.MZ)return;e.preventDefault();e.stopPropagation();openForm('pay','self')});
    if(snb)snb.addEventListener('click',function(e){if(!window.MZ)return;e.preventDefault();e.stopPropagation();openForm('wa','self')})}
  var bk=document.getElementById('sfBack');if(bk)bk.addEventListener('click',function(){fm.style.display='none';mainEl.style.display='block'});
  if(fm)fm.addEventListener('submit',function(e){e.preventDefault();errEl.style.display='none';var nm=document.getElementById('sfName').value.trim(),ph=document.getElementById('sfPhone').value.trim(),ad=document.getElementById('sfAddr').value.trim();
    function bad(m){errEl.textContent=m;errEl.style.display='block'}
    if(!nm)return bad('Please enter your name.');if(ph.replace(/\D/g,'').length<9)return bad('Please enter a valid phone number.');var pk=isPP(),sf=isSelf();if(!pk&&!sf&&ad.length<3)return bad('Please enter your delivery address.');if(!cur())return bad('Please choose a delivery or pickup option.');
    var em=document.getElementById('sfEmail').value.trim(),nt=document.getElementById('sfNote').value.trim(),ofr=document.getElementById('sfOffers');
    if(ofr&&ofr.checked)MZ.rpc('shop_touch',{p_slug:SLUG,p_name:nm,p_phone:ph,p_email:em,p_items:null,p_marketing:true}).catch(function(){});
    if(SFM==='wa'){var o0=cur(),dl=!pk&&!sf,old0=payBtn.textContent;payBtn.disabled=true;payBtn.textContent='Sending...';
      MZ.rpc('place_store_order',{p_slug:SLUG,p_name:nm,p_phone:ph,p_address:ad,p_notes:(pk?'Pickup at '+o0.name+(o0.address?' ('+o0.address+')':'')+'. ':'')+nt,p_delivery:dl,p_vehicle:dl?SFV:'bike',p_items:SFI}).then(function(id){
        var L2=grp().map(function(g){return qn(g)}).join('\n'),tx='Hello '+NAME+', I just placed order #'+id+':\n'+L2+'\nTotal: '+money(itemsTotal()+Number(o0.fee||0))+'\nName: '+nm+'\n'+(pk?'Pickup: '+o0.name:dl?'Delivery to: '+ad+' ('+VL[SFV]+')':'Delivery: to be agreed'+(ad?' ('+ad+')':''));
        trk('Purchase',{value:itemsTotal()});list=[];try{localStorage.setItem(LK,'[]')}catch(x){}try{refresh()}catch(x){}try{syncAll()}catch(x){}
        var dn=document.getElementById('shipDone');fm.style.display='none';dn.style.display='block';
        dn.innerHTML='<h3>Order #'+String(id).replace(/[^0-9]/g,'')+' received</h3><p>'+esc2(NAME)+' will confirm the price, delivery and payment with you shortly. Send the details on WhatsApp so they have them now.</p><a class="wa-go" target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent(tx)+'" style="display:block;text-align:center;background:#fff;color:#0F4C3A;border:2px solid #0F4C3A;border-radius:999px;padding:13px;font:700 16px system-ui,sans-serif;text-decoration:none;min-height:48px;box-sizing:border-box">Send the details on WhatsApp</a><button type="button" id="sdClose" style="display:block;width:100%;background:none;color:#5C6864;border:0;padding:12px;font:600 15px inherit;margin-top:6px;cursor:pointer">Continue shopping</button>';
        document.getElementById('sdClose').onclick=function(){document.getElementById('sbox').classList.remove('show')};payBtn.disabled=false;payBtn.textContent=old0},
      function(er){bad(/not available/i.test(String(er&&er.message))?'One of the items is no longer available. Please remove it and try again.':'Could not send your order. Please try again.');payBtn.disabled=false;payBtn.textContent=old0});return}
    var old=payBtn.textContent;payBtn.disabled=true;payBtn.textContent='Opening payment...';
    trk('InitiateCheckout',{value:itemsTotal()});
    MZ.fn('store-pay',{action:'init',slug:SLUG,name:nm,phone:ph,email:em,address:ad,notes:nt,delivery:!pk&&!sf,vehicle:pk||sf?undefined:SFV,pickup_point_id:pk?cur().id:undefined,return:C.ret,items:SFI}).then(function(r){
      if(r&&r.ok&&r.url){try{sessionStorage.setItem('mzGhPick',pk?(cur().name||'the pickup point'):'');sessionStorage.setItem('mzGhSelf',sf?'1':'')}catch(x){}location.href=r.url;return}
      bad((r&&r.error)||'Could not open the payment page. Please try "Just ask the price".');payBtn.disabled=false;payBtn.textContent=old},function(){bad('Could not reach the payment page. Please try again.');payBtn.disabled=false;payBtn.textContent=old})});
  // coming back from the payment page
  function retPay(){var ref=new URLSearchParams(location.search).get('ref')||'';if(!/^MS[A-Z0-9]{6,40}$/.test(ref))return;if(!window.MZ||!MZ.fn)return setTimeout(retPay,500);
    try{history.replaceState(null,'',C.cleanUrl||location.pathname)}catch(x){}
    var sb=document.getElementById('sbox'),dn=document.getElementById('shipDone'),g=document.getElementById('shipGate');g.style.display='none';mainEl.style.display='none';fm.style.display='none';dn.style.display='block';sb.classList.add('show');
    dn.innerHTML='<h3>Checking your payment...</h3><p>Please wait a moment.</p>';var tries=0,pickName='',selfDl='';try{pickName=sessionStorage.getItem('mzGhPick')||'';sessionStorage.removeItem('mzGhPick');selfDl=sessionStorage.getItem('mzGhSelf')||'';sessionStorage.removeItem('mzGhSelf')}catch(x){}
    (function go(){MZ.fn('store-pay',{action:'verify',reference:ref}).then(function(r){
      if(r&&r.ok&&r.status==='paid'){trk('Purchase',{});list=[];try{localStorage.setItem(LK,'[]')}catch(x){}try{refresh()}catch(x){}shelves.querySelectorAll('.add.done').forEach(function(b){setBtn(b,false)});
        dn.innerHTML='<h3>Payment received</h3><p><b>Order #'+String(r.order_id).replace(/[^0-9]/g,'')+'.</b> '+(pickName?'Your order is ready for pickup at <b>'+pickName.replace(/[<>&]/g,'')+'</b>. '+(STORE?esc2(NAME)+' will':'We will')+' contact you when it is ready to collect. You paid in full, so there is nothing more to do.':selfDl?esc2(NAME)+' will contact you to arrange delivery or pickup.':'Your shipping request has been sent to '+(STORE?'the':'our')+' dispatch team. It will be assigned for delivery to your address. You paid for the items and shipping together, so there is nothing more to do.')+'</p>'+(STORE?'<a target="_blank" rel="noopener" href="https://wa.me/'+WA+'?text='+encodeURIComponent('Hello '+NAME+', I just paid online for order #'+String(r.order_id).replace(/[^0-9]/g,'')+' (ref '+ref+').')+'" style="display:block;text-align:center;background:#fff;color:#0F4C3A;border:2px solid #0F4C3A;border-radius:999px;padding:13px;font:700 16px system-ui,sans-serif;text-decoration:none;margin-top:8px">Message '+esc2(NAME)+' on WhatsApp</a>':'')+'<button type="button" id="sdClose" style="display:block;width:100%;background:#0F4C3A;color:#fff;border:0;border-radius:12px;padding:13px;font:700 16px inherit;margin-top:8px;cursor:pointer;min-height:48px">Continue shopping</button>';document.getElementById('sdClose').onclick=function(){sb.classList.remove('show')};return}
      if(r&&(r.status==='pending'||r.status==='ongoing'||r.status==='processing'||r.status==='abandoned'||!r.status)&&tries++<4){setTimeout(go,3000);return}
      dn.innerHTML='<h3>We could not confirm the payment yet</h3><p>'+((r&&r.error)||'')+' If money left your account, message '+(STORE?esc2(NAME):'us')+' on WhatsApp with this reference: <b>'+ref+'</b></p><button type="button" id="sdClose" style="display:block;width:100%;background:#1C2421;color:#fff;border:0;border-radius:12px;padding:13px;font:700 16px inherit;margin-top:8px;cursor:pointer;min-height:48px">Close</button>';document.getElementById('sdClose').onclick=function(){sb.classList.remove('show')}},function(){dn.innerHTML='<h3>We could not check the payment</h3><p>If money left your account, message '+(STORE?esc2(NAME):'us')+' on WhatsApp with this reference: <b>'+ref+'</b></p>'})})()}
  retPay();
})();
  (function(){var sb=document.getElementById('sbox'),gate=document.getElementById('shipGate'),main=document.getElementById('shipMain'),guest=0;
  function openBox(){try{var f0=document.getElementById('shipForm'),d0=document.getElementById('shipDone');if(f0)f0.style.display='none';if(d0)d0.style.display='none'}catch(x){}try{payTotal()}catch(x){}try{shipMode()}catch(x){}try{shipEst()}catch(x){}var need=!guest&&window.MZ&&MZ.loggedIn&&!MZ.loggedIn()&&window.MZAccount;gate.style.display=need?'block':'none';main.style.display=need?'none':'block';sb.classList.add('show')}
  gate.addEventListener('click',function(e){var id=e.target.id;if(id==='gateGuest'){guest=1;openBox()}else if(id==='gateUp'||id==='gateIn'){sb.classList.remove('show');MZAccount.openAuth(id==='gateUp'?'up':'in')}});
  send.addEventListener('click',function(e){e.preventDefault();openBox()});var mc=document.getElementById('mzCart');if(mc)mc.addEventListener('click',function(){if(!list.length){say('Your list is empty. Tap Add to list on a product.');return}openCart()});sb.addEventListener('click',function(e){if(e.target.id==='shipYes'||e.target.id==='shipPay'||e.target.id==='shipNo'){try{ghDone()}catch(x){}}if(e.target===sb||e.target.id==='shipX'||e.target.id==='shipYes'||e.target.id==='shipPay'||e.target.id==='shipNo')sb.classList.remove('show')})})();
  /* cart screen: items, quantity, remove, total, then checkout */
  var $c=function(i){return document.getElementById(i)};
  function escC(x){return String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
  function amtOf(nm){var o=ALL[nm],pr=o&&o.p?o.p.price:'';return /^[\d.,\s]+$/.test(pr||'')?parseFloat(String(pr).replace(/[,\s]/g,'')):0}
  function moneyC(a){return 'GH\u20B5 '+(Math.round(a*100)/100).toLocaleString('en-US',{maximumFractionDigits:2})}
  function syncAll(){shelves.querySelectorAll('.card').forEach(function(c){var ab=c.querySelector('.add');if(ab&&!ab.disabled)setBtn(ab,list.indexOf(c.querySelector('h3').textContent)>-1)})}
  function renderCart(){var G=grp(),tot=0,all=true;$c('ctH').textContent='Your cart ('+list.length+')';
    $c('ctList').innerHTML=G.map(function(g){var o=ALL[g.n],p=o&&o.p,a=amtOf(g.n),e=escC(g.n);if(a>0)tot+=a*g.q;else all=false;
      return '<div class="ctrow" data-n="'+e+'">'+(p&&p.photo?'<img src="'+escC(p.photo)+'" alt="" width="64" height="64" loading="lazy" onerror="this.style.visibility=\'hidden\'">':'<span class="ctph"></span>')+
        '<div class="ctmid"><b>'+e+'</b><span class="ctpr">'+(a>0?moneyC(a)+(g.q>1?' each':''):'Price on request')+'</span>'+
        '<div class="ctq"><button type="button" data-q="-1" aria-label="One less '+e+'">&minus;</button><span aria-label="Quantity">'+g.q+'</span><button type="button" data-q="1" aria-label="One more '+e+'">+</button><button type="button" class="ctrm" data-rm="1">Remove</button></div></div>'+
        '<div class="ctline">'+(a>0?moneyC(a*g.q):'')+'</div></div>'}).join('');
    $c('ctTot').innerHTML=all?'<span>Total</span><b>'+moneyC(tot)+'</b>':(tot>0?'<span>Total so far</span><b>'+moneyC(tot)+'</b><small>Some items are priced on request. We confirm their price on WhatsApp.</small>':'<span>Prices on request</span><small>We confirm prices on WhatsApp before you pay.</small>')}
  function navSync(){var c=$c('bnCart'),h=$c('bnHome'),sb=$c('sbox');if(!c||!h)return;var on=!$c('ctSheet').hidden||(sb&&sb.classList.contains('show'));
    if(on){c.classList.add('on');if(h.classList.contains('on')){h.classList.remove('on');c.dataset.home='1'}}else{c.classList.remove('on');if(c.dataset.home){h.classList.add('on');delete c.dataset.home}}}
  function openCart(){if(!list.length){say('Your list is empty. Tap Add to list on a product.');return}renderCart();$c('ctSheet').hidden=false;document.body.classList.add('ct-open');navSync()}
  function closeCart(){$c('ctSheet').hidden=true;document.body.classList.remove('ct-open');navSync()}
  function clearAll(){if(!list.length)return;var prev=list.slice();list=[];syncAll();refresh();closeCart();say('Your list is cleared','Undo',function(){list=prev;syncAll();refresh()},5000)}
  (function(){var sb=$c('sbox');if(sb&&window.MutationObserver)new MutationObserver(navSync).observe(sb,{attributes:true,attributeFilter:['class']});
    $c('ctX').onclick=$c('ctBg').onclick=$c('ctKeep').onclick=closeCart;$c('ctClr').onclick=clearAll;
    $c('ctGo').onclick=function(){closeCart();send.click()};
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!$c('ctSheet').hidden)closeCart()});
    $c('ctList').addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var n=b.closest('.ctrow').getAttribute('data-n');
      if(b.dataset.rm){var prev=list.slice();list=list.filter(function(x){return x!==n});say(n+' removed','Undo',function(){list=prev;syncAll();refresh();if(!$c('ctSheet').hidden)renderCart()},5000)}
      else if(b.dataset.q==='1')list.push(n);else{var k=list.lastIndexOf(n);if(k>-1)list.splice(k,1)}
      syncAll();refresh();if(list.length)renderCart();else closeCart()})})();
  function setBtn(b,on){b.classList.toggle('done',on);b.textContent=on?'Added ✓':'Add to list'}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
  function icon(id){var s=document.createElementNS(NS,'svg');s.setAttribute('class','i');var u=document.createElementNS(NS,'use');u.setAttribute('href','#'+id);s.appendChild(u);return s}
  function parseCSV(tx){var r=[],row=[],f='',q=false,i,c;tx=tx.replace(/^﻿/,'');
    for(i=0;i<tx.length;i++){c=tx[i];
      if(q){if(c=='"'){if(tx[i+1]=='"'){f+='"';i++}else q=false}else f+=c}
      else if(c=='"')q=true;
      else if(c==','){row.push(f);f=''}
      else if(c=='\n'||c=='\r'){if(c=='\r'&&tx[i+1]=='\n')i++;row.push(f);f='';r.push(row);row=[]}
      else f+=c}
    if(f!==''||row.length){row.push(f);r.push(row)}return r}
  function fromCSV(tx){var r=parseCSV(tx);if(!r.length)return[];var h=r.shift().map(function(x){return x.toLowerCase().replace(/[^a-z]/g,'')}),ix=function(n){return h.indexOf(n)};
    return r.map(function(x){return{cat:(x[ix('category')]||'').trim(),name:(x[ix('name')]||'').trim(),price:(x[ix('price')]||'').trim(),status:(x[ix('status')]||'').trim().toLowerCase(),photo:(x[ix('photo')]||'').trim(),desc:''}}).filter(function(p){return p.name&&p.status!=='hidden'})}
  function priceText(p){if(!p)return 'Price on request';if(/^[\d.,\s]+$/.test(p)){var n=parseFloat(String(p).replace(/[,\s]/g,''));return 'GH₵ '+(isNaN(n)?p.trim():n.toLocaleString('en-US',{maximumFractionDigits:2}))}return p}
  function slug(s){return s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'more'}
  function catFor(v){var l=v.toLowerCase(),i,c;for(i=0;i<CATS.length;i++){c=CATS[i];if(l==c.id||l==c.title.toLowerCase()||c.title.toLowerCase().indexOf(l)===0&&l.length>3||(l.indexOf(c.id)===0&&l.length<=c.id.length+3))return c}return null}
  function render(items){
    if(!list.length&&!window.__rs){window.__rs=1;try{list=JSON.parse(localStorage.getItem(LK)||'[]')}catch(x){list=[]}}
    var groups={},order=[],extra=[];
    items.forEach(function(p){var c=catFor(p.cat);if(!c){var id=slug(p.cat||'more');c=extra.filter(function(x){return x.id==id})[0];if(!c){c={id:id,title:p.cat||'More products',tint:'t6',icon:'gift'};extra.push(c)}}
      (groups[c.id]=groups[c.id]||[]).push(p)});
    CATS.concat(extra).forEach(function(c){if(groups[c.id])order.push(c)});
    shelves.textContent='';chips.textContent='';var ca=el('a','chip','All');ca.href='#';ca.dataset.c='';ca.onclick=function(e){e.preventDefault();setCat('')};chips.appendChild(ca);
    order.forEach(function(c){
      var sec=el('section','row'),h=el('div','row-h'),a=el('a',null,'Ask on WhatsApp'),g=el('div','grid');sec.id=c.id;
      h.appendChild(el('h2',null,c.title));a.href='https://wa.me/'+WA+'?text='+encodeURIComponent('Hello '+NAME+', I am interested in your '+c.title.toLowerCase()+' range. Please tell me what is available.');a.target='_blank';a.rel='noopener';h.appendChild(a);
      groups[c.id].forEach(function(p){
        var card=el('div','card'),pic=el('div','pic '+c.tint),b=el('button','add');ALL[p.name]={p:p,c:c};
        if(p.photo){var im=el('img'),wu=/^\/?img\/p\/[^?]+\.jpg$/.test(p.photo)?p.photo.slice(0,-4)+'.webp':p.photo,tried=wu===p.photo;im.src=wu;im.alt=p.name;im.loading='lazy';im.decoding='async';im.width=360;im.height=360;im.onerror=function(){if(!tried){tried=true;im.src=p.photo;return}pic.removeChild(im);pic.appendChild(icon(c.icon))};pic.appendChild(im)}else pic.appendChild(icon(c.icon));
        b.type='button';
        if(p.status.indexOf('sold')===0||p.status==='out'){b.textContent='Sold out';b.disabled=true;card.className='card soldout'}else setBtn(b,list.indexOf(p.name)>-1);
        card.appendChild(pic);card.appendChild(el('h3',null,p.name));card.appendChild(el('div','price',priceText(p.price)));if(p.weight>0){var wl=el('div','wt',fmtKg(p.weight));wl.style.cssText='font-size:12px;color:#5C6864;margin:-2px 0 2px';card.appendChild(wl)}if(p.rn>0){var rl=el('div','rt',starsTxt(p.ra)+'  '+p.ra+' ('+p.rn+')');rl.style.cssText='font-size:12.5px;color:#b7791f;margin:0 0 6px;letter-spacing:.5px';rl.dataset.pid=p.pid;card.appendChild(rl)}card.appendChild(b);
        var amt=/^[\d.,\s]+$/.test(p.price||'')?parseFloat(p.price.replace(/[,\s]/g,'')):0;
        if((C.canPay!==false)&&amt>0&&!card.classList.contains('soldout')){var pn=el('a','paynow','Pay now');pn.href=STORE?'#':'/pay.html?amount='+encodeURIComponent(amt)+'&item='+encodeURIComponent(p.name);if(STORE)pn.dataset.pay='1';card.appendChild(pn)}
        g.appendChild(card)});
      sec.appendChild(h);sec.appendChild(g);shelves.appendChild(sec);
      var ch=el('a','chip',c.title.replace('Massage tools and recovery','Massage and recovery'));ch.href='#'+c.id;ch.dataset.c=c.id;ch.onclick=function(e){e.preventDefault();setCat(c.id)};chips.appendChild(ch)});
    if(q.value)q.dispatchEvent(new Event('input'));
    if(feedWrap&&feed){feed.textContent='';FQ=[];shelves.appendChild(feedWrap)}
    catMark();lzFill();
    if(Object.keys(ALL).length)list=list.filter(function(n){return ALL[n]});refresh();
    if(location.hash==='#cart'&&list.length&&!window.__ck){window.__ck=1;try{history.replaceState(null,'',location.pathname)}catch(x){}var mc2=document.getElementById('mzCart');if(mc2)setTimeout(function(){mc2.click()},300)}
  }
  var pm=document.getElementById('pmod');
  function starsTxt(a){var n=Math.round(Number(a)||0),s='';for(var i=1;i<=5;i++)s+=i<=n?'★':'☆';return s}
  var MYR={};
  function syncCard(p){shelves.querySelectorAll('.card').forEach(function(c){if(c.querySelector('h3').textContent!==p.name)return;var r=c.querySelector('.rt');if(!r&&p.rn>0){r=el('div','rt','');r.style.cssText='font-size:12.5px;color:#b7791f;margin:0 0 6px;letter-spacing:.5px';var b=c.querySelector('.add');c.insertBefore(r,b)}if(r)r.textContent=starsTxt(p.ra)+'  '+p.ra+' ('+p.rn+')'})}
  function drawRate(p){var box=document.getElementById('prate');box.textContent='';if(!p.pid)return;
    var sum=el('div','',p.rn>0?starsTxt(p.ra)+'  '+p.ra+' out of 5  ('+p.rn+(p.rn===1?' rating)':' ratings)'):'No ratings yet');sum.style.cssText='color:#b7791f;font-size:14px;font-weight:700';box.appendChild(sum);
    var q=el('div','','How accurate was it to the description and photos? Tap to rate:');q.style.cssText='font-size:12.5px;color:#5C6864;margin:6px 0 2px';box.appendChild(q);
    var row=el('div','');row.style.cssText='display:flex;gap:2px';var mine=MYR[p.pid]||0;
    for(var i=1;i<=5;i++)(function(n){var b=el('button','',n<=mine?'★':'☆');b.type='button';b.setAttribute('aria-label',n+' star'+(n>1?'s':''));b.style.cssText='background:none;border:0;font-size:30px;line-height:1;padding:4px 5px;cursor:pointer;color:#e0a100;min-width:44px;min-height:44px';
      b.onclick=function(){if(!window.MZ||!MZ.user()){pm.hidden=true;try{MZAccount.openAuth('in')}catch(x){}return}
        MZ.rpc('rate_product',{p_product:p.pid,p_stars:n}).then(function(r){if(r&&r.ok){MYR[p.pid]=n;p.ra=Number(r.avg);p.rn=Number(r.n);drawRate(p);syncCard(p);say('Thanks for rating')}else say('Could not save your rating')},function(e){say('Could not save your rating. Please sign in and try again.')})};row.appendChild(b)})(i);
    box.appendChild(row);var msg=el('div','',mine?'Your rating: '+mine+' of 5. Tap a star to change it.':(window.MZ&&MZ.user()?'':'Sign in to rate this product.'));msg.style.cssText='font-size:12.5px;color:#5C6864';box.appendChild(msg)}
  function loadMine(p){if(!p.pid||!window.MZ||!MZ.user()||MYR[p.pid]!==undefined)return;MZ.rpc('my_product_ratings',{p_ids:[p.pid]}).then(function(r){var v=r&&r[String(p.pid)];MYR[p.pid]=v||0;if(v&&!pm.hidden)drawRate(p)},function(){})}
  function openP(name){var o=ALL[name];if(!o)return;var p=o.p,sold=p.status.indexOf('sold')===0||p.status==='out';
    var pi=document.getElementById('pimg');pi.textContent='';if((p.photo||(p.photos&&p.photos.length)||p.video)&&window.MZGallery){MZGallery.render(pi,{photos:[p.photo].concat(p.photos||[]).filter(Boolean),video:p.video,alt:p.name})}else if(p.photo){var im=el('img');im.src=p.photo;im.alt=p.name;pi.appendChild(im)}else pi.appendChild(icon(o.c.icon));
    document.getElementById('pname').textContent=p.name;document.getElementById('pprice').textContent=priceText(p.price)+(p.weight>0?'  ·  '+fmtKg(p.weight):'');document.getElementById('pdesc').textContent=p.desc||'Message us on WhatsApp for details, sizes and availability.';
    var a=document.getElementById('pact');a.textContent='';
    if(sold){a.appendChild(el('div','price','Sold out'))}else{var ab=el('button','pbtn',list.indexOf(p.name)>-1?'Remove from list':'Add to list');ab.type='button';ab.onclick=function(){var i=list.indexOf(p.name);if(i>-1){list.splice(i,1);say(p.name+' removed')}else{list.push(p.name);say(p.name+' added to your list')}shelves.querySelectorAll('.card').forEach(function(c){if(c.querySelector('h3').textContent===p.name){var bb=c.querySelector('.add');if(bb&&!bb.disabled)setBtn(bb,list.indexOf(p.name)>-1)}});refresh();pm.hidden=true};a.appendChild(ab);
      var w=el('a','pbtn alt','Ask about this on WhatsApp');w.href='https://wa.me/'+WA+'?text='+encodeURIComponent('Hello '+NAME+', I am interested in: '+p.name+'. Please share the price and availability.');w.target='_blank';w.rel='noopener';a.appendChild(w)}
    drawRate(p);loadMine(p);pm.hidden=false;trk('ViewContent',{name:p.name})}
  shelves.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('.pic,h3');if(!t||e.target.closest('.add'))return;var card=t.closest('.card');if(card)openP(card.querySelector('h3').textContent)});
  document.getElementById('px').onclick=document.getElementById('pbg').onclick=function(){pm.hidden=true};document.addEventListener('keydown',function(e){if(e.key==='Escape')pm.hidden=true});
  shelves.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.add');if(!b||b.disabled)return;
    var name=b.parentNode.querySelector('h3').textContent,i=list.indexOf(name);
    if(i>-1){list=list.filter(function(x){return x!==name});setBtn(b,false);say(name+' removed')}else{list.push(name);setBtn(b,true);say(name+' added to your list','View cart',openCart,3500);trk('AddToCart',{name:name})}
    shelves.querySelectorAll('.card').forEach(function(c){if(c!==b.parentNode&&c.querySelector('h3').textContent===name){var ab=c.querySelector('.add');if(ab&&!ab.disabled)setBtn(ab,list.indexOf(name)>-1)}});
    refresh()});
  if(STORE)shelves.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a.paynow');if(!a)return;e.preventDefault();var nm=a.parentNode.querySelector('h3').textContent;if(list.indexOf(nm)<0){list.push(nm);trk('AddToCart',{name:nm})}syncAll();refresh();send.click()});
  document.getElementById('lclear').addEventListener('click',clearAll);
  q.addEventListener('input',function(){
    var v=q.value.trim().toLowerCase(),shown=0;
    shelves.querySelectorAll('.row').forEach(function(r){
      var any=0,head=r.querySelector('h2').textContent.toLowerCase();
      r.querySelectorAll('.card').forEach(function(c){
        var m=PHOTO?PHOTO.indexOf(c.querySelector('h3').textContent)>-1:(!v||c.querySelector('h3').textContent.toLowerCase().indexOf(v)>-1||head.indexOf(v)>-1);
        c.style.display=m?'':'none';if(m)any++});
      r.style.display=any?'':'none';shown+=any});
    empty.style.display=shown?'none':'block'});
  /* category tabs and endless scrolling: products appear a few at a time as you scroll */
  var REV=99,lzs=document.getElementById('lzs'),CUR='';
  function hsInit(r){if(r.dataset.hs)return;var g=r.querySelector('.grid');if(!g)return;r.dataset.hs='1';g.classList.add('hs');
    var vis=function(){return[].filter.call(g.children,function(c){return c.style.display!=='none'})},cw=function(){var v=vis();return v.length?v[0].getBoundingClientRect().width+12:0},busy=false;
    (function(){var v=vis(),w=cw(),need=g.clientWidth*2.6+2*w;if(!w||!g.clientWidth||v.length*w<=g.clientWidth+4||v.length*w>=need)return;var n=0;while(g.children.length*w<need&&n++<40){v.forEach(function(c){var k=c.cloneNode(true);k.dataset.clone='1';g.appendChild(k)})}})();
    function loopable(){var w=cw();return w>0&&vis().length*w>g.clientWidth*1.4}
    var hb=r.querySelector('.row-h');if(hb){[['\u2039',-1],['\u203A',1]].forEach(function(x){var b=el('button','hsb',x[0]);b.type='button';b.setAttribute('aria-label',x[1]<0?'Scroll left':'Scroll right');b.onclick=function(){g.scrollBy({left:x[1]*g.clientWidth*.8,behavior:'smooth'})};hb.appendChild(b)})}
    g.addEventListener('scroll',function(){if(busy||!loopable())return;var w=cw(),v=vis();busy=true;
      if(g.scrollLeft<w){var l=v[v.length-1];g.insertBefore(l,g.firstChild);g.scrollLeft+=w}
      else if(g.scrollLeft+g.clientWidth>g.scrollWidth-w){var f=v[0];g.appendChild(f);g.scrollLeft-=w}
      busy=false},{passive:true});
    requestAnimationFrame(function(){if(loopable()){var v=vis();g.insertBefore(v[v.length-1],g.firstChild);g.scrollLeft=cw()}})}
  function lzApply(){var j=0;shelves.querySelectorAll('.row').forEach(function(r){if(r.classList.contains('cf')){r.classList.remove('lzr');return}var h=j>=REV;r.classList.toggle('lzr',h);if(!h)hsInit(r);j++});return j}
  function lzFill(){if(!lzs||shelves.hidden)return;var tot=lzApply(),n=0;while(REV<tot&&n++<30&&lzs.getBoundingClientRect().top<window.innerHeight+500){REV+=1;tot=lzApply()}if(REV>=tot){try{feedFill()}catch(e){}}else if(feedWrap)feedWrap.hidden=true}
  function catMark(){shelves.querySelectorAll('.row').forEach(function(r){r.classList.toggle('cf',!!CUR&&r.id!==CUR)});chips.querySelectorAll('.chip').forEach(function(x){x.classList.toggle('on',(x.dataset.c||'')===CUR)})}
  function setCat(id){CUR=id;catMark();REV=99;lzFill();var y=shelves.getBoundingClientRect().top+window.pageYOffset-130;if(y<window.pageYOffset)window.scrollTo({top:Math.max(0,y),behavior:'smooth'})}
  /* endless feed: below the shelves, products keep coming as you scroll down */
  var feedWrap=document.getElementById('feedWrap'),feed=document.getElementById('feed'),fs=document.getElementById('fs'),FQ=[];
  function feedOn(){return !(q.value.trim()||PHOTO||CUR)}
  function feedPool(){return[].filter.call(shelves.querySelectorAll('.row .card'),function(c){return!c.dataset.clone&&!c.classList.contains('soldout')})}
  function feedTake(){if(!FQ.length){FQ=feedPool();for(var i=FQ.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=FQ[i];FQ[i]=FQ[j];FQ[j]=t}}return FQ.pop()}
  function feedFill(){if(!feedWrap||!feed||shelves.hidden)return;var on=feedOn();feedWrap.hidden=!on;if(!on)return;
    if(feedWrap.parentNode!==shelves)shelves.appendChild(feedWrap);
    var n=0;while(n++<15&&fs.getBoundingClientRect().top<window.innerHeight+700){var k,added=0;for(k=0;k<8;k++){var c=feedTake();if(!c)return;var d=c.cloneNode(true);d.dataset.clone='1';d.style.display='';feed.appendChild(d);added++}}
    if(feed.children.length>320){var before=feed.offsetHeight,top=feed.getBoundingClientRect().top<0;for(var r=0;r<40;r++)feed.removeChild(feed.firstChild);if(top){window.scrollBy(0,feed.offsetHeight-before)}}}
  var lzT=0;function lzSoon(){if(lzT)return;lzT=setTimeout(function(){lzT=0;lzFill()},80)}
  window.addEventListener('scroll',lzSoon,{passive:true});window.addEventListener('resize',lzSoon);
  q.addEventListener('input',function(){lzFill()});
  /* bottom bar (phones) */
  (function(){var $=function(i){return document.getElementById(i)},sh=$('csheet');
    function closeS(){sh.classList.remove('open');sh.hidden=true}
    $('bnHome').onclick=function(){q.value='';PHOTO=null;var n=$('pnote');if(n)n.hidden=true;setCat('');q.dispatchEvent(new Event('input'));window.scrollTo({top:0,behavior:'smooth'})};
    $('bnCats').onclick=function(){var h='';chips.querySelectorAll('.chip').forEach(function(x){h+='<button type="button" data-c="'+(x.dataset.c||'')+'"'+((x.dataset.c||'')===CUR?' class="on"':'')+'>'+(x.dataset.c===''?'All products':x.textContent.replace(/&/g,'&amp;').replace(/</g,'&lt;'))+'</button>'});$('csList').innerHTML=h;sh.hidden=false;sh.classList.add('open')};
    $('csList').onclick=function(e){var b=e.target.closest('button');if(!b)return;closeS();setCat(b.dataset.c||'')};
    $('csbg').onclick=closeS;
    $('bnCart').onclick=function(){var c=$('mzCart');if(c)c.click()};
    $('bnAcct').onclick=function(){var a=$('mzAcct');if(a)a.click()};
  })();
  /* search with a photo */
  var PHOTO=null,pn=document.getElementById('pnote'),camB=document.getElementById('camBtn'),camI=document.getElementById('camIn');
  function note(t,clear){pn.textContent='';pn.appendChild(document.createTextNode(t));if(clear){var b=document.createElement('button');b.type='button';b.textContent='Show all products';b.onclick=function(){PHOTO=null;pn.hidden=true;q.dispatchEvent(new Event('input'))};pn.appendChild(b)}pn.hidden=false}
  function shrink(file,cb){var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var m=800,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);cb(c.toDataURL('image/jpeg',.72).split(',')[1])};im.onerror=function(){cb(null)};im.src=r.result};r.onerror=function(){cb(null)};r.readAsDataURL(file)}
  camB.addEventListener('click',function(){camI.value='';camI.click()});
  camI.addEventListener('change',function(){var f=camI.files&&camI.files[0];if(!f)return;note('Looking at your photo...');camB.disabled=true;
    shrink(f,function(b64){if(!b64){camB.disabled=false;note('Sorry, we could not read that photo. Please try another one or type what you want.');return}
      var go=window.MZ&&MZ.fn?MZ.fn('identify-product',{image:b64}):Promise.reject();
      go.then(function(r){camB.disabled=false;
        if(!r||r.ready===false){note('Photo search is coming soon. For now, please type what you are looking for.');return}
        if(r.reason==='busy'){note('Too many photo searches just now. Please try again later or type what you want.');return}
        if(!r.names||!r.names.length){PHOTO=null;note(r.seen?'We could not find a match for "'+r.seen+'". Try typing a word, or message us on WhatsApp.':'We could not find a match. Try another photo, type a word, or message us on WhatsApp.');return}
        PHOTO=r.names;q.value='';note('Products that look like your photo'+(r.seen?' ('+r.seen+')':'')+':',true);q.dispatchEvent(new Event('input'));var f1=shelves.querySelector('.row:not([style*="none"])');if(f1)f1.scrollIntoView({behavior:'smooth',block:'start'})},
      function(){camB.disabled=false;note('Photo search did not work. Please check your internet or type what you want.')})})});
  q.addEventListener('input',function(){if(PHOTO&&q.value){PHOTO=null;pn.hidden=true}},true);
  /* keep the built-in list as a backup, then swap in the sheet when it loads */
  /* the admin product list is the source of truth once it loads */
  function mapRows(rows){return(rows||[]).filter(function(r){return r.status!=='hidden'}).map(function(r){return{pid:r.id,ra:r.rating_avg==null?null:Number(r.rating_avg),rn:Number(r.rating_n||0),weight:r.weight==null?null:Number(r.weight),cat:r.category||'',name:r.name,price:r.suggested_price==null?'':String(r.suggested_price),status:(r.status||'available')==='available'?'in stock':String(r.status).toLowerCase(),photo:r.photo?(/^(https?:|\/)/.test(r.photo)?r.photo:'/'+r.photo):'',desc:r.description||'',photos:(r.photos||[]).map(function(u){return/^(https?:|\/)/.test(u)?u:'/'+u}),video:r.video_url||''}})}
  /* a link to one product (shop.html?p=<product number>, used by Lytmoz marketplaces) opens that product once the catalogue is shown */
  var WANT=(function(){var v=new URLSearchParams(location.search).get('p')||'';return /^[0-9]{1,12}$/.test(v)?Number(v):null})(),WANTED=0;
  function openWanted(live){if(WANT===null||WANTED)return;for(var n in ALL){if(ALL[n].p.pid===WANT){WANTED=1;openP(n);return}}if(live){WANTED=1;say('That product is no longer in the shop. Here is everything else.')}}
  function paint(rows,live){var items=mapRows(rows||[]);ALL={};render(items);shelves.hidden=false;var sk=document.getElementById('shSkel');if(sk)sk.remove();REV=99;lzFill();var cr=document.getElementById('chipsRow');if(cr)cr.style.display=items.length?'':'none';
    if(!items.length){empty.innerHTML='Coming soon. Products are being added to this shop. Please check back soon.';empty.style.display='block'}else{empty.style.display='none'}
    if(items.length)openWanted(live)}
  function loadLive(){if(!window.MZ||!MZ.rpc)return;var K='mz-cat-'+MZ.cc,cached=null,tries=0,cs='';try{cs=localStorage.getItem(K)||'';cached=JSON.parse(cs||'null')}catch(e){}
    if(cached&&cached.length&&!(FIRST&&FIRST===cs))paint(cached);
    (function go(){MZ.rpc('get_country_catalog',{p_country:MZ.cc}).then(function(rows){rows=rows||[];if(!rows.length&&tries++<2){setTimeout(go,1200);return}
      var js=JSON.stringify(rows);try{localStorage.setItem(K,js)}catch(e){}if(js===(FIRST||cs)&&!shelves.hidden){openWanted(true);return}paint(rows,true)},function(){if(tries++<2){setTimeout(go,1200);return}if(!(cached&&cached.length))paint([])})})()}
  /* show the saved catalogue at once, in its final look, before anything else loads */
  var FIRST='';if(!C.load)try{FIRST=localStorage.getItem('mz-cat-'+(localStorage.getItem('mz-cc')||'gh'))||'';var c0=JSON.parse(FIRST||'null');if(c0&&c0.length)paint(c0);else FIRST=''}catch(e){FIRST=''}
  if(C.load)C.load(paint);else if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',loadLive);else loadLive();
  /* for the page: add products to the list, open checkout or the cart */
  return {add:function(names){(names||[]).forEach(function(n){if(ALL[n])list.push(n)});syncAll();refresh()},checkout:function(){send.click()},cart:openCart,say:say};
}};
})();
