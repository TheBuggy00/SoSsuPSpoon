import { PaneCategory, PaneMode, SplitPane } from '../types/splitWindow';

export const CATEGORY_LABELS: Record<PaneCategory, string> = {
  text: 'Texte',
  youtube: 'YouTube',
  facebook: 'Facebook',
};

export const MODE_LABELS: Record<PaneMode, string> = {
  mix: 'Mixte',
  text: 'Texte',
  youtube: 'YouTube',
  facebook: 'Facebook',
};

export function formatIndex(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function sanitizeExternalUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function extractYouTubeId(rawUrl?: string): string | null {
  const cleanUrl = sanitizeExternalUrl(rawUrl);
  if (!cleanUrl) return null;

  try {
    const parsed = new URL(cleanUrl);
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,15}$/.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com'
    ) {
      if (parsed.pathname === '/watch') {
        const v = parsed.searchParams.get('v');
        return v && /^[a-zA-Z0-9_-]{6,15}$/.test(v) ? v : null;
      }
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (
        (parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') &&
        parts[1]
      ) {
        return /^[a-zA-Z0-9_-]{6,15}$/.test(parts[1]) ? parts[1] : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function detectCategoryFromInput(text: string, url?: string): PaneCategory {
  const combined = `${url ?? ''} ${text}`.toLowerCase();
  if (combined.includes('youtube.com') || combined.includes('youtu.be')) {
    return 'youtube';
  }
  if (
    combined.includes('facebook.com') ||
    combined.includes('fb.watch') ||
    combined.includes('fb.com')
  ) {
    return 'facebook';
  }
  return 'text';
}

export function createDefaultPanes(): SplitPane[] {
  return [
    {
      id: 'pane-1',
      name: 'Fenêtre 01',
      mode: 'mix',
      items: [
        {
          id: 'p1-1',
          category: 'text',
          title: 'Lecture synchronisée au clic molette',
          content:
            'Cliquez une fois sur le bouton central (molette) et descendez légèrement la souris : toutes les fenêtres ouvertes descendent en même temps.',
        },
        {
          id: 'p1-2',
          category: 'youtube',
          title: 'Lofi Beats Radio · Flux continu',
          content: 'Cliquez sur Lire la vidéo pour afficher le lecteur intégré directement dans cette liste.',
          url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        },
        {
          id: 'p1-3',
          category: 'facebook',
          title: 'Facebook Watch · Découvertes',
          content: 'Parcourez vos vidéos et créateurs suivis depuis un lien direct.',
          url: 'https://www.facebook.com/watch',
        },
        {
          id: 'p1-4',
          category: 'text',
          title: 'Notes de session · Bloc 04',
          content:
            'Idéal pour lire un script ou des notes dans une fenêtre pendant qu’une liste YouTube ou Facebook défile dans la fenêtre voisine.',
        },
        {
          id: 'p1-5',
          category: 'youtube',
          title: 'Synthwave Radio Live',
          content: 'Musique électronique instrumentale pour accompagner votre lecture.',
          url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
        },
        {
          id: 'p1-6',
          category: 'facebook',
          title: 'Groupes Facebook actifs',
          content: 'Accès direct au fil de vos groupes et discussions en cours.',
          url: 'https://www.facebook.com/groups',
        },
        {
          id: 'p1-7',
          category: 'text',
          title: 'Vitesse réglable à la souris',
          content:
            'Plus vous descendez le curseur sous le point d’ancrage du clic central, plus la descente des fenêtres accélère naturellement.',
        },
        {
          id: 'p1-8',
          category: 'text',
          title: 'Double-clic molette · Descente continue',
          content:
            'Faites un double-clic avec la molette pour verrouiller une descente automatique sans bouger la souris. Recliquez pour arrêter.',
        },
      ],
    },
    {
      id: 'pane-2',
      name: 'Fenêtre 02',
      mode: 'mix',
      items: [
        {
          id: 'p2-1',
          category: 'youtube',
          title: 'NASA Terre en direct 4K',
          content: 'Flux vidéo en direct depuis la station spatiale.',
          url: 'https://www.youtube.com/watch?v=21X5lGlDOfg',
        },
        {
          id: 'p2-2',
          category: 'facebook',
          title: 'Facebook Reels · Vidéos courtes',
          content: 'Accès rapide aux Reels et tendances vidéo Facebook.',
          url: 'https://www.facebook.com/reel',
        },
        {
          id: 'p2-3',
          category: 'text',
          title: 'Comparatif côte à côte',
          content:
            'Chaque fenêtre reste indépendante sur son contenu : vous pouvez filtrer Fenêtre 01 en Texte et Fenêtre 02 en YouTube ou Facebook.',
        },
        {
          id: 'p2-4',
          category: 'youtube',
          title: 'Jazz Café Ambiance',
          content: 'Ambiance acoustique calme pour lecture et veille.',
          url: 'https://www.youtube.com/watch?v=Dx5qFachd3A',
        },
        {
          id: 'p2-5',
          category: 'facebook',
          title: 'Événements Facebook',
          content: 'Retrouvez les diffusions et événements publics à venir.',
          url: 'https://www.facebook.com/events',
        },
        {
          id: 'p2-6',
          category: 'text',
          title: 'Ajout de contenu personnalisé',
          content:
            'Utilisez le bouton + Ajouter en haut de chaque fenêtre pour coller vos propres liens YouTube, pages Facebook ou paragraphes.',
        },
        {
          id: 'p2-7',
          category: 'youtube',
          title: 'Tendances Musique YouTube',
          content: 'Explorer les nouveautés et classements musicaux.',
          url: 'https://www.youtube.com/feed/trending',
        },
        {
          id: 'p2-8',
          category: 'text',
          title: 'Fin de la liste · Fenêtre 02',
          content:
            'Utilisez le bouton Haut en barre de fenêtre ou remontez la souris au-dessus de l’ancre pour remonter instantanément.',
        },
      ],
    },
    {
      id: 'pane-3',
      name: 'Fenêtre 03',
      mode: 'mix',
      items: [
        {
          id: 'p3-1',
          category: 'facebook',
          title: 'Fil d’actualité Facebook',
          content: 'Ouvrez votre flux principal Facebook dans un nouvel onglet.',
          url: 'https://www.facebook.com/',
        },
        {
          id: 'p3-2',
          category: 'text',
          title: 'Mode 4 fenêtres',
          content:
            'Basculez entre 2 et 4 fenêtres à tout moment depuis la barre supérieure pour suivre quatre flux simultanément.',
        },
        {
          id: 'p3-3',
          category: 'youtube',
          title: 'YouTube Gaming Live',
          content: 'Streams en direct et rediffusions gaming.',
          url: 'https://www.youtube.com/gaming',
        },
        {
          id: 'p3-4',
          category: 'facebook',
          title: 'Facebook Gaming',
          content: 'Chaînes et tournois diffusés sur Facebook.',
          url: 'https://www.facebook.com/gaming',
        },
        {
          id: 'p3-5',
          category: 'text',
          title: 'Synchronisation de la molette',
          content:
            'Lorsque Molette liée est active, même un simple coup de molette fait descendre les 2 ou 4 fenêtres ensemble.',
        },
        {
          id: 'p3-6',
          category: 'youtube',
          title: 'Shorts Découverte',
          content: 'Format court vertical sur YouTube.',
          url: 'https://www.youtube.com/shorts',
        },
        {
          id: 'p3-7',
          category: 'text',
          title: 'Fin de la liste · Fenêtre 03',
          content: 'Ajoutez vos propres liens pour allonger ce flux selon vos besoins.',
        },
      ],
    },
    {
      id: 'pane-4',
      name: 'Fenêtre 04',
      mode: 'mix',
      items: [
        {
          id: 'p4-1',
          category: 'text',
          title: 'Tableau de veille multi-sources',
          content:
            'Centralisez vos notes texte, vidéos YouTube et pages Facebook dans un écran scindé contrôlé d’un seul clic molette.',
        },
        {
          id: 'p4-2',
          category: 'youtube',
          title: 'Podcast Tech FR · Recherche',
          content: 'Accès rapide aux podcasts et conférences tech francophones.',
          url: 'https://www.youtube.com/results?search_query=podcast+tech+francais',
        },
        {
          id: 'p4-3',
          category: 'facebook',
          title: 'Pages Découverte',
          content: 'Explorer les pages publiques et créateurs Facebook.',
          url: 'https://www.facebook.com/pages',
        },
        {
          id: 'p4-4',
          category: 'text',
          title: 'Rappel des commandes',
          content:
            '1× clic molette : ancre auto-scroll (bougez la souris haut/bas)\n2× clic molette : descente continue\nClic ou Échap : stop',
        },
        {
          id: 'p4-5',
          category: 'facebook',
          title: 'Vidéos en direct Facebook',
          content: 'Directs publics et émissions live.',
          url: 'https://www.facebook.com/live',
        },
        {
          id: 'p4-6',
          category: 'youtube',
          title: 'Science & Espace · YouTube',
          content: 'Documentaires et vulgarisation scientifique.',
          url: 'https://www.youtube.com/results?search_query=science+espace',
        },
        {
          id: 'p4-7',
          category: 'text',
          title: 'Fin de la liste · Fenêtre 04',
          content: 'Tous vos ajouts sont sauvegardés automatiquement dans votre navigateur.',
        },
      ],
    },
    {
      id: 'pane-5',
      name: 'Fenêtre 05',
      mode: 'mix',
      items: [
        {
          id: 'p5-1',
          category: 'youtube',
          title: 'Focus Music · Deep Work',
          content: 'Flux audio continu pour travailler en arrière-plan.',
          url: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
        },
        {
          id: 'p5-2',
          category: 'facebook',
          title: 'Facebook Marketplace',
          content: 'Parcourez les annonces et offres locales.',
          url: 'https://www.facebook.com/marketplace',
        },
        {
          id: 'p5-3',
          category: 'text',
          title: 'Fenêtre 05 · Flux autonome',
          content:
            'Chaque fenêtre peut recevoir sa propre souris virtuelle et continuer à défiler en mode Aller-retour pendant que vous travaillez ailleurs.',
        },
        {
          id: 'p5-4',
          category: 'youtube',
          title: 'Documentaires Tech FR',
          content: 'Sélection de vidéos et analyses techniques.',
          url: 'https://www.youtube.com/results?search_query=documentaire+tech+fr',
        },
        {
          id: 'p5-5',
          category: 'text',
          title: 'Bloc notes · Fenêtre 05',
          content: 'Ajoutez vos mémos, scripts ou liens à la volée.',
        },
      ],
    },
    {
      id: 'pane-6',
      name: 'Fenêtre 06',
      mode: 'mix',
      items: [
        {
          id: 'p6-1',
          category: 'facebook',
          title: 'Communautés & Groupes',
          content: 'Suivez l’activité de vos groupes Facebook préférés.',
          url: 'https://www.facebook.com/groups/feed',
        },
        {
          id: 'p6-2',
          category: 'text',
          title: 'Fenêtre 06 · Multi-tâche',
          content:
            'Activez 6 souris virtuelles en même temps pour faire défiler les 6 fenêtres sans bloquer votre souris physique.',
        },
        {
          id: 'p6-3',
          category: 'youtube',
          title: 'Live Musique Instrumentale',
          content: 'Fond sonore calme pour sessions longues.',
          url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        },
        {
          id: 'p6-4',
          category: 'facebook',
          title: 'Souvenirs Facebook',
          content: 'Accès rapide à vos archives et publications passées.',
          url: 'https://www.facebook.com/memories',
        },
        {
          id: 'p6-5',
          category: 'text',
          title: 'Fin de la liste · Fenêtre 06',
          content: 'En mode Aller-retour ou Boucle, le défilement continue sans interruption.',
        },
      ],
    },
  ];
}
