// Public reading uses a separate projection from the members' campaign API.
export function createPublicCampaigns({all,one,readAdventure,sessions,json,fail}) {
  const readingView = `SELECT c.id, c.archived,
    COALESCE(json_extract(a.published,'$.title'),c.name) AS name,
    COALESCE(json_extract(a.published,'$.premise'),'') AS description,
    NULLIF(MAX(
      COALESCE((SELECT max(s.number) FROM campaign_sessions s WHERE s.campaign_id=c.id AND s.published IS NOT NULL),0),
      COALESCE((SELECT max(json_extract(j.value,'$.number')) FROM json_each(a.published,'$.sessions') j),0)
    ),0) AS latest_session
    FROM campaigns c LEFT JOIN campaign_adventures a ON a.campaign_id=c.id
    WHERE (a.published IS NOT NULL OR EXISTS(
      SELECT 1 FROM campaign_sessions s WHERE s.campaign_id=c.id AND s.published IS NOT NULL))`;

  async function route(method,[id,section,target,...rest]) {
    if (method!=='GET') fail(405,'method_not_allowed');
    if (!id) {
      const campaigns = await all(readingView+' ORDER BY c.archived, name COLLATE NOCASE, c.id');
      return json({campaigns});
    }
    if (rest.length || (section && !['adventure','sessions'].includes(section)) || (target && section!=='sessions')) {
      fail(404,'not_found');
    }

    const campaign = await one(readingView+' AND c.id=?',[id]);
    if (!campaign) fail(404,'public_campaign_not_found');
    if (!section) return json({campaign});
    if (section==='adventure') return json(await readAdventure(id,'player'));
    if (!target) {
      const published = (await sessions.list(id,false)).filter(item=>item.published);
      return json({sessions:published});
    }
    if (!/^[1-9]\d{0,3}$/.test(target)) fail(404,'session_not_found');
    const view = await sessions.getView(id,Number(target),false);
    if (!view?.published) fail(404,'session_not_found');
    const cards = view.cards.map(({id,kind,title,text,entry_id,atlas_url,revealed_at})=>({
      id,kind,title,text,entry_id,atlas_url,revealed_at,
    }));
    return json({session:{number:view.number,published:view.published,cards}});
  }

  return {route};
}
