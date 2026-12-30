# Blog House Service — mode d'emploi
- Accès : https://house-servicerdc.com/admin/
- Connexion individuelle avec GitHub, via le proxy OAuth Cloudflare. L'identifiant OAuth et le secret ne doivent jamais être enregistrés dans GitHub.
- Administrateur : magnumtheone. Les rédacteurs sont ajoutés à la liste autorisée du worker par leur identifiant GitHub. Les contributeurs sans accès en écriture soumettent leurs brouillons pour validation ; le responsable fusionne la proposition dans GitHub. Ne donner des droits d'écriture sur tout le dépôt qu'aux personnes qui en ont réellement besoin.
- Écrire, choisir une photo JPG/PNG/WebP et son texte alternatif, renseigner le titre/résumé/auteur/catégorie/date, prévisualiser, enregistrer, demander la validation. Après validation/merge le workflow génère les pages.
- Les articles existants restent inchangés et les nouvelles URL utilisent /pages/blog/cms-<slug>.html. L'accueil et le sitemap sont actualisés. Les fiches publiques utilisent le logo officiel comme image de partage.
- Le dépôt étant public, ne pas y stocker de texte confidentiel ni de pièces privées même à l'état de brouillon.
- Génération manuelle locale : node cms/generate-blog.mjs (à la racine). Pour une publication automatique, vérifier le workflow GitHub Actions et la publication live.
