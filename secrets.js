// Loaded only by Campaigns. Keep private text out of entries, search and local storage.
(() => {
 let generation = 0;
 function clear() {
  generation++;
  document.querySelectorAll('[data-private-reading]').forEach(node => node.remove());
 }
 const md = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replace(/\*\*\*(.+?)\*\*\*/g,'<strong><em>$1</em></strong>')
  .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*([^*]+)\*/g,'<em>$1</em>');
 window.readPrivateSection = async (id, source) => {
  clear();
  const token = generation;
  const lang = document.documentElement.lang === 'es' ? 'es' : 'en';
  try {
   const session = await fetch('/api/session', {cache:'no-store', redirect:'error'});
   if (!session.ok || !(await session.json()).can_manage_campaigns || token !== generation) return;
   const response = await fetch('/api/gm/secrets?lang='+lang, {cache:'no-store', redirect:'error'});
   if (!response.ok) return;
   const data = await response.json();
   if (generation !== token || !source?.isConnected || !Object.hasOwn(data,id)) return;
   const {title, paragraphs, list} = data[id];
   const section = document.createElement('section');
   section.className = 'article-box article-box-secret';
   section.dataset.privateReading = '';
   section.innerHTML = '<h2></h2><div class="gm-open">'+paragraphs.map(p=>'<p>'+md(p)+'</p>').join('')+
    (list.length ? '<ul>'+list.map(p=>'<li>'+md(p)+'</li>').join('')+'</ul>' : '')+'</div>';
   section.firstChild.textContent = title;
   source.before(section);
  } catch { /* Offline reading stays public. */ }
 };
 addEventListener('pagehide',clear);
 addEventListener('pageshow',e=>{if(e.persisted) location.reload()});
 document.addEventListener('click',e=>{if(e.target.closest('[data-signout]')) clear()},true);
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden) clear();
  else if(location.hash.startsWith('#entry/')) window.readPrivateSection(location.hash.slice(7),document.querySelector('.article-prose .article-source'));
 });
})();
