import { gmResponse } from './lib/gm.mjs';
import index from '../.campaign-build/atlas-index.json' with { type: 'json' };
import { createCampaignService } from './lib/campaign-service.mjs';
import { createGoogleAuth } from './google-auth.mjs';

const worker = {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/auth/') || url.pathname.startsWith('/api/')) {
      const auth = createGoogleAuth(env);
      if (url.pathname.startsWith('/auth/')) return auth.handle(request);

      const user = await auth.user(request);
      if (url.pathname === '/api/gm/secrets') return gmResponse(request, user, env);
      const service = createCampaignService({ db: env.DB, bucket: env.BUCKET, index });
      return service.handle(request, user, auth.links(url.searchParams.get('return_to')));
    }
    return env.ASSETS.fetch(request);
  },
};

export default worker;
