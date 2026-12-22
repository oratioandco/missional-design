import data from '../data/app-library.json';
import deepDives from '../../public/api/deep-dives.json';
import patternAreas from '../data/pattern-areas.json';
import exampleData from '../../public/api/examples.json';
export const library = data;
export const apps = data.apps;
export const organisations = data.organisations;
// Grids and cards load a 420 px thumbnail (scripts/make-thumbs.py); the screen page uses the full capture (s.full).
for (const s of data.screens as any[]) { if (!s.full) { s.full = s.image; s.image = s.image.replace('/app-library/screens/', '/app-library/thumbs/'); } }
export const screens = data.screens;
export const flows = data.flows;
export const appFor = (id: string) => apps.find(a => a.id === id)!;
export const organisationFor = (id: string) => organisations.find(o => o.id === id)!;
export const screenFor = (id: string) => screens.find(s => s.id === id)!;
export const screensFor = (appId: string) => screens.filter(s => s.app_id === appId);
// Only screens that differ from a full capture, such as crop redactions, record their own size.
export const shotSize = (s: any) => ({width: s.width ?? 1320, height: s.height ?? 2868});
export const dateLabel = (value: string) => new Date(value).toLocaleDateString('en-GB', {day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
export const articleNames: Record<string,string> = {
  "ai-persona": "How human the assistant seems",
  "ai-spiritual-acts": "Spiritual acts and AI",
  "chat-scope": "What the assistant talks about",
  "check-ins-and-assessments": "Check-ins and assessments",
  "highlights-and-notes": "Highlights and notes",
  "meeting-the-person": "Meeting the person where they are",
  "prayer": "Prayer",
  "progress-and-streaks": "Progress and streaks",
  "reading-plans": "Reading plans",
  "speaking-as": "AI personas and roles",
  "whose-theology": "Whose theology"
};
const deepDiveTitles:Record<string,string>=Object.fromEntries(deepDives.deep_dives.map((d:any)=>[d.slug,d.title]));
export const articleTitle = (slug:string) => articleNames[slug] || deepDiveTitles[slug] || slug.split('-').map(x=>x[0].toUpperCase()+x.slice(1)).join(' ');
// Published patterns with their question and navigation area, for screen and app pages.
const areaOf:Record<string,{id:string,label:string}>=Object.fromEntries(patternAreas.areas.flatMap((a:any)=>a.slugs.map((slug:string)=>[slug,{id:a.id,label:a.label}])));
const questions:Record<string,string>=Object.fromEntries(deepDives.deep_dives.map((d:any)=>[d.slug,d.question]));
export const patternInfo = (slug:string) => ({slug, url:'/patterns/'+slug+'/', title:articleTitle(slug), question:questions[slug]||'', area:areaOf[slug]});
// Launch review (owner, 1 Dec 2026). Apps published under a developer's own name: no organization profile assesses a
// private person; the app page shows the seller name exactly as the store lists it.
export const isIndividual = (o:any) => o?.seller_type === 'individual';
export const sellerName = (o:any) => o.app_store_seller || o.name;
// Several apps share a display name ("Bible", "Amen"): add the publisher where a name is not unique.
const nameCounts = apps.reduce((m:Record<string,number>,a)=>(m[a.name]=(m[a.name]||0)+1,m),{});
export const appTitle = (a:any) => { if (nameCounts[a.name]<2) return a.name; const o = organisationFor(a.organisation_id); return `${a.name} (${isIndividual(o)?sellerName(o):o.name})`; };
// Screens that share a name within one app get "capture i of n", so every screen page has its own title.
const screenGroups = new Map<string,string[]>();
for (const s of screens) { const k = s.app_id+'\u0000'+s.screen_name; screenGroups.set(k,[...(screenGroups.get(k)||[]),s.id]); }
export const screenOrdinal = (s:any) => { const g = screenGroups.get(s.app_id+'\u0000'+s.screen_name)!; return g.length>1 ? {i:g.indexOf(s.id)+1,n:g.length} : null; };
export const screenTitle = (s:any) => { const o = screenOrdinal(s); return s.screen_name+(o?`, capture ${o.i} of ${o.n}`:''); };
// Annotated examples from the pattern reference (public/api/examples.json), linked both ways with apps and screens.
const publishedDeepDives = new Set(deepDives.deep_dives.map((d:any)=>d.slug));
export const annotatedExamples = (exampleData.examples as any[]).filter(x=>x.slug).map(x=>({...x, href:'/examples/'+x.slug+'/', patterns:(x.deep_dives||[]).filter((p:string)=>publishedDeepDives.has(p))}));
export const examplesForApp = (a:any) => annotatedExamples.filter(x=>x.app_profile===a.url);
export const examplesForScreen = (s:any) => annotatedExamples.filter(x=>x.screen===s.url);
const captionCounts = screens.reduce((m:Record<string,number>,s)=>(m[s.caption]=(m[s.caption]||0)+1,m),{});
export const screenDescription = (s:any) => { const o = screenOrdinal(s); const a = appFor(s.app_id);
  return s.caption + (o ? ` Capture ${o.i} of ${o.n} of this screen in ${appTitle(a)}, ${dateLabel(s.captured)}.` : captionCounts[s.caption]>1 ? ` Screen: ${s.screen_name} (${appTitle(a)}).` : ''); };
