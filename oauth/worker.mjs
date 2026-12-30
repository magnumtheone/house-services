const CONFIG = "backend:\n  name: github\n  repo: magnumtheone/house-services\n  branch: main\n  base_url: https://house-service-cms-auth.hs-chatbot.workers.dev\n  auth_endpoint: auth\n  auth_scope: public_repo\n  open_authoring: true\npublish_mode: editorial_workflow\nlocale: fr\nsite_url: https://house-servicerdc.com\ndisplay_url: https://house-servicerdc.com\nlogo_url: https://house-servicerdc.com/images/house-service-logo-2027.png\nmedia_folder: images/blog/cms\npublic_folder: /images/blog/cms\nslug:\n  encoding: ascii\n  clean_accents: true\n  sanitize_replacement: '-'\ncollections:\n  - name: articles\n    label: Articles du blog\n    label_singular: Article\n    folder: content/blog\n    create: true\n    delete: false\n    format: json\n    extension: json\n    slug: '{{slug}}'\n    identifier_field: title\n    summary: '{{title}} — {{date}} — {{author}}'\n    sortable_fields: [date, title, author]\n    editor:\n      preview: true\n    fields:\n      - {label: Titre, name: title, widget: string, required: true}\n      - {label: Résumé pour la carte et les moteurs de recherche, name: description, widget: text, required: true, pattern: ['^.{1,350}$', '350 caractères maximum']}\n      - {label: Auteur, name: author, widget: string}\n      - {label: Catégorie, name: category, widget: select, options: [Actualités, Services, Recrutement, Partenariats, Conseils, Entrepreneuriat, Visibilité digitale], default: Actualités}\n      - {label: Date de publication, name: date, widget: datetime, format: 'YYYY-MM-DD', date_format: 'DD/MM/YYYY', time_format: false}\n      - {label: \"Photo de couverture (JPG, PNG ou WebP)\", name: image, widget: image, choose_url: false}\n      - {label: Description accessible de la photo, name: image_alt, widget: string}\n      - {label: Contenu de l’article, name: body, widget: markdown, buttons: [bold, italic, link, heading-two, heading-three, quote, bulleted-list, numbered-list, code], editor_components: [image]}\n";
const ORIGIN='https://house-service-cms-auth.hs-chatbot.workers.dev';
const CALLBACK=ORIGIN+'/callback';
const COOKIE='__Host-house-cms-state';
const BASE_HEADERS={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow'};
function reply(body,status=200,headers={}){return new Response(body,{status,headers:{...BASE_HEADERS,...headers}})}
function nonce(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')}
function js(s){return JSON.stringify(s).replace(/</g,'\\u003c')}
const clearCookie=COOKIE+'=; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=0';
function popup(status,token){
 const n=nonce(),payload='authorization:github:'+status+':'+JSON.stringify(status==='success'?{token}:{message:token});
 const script="const target="+js(ORIGIN)+"; if(window.opener){window.addEventListener('message',function ready(e){if(e.origin!==target||e.source!==window.opener)return;window.removeEventListener('message',ready);window.opener.postMessage("+js(payload)+",target);});window.opener.postMessage('authorizing:github',target);}";
 return reply('<!doctype html><html lang="fr"><meta charset="UTF-8"><title>Connexion House Service</title><body><p>'+(status==='success'?'Connexion validée':'Connexion non autorisée')+'. Vous pouvez fermer cette fenêtre.</p><script nonce="'+n+'">'+script+'</script></body></html>',200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'nonce-"+n+"'; frame-ancestors 'none'",'Set-Cookie':clearCookie});
}
function configured(env){return Boolean(env.GITHUB_OAUTH_ID&&env.GITHUB_OAUTH_SECRET)}
function admin(env){
 if(!configured(env))return reply('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Administration House Service</title><body style="font:16px/1.6 Arial;max-width:620px;margin:60px auto;padding:20px"><img width="90" src="https://house-servicerdc.com/images/house-service-logo-2027.png" alt="House Service"><h1>Espace rédactionnel House Service</h1><p>Le moteur du blog est préparé. L’authentification GitHub doit encore être activée par l’administrateur.</p><p>Aucune publication ni connexion n’est autorisée tant que la configuration n’a pas été terminée.</p><p><a href="https://house-servicerdc.com/">Retour au site</a></p></body></html>',503,{'Content-Type':'text/html; charset=utf-8'});
 return reply('<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Blog House Service — Administration</title><link rel="icon" href="https://house-servicerdc.com/favicon-house-service-2027.ico"></head><body><script src="https://cdn.jsdelivr.net/npm/decap-cms@3.17.3/dist/decap-cms.js"></script></body></html>',200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https:; img-src 'self' https: data: blob:; font-src 'self' https: data:; connect-src 'self' https://api.github.com https://uploads.github.com https://raw.githubusercontent.com https://github.com https://cdn.jsdelivr.net; frame-src 'self' blob: data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"});
}
export default {async fetch(request,env){
 const u=new URL(request.url);if(u.origin!==ORIGIN)return reply('Origine non autorisée',403);
 if(request.method!=='GET')return reply('Méthode non autorisée',405);
 if(u.pathname==='/')return reply(null,302,{Location:ORIGIN+'/admin/'});
 if(u.pathname==='/status')return reply(JSON.stringify({configured:configured(env)}),200,{'Content-Type':'application/json'});
 if(u.pathname==='/admin/'||u.pathname==='/admin/index.html')return admin(env);
 if(u.pathname==='/admin')return reply(null,302,{Location:ORIGIN+'/admin/'});
 if(u.pathname==='/admin/config.yml'||u.pathname==='/config.yml')return reply(CONFIG,200,{'Content-Type':'text/yaml; charset=utf-8'});
 if(u.pathname==='/auth'){
  if(!configured(env))return reply('Authentification non configurée.',503);
  if(u.searchParams.get('provider')!=='github')return reply('Fournisseur non autorisé',400);
  const state=nonce(),dest=new URL('https://github.com/login/oauth/authorize');
  dest.search=new URLSearchParams({client_id:env.GITHUB_OAUTH_ID,redirect_uri:CALLBACK,scope:'public_repo',state}).toString();
  return reply(null,302,{Location:dest.toString(),'Set-Cookie':COOKIE+'='+state+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=600'});
 }
 if(u.pathname==='/callback'){
  const state=u.searchParams.get('state'),code=u.searchParams.get('code'),cookie=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
  if(!configured(env)||!code||!state||state!==cookie||!/^[a-f0-9]{64}$/.test(state))return popup('error','Connexion expirée ou non autorisée.');
  try{
   const r=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:env.GITHUB_OAUTH_ID,client_secret:env.GITHUB_OAUTH_SECRET,code,redirect_uri:CALLBACK})});
   if(!r.ok)return popup('error','Connexion GitHub refusée.');
   const result=await r.json();if(typeof result.access_token!=='string')return popup('error','Connexion GitHub refusée.');
   const who=await fetch('https://api.github.com/user',{headers:{Authorization:'Bearer '+result.access_token,'User-Agent':'House-Service-CMS',Accept:'application/vnd.github+json'}});
   if(!who.ok)return popup('error','Compte GitHub non vérifié.');
   const profile=await who.json(),allowed=(env.ALLOWED_GITHUB_USERS||'magnumtheone').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean);
   if(!allowed.includes(String(profile.login).toLowerCase()))return popup('error','Ce compte n’est pas autorisé.');
   return popup('success',result.access_token);
  }catch{return popup('error','Connexion indisponible, veuillez réessayer.');}
 }
 return reply('Page non trouvée',404);
}};
