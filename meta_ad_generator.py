#!/usr/bin/env python3
"""
META Ad Campaign Generator
Génère des textes persuasifs direct response + images via Gemini
"""

import os
import sys
import re
import json
import time
import anthropic
import google.generativeai as genai
from pathlib import Path


ANTHROPIC_API_KEY = os.environ.get("ANTHROPIC_API_KEY", "")
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "")

SYSTEM_PROMPT = """Tu es un expert en publicité META (Facebook/Instagram) spécialisé dans le direct response marketing.
Tu connais parfaitement les frameworks copywriting : PAS (Problem-Agitate-Solution), AIDA, Before-After-Bridge, 4U, etc.
Tu sais créer des accroches percutantes, des textes qui convertissent, et des visuels qui arrêtent le scroll.

Tes textes sont :
- Directs et percutants (pas de blabla)
- Orientés bénéfices client (pas features)
- Avec une CTA claire
- Adaptés aux formats META : Feed, Stories, Reels
- En français (sauf si demandé autrement)

Pour les prompts images Gemini, tu crées des descriptions ultra-précises qui génèrent des visuels professionnels et accrocheurs."""


def ask_questions_with_claude(client: anthropic.Anthropic) -> dict:
    """Phase 1 : Claude pose les questions et collecte les infos."""
    print("\n" + "="*60)
    print("🎯 META AD GENERATOR — Phase de Collecte")
    print("="*60)

    messages = []

    # Question 1 : Type d'entreprise
    messages.append({
        "role": "user",
        "content": "Lance la phase de collecte d'informations pour créer une campagne META. Pose la première question : quel type d'entreprise/secteur d'activité ?"
    })

    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=500,
        system=SYSTEM_PROMPT,
        messages=messages
    )
    q1 = response.content[0].text
    print(f"\n{q1}")
    messages.append({"role": "assistant", "content": q1})

    a1 = input("\n→ Votre réponse : ").strip()
    messages.append({"role": "user", "content": a1})

    # Question 2 : Client cible
    messages.append({
        "role": "user",
        "content": "Maintenant pose la question sur le client cible (démographie, douleurs, aspirations)."
    }) if False else None  # Skip re-adding, just continue

    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=500,
        system=SYSTEM_PROMPT,
        messages=messages + [{"role": "user", "content": "Pose la question sur le client cible idéal : qui est-il, quelles sont ses douleurs et aspirations ?"}]
    )
    q2 = response.content[0].text
    print(f"\n{q2}")
    messages.append({"role": "assistant", "content": q2})

    a2 = input("\n→ Votre réponse : ").strip()
    messages.append({"role": "user", "content": a2})

    # Question 3 : L'offre
    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=500,
        system=SYSTEM_PROMPT,
        messages=messages + [{"role": "user", "content": "Pose la question sur l'offre spécifique à promouvoir : prix, bénéfices principaux, ce qui la rend unique (USP)."}]
    )
    q3 = response.content[0].text
    print(f"\n{q3}")
    messages.append({"role": "assistant", "content": q3})

    a3 = input("\n→ Votre réponse : ").strip()
    messages.append({"role": "user", "content": a3})

    # Question 4 : Angles
    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=500,
        system=SYSTEM_PROMPT,
        messages=messages + [{"role": "user", "content": "Pose la question sur les angles marketing à exploiter : peur/urgence, aspiration, preuve sociale, curiosité, économies, transformation..."}]
    )
    q4 = response.content[0].text
    print(f"\n{q4}")
    messages.append({"role": "assistant", "content": q4})

    a4 = input("\n→ Votre réponse : ").strip()
    messages.append({"role": "user", "content": a4})

    return {
        "type_entreprise": a1,
        "client_cible": a2,
        "offre": a3,
        "angles": a4,
        "messages_history": messages
    }


