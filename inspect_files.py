import os

files = [
    r"c:\programas\analisis\xlsx a csv\stock dias 29122025.csv",
    r"c:\programas\analisis\xlsx a csv\xlsx a csv\enero.csv"
]

for f in files:
    print(f"--- CONTENT OF {os.path.basename(f)} ---")
    try:
        with open(f, 'r', encoding='utf-8') as file:
            for i in range(15):
                print(repr(file.readline()))
    except UnicodeDecodeError:
        print("UTF-8 failed, trying latin-1")
        with open(f, 'r', encoding='latin-1') as file:
            for i in range(15):
                print(repr(file.readline()))
    print("\n")
