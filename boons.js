/* What a people gives you, drawn as cards: shared traits with an icon, and one night card per season with the dreamer's eyes.
   Data-driven: a section with "boons": {"icons": [...], "tones": [...]} in entries.json, or a traits table with "tones" in adventurers.json. */
'use strict';
window.KalvatarBoons = (() => {
 const icon = {
  eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.9"/><path d="M12 1.6v1.8M4.8 3.9l1.1 1.5M19.2 3.9l-1.1 1.5"/>',
  voice: '<path d="M8.8 20.2v-2.7H7a2 2 0 0 1-2-2v-2.3L3.2 12 5 9.2A6.3 6.3 0 0 1 14 5.1"/><path d="M13.6 9.3a4 4 0 0 1 0 5.4M16.5 7.2a7 7 0 0 1 0 9.6M19.3 5a10.4 10.4 0 0 1 0 14"/>',
  guard: '<path d="M12 2.6 19.5 5.2v6c0 4.7-3 8.3-7.5 10.2-4.5-1.9-7.5-5.5-7.5-10.2v-6Z"/><path d="M14.9 14.3A4.3 4.3 0 1 1 11 7.9a3.5 3.5 0 0 0 3.9 6.4Z"/>',
  hours: '<path d="M6.5 3h11M6.5 21h11M8 3c0 4.8 8 5.2 8 9s-8 4.2-8 9M16 3c0 4.8-8 5.2-8 9s8 4.2 8 9"/>',
  sleep: '<path d="M19.8 14.7A8.3 8.3 0 1 1 10 4.3a6.6 6.6 0 0 0 9.8 10.4Z"/><path d="M14.5 3.5h5l-5 5.5h5"/>',
  bell: '<path d="M12 3.2v1.6M6 17.2c1.5-1.5 1.7-3.2 1.7-5.7a4.3 4.3 0 0 1 8.6 0c0 2.5.2 4.2 1.7 5.7ZM10.2 19.7a1.9 1.9 0 0 0 3.6 0M3.6 7.2a9 9 0 0 0-.9 4M20.4 7.2a9 9 0 0 1 .9 4"/>',
  draft: '<path d="M2.5 9h11.2a2.9 2.9 0 1 0-2.8-3.7M2.5 13h16a2.9 2.9 0 1 1-2.8 3.7M2.5 17h7.2a2.3 2.3 0 1 1-2.2 3"/>'
 };
 const svg = name => `<svg class="boon-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${icon[name] || icon.eye}</svg>`;
 const lid = 'M4 21C15 5 37 3 54 19 40 32 17 33 4 21Z';
 const one = `<path class="boon-lid" d="${lid}"/><circle class="boon-iris" cx="30" cy="18" r="9.5"/><circle class="boon-pupil" cx="30" cy="18" r="3.6"/><circle class="boon-spark" cx="33.5" cy="14.5" r="1.5"/>`;
 const eyes = `<svg class="boon-eyes" viewBox="0 0 160 38" aria-hidden="true" focusable="false"><g>${one}</g><g transform="translate(160 0) scale(-1 1)">${one}</g></svg>`;
 /* Shades by season: color, English, Spanish. The first is the one the card opens with. */
 const shades = {
  bloom: [['#8fdc8a', 'Spring green', 'Verde primavera'], ['#c9ea6b', 'New leaf', 'Hoja nueva'], ['#3fbf83', 'Jade', 'Jade'], ['#8fae4a', 'Moss', 'Musgo'], ['#8fe3cf', 'Sea glass', 'Vidrio de mar'], ['#f5a9c4', 'Blossom', 'Flor de cerezo']],
  crown: [['#f6c652', 'Gold', 'Dorado'], ['#e8a33a', 'Honey', 'Miel'], ['#e0812b', 'Amber', 'Ámbar'], ['#ffe94a', 'Yellow', 'Amarillo'], ['#fbe9ae', 'Noon', 'Mediodía'], ['#d9925f', 'Copper', 'Cobre']],
  harvest: [['#f0705a', 'Red', 'Rojo'], ['#e23a45', 'Crimson', 'Carmesí'], ['#c04a72', 'Wine', 'Vino'], ['#c96a3e', 'Rust', 'Óxido'], ['#ff8a3c', 'Ember', 'Brasa'], ['#b8735a', 'Dry leaf', 'Hoja seca']],
  silence: [['#e6f3fb', 'White', 'Blanco'], ['#a3cdf0', 'Ice blue', 'Azul hielo'], ['#2fa8ff', 'Electric blue', 'Azul eléctrico'], ['#a9b4bd', 'Grey', 'Gris'], ['#5f86d8', 'Deep winter', 'Azul de invierno'], ['#bdb4ee', 'Frost violet', 'Violeta escarcha']]
 };
 const say = (en, es) => window.Pack2 ? window.Pack2.text(en, es) : en;
 document.addEventListener('click', event => {
  const b = event.target.closest('.boon-shade'); if(!b) return;
  const card = b.closest('.boon-season');
  card.style.setProperty('--eye', b.dataset.shade);
  card.querySelectorAll('.boon-shade').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  card.querySelector('.boon-shade-name').textContent = b.getAttribute('aria-label');
 });
 /* rows: [name, eye color, spell, spell, spell]; heads: the matching labels. fmt escapes and formats a cell. */
 function seasons(heads, rows, tones, fmt, tag = 'h3') {
  return `<div class="boon-seasons">${rows.map((r, i) => {
   const plain = r[0].replace(/\*\*/g, ''), m = plain.match(/^(.+?) \((.+)\)$/);
   return `<article class="boon-season" data-tone="${tones[i]}">${eyes}<${tag}>${fmt(m ? m[1] : plain)}</${tag}><p class="boon-when">${m ? fmt(m[2]) + ' · ' : ''}${fmt(heads[1])}: <span class="boon-shade-name" aria-live="polite">${say(shades[tones[i]][0][1], shades[tones[i]][0][2])}</span></p><div class="boon-shades" role="group" aria-label="${say('Eye shades', 'Tonos de ojos')}">${shades[tones[i]].map(([hex, en, es], k) => `<button type="button" class="boon-shade" data-shade="${hex}" style="--shade:${hex}" aria-label="${say(en, es)}" title="${say(en, es)}" aria-pressed="${k === 0}"></button>`).join('')}</div><dl>${r.slice(2).map((s, j) => `<div><dt>${fmt(heads[j + 2])}</dt><dd>${fmt(s.replace(/\*/g, ''))}</dd></div>`).join('')}</dl></article>`;
  }).join('')}</div>`;
 }
 function section(s, fmt) {
  const cards = s.list.map((line, i) => {
   const m = line.match(/^\*\*(.+?)\.?\*\*\s*(.*)$/);
   return `<li class="boon-card">${svg(s.boons.icons[i])}<div><h3>${fmt(m ? m[1] : '')}</h3><p>${fmt(m ? m[2] : line)}</p></div></li>`;
  }).join('');
  const [lead, ...notes] = s.paragraphs;
  return `<p>${fmt(lead)}</p><div class="boons"><ul class="boon-cards">${cards}</ul><h3 class="boon-heading"><span>${fmt(s.table.caption)}</span></h3>${seasons(s.table.headers, s.table.rows, s.boons.tones, fmt)}${notes.map(n => `<p class="boon-note">${fmt(n)}</p>`).join('')}</div>`;
 }
 return {section, seasons};
})();
