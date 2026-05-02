import re
import json
import os

# The user's provided wiki text (shortened for the script, but I will include logic to handle it)
# I'll use a file to store the full text first.
WIKI_TEXT_FILE = 'jokers_wiki.txt'

def parse_wiki_text(text):
    # Regex to capture the numbered blocks
    # Format: Numero \t Nome \n Nome \t Efeito \t Custo \t Raridade \t Desbloqueio \t Tipo \t Ação
    # More like: (\d+)\s*(.*?)\n(.*?)\s+(.*?)\t(.*?)\t(.*?)\t(.*?)\t(.*?)\t(.*?)$
    
    # Actually, splitting by numbers at the start of the line might be easier
    blocks = re.split(r'\n(\d+)\t', "\n" + text)
    jokers = []
    
    for i in range(1, len(blocks), 2):
        nr = blocks[i]
        content = blocks[i+1].strip()
        
        # content looks like: "Joker\nJoker\t+4 Mult\t$2\tCommon\tAvailable from start.\t+m\tIndep."
        # or "Hologram\nHologram\tThis Joker gains X0.25 Mult every time a playing card is added to your deck\n(Currently X1 Mult)\t$7\tUncommon\tAvailable from start.\tXm\tIndep."
        
        lines = content.split('\n')
        name = lines[0].strip()
        
        # The rest is tab-separated but might be split across lines
        details = "\n".join(lines[1:])
        parts = details.split('\t')
        
        # Some special cases where the name is repeated at the start of parts[0]
        effect_raw = parts[0].strip()
        if effect_raw.startswith(name):
            effect_raw = effect_raw[len(name):].strip()
        
        # If there are only a few parts, it means the name was NOT repeated or things shifted
        # Usually: Name repeated | Effect | Cost | Rarity | Unlock | Type | Act
        if len(parts) >= 6:
            # Shifted format
            # parts[0] is name
            # parts[1] is effect
            # parts[2] is cost
            # parts[3] is rarity
            # parts[4] is unlock
            # parts[5] is type
            effect = parts[1].strip()
            rarity = parts[3].strip()
        elif len(parts) >= 5:
            effect = parts[0].strip()
            rarity = parts[2].strip()
        else:
            effect = effect_raw
            rarity = "Common"

        jokers.append({
            "name": name,
            "effect": effect.replace('\n', ' '),
            "rarity": rarity,
            "nr": nr
        })
    
    return jokers

def clean_effect(text):
    # Remove things like "Diamond suit icon"
    text = re.sub(r'\w+ suit icon ', '', text)
    return text.strip()

TRANS_MAP = {
    "Each played": "Cada jogada",
    "gives": "concede",
    "when scored": "ao pontuar",
    "if played hand contains a": "se a mão jogada contiver um",
    "Retrigger all": "Reativa todos",
    "cards": "cartas",
    "in your full deck": "no seu baralho completo",
    "held in hand": "mantida na mão",
    "at end of round": "no final da rodada",
    "per": "por",
    "size": "tamanho",
    "hand size": "tamanho da mão",
    "Every": "Cada",
    "random": "aleatório",
    "Create a": "Cria um",
    "Creates a": "Cria um",
    "Joker card": "Carta de Curinga",
    "to the right": "à direita",
    "copies ability of": "copia a habilidade de",
    "first played card": "primeira carta jogada",
    "twice": "duas vezes",
    "additional": "adicional",
    "Upgrade": "Melhora",
    "level": "nível",
    "poker hand": "mão de pôquer",
    "Select": "Selecione",
    "selected": "selecionado",
    "converts": "converte",
    "to": "para",
    "suit": "naipe",
    "rank": "valor",
}

