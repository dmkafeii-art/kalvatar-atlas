import {invalidSession, normalizeSessionPackage, sessionFormat} from './campaign-session-data.mjs?v=3';

export const sessionGuideLimit = 1_000_000;

export function parseSessionMarkdown(source) {
  if (source.length > sessionGuideLimit) invalidSession('session_too_large');

  const sessions = [];
  let current;
  let fence;
  for (const line of source.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (marker && !fence) {
      fence = marker;
      current?.sections.at(-1).lines.push(line);
      continue;
    }
    if (fence) {
      if (marker?.[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = null;
      current?.sections.at(-1).lines.push(line);
      continue;
    }

    const heading = line.match(/^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*$/);
    const title = heading?.[2].replace(/[ \t]+#+$/, '');
    const session = title?.match(/^(?:session|sesi[oó]n)[ \t]+(\d+)(?:[ \t]*[.:—–-][ \t]*(.+)|[ \t]+(.+))?$/i);
    if (session) {
      current = {number:Number(session[1]),sections:[{title:session[2] || session[3] || '',lines:[]}]};
      sessions.push(current);
      continue;
    }
    if (!current) continue;
    if (heading?.[1] === '#' && /^\d+[.)][ \t]+/.test(title)) {
      current = null;
      continue;
    }
    if (heading) {
      const section = current.sections.at(-1);
      if (!section.title && !section.lines.some(line => line.trim())) section.title = title;
      else current.sections.push({title,lines:[]});
    } else if (!/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      current.sections.at(-1).lines.push(line);
    }
  }

  if (!sessions.length || new Set(sessions.map(({number}) => number)).size !== sessions.length) {
    invalidSession('invalid_session_guide');
  }
  if (sessions.length > 100) invalidSession('session_too_large');

  return sessions.map(({number,sections}) => {
    const [overview,...rest] = sections;
    const intro = overview.lines.join('\n').trim();
    const steps = rest.map(({title,lines}) => ({title,text:lines.join('\n')}));
    const singleScene = !steps.length && overview.title && intro;
    return normalizeSessionPackage({
      format:sessionFormat, version:1, number,
      plan:{
        title:overview.title,
        intro:singleScene ? '' : intro,
        steps:singleScene ? [{title:overview.title,text:intro}] : steps,
      },
    });
  }).filter(({plan}) => plan);
}
