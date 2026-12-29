// Turn-local narration scope. Context, not consent, not an entitlement or a saved flag.
// Use the authoritative present cast, not the smaller prompt roster.
import { normalizeNarrative } from '../../character.mjs';
import { youngHere, readsYoung, bondOf, isCouple } from './romance.mjs';

export function relationshipSetting(state, present, inside) {
 const p=normalizeNarrative(state.preferences);
 if (youngHere(state,present)) return 'family';
 if (p.romance==='off'||!p.adultCharacter||readsYoung('',[state.character?.bio,state.character?.appearance].filter(Boolean).join(' . '))) return 'platonic';
 if (!inside) return 'public';
 if(present.length===1)return 'private-two';
 // Two established partners may be considered for a shared romantic scene. This
 // names the setting only, never grants anyone agreement or participation.
 if(p.romance==='private'&&present.length===2&&new Set(present.map(n=>n.id)).size===2&&present.every(n=>isCouple(bondOf(state,n))))return 'private-group';
 return 'private-company';
}
