import pandas as pd
import argparse
import sys
from pathlib import Path

def convertir_archivo(ruta_entrada, carpeta_salida=None):
    """
    Convierte un archivo individual de XLSX a CSV.
    """
    try:
        ruta_entrada = Path(ruta_entrada)
        
        # Definir ruta de salida
        if carpeta_salida:
            carpeta_salida = Path(carpeta_salida)
            carpeta_salida.mkdir(parents=True, exist_ok=True)
            ruta_salida = carpeta_salida / f"{ruta_entrada.stem}.csv"
        else:
            # Guardar en la misma carpeta del original
            ruta_salida = ruta_entrada.with_suffix('.csv')

        # Lectura y conversión
        df = pd.read_excel(ruta_entrada, sheet_name=0, engine='openpyxl')
        df.to_csv(ruta_salida, index=False, encoding='utf-8-sig')
        
        print(f"✅ Convertido: {ruta_entrada.name} -> {ruta_salida.name}")
        return True

    except Exception as e:
        print(f"❌ Error en '{ruta_entrada.name}': {e}")
        return False

def procesar_ruta(ruta_input, carpeta_salida=None):
    """
    Lógica principal para procesar archivo o directorio.
    """
    path_obj = Path(ruta_input)

    if not path_obj.exists():
        print(f"Error: La ruta '{ruta_input}' no existe.")
        sys.exit(1)

    if path_obj.is_file():
        if path_obj.suffix.lower() == '.xlsx':
            convertir_archivo(path_obj, carpeta_salida)
        else:
            print("Error: El archivo indicado no es un .xlsx")

    elif path_obj.is_dir():
        # Busca todos los xlsx en el directorio
        archivos_xlsx = list(path_obj.glob('*.xlsx'))
        
        if not archivos_xlsx:
            print(f"⚠️  No se encontraron archivos .xlsx en '{path_obj.resolve()}'")
            return

        print(f"📂 Procesando directorio: {path_obj.resolve()}")
        print(f"📊 Archivos encontrados: {len(archivos_xlsx)}\n")

        exitos = 0
        errores = 0

        for archivo in archivos_xlsx:
            # Evitar procesar archivos temporales de Excel (empiezan con ~$)
            if archivo.name.startswith('~$'):
                continue
                
            resultado = convertir_archivo(archivo, carpeta_salida)
            if resultado:
                exitos += 1
            else:
                errores += 1
        
        print("\n" + "="*30)
        print(f"Resumen: {exitos} exitosos, {errores} fallidos.")
        print("="*30)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Convierte archivos XLSX a CSV.")
    
    # CAMBIO CLAVE: nargs='?' hace que el argumento sea opcional
    # default='.' establece el directorio actual por defecto
    parser.add_argument("input", nargs='?', default='.', 
                        help="Archivo .xlsx o carpeta (por defecto: carpeta actual)")
    
    parser.add_argument("-o", "--output", 
                        help="Carpeta de destino para los CSV (opcional)", default=None)

    args = parser.parse_args()

    procesar_ruta(args.input, args.output)
