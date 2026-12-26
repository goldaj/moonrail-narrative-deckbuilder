# Moonrail · contrôles facultatifs

Base `main` au commit `8973c9df0b96973d19445eac2bf7fecf46050c27`. Référence du 26 décembre 2026, Agent Toolkit 0.11.1 au commit `523e0e49f1f8b31658f267d4bbf9733318e4a02c`. Git et clone privé autorisé uniquement pour la seconde lecture. Ne pas importer de code privé dans le jeu. Aucun téléchargement, jeton CI, changement d’interface ou de sauvegarde. Aucune évolution générique à reporter.

## Placement en combat

`web-layout-snapshot-qa` s’ajoute à la recette existante. Avec Node 22+, lancer depuis la racine du jeu. Pour les deux dernières commandes, démarrer `python serve.py` dans un autre terminal et indiquer son URL. Utiliser Playwright et Chromium installés localement (`MOONRAIL_PLAYWRIGHT` et `MOONRAIL_CHROME` si nécessaire). Arrêter son serveur à la fin.

```powershell
node --test tests/combat_layout.test.cjs
$env:AGENT_TOOLKIT_DIR = 'D:\chemin\agent-toolkit'
node --test tests/combat_layout.test.cjs
$env:MOONRAIL_URL = 'http://127.0.0.1:8779/app/'
node tools/combat_fit_smoke.cjs
node tools/combat_fit_smoke.cjs --toolkit $env:AGENT_TOOLKIT_DIR
```

Le catalogue est lu au commit fixé. Le module local doit être identique après normalisation CRLF. Le profil de [combat_layout.cjs](tools/combat_layout.cjs) traite les mesures brutes de la même évaluation DOM, sans export. Il contrôle le cadrage des descendants du combat, les zones requises, la visibilité du guide et de l’aide, les troncatures, les deux paires disjointes et l’ordre des zones présentes. Le rapport peut signaler deux fois le même écart. Le témoin limite à douze les exemples de débordement de fenêtre.

**Deux seuils distincts.** Pour l’ordre vertical, un chevauchement de 2 px est toléré. Sous la barre haute, Moonrail exige au moins 2 px de vide après arrondi, pour le bandeau et chaque jauge. Le validateur natif reste systématique, y compris pour la typographie, les cartes, les remplissages et la récompense. Un échec de l’un des contrôles fait échouer la commande.

### Résultats et retour arrière

Windows, Node 24.22.3, Python 3.11.1, Git 2.33.0. Les 27 tests de `python -B -m unittest discover -s tests` et `node tools/profile_backup_smoke.cjs` passent avant et après. Les tests Node publics passent (2, plus une comparaison ignorée). Avec le clone, 3 succès incluant huit verdicts communs, le rejet d’un doublon et les neuf cas de dégagement (0 et 1 refusés, 2 accepté pour les trois zones). Les 35 comparaisons du fournisseur utilisent le fichier de la base historique.

Recette Chromium sans capture, de 1024 × 768 à 1920 × 1080, dont 1280 × 600. Le premier chargement de référence a dépassé 15 s. Le nouvel essai autonome puis celui avec le profil ont réussi sur les six formats et la carte de récompense. Pas de validation humaine de lisibilité. Pour revenir au seul témoin, omettre `--toolkit`. La réversion de la PR de placement restaure le script d’origine.

## Équilibrage statique

Lot indépendant depuis `d42f29e3987a292929f1485a3a3df4de1569dbd3`. Même révision du toolkit, capacité `game-balance-tooling`, entrée `card_audit.py`. Avec Python 3.11+ et Git, la commande lit le catalogue et les deux modules du commit en mémoire. Aucun script du jeu n’est exécuté. Les coûts Lueur, sang et os, la table de sceaux, les cartes et les compositions de départ restent locaux.

```powershell
python -B tools/balance_ritual.py
$env:AGENT_TOOLKIT_DIR = 'D:\chemin\agent-toolkit'
python -B tools/balance_toolkit.py --toolkit $env:AGENT_TOOLKIT_DIR
python -B -m unittest discover -s tests -v
```

Le 26 décembre, 31 tests Python réussis avec accès, 29 réussis et 2 ignorés sans accès. Les contrôles Node et la sauvegarde restent verts. Les **316 entrées du fichier** donnent exactement les mêmes scores. Ce nombre ne mesure pas les cartes jouables ou débloquées. Les six decks concordent à la précision affichée (deux décimales), courbes entières identiques, écart d’efficacité affiché 0,35 pour une limite de 0,75. Les six anomalies apparaissent dans le même ordre. Un identifiant dupliqué et un deck avec carte absente sont rejetés.

La commande facultative produit du JSON. Vérifier `within_spread_limit` séparément du code de sortie qui confirme le calcul. Ces heuristiques ne mesurent aucun taux de victoire. Aucune valeur ajustée. Pour revenir au rapport texte, utiliser la première commande ou révoquer uniquement la PR d’équilibrage.
