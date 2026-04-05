# META Ad Campaign Generator

Agent IA qui génère des publicités META complètes (textes + images) pour vos clients.

## Stack
- **Claude Opus 4.6** (avec Adaptive Thinking) — Questions + Copywriting direct response
- **Gemini Imagen 3** — Génération automatique des visuels

## Installation

```bash
pip install -r requirements.txt
```

## Configuration

```bash
export ANTHROPIC_API_KEY="votre_clé_anthropic"
export GEMINI_API_KEY="votre_clé_gemini"   # Optionnel — sans ça, textes seulement
```

## Utilisation

```bash
python meta_ad_generator.py
```

## Workflow

### Phase 1 — Collecte (Claude pose les questions)
1. Type d'entreprise / secteur
2. Client cible (démographie, douleurs, aspirations)
3. Offre à promouvoir (prix, USP, bénéfices)
4. Angles marketing (peur, aspiration, urgence, preuve sociale...)

### Phase 2 — Production des textes
Claude génère **5 variantes publicitaires** avec :
- Format (Feed / Stories / Reels)
- Angle utilisé (PAS, AIDA, Before-After-Bridge...)
- Hook (accroche scroll-stopping)
- Corps du texte persuasif
- CTA claire
- Hashtags

### Phase 3 — Prompts images
Claude génère **5 prompts Gemini** ultra-précis en anglais.

### Phase 4 — Génération images (si GEMINI_API_KEY configurée)
Gemini Imagen crée les visuels automatiquement.

## Output

Tout est sauvegardé dans `./campaigns/YYYYMMDD_HHMMSS/` :
- `campaign_report.md` — Rapport complet
- `campaign_data.json` — Données structurées
- `meta_ad_1.png` ... `meta_ad_5.png` — Images générées

## Notes Gemini
- Nécessite l'accès à **Gemini Imagen API** (Google AI Studio ou Vertex AI)
- Sans GEMINI_API_KEY : l'agent génère quand même tous les textes + prompts
