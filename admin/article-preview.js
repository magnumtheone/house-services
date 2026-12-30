/* Aperçu éditorial : aucune publication automatique. */
(function () {
  const base = 'https://house-servicerdc.com/pages/blog/cms-';
  const urlFor = slug => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug || '') ? base + slug + '.html' : '';
  const assetPath = value => typeof value === 'string' ? value.replace(/^\/(?=images\/)/, '') : '';
  const ArticlePreview = createClass({
    render: function () {
      const e = this.props.entry;
      const field = name => e.getIn(['data', name]) || '';
      const title = field('title') || 'Titre de votre article';
      const url = urlFor(e.get('slug'));
      const image = assetPath(field('image'));
      const cover = image ? this.props.getAsset(image) : null;
      const coverUrl = cover && cover.toString();
      return h('article', {className:'hs-article-preview'},
        h('div', {className:'hs-preview-note'}, 'APERÇU AVANT PUBLICATION'),
        h('div', {className:'hs-preview-cat'}, field('category')),
        h('h1', {}, url ? h('a', {href:url,target:'_blank',rel:'noopener noreferrer',title:'Adresse publique après publication'},title) : title),
        h('p', {className:'hs-preview-desc'}, field('description')),
        h('p', {className:'hs-preview-meta'}, [field('author'), field('date')].filter(Boolean).join(' · ')),
        coverUrl ? h('img', {className:'hs-preview-cover',src:coverUrl,alt:field('image_alt') || title}) : null,
        h('div', {className:'hs-preview-body'}, this.props.widgetFor('body'))
      );
    }
  });
  CMS.registerPreviewTemplate('articles', ArticlePreview);
  CMS.registerPreviewStyle('body{font-family:Arial,sans-serif;color:#16283c;margin:0;background:#fff}.hs-article-preview{max-width:750px;margin:auto;padding:24px;overflow-wrap:anywhere}.hs-preview-note{font-size:10px;font-weight:bold;letter-spacing:1.3px;color:#55717d;margin-bottom:20px}.hs-preview-cat{font-size:12px;text-transform:uppercase;color:#0d649d;font-weight:bold}.hs-article-preview h1{font-size:clamp(23px,4vw,37px);line-height:1.2;margin:12px 0}.hs-article-preview h1 a{color:inherit;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}.hs-preview-desc{font-size:17px;line-height:1.5;color:#4e5967}.hs-preview-meta{font-size:13px;color:#68747f}.hs-preview-cover,.hs-preview-body img{display:block;max-width:100%;height:auto;margin:20px auto;border-radius:8px}.hs-preview-body{font-size:16px;line-height:1.7}.hs-preview-body a{color:#0d649d}',{raw:true});
  function insertPublishedLinks() {
    if (!/^#\/collections\/articles\/?$/.test(location.hash)) return;
    document.querySelectorAll('main a[href^="#/collections/articles/entries/"]').forEach(edit => {
      const href = edit.getAttribute('href');
      const match = href && href.match(/^#\/collections\/articles\/entries\/([a-z0-9-]+)$/);
      if (!match || !edit.parentElement || edit.nextElementSibling?.classList.contains('hs-public-link')) return;
      const url = urlFor(match[1]);
      if (!url) return;
      const a = document.createElement('a');
      a.className = 'hs-public-link'; a.href = url; a.target = '_blank'; a.rel='noopener noreferrer';
      a.textContent = 'Voir sur le site ↗';
      a.style.cssText='display:inline-block;margin:5px 12px 10px;color:#0d649d;font-size:13px;font-weight:600;text-decoration:underline;';
      edit.insertAdjacentElement('afterend',a);
    });
  }
  addEventListener('hashchange',insertPublishedLinks);
  new MutationObserver(insertPublishedLinks).observe(document.body,{childList:true,subtree:true});
  insertPublishedLinks();
})();
