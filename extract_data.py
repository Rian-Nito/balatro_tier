import re
import os
import json

XML_PATH = r'c:\Users\ryani\OneDrive\Documentos\Balatro_Hack\Balatro+Wiki-20260410193838.xml'

def clean_text(text):
    if not text: return ""
    # Decode XML entities first
    text = text.replace('&lt;', '<').replace('&gt;', '>').replace('&quot;', '"').replace('&amp;', '&')
    # Remove HTML comments
    text = re.sub(r'<!--.*?-->', '', text, flags=re.DOTALL)
    # Handle {{tag|val1|val2}} patterns. 
    # Usually we want the last part if there are multiple pipes, or the part after the first pipe if it's a formatting tag.
    # Pattern: {{TAG|OPTIONAL_FORMATTING|VALUE}}
    def tag_fix(match):
        content = match.group(1)
        parts = content.split('|')
        if len(parts) > 1:
            # If the first part is a known formatting word (orange, red, green, etc.), take the second
            if parts[0].lower() in ['orange', 'red', 'green', 'blue', 'cyan', 'yellow', 'purple', 'gray', 'white', 'black', 'mult', 'chips', 'xmult']:
                return parts[1]
            return parts[-1]
        return content

    # Repeatedly apply since tags can be nested (though rare in these simple effects)
    for _ in range(3):
        text = re.sub(r'{{([^}]*)}}', tag_fix, text)
    
    # Remove [[Link|Text]] -> Text
    text = re.sub(r'\[\[(?:[^|\]]*\|)?([^\]]*)\]\]', r'\1', text)
    
    # Final cleanup
    text = re.sub(r'<br\s*/?>', ' ', text, flags=re.IGNORECASE)
    text = re.sub(r'\'\'\'?', '', text)
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def extract_data():
    if not os.path.exists(XML_PATH):
        print(f"Error: {XML_PATH} not found.")
        return

    try:
        with open(XML_PATH, 'r', encoding='utf-8') as f:
            content = f.read()
    except UnicodeDecodeError:
        with open(XML_PATH, 'r', encoding='utf-16-le') as f:
            content = f.read()

    pages = re.split(r'  <page>', content)
    
    results = []
    
    # Community Tier List
    S_TIER = ["Blueprint", "Brainstorm", "Baron", "Mime", "DNA", "Burnt Joker", "Constellation", "Hologram", "Shortcut", "Cavendish", "Stuntman", "Perkeo", "Triboulet", "Yorick", "Canio", "Chicot", "Mr. Bones"]
    A_TIER = ["Supernova", "Erosao", "Erosion", "Fortune Teller", "Ancient Joker", "Vampire", "Card Sharp", "Joker Stencil", "Midas Mask", "Astronomer", "Green Joker", "Bootstraps", "Bull", "Sock and Buskin", "Rocket", "Invisible Joker", "Bloodstone", "Arrowhead", "Onyx Agate", "Rough Gem", "Smeared Joker"]
    
    for page in pages:
        title_match = re.search(r'<title>(.*?)</title>', page)
        if not title_match: continue
        title = title_match.group(1)
        
        text_match = re.search(r'<text.*?>(.*?)</text>', page, re.DOTALL)
        if not text_match: continue
        text = text_match.group(1)
        
        # We only have Jokers in this XML
        info_match = re.search(r'{{Joker info(.*?)\n}}', text, re.DOTALL | re.IGNORECASE)
        if not info_match: continue
        
        info_block = info_match.group(1)
        
        rarity_match = re.search(r'\|\s*rarity\s*=\s*(.*?)\n', info_block, re.IGNORECASE)
        rarity = rarity_match.group(1).strip() if rarity_match else "Common"
        
        effect_match = re.search(r'\|\s*effect\s*=\s*(.*?)\n', info_block, re.IGNORECASE)
        effect = clean_text(effect_match.group(1)) if effect_match else ""
        
        # Extract Portuguese Name
        pt_match = re.search(r'\|Portuguese \(Brazilian\)\n\|(.*?)(?:\n|\||<|{{|&lt;)', text)
        pt_raw = pt_match.group(1).strip() if pt_match else None
        pt_name = clean_text(pt_raw) if pt_raw else None
        
        if pt_name and pt_name.lower() != title.lower():
            name_display = f"{pt_name} ({title})"
        else:
            name_display = title

        # Assign Tier
        tier = "B"
        if title in S_TIER: tier = "S"
        elif title in A_TIER: tier = "A"
        elif rarity == "Legendary": tier = "S"
        elif rarity == "Rare": tier = "A"

        results.append({
            "id": f"joker_{title.lower().replace(' ', '_').replace('.', '').replace(',', '').replace('-', '_').replace('\'', '')}",
            "name": name_display,
            "type": "Joker",
            "rarity": rarity,
            "tier": tier,
            "effect": effect
        })

    # Deduplicate by ID
    unique_results = {}
    for r in results:
        unique_results[r["id"]] = r
    
    final_results = sorted(unique_results.values(), key=lambda x: (x["tier"], x["name"]))

    # Tarots
    tarots = [
        {"id": "tarot_fool", "name": "O Louco (The Fool)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Creates the last Tarot or Planet card used during this run"},
        {"id": "tarot_magician", "name": "O Mago (The Magician)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Enhances 2 selected cards to Lucky Cards"},
        {"id": "tarot_high_priestess", "name": "A Alta Sacerdotisa (The High Priestess)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Creates up to 2 random Planet cards"},
        {"id": "tarot_empress", "name": "A Imperatriz (The Empress)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Enhances 2 selected cards to Mult Cards"},
        {"id": "tarot_hierophant", "name": "O Hierofante (The Hierophant)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Enhances 2 selected cards to Bonus Cards"},
        {"id": "tarot_lovers", "name": "Os Enamorados (The Lovers)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Enhances 1 selected card into a Wild Card"},
        {"id": "tarot_chariot", "name": "A Carruagem (The Chariot)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Enhances 1 selected card into a Steel Card"},
        {"id": "tarot_justice", "name": "A Justiça (The Justice)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Enhances 1 selected card into a Glass Card"},
        {"id": "tarot_hermit", "name": "O Eremita (The Hermit)", "type": "Tarot", "rarity": "Common", "tier": "S", "effect": "Doubles money (Max $20)"},
        {"id": "tarot_wheel_of_fortune", "name": "A Roda da Fortuna (The Wheel of Fortune)", "type": "Tarot", "rarity": "Common", "tier": "C", "effect": "1 in 4 chance to add Foil, Holographic, or Polychrome edition to a random Joker"},
        {"id": "tarot_strength", "name": "A Força (The Strength)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Increases rank of up to 2 selected cards by 1"},
        {"id": "tarot_hanged_man", "name": "O Enforcado (The Hanged Man)", "type": "Tarot", "rarity": "Common", "tier": "S", "effect": "Permanently destroys up to 2 selected cards"},
        {"id": "tarot_death", "name": "A Morte (The Death)", "type": "Tarot", "rarity": "Common", "tier": "S", "effect": "Select 2 cards, convert the left card into the right card"},
        {"id": "tarot_temperance", "name": "A Temperança (The Temperance)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Gives the total sell value of all current Jokers (Max $50)"},
        {"id": "tarot_devil", "name": "O Diabo (The Devil)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Enhances 1 selected card into a Gold Card"},
        {"id": "tarot_tower", "name": "A Torre (The Tower)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Enhances 1 selected card into a Stone Card"},
        {"id": "tarot_star", "name": "A Estrela (The Star)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Converts up to 3 selected cards to Diamonds"},
        {"id": "tarot_moon", "name": "A Lua (The Moon)", "type": "Planet", "rarity": "Common", "tier": "B", "effect": "Converts up to 3 selected cards to Clubs"},
        {"id": "tarot_sun", "name": "O Sol (The Sun)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Converts up to 3 selected cards to Hearts"},
        {"id": "tarot_world", "name": "O Mundo (The World)", "type": "Tarot", "rarity": "Common", "tier": "B", "effect": "Converts up to 3 selected cards to Spades"},
        {"id": "tarot_judgment", "name": "O Julgamento (The Judgment)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Creates a random Joker card"},
        {"id": "tarot_emperor", "name": "O Imperador (The Emperor)", "type": "Tarot", "rarity": "Common", "tier": "A", "effect": "Creates up to 2 random Tarot cards"}
    ]
    
    # Planets
    planets = [
        {"id": "planet_mercury", "name": "Mercúrio (Mercury)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Pair"},
        {"id": "planet_venus", "name": "Vênus (Venus)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Three of a Kind"},
        {"id": "planet_earth", "name": "Terra (Earth)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Full House"},
        {"id": "planet_mars", "name": "Marte (Mars)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Four of a Kind"},
        {"id": "planet_jupiter", "name": "Júpiter (Jupiter)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Flush"},
        {"id": "planet_saturn", "name": "Saturno (Saturn)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Straight"},
        {"id": "planet_uranus", "name": "Urano (Uranus)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Two Pair"},
        {"id": "planet_neptune", "name": "Netuno (Neptune)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Straight Flush"},
        {"id": "planet_pluto", "name": "Plutão (Pluto)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up High Card"},
        {"id": "planet_planet_x", "name": "Planeta X (Planet X)", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Five of a Kind"},
        {"id": "planet_ceres", "name": "Ceres", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Flush House"},
        {"id": "planet_eris", "name": "Eris", "type": "Planet", "rarity": "Common", "tier": "N/A", "effect": "Levels up Flush Five"}
    ]
    
    all_data = final_results + tarots + planets

    with open('data.js', 'w', encoding='utf-8') as f:
        f.write("const balatroData = [\n")
        for i, item in enumerate(all_data):
            line = json.dumps(item, ensure_ascii=False)
            f.write(f"    {line}{',' if i < len(all_data) - 1 else ''}\n")
        f.write("];\n")

    print(f"Extraction complete! {len(final_results)} Jokers extracted.")

if __name__ == "__main__":
    extract_data()