# Known Portuguese Names map
NAME_TRANS = {
    "Joker": "Curinga",
    "Greedy Joker": "Curinga Ganancioso",
    "Lusty Joker": "Curinga Vigoroso",
    "Wrathful Joker": "Curinga Furioso",
    "Gluttonous Joker": "Curinga Guloso",
    "Jolly Joker": "Curinga Alegre",
    "Zany Joker": "Curinga Bobo",
    "Mad Joker": "Curinga Irritado",
    "Crazy Joker": "Curinga Maluco",
    "Droll Joker": "Curinga Cômico",
    "Sly Joker": "Curinga Falso",
    "Wily Joker": "Curinga Esperto",
    "Clever Joker": "Curinga Astuto",
    "Devious Joker": "Curinga Desonesto",
    "Crafty Joker": "Curinga Engenhoso",
    "Half Joker": "Meio Curinga",
    "Joker Stencil": "Curinga Estampado",
    "Credit Card": "Cartão de Crédito",
    "Ceremonial Dagger": "Adaga Cerimonial",
    "Banner": "Estandarte",
    "Mystic Summit": "Pico Místico",
    "Marble Joker": "Curinga de Mármore",
    "Loyalty Card": "Carta de Lealdade",
    "8 Ball": "Bola 8",
    "Misprint": "Erro de Impressão",
    "Dusk": "Anoitecer",
    "Raised Fist": "Punho Erguido",
    "Chaos the Clown": "Caos, o Palhaço",
    "Fibonacci": "Fibonacci",
    "Steel Joker": "Curinga de Aço",
    "Scary Face": "Scary Face",
    "Abstract Joker": "Abstract Joker",
    "Delayed Gratification": "Gratificação Atrasada",
    "Hack": "Hack",
    "Pareidolia": "Pareidolia",
    "Gros Michel": "Banana-prata",
    "Even Steven": "Even Steven",
    "Odd Todd": "Ímpar Imperfeito",
    "Scholar": "Estudioso",
    "Business Card": "Cartão de Visita",
    "Supernova": "Supernova",
    "Ride the Bus": "Passear de Ônibus",
    "Space Joker": "Curinga Espacial",
    "Egg": "Ovo",
    "Burglar": "Ladrão",
    "Blackboard": "Quadro Negro",
    "Runner": "Atleta",
    "Ice Cream": "Sorvete",
    "DNA": "DNA",
    "Splash": "Splash",
    "Blue Joker": "Curinga Azul",
    "Sixth Sense": "Sexto Sentido",
    "Constellation": "Constelação",
    "Hiker": "Caminhante",
    "Faceless Joker": "Curinga Plebeu",
    "Green Joker": "Curinga Verde",
    "Superposition": "Sobreposição",
    "To Do List": "To Do List",
    "Cavendish": "Cavendish",
    "Card Sharp": "Carta Afiada",
    "Red Card": "Cartão Vermelho",
    "Madness": "Loucura",
    "Square Joker": "Curinga Quadrado",
    "Séance": "Sessão Mediúnica",
    "Riff-Raff": "Ralé",
    "Vampire": "Vampiro",
    "Shortcut": "Atalho",
    "Hologram": "Holograma",
    "Vagabond": "Vagabundo",
    "Baron": "Barão",
    "Cloud 9": "9dades",
    "Rocket": "Foguete",
    "Obelisk": "Obelisco",
    "Midas Mask": "Máscara de Midas",
    "Luchador": "Luchador",
    "Photograph": "Fotografia",
    "Gift Card": "Cartão Presente",
    "Turtle Bean": "Feijão Preto",
    "Erosion": "Erosão",
    "Reserved Parking": "Estacionamento Reservado",
    "Mail-In Rebate": "Desconto de Correio",
    "To the Moon": "Para a Lua",
    "Hallucination": "Alucinação",
    "Fortune Teller": "Vidente",
    "Juggler": "Malabarista",
    "Drunkard": "Bêbado",
    "Stone Joker": "Curinga de Pedra",
    "Golden Joker": "Curinga Dourado",
    "Lucky Cat": "Gato Sortudo",
    "Baseball Card": "Carta de Beisebol",
    "Bull": "Touro",
    "Diet Cola": "Diet Cola",
    "Trading Card": "Trading Card",
    "Flash Card": "Carta Relâmpago",
    "Popcorn": "Popcorn",
    "Spare Trousers": "Calças Sobressalentes",
    "Ancient Joker": "Curinga Antigo",
    "Ramen": "Lámen",
    "Walkie Talkie": "Walkie Talkie",
    "Seltzer": "Seltzer",
    "Castle": "Castelo",
    "Smiley Face": "Carinha Sorridente",
    "Campfire": "Fogueira",
    "Golden Ticket": "Bilhete Dourado",
    "Mr. Bones": "Sr. Osso",
    "Acrobat": "Acrobat",
    "Sock and Buskin": "A Meia e o Coturno",
    "Swashbuckler": "Aventureiro",
    "Troubadour": "Trovador",
    "Certificate": "Certificado",
    "Smeared Joker": "Curinga Borrado",
    "Throwback": "Retorno",
    "Hanging Chad": "Hanging Chad",
    "Rough Gem": "Joia Bruta",
    "Bloodstone": "Pedra de Sangue",
    "Arrowhead": "Ponta de Flecha",
    "Onyx Agate": "Ágata Ônix",
    "Glass Joker": "Curinga de Vidro",
    "Showman": "Showman",
    "Flower Pot": "Vaso de Flores",
    "Blueprint": "Projeto",
    "Wee Joker": "Curinguinha",
    "Merry Andy": "Jogada de Descartes",
    "Oops! All 6s": "Opa! Tudo 6",
    "The Idol": "O Ídolo",
    "Seeing Double": "Vendo Dobrado",
    "Matador": "Matador",
    "Hit the Road": "Cai Fora",
    "The Duo": "A Dupla",
    "The Trio": "O Trio",
    "The Family": "A Família",
    "The Order": "A Ordem",
    "The Tribe": "A Tribo",
    "Stuntman": "Dublê",
    "Invisible Joker": "Curinga Invisível",
    "Brainstorm": "Boa Ideia",
    "Satellite": "Satélite",
    "Shoot the Moon": "Alcance os Céus",
    "Driver's License": "Carteira de Habilitação",
    "Cartomancer": "Cartomante",
    "Astronomer": "Astrônomo",
    "Burnt Joker": "Curinga Queimado",
    "Bootstraps": "Bonificação",
    "Canio": "Caino",
    "Triboulet": "Triboulet",
    "Yorick": "Yorick",
    "Chicot": "Chicot",
    "Perkeo": "Perkeo"
}