def generate_ad_texts(client: anthropic.Anthropic, campaign_data: dict) -> list[dict]:
    """Phase 2 : Génération des textes publicitaires."""
    print("\n" + "="*60)
    print("✍️  Génération des textes publicitaires...")
    print("="*60)

    prompt = f"""Génère 5 publicités META complètes et distinctes pour :

ENTREPRISE : {campaign_data['type_entreprise']}
CLIENT CIBLE : {campaign_data['client_cible']}
OFFRE : {campaign_data['offre']}
ANGLES : {campaign_data['angles']}

Pour chaque publicité, fournis :
1. FORMAT : (Feed / Stories / Reels)
2. ANGLE UTILISÉ : (ex: Peur, Aspiration, Preuve sociale, Curiosité, Urgence)
3. ACCROCHE (Hook) : 1-2 phrases pour arrêter le scroll
4. CORPS DU TEXTE : Le texte principal persuasif (3-5 phrases max)
5. CTA : L'appel à l'action
6. HASHTAGS : 3-5 hashtags pertinents

Utilise des frameworks variés : PAS, AIDA, Before-After-Bridge.
Les textes doivent être prêts à publier, percutants et adaptés à l'audience définie.

Formate chaque pub clairement avec des séparateurs "---"."""

    with client.messages.stream(
        model="claude-opus-4-6",
        max_tokens=4000,
        thinking={"type": "adaptive"},
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}]
    ) as stream:
        full_text = ""
        for text in stream.text_stream:
            print(text, end="", flush=True)
            full_text += text

    # Parse les pubs
    ads = []
    sections = full_text.split("---")
    for i, section in enumerate(sections):
        section = section.strip()
        if section and len(section) > 50:
            ads.append({"index": i + 1, "content": section})

    return ads, full_text


def generate_image_prompts(client: anthropic.Anthropic, campaign_data: dict, ads: list) -> list[str]:
    """Phase 3 : Génération des prompts images."""
    print("\n\n" + "="*60)
    print("🎨 Génération des prompts images...")
    print("="*60)

    prompt = f"""Pour cette campagne META :
ENTREPRISE : {campaign_data['type_entreprise']}
CLIENT CIBLE : {campaign_data['client_cible']}
OFFRE : {campaign_data['offre']}
ANGLES : {campaign_data['angles']}

Génère 5 prompts d'images professionnels pour Gemini Imagen.
Chaque prompt doit :
- Être en anglais (meilleure compatibilité avec Gemini)
- Être ultra-précis et détaillé (style, couleurs, composition, éclairage, mood)
- Correspondre à une pub META (format carré 1:1 ou portrait 4:5)
- Être photorealistic et de qualité publicité professionnelle
- Éviter tout texte dans l'image
- Inclure le style : "professional advertising photography, META ad, high quality, 8k"

Formate chaque prompt sur une seule ligne, précédé de "PROMPT [numéro]:"."""

    response = client.messages.create(
        model="claude-opus-4-6",
        max_tokens=2000,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": prompt}]
    )

    raw_text = response.content[0].text
    print(raw_text)

    # Extraire les prompts
    image_prompts = []
    lines = raw_text.split("\n")
    for line in lines:
        if line.strip().upper().startswith("PROMPT"):
            # Extraire le texte après "PROMPT X:"
            parts = line.split(":", 1)
            if len(parts) > 1:
                image_prompts.append(parts[1].strip())

    return image_prompts


def generate_images_with_gemini(image_prompts: list[str], output_dir: Path) -> list[str]:
    """Phase 4 : Génération des images via Gemini."""
    if not GEMINI_API_KEY:
        print("\n⚠️  GEMINI_API_KEY non configurée. Les images ne seront pas générées.")
        print("   Ajoutez votre clé : export GEMINI_API_KEY='votre_clé'")
        return []

    print("\n" + "="*60)
    print("🖼️  Génération des images avec Gemini...")
    print("="*60)

    genai.configure(api_key=GEMINI_API_KEY)
    output_dir.mkdir(parents=True, exist_ok=True)
    generated_files = []

    # Gemini Imagen via google-generativeai
    try:
        imagen = genai.ImageGenerationModel("imagen-3.0-generate-001")
    except Exception:
        try:
            imagen = genai.ImageGenerationModel("imagegeneration@006")
        except Exception as e:
            print(f"❌ Modèle Imagen non disponible : {e}")
            print("   Assurez-vous d'avoir accès à Gemini Imagen API.")
            return []

    for i, prompt in enumerate(image_prompts, 1):
        print(f"\n[{i}/{len(image_prompts)}] Génération image...")
        print(f"  Prompt : {prompt[:80]}...")

        try:
            result = imagen.generate_images(
                prompt=prompt,
                number_of_images=1,
                aspect_ratio="1:1",
                safety_filter_level="block_few",
                person_generation="allow_adult"
            )

            if result.images:
                filename = output_dir / f"meta_ad_{i}.png"
                result.images[0].save(str(filename))
                generated_files.append(str(filename))
                print(f"  ✅ Sauvegardée : {filename}")
            else:
                print(f"  ⚠️  Aucune image générée pour le prompt {i}")

            # Rate limiting
            if i < len(image_prompts):
                time.sleep(2)

        except Exception as e:
            print(f"  ❌ Erreur : {e}")

    return generated_files


