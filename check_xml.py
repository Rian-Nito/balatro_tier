import re

XML_PATH = r'c:\Users\ryani\OneDrive\Documentos\Balatro_Hack\Balatro+Wiki-20260410193838.xml'

def check_structure():
    with open(XML_PATH, 'rb') as f:
        data = f.read(100000)
    
    # Try different decodings
    try:
        content = data.decode('utf-16-le')
    except:
        content = data.decode('utf-8', errors='ignore')
    
    print("Content preview:")
    print(content[:2000])
    
    # Search for Tarot or Planet
    tarot_idx = content.find('The Fool')
    if tarot_idx != -1:
        print("\nFound 'The Fool' at", tarot_idx)
        print(content[tarot_idx:tarot_idx+1000])
    else:
        # Search for any 'info' tag
        any_info = re.findall(r'{{.*?info', content)
        print("\nFound info tags:", any_info)

if __name__ == "__main__":
    check_structure()