def translate_and_tier(jokers):
    S_LIST = ["Blueprint", "Brainstorm", "Baron", "Mime", "DNA", "Burnt Joker", "Constellation", "Hologram", "Shortcut", "Cavendish", "Stuntman", "Perkeo", "Triboulet", "Yorick", "Canio", "Chicot", "Mr. Bones"]
    A_LIST = ["Supernova", "Erosao", "Erosion", "Fortune Teller", "Ancient Joker", "Vampire", "Card Sharp", "Joker Stencil", "Midas Mask", "Astronomer", "Green Joker", "Bootstraps", "Bull", "Sock and Buskin", "Rocket", "Invisible Joker", "Bloodstone", "Arrowhead", "Onyx Agate", "Rough Gem", "Smeared Joker"]
    
    results = []
    for j in jokers:
        eng_name = j["name"]
        pt_name = NAME_TRANS.get(eng_name, eng_name)
        is_auto_name = eng_name == pt_name and eng_name not in ["DNA", "Fibonacci", "Supernova", "Hack", "Pareidolia", "Splash", "Cavendish", "Rocket", "Luchador", "Ramen", "Walkie Talkie", "Seltzer", "Acrobat", "Satellite", "Triboulet", "Yorick", "Chicot", "Perkeo"]
        
        name_display = f"{pt_name}{' 🤖' if is_auto_name else ''} ({eng_name})"
        
        effect = clean_effect(j["effect"])
        # Simple translation for effect
        translated_effect = effect
        for eng, pt in TRANS_MAP.items():
            translated_effect = re.sub(r'\b' + re.escape(eng) + r'\b', pt, translated_effect, flags=re.IGNORECASE)
        
        if translated_effect != effect:
            translated_effect += " 🤖"
        
        tier = "B"
        if eng_name in S_LIST: tier = "S"
        elif eng_name in A_LIST: tier = "A"
        elif j["rarity"] == "Legendary": tier = "S"
        elif j["rarity"] == "Rare": tier = "A"
        
        results.append({
            "id": f"joker_{eng_name.lower().replace(' ', '_').replace('.', '').replace(',', '').replace('-', '_').replace('\'', '').replace('!', '')}",
            "name": name_display,
            "type": "Joker",
            "rarity": j["rarity"],
            "tier": tier,
            "effect": translated_effect
        })
    return results

def main():
    if not os.path.exists(WIKI_TEXT_FILE):
        print(f"Error: {WIKI_TEXT_FILE} not found.")
        return

    with open(WIKI_TEXT_FILE, 'r', encoding='utf-8') as f:
        wiki_text = f.read()
    
    parsed_jokers = parse_wiki_text(wiki_text)
    print(f"Parsed {len(parsed_jokers)} Jokers.")
    
    final_jokers = translate_and_tier(parsed_jokers)
    
    # Read existing data.js to preserve others
    with open('data.js', 'r', encoding='utf-8') as f:
        data_js = f.read()
    
    start = data_js.find('[')
    end = data_js.rfind(']')
    all_data = json.loads(data_js[start:end+1])
    
    # Filter out old Jokers
    others = [x for x in all_data if x["type"] != "Joker"]
    
    # Merge
    new_all_data = final_jokers + others
    new_all_data.sort(key=lambda x: (x["type"], x["tier"], x["name"]))
    
    with open('data.js', 'w', encoding='utf-8') as f:
        f.write("const balatroData = [\n")
        for i, item in enumerate(new_all_data):
            line = json.dumps(item, ensure_ascii=False)
            f.write(f"    {line}{',' if i < len(new_all_data) - 1 else ''}\n")
        f.write("];\n")
    
    print(f"Update complete. Total items: {len(new_all_data)}.")

if __name__ == "__main__":
    main()
