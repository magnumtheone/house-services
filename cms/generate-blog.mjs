import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://house-servicerdc.com';
const PREFIX = 'cms-';
const START = '<!-- CMS_BLOG_CARDS_START -->';
const END = '<!-- CMS_BLOG_CARDS_END -->';
const URL_START = '<!-- CMS_BLOG_URLS_START -->';
const URL_END = '<!-- CMS_BLOG_URLS_END -->';
export const escapeHtml = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = (url, image=false) => {
  if (typeof url !== 'string' || /[\u0000-\u0020<>"'\\]/.test(url)) return '';
  if (image && url.startsWith('images/')) url = '/' + url;
  if (image) return /^\/images\/[a-zA-Z0-9_./%()-]+\.(?:png|jpe?g|webp|gif)$/i.test(url) && !url.includes('..') ? url : '';
  if (/^\/[^/]/.test(url) && !url.includes('..')) return url;
  if (/^#[A-Za-z0-9_-]+$/.test(url)) return url;
  try { const u = new URL(url); return ['https:','http:','mailto:'].includes(u.protocol) ? url : ''; } catch {return '';}
};

export function inline(text) {
  // Process limited inline markdown as tokens; all literal content is escaped.
  const pattern = /!\[([^\]\n]*)\]\(([^)\n]+)\)|\[([^\]\n]+)\]\(([^)\n]+)\)|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|_([^_\n]+)_|`([^`\n]+)`/g;
  let result='', cursor=0;
  for(const m of text.matchAll(pattern)){
    result+=escapeHtml(text.slice(cursor,m.index)); cursor=m.index+m[0].length;
    if(m[1]!==undefined){const u=safeUrl(m[2],true); result+=u?'<img src="'+escapeHtml(u)+'" alt="'+escapeHtml(m[1])+'" loading="lazy" style="max-width:100%;height:auto">':escapeHtml(m[1]);}
    else if(m[3]!==undefined){const u=safeUrl(m[4]);result+=u?'<a href="'+escapeHtml(u)+'" rel="noopener noreferrer">'+escapeHtml(m[3])+'</a>':escapeHtml(m[3]);}
    else if(m[5]!==undefined||m[6]!==undefined) result+='<strong>'+escapeHtml(m[5]??m[6])+'</strong>';
    else if(m[7]!==undefined||m[8]!==undefined) result+='<em>'+escapeHtml(m[7]??m[8])+'</em>';
    else result+='<code>'+escapeHtml(m[9])+'</code>';
  }
  return result+escapeHtml(text.slice(cursor));
}

export function markdown(body) {
  const out=[], lines=body.replace(/\r\n?/g,'\n').split('\n'); let paragraph=[],list=null,code=null;
  function flush(){if(paragraph.length){out.push('<p>'+inline(paragraph.join(' '))+'</p>');paragraph=[];} if(list){out.push('</'+list+'>');list=null;}}
  for(const line of lines){
    if(code!==null){if(/^\s*```/.test(line)){out.push('<pre><code>'+escapeHtml(code.join('\n'))+'</code></pre>');code=null;}else code.push(line);continue;}
    if(/^\s*```/.test(line)){flush();code=[];continue;}
    if(!line.trim()){flush();continue;}
    const h=line.match(/^(#{1,6})\s+(.+)$/), ul=line.match(/^\s*[-*+]\s+(.+)$/),ol=line.match(/^\s*\d+\.\s+(.+)$/);
    if(h){flush();const level=Math.min(6,Math.max(2,h[1].length));out.push('<h'+level+'>'+inline(h[2])+'</h'+level+'>');}
    else if(ul||ol){if(paragraph.length)flush();const kind=ul?'ul':'ol';if(list!==kind){if(list)out.push('</'+list+'>');list=kind;out.push('<'+list+'>');}out.push('<li>'+inline((ul||ol)[1])+'</li>');}
    else if(/^>\s?/.test(line)){flush();out.push('<blockquote class="highlight-box">'+inline(line.replace(/^>\s?/,''))+'</blockquote>');}
    else if(/^\s*(?:---+|\*\*\*+)\s*$/.test(line)){flush();out.push('<hr>');}
    else{if(list)flush();paragraph.push(line);}
  }
  if(code!==null)out.push('<pre><code>'+escapeHtml(code.join('\n'))+'</code></pre>');
  flush();return out.join('\n');
}
function requireText(x,key,max){ if(typeof x[key]!=='string'||!x[key].trim()||x[key].length>max)throw new Error('Champ invalide : '+key);return x[key].trim();}
export function validate(slug,p){
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)||slug.length>100)throw new Error('Identifiant article invalide : '+slug);
  const title=requireText(p,'title',200),description=requireText(p,'description',350),author=requireText(p,'author',160),category=requireText(p,'category',100),body=requireText(p,'body',150000),alt=requireText(p,'image_alt',200);
  const image=safeUrl(requireText(p,'image',300),true);if(!image)throw new Error('Image JPG/PNG/WebP/GIF interne requise');
  const date=requireText(p,'date',50);if(!/^\d{4}-\d{2}-\d{2}/.test(date)||isNaN(Date.parse(date)))throw new Error('Date invalide');
  return {slug,title,description,author,category,body,alt,image,date:date.slice(0,10),url:BASE+'/pages/blog/'+PREFIX+slug+'.html'};
}
export function renderArticle(p,template){
  const words=p.body.trim().split(/\s+/).length;
  const entries={TITLE:p.title,DESCRIPTION:p.description,AUTHOR:p.author,CATEGORY:p.category,ALT:p.alt,IMAGE:p.image,URL:p.url,DATE:new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'UTC'}).format(new Date(p.date+'T12:00:00Z')),READ_TIME:Math.max(1,Math.ceil(words/200))};
  const authorKey=p.author.trim().replace(/\s+/g,' ').toLowerCase();
  const davidAuthors=new Set(['david mbula wawina','david wawina mbula','david m. wawina']);
  const authorDisplay=davidAuthors.has(authorKey)
    ? '<a href="/pages/about.html#david-mbula-wawina" style="color:inherit;text-decoration:underline;text-underline-offset:3px;" title="Voir le profil de David MBULA WAWINA">'+escapeHtml(p.author)+'</a>'
    : escapeHtml(p.author);
  let output=template.replace(/\{\{([A-Z_]+)\}\}/g,(token,key)=>key==='BODY'?markdown(p.body):key==='AUTHOR_DISPLAY'?authorDisplay:Object.hasOwn(entries,key)?escapeHtml(entries[key]):(()=>{throw new Error('Variable inconnue '+token)})());
  return '<!-- Généré par House Service CMS. Éditer la source JSON, pas ce HTML. -->\n'+output;
}
export function card(p){
  let url='/pages/blog/'+PREFIX+p.slug+'.html';
  return '<article class="blog-card" data-cms-article="'+escapeHtml(p.slug)+'"><img src="'+escapeHtml(p.image)+'" class="blog-img" alt="'+escapeHtml(p.alt)+'" width="400" height="250" loading="lazy"><div class="blog-content"><span class="blog-tag">'+escapeHtml(p.category)+'</span><a href="'+url+'"><h3 style="margin:10px 0;font-size:1.1rem">'+escapeHtml(p.title)+'</h3><p style="font-size:.9rem;color:#666">'+escapeHtml(p.description)+'</p></a><a href="'+url+'" style="color:var(--hs-blue);font-size:.8rem;font-weight:700;margin-top:15px;display:block">Lire la suite &rarr;</a></div></article>';
}
export function replaceRegion(input,start,end,content){const a=input.indexOf(start),b=input.indexOf(end);if(a<0||b<a||input.indexOf(start,a+1)>=0||input.indexOf(end,b+1)>=0)throw Error('Marqueurs absents ou dupliqués : '+start);return input.slice(0,a)+start+'\n'+content+(content?'\n':'')+input.slice(b);}
export async function generate(root){
 const folder=path.join(root,'content/blog'),dest=path.join(root,'pages/blog');
 const template=await fs.readFile(path.join(root,'cms/article-template.html'),'utf8');
 const files=(await fs.readdir(folder)).filter(n=>n.endsWith('.json')).sort();
 const articles=await Promise.all(files.map(async n=>validate(n.slice(0,-5),JSON.parse(await fs.readFile(path.join(folder,n),'utf8')))));
 articles.sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
 const indexPath=path.join(root,'index.html'), sitemapPath=path.join(root,'sitemap.xml');
 let index=replaceRegion(await fs.readFile(indexPath,'utf8'),START,END,articles.map(card).join('\n                '));
 let sitemap=replaceRegion(await fs.readFile(sitemapPath,'utf8'),URL_START,URL_END,articles.map(p=>'  <url><loc>'+escapeHtml(p.url)+'</loc><lastmod>'+p.date+'</lastmod><changefreq>monthly</changefreq></url>').join('\n'));
 // Validate all inputs and generate the output before writing any files.
 const rendered=articles.map(p=>({filename:PREFIX+p.slug+'.html',html:renderArticle(p,template)})); await fs.mkdir(dest,{recursive:true});
 for(const p of rendered)await fs.writeFile(path.join(dest,p.filename),p.html);
 // Never remove existing manually authored articles; only delete previously generated, marked pages.
 const valid=new Set(rendered.map(p=>p.filename));
 for(const n of await fs.readdir(dest)){if(!n.startsWith(PREFIX)||!n.endsWith('.html')||valid.has(n))continue;const f=path.join(dest,n);if((await fs.readFile(f,'utf8')).startsWith('<!-- Généré par House Service CMS.'))await fs.unlink(f);}
 await fs.writeFile(indexPath,index); await fs.writeFile(sitemapPath,sitemap);
 console.log('Articles CMS générés : '+articles.length);return articles.length;
}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url))await generate(path.resolve(process.argv[2]||'.'));