def save_campaign_report(campaign_data: dict, ads_text: str, image_prompts: list, generated_images: list, output_dir: Path):
    """Sauvegarde le rapport complet de la campagne."""
    report_path = output_dir / "campaign_report.md"

    report = f"""# Rapport Campagne META
Generated: {time.strftime('%Y-%m-%d %H:%M')}

## Informations Campagne

| Champ | Détail |
|-------|--------|
| **Entreprise** | {campaign_data['type_entreprise']} |
| **Client cible** | {campaign_data['client_cible']} |
| **Offre** | {campaign_data['offre']} |
| **Angles** | {campaign_data['angles']} |

---

## Textes Publicitaires

{ads_text}

---

## Prompts Images (Gemini)

"""
    for i, prompt in enumerate(image_prompts, 1):
        report += f"**Prompt {i}:**\n```\n{prompt}\n```\n\n"

    if generated_images:
        report += "---\n\n## Images Générées\n\n"
        for img_path in generated_images:
            report += f"- `{img_path}`\n"

    report_path.write_text(report, encoding="utf-8")
    print(f"\n📄 Rapport sauvegardé : {report_path}")

    # JSON aussi
    json_data = {
        "campaign": campaign_data,
        "ads_text": ads_text,
        "image_prompts": image_prompts,
        "generated_images": generated_images
    }
    json_path = output_dir / "campaign_data.json"
    json_path.write_text(json.dumps(json_data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"📊 Données JSON : {json_path}")


def main():
    if not ANTHROPIC_API_KEY:
        print("❌ ANTHROPIC_API_KEY manquante.")
        print("   export ANTHROPIC_API_KEY='votre_clé'")
        sys.exit(1)

    client = anthropic.Anthropic(api_key=ANTHROPIC_API_KEY)

    print("\n" + "🚀"*30)
    print("\n   META AD CAMPAIGN GENERATOR")
    print("   Powered by Claude Opus 4.6 + Gemini Imagen")
    print("\n" + "🚀"*30)

    # Output directory
    output_dir = Path("./campaigns") / time.strftime("%Y%m%d_%H%M%S")

    # === PHASE 1 : Collecte des infos ===
    campaign_data = ask_questions_with_claude(client)

    print("\n" + "="*60)
    print("✅ Informations collectées. Lancement de la production...")
    print("="*60)
    input("\nAppuyez sur Entrée pour générer les publicités...")

    # === PHASE 2 : Génération des textes ===
    ads, ads_full_text = generate_ad_texts(client, campaign_data)

    # === PHASE 3 : Prompts images ===
    image_prompts = generate_image_prompts(client, campaign_data, ads)

    # === PHASE 4 : Génération images Gemini ===
    generated_images = generate_images_with_gemini(image_prompts, output_dir)

    # === RAPPORT FINAL ===
    save_campaign_report(campaign_data, ads_full_text, image_prompts, generated_images, output_dir)

    print("\n" + "="*60)
    print("🎉 CAMPAGNE GÉNÉRÉE AVEC SUCCÈS !")
    print("="*60)
    print(f"\n📁 Fichiers dans : {output_dir}/")
    if generated_images:
        print(f"🖼️  {len(generated_images)} images générées")
    print(f"📝 {len(ads)} variantes de textes créées")
    print(f"\n💡 Conseil : Testez 2-3 variantes en A/B test pour optimiser vos résultats.")


if __name__ == "__main__":
    main()
