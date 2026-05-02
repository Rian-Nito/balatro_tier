import re

XML_PATH = r'c:\Users\ryani\OneDrive\Documentos\Balatro_Hack\Balatro+Wiki-20260410193838.xml'

def list_titles():
    try:
        with open(XML_PATH, 'r', encoding='utf-8') as f:
            content = f.read()
    except UnicodeDecodeError:
        with open(XML_PATH, 'r', encoding='utf-16-le') as f:
            content = f.read()

    titles = re.findall(r'<title>(.*?)</title>', content)
    print(f"Total titles: {len(titles)}")
    print("First 50 titles:")
    for t in titles[:50]:
        print(f" - {t}")
    
    # Also check for Tarot/Planet keywords
    tarot_info = re.findall(r'{{(Tarot|Planet|Spectral|Voucher) info', content, re.IGNORECASE)
    print(f"\nFound {len(tarot_info)} non-joker info tags.")

if __name__ == "__main__":
    list_titles()
