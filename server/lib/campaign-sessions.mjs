import {
  checkSessionSize, hasSessionPlan, invalidSession, normalizeSessionCard, normalizeSessionDetails,
  normalizeSessionPackage, normalizeSessionPlan,
  publicSessionDetails, revealedSessionCard, sessionCardKey, sessionNumber,
} from '../../campaign-session-data.mjs';

// Called after the campaign API has authenticated the viewer and checked membership.
export function createCampaignSessions({one,all,readAdventure,readBody,dm,fail,json,parse,id,now,byId,guard=async()=>{}}) {
  async function earlierRecaps(campaign) {
    const {adventure,published_at} = await readAdventure(campaign,'player');
    return new Map((adventure?.sessions ?? []).map(({number,title,recap}) =>
      [number,{title,date:'',recap,published_at}]));
  }

  const getRow = (campaign,number,privateView) => one(
    'SELECT number,published,revealed' + (privateView ? ',draft,revision' : '') +
    ' FROM campaign_sessions WHERE campaign_id=? AND number=?', [campaign,number],
  );

  async function getView(campaign,number,privateView) {
    const row = await getRow(campaign,number,privateView);
    const dedicated = parse(row?.published,null);
    const earlier = dedicated ? null : (await earlierRecaps(campaign)).get(number);
    const published = dedicated ?? earlier ?? null;
    const cards = parse(row?.revealed,[]);
    if (!published && !cards.length && !(privateView && row)) return null;
    const view = {number,published,cards};
    if (!privateView) return view;
    return {
      ...view,
      legacy: Boolean(earlier && !dedicated),
      draft: parse(row?.draft,{...normalizeSessionDetails(earlier ?? {}),cards:[]}),
      revision: row?.revision ?? 0,
    };
  }

  async function list(campaign,privateView) {
    const earlier = await earlierRecaps(campaign);
    const conditions = privateView ? '' : ' AND (published IS NOT NULL OR json_array_length(revealed)>0)';
    const extra = privateView ? ", json_extract(draft,'$.title') AS private_title, "+
      "json_extract(draft,'$.date') AS private_date, draft IS NOT NULL AS prepared, "+
      "json_extract(draft,'$.plan.title') AS plan_title, json_type(draft,'$.plan')='object' AS planned" : '';
    const rows = await all("SELECT number, published IS NOT NULL AS has_recap," +
      " json_extract(published,'$.title') AS public_title, json_extract(published,'$.date') AS public_date," +
      " substr(json_extract(published,'$.recap'),1,190) AS excerpt, json_array_length(revealed) AS revealed_count" +
      extra + ' FROM campaign_sessions WHERE campaign_id=?' + conditions,[campaign]);
    const combined = new Map([...earlier].map(([number,details])=>[number,{
      number,title:details.title,date:details.date,excerpt:details.recap.slice(0,190),
      published:true,revealed_count:0,...(privateView?{legacy:true,prepared:false}:{}),
    }]));
    for (const row of rows) {
      const fallback = combined.get(row.number);
      const visibleTitle = row.has_recap ? row.public_title : fallback?.title ?? '';
      const visibleDate = row.has_recap ? row.public_date : fallback?.date ?? '';
      combined.set(row.number,{
        number:row.number,
        title:privateView ? row.private_title : visibleTitle,
        date:privateView ? row.private_date : visibleDate,
        excerpt:row.has_recap ? row.excerpt : fallback?.excerpt ?? '',
        published:Boolean(row.has_recap || fallback),revealed_count:row.revealed_count,
        ...(privateView?{legacy:false,prepared:Boolean(row.prepared),plan_title:row.plan_title,planned:Boolean(row.planned)}:{}),
      });
    }
    return [...combined.values()].sort((a,b)=>b.number-a.number);
  }

  async function snapshot(campaign,role) {
    const privateView = role==='dm';
    const old = await earlierRecaps(campaign);
    const conditions = privateView ? '' : ' AND (published IS NOT NULL OR json_array_length(revealed)>0)';
    const rows = await all('SELECT number,published,revealed'+(privateView?',draft,revision':'')+
      ' FROM campaign_sessions WHERE campaign_id=?'+conditions,[campaign]);
    const visible = new Map([...old].map(([number,published])=>[number,{number,published,cards:[]}]));
    for (const row of rows) {
      const view = {number:row.number,published:parse(row.published,null)??old.get(row.number)??null,cards:parse(row.revealed,[])};
      if (privateView) Object.assign(view,{draft:parse(row.draft,{}),revision:row.revision});
      visible.set(row.number,view);
    }
    return [...visible.values()].sort((a,b)=>b.number-a.number);
  }

  async function requireImageAccess(campaign,file,role) {
    if (role==='dm') return;
    const row = await one('SELECT revealed FROM campaign_sessions WHERE campaign_id=? AND number=?',[campaign,Number(file.parent_id)]);
    if (!parse(row?.revealed,[]).some(card=>card.image_id===file.id)) fail(404,'not_found');
  }

  async function validateCard(campaign,number,card) {
    if (card.entry_id && !byId.has(card.entry_id)) invalidSession('invalid_entries');
    if (!card.image_id) return;
    const file = await one("SELECT id FROM files WHERE campaign_id=? AND parent_type='session' AND parent_id=? AND id=?",
      [campaign,String(number),card.image_id]);
    if (!file) invalidSession('invalid_session_image');
  }

  async function addImportedCards(campaign,number,existing,newCards) {
    const known = new Set(existing.map(sessionCardKey));
    const cards = [...existing];
    for (const card of newCards) {
      const key = sessionCardKey(card);
      if (known.has(key)) continue;
      await validateCard(campaign,number,card);
      known.add(key);
      cards.push({...card,id:id('card')});
    }
    return cards;
  }

  async function create(campaign,body) {
    const pkg = normalizeSessionPackage(body);
    const {number} = pkg;
    const draft = {...normalizeSessionDetails(pkg),cards:await addImportedCards(campaign,number,[],pkg.cards)};
    if (pkg.plan) draft.plan = pkg.plan;
    checkSessionSize(draft);
    const row = await one('INSERT INTO campaign_sessions (campaign_id,number,draft) '+
      'SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM campaigns WHERE id=? AND archived=0) '+
      'ON CONFLICT(campaign_id,number) DO NOTHING RETURNING number',
      [campaign,number,JSON.stringify(draft),campaign]);
    if (!row) fail(409,'session_exists');
    return json({session:await getView(campaign,number,true)},201);
  }

  async function amend(campaign,number,body) {
    const row = await getRow(campaign,number,true);
    if (!row) fail(404,'session_not_found');
    if (body.revision!==row.revision) fail(409,'edit_conflict');
    let draft = parse(row.draft,{});
    let published = parse(row.published,null);
    let revealed = parse(row.revealed,[]);
    const {action} = body;

    if (action==='save' || action==='publish') {
      draft = {...draft,...normalizeSessionDetails(body.details)};
      if (action==='publish') {
        if (!draft.recap) invalidSession('session_needs_recap');
        await guard(campaign,[draft.title,draft.recap],body.confirm_spoilers);
        published = publicSessionDetails(draft,now());
      }
    } else if (action==='plan-save') {
      const plan = normalizeSessionPlan(body.plan ?? null);
      if (hasSessionPlan(plan)) draft.plan = plan;
      else delete draft.plan;
    } else if (action==='import') {
      const imported = normalizeSessionPackage(body.document);
      if (imported.number!==number) invalidSession('session_number_mismatch');
      const values = normalizeSessionDetails(imported);
      const updated = Object.fromEntries(Object.entries(values).filter(([,value])=>value));
      draft = {...draft,...updated,cards:await addImportedCards(campaign,number,draft.cards,imported.cards)};
      if (imported.plan && !hasSessionPlan(draft.plan)) draft.plan = imported.plan;
    } else if (action==='card-save' && !body.card_id) {
      const card = normalizeSessionCard(body.card);
      await validateCard(campaign,number,card);
      draft.cards.push({...card,id:id('card')});
    } else if (['card-save','reveal','withdraw'].includes(action)) {
      const position = draft.cards.findIndex(card=>card.id===body.card_id);
      if (position<0) fail(404,'session_card_not_found');
      const previous = draft.cards[position];
      if (action==='card-save') {
        const card = normalizeSessionCard(body.card);
        await validateCard(campaign,number,card);
        draft.cards[position] = {...card,id:previous.id};
      }
      if (action==='reveal') {
        await guard(campaign,[previous.title,previous.text],body.confirm_spoilers);
        revealed = [revealedSessionCard(previous,now()),...revealed.filter(card=>card.id!==previous.id)];
      }
      if (action==='withdraw') revealed = revealed.filter(card=>card.id!==previous.id);
    } else {
      invalidSession();
    }

    checkSessionSize(draft);
    const next = await one('UPDATE campaign_sessions SET draft=?,published=?,revealed=?,revision=revision+1 '+
      'WHERE campaign_id=? AND number=? AND revision=? '+
      'AND EXISTS(SELECT 1 FROM campaigns WHERE id=? AND archived=0) RETURNING revision',
      [JSON.stringify(draft),published?JSON.stringify(published):null,JSON.stringify(revealed),campaign,number,row.revision,campaign]);
    if (!next) fail(409,'edit_conflict');
    return json({session:await getView(campaign,number,true)});
  }

  async function route(request,subpath,member,uploadImage) {
    const [target,action,...rest] = subpath;
    if (rest.length || (action && action!=='image')) fail(404,'not_found');
    const campaign = member.campaign_id;
    const privateView = member.role==='dm' && new URL(request.url).searchParams.get('view')!=='player';
    try {
      if (request.method==='GET' && !action) {
        if (!target) return json({sessions:await list(campaign,privateView)});
        const view = await getView(campaign,sessionNumber(Number(target)),privateView);
        if (!view) fail(404,'session_not_found');
        return json({session:view});
      }
      dm(member);
      if (!target && request.method==='POST') return await create(campaign,await readBody(request));
      const number = sessionNumber(Number(target));
      if (action==='image' && request.method==='POST') {
        if (!await getRow(campaign,number,false)) fail(404,'session_not_found');
        return await uploadImage(number);
      }
      if (!action && request.method==='PATCH') return await amend(campaign,number,await readBody(request));
      fail(405,'method_not_allowed');
    } catch (error) {
      if (error instanceof TypeError && error.code) fail(400,error.code);
      throw error;
    }
  }

  return {route,list,getView,snapshot,requireImageAccess};
}
