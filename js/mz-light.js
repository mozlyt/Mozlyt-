/* Puts class "mz-custom" on <html> while a franchise's or seller's own colours are in use,
   so css/mz-light.css steps back and their chosen colours show instead. */
(function(){
  var H=document.documentElement;
  function sync(){var st=document.getElementById('mz-theme-css');H.classList.toggle('mz-custom',!!(st&&st.textContent.trim()))}
  function watch(){var st=document.getElementById('mz-theme-css');if(st&&!st.__mzw){st.__mzw=1;new MutationObserver(sync).observe(st,{childList:true,characterData:true,subtree:true})}sync()}
  new MutationObserver(watch).observe(document.head||H,{childList:true});
  watch();
})();
