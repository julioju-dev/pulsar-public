# Pulsar

**Des visuels qui réagissent à la musique, en direct dans le navigateur, pensés pour être projetés (VJing).**

Branche un micro ou charge un morceau, envoie l'image sur un projecteur, et garde les réglages sur ton écran. JavaScript pur et WebGL : aucune dépendance, aucune étape de build, rien à installer pour l'utiliser en ligne.

**Essayer : https://pulsar.julioju.com**

| Spectre en barres | Vagues |
|---|---|
| ![Spectre en barres](docs/images/bars.png) | ![Vagues](docs/images/waves.png) |
| **Tunnel** | **Radial** |
| ![Tunnel hexagonal](docs/images/tunnel.png) | ![Motif radial](docs/images/radial.png) |

*Images produites par le moteur de rendu de Pulsar avec un son simulé (palette « neon »).*

## Utilisation

Il faut un ordinateur avec Chrome ou Edge et WebGL activé. Les autres navigateurs n'ont pas été testés.

1. Ouvre la page **Contrôle** ([pulsar.julioju.com](https://pulsar.julioju.com), ou ta copie locale).
2. Choisis la **source audio** :
   - **Micro** : le navigateur demande l'autorisation. Le son du micro est analysé mais pas rejoué, pour éviter le larsen.
   - **Fichier audio** : le morceau joue en boucle, avec un lecteur (pause, volume, position).
3. Clique sur **Ouvrir la Sortie** : une deuxième fenêtre apparaît. Glisse-la sur l'écran du projecteur.
4. Dans cette fenêtre, appuie sur **F** (ou double-clique) pour le plein écran, sans interface ni curseur.
5. Règle le rendu depuis la page Contrôle, qui affiche aussi un aperçu.

Le bouton **Arrêt** coupe la source. Si tu fermes la page Contrôle, la Sortie retombe doucement à zéro.

### Réglages

| Réglage | Effet |
|---|---|
| Scène | Barres, vagues, tunnel ou radial, avec un fondu de 600 ms |
| Palette | `neon`, `feu` ou `océan` |
| Sensibilité | Force de la réaction au son (de 0,1 à 4) |
| Lissage | Mouvement nerveux (0) ou fluide (0,95) |

## Vie privée

L'audio est traité **entièrement dans ton navigateur**. Le code n'envoie ni le son ni les fichiers choisis à un serveur : pas de compte, pas de statistiques, pas de script externe. Comme tout site web, le serveur qui héberge les pages reçoit les requêtes qui servent à les charger.

## Lancer en local

```bash
git clone https://github.com/juliojuuuuu/pulsar-public.git
cd pulsar-public
python -m http.server 8080
```

Puis ouvre `http://localhost:8080/`. N'importe quel serveur de fichiers statiques convient.

Un double-clic sur `index.html` **ne marche pas** : les modules JavaScript, le micro et la liaison entre les fenêtres demandent `http://localhost` ou HTTPS.

## Héberger sa propre copie

Mets `index.html`, `output.html`, `style.css` et le dossier `src/` sur n'importe quel hébergement statique **en HTTPS** (sans HTTPS, le navigateur refuse le micro).

Les fichiers `deploy.sh`, `docker-compose.yml` et `deploy/pulsar.caddy` sont ceux de l'installation officielle (nginx derrière Caddy). Ils sont propres à ce serveur : adapte l'adresse et le domaine avant de t'en servir.

## Comment ça marche

```
Page Contrôle (index.html)                      Page Sortie (output.html)
micro ou fichier → analyse FFT → 64 bandes  ──→  shaders WebGL → projecteur
                   + réglages        BroadcastChannel
```

- La page Contrôle analyse le son avec l'API Web Audio et le résume en 64 bandes de fréquences (échelle logarithmique), plus les niveaux basses, médiums, aigus et global.
- Ces données passent à la Sortie par `BroadcastChannel`. Les deux fenêtres doivent donc être dans le **même navigateur, sur la même adresse**. Pulsar ne pilote pas un second ordinateur.
- L'envoi est cadencé par un Web Worker, pour continuer quand la fenêtre Contrôle est masquée.
- Chaque scène est un *fragment shader* écrit à la main ; les bandes lui arrivent dans une texture de 64×1 pixels.

| Fichier | Rôle |
|---|---|
| `src/audio.js` | Sources audio (micro, fichier) et analyse |
| `src/bands.js` | Regroupement en bandes, niveaux, lissage |
| `src/channel.js` | Messages entre les deux fenêtres, avec validation |
| `src/render.js` | Moteur WebGL, palettes, fondu |
| `src/scenes/` | Une scène par fichier |
| `src/ui.js`, `src/output.js` | Les pages Contrôle et Sortie |

### Ajouter une scène

1. Crée `src/scenes/ma-scene.js` sur le modèle de [`bars.js`](src/scenes/bars.js) : un `name` et un shader qui définit `vec3 scene(vec2 uv)`. Tu disposes de `band(x)`, `pal(t)`, `uTime`, `uBass`, `uMid`, `uTreble`, `uLevel`, `uSens` et `uRes`.
2. Ajoute-la dans [`src/scenes/index.js`](src/scenes/index.js).
3. Ajoute son nom à la liste `SCENES` de [`src/channel.js`](src/channel.js).
4. Ajoute une `<option>` dans la liste « Scène » d'[`index.html`](index.html).

## Tests

```bash
npm test
```

11 tests avec l'outil intégré à Node, sans paquet à installer. Ils couvrent le calcul des bandes et les messages entre fenêtres, pas le rendu.

## État du projet

Version 0.9.2, jeune : à essayer avant de compter dessus pour une soirée.

| Fonction | État |
|---|---|
| Bandes de fréquences, messages Contrôle → Sortie | Fonctionne (tests automatiques) |
| 4 scènes, fondu, palettes | Fonctionne (vu dans Chrome, en rendu logiciel) |
| Fichier audio | Fonctionne (vu avec un son de test) |
| Micro réel | À vérifier (testé avec un faux micro et le refus d'autorisation) |
| Fluidité à 60 images/s sur carte graphique | À vérifier (non mesurée) |
| Vrai projecteur, plein écran | À vérifier |
| Envoi continu avec la fenêtre Contrôle réduite | À vérifier |
| Firefox, Safari | À vérifier |
| MIDI, enregistrement vidéo, son du système | Pas fait |

La page Contrôle ne doit être ouverte qu'une fois : deux onglets Contrôle enverraient leurs données à la même Sortie.

## Contribuer

Les retours sont utiles, surtout sur les points « à vérifier » : ouvre une *issue* en indiquant ton navigateur, ton système et ta carte graphique.

## Licence

[MIT](LICENSE) : tu peux utiliser, modifier et redistribuer le code, à condition de conserver la mention de droit d'auteur et le texte de la licence.

