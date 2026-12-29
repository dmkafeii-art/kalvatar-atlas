// Turn-local narration scope. Context, not consent, not an entitlement or a saved flag.
// Use the authoritative present cast, not the smaller prompt roster.
import { normalizeNarrative } from '../../character.mjs';
import { youngHere, readsYoung } from './romance.mjs';

export function relationshipSetting(state, present, inside) {
 const p=normalizeNarrative(state.preferences);
 if (youngHere(state,present)) return 'family';
 if (p.romance==='off'||!p.adultCharacter||readsYoung('',[state.character?.bio,state.character?.appearance].filter(Boolean).join(' . '))) return 'platonic';
 if (!inside) return 'public';
 return present.length===1?'private-two':'private-company';
}
