import os
import pandas as pd
import mysql.connector
from mysql.connector import Error
import subprocess

# === CONFIGURAÇÕES ===

folder_url = "https://drive.google.com/drive/folders/1z6PyYeDdGjaghhVCad6Om2c01MekkpN-"
download_dir = "dados_pasta"
output_csv = None  # será preenchido após identificar o primeiro CSV baixado

db_config = {
    'host': 'pjt_sinapse.mysql.dbaas.com.br',
    'database': 'pjt_sinapse',
    'user': 'pjt_sinapse',
    'password': 'PjtSinapse@25'
}

# === BAIXAR TODOS OS ARQUIVOS DA PASTA USANDO GDOWN ===

def baixar_pasta_drive(folder_url, output_dir):
    os.makedirs(output_dir, exist_ok=True)
    print("⬇️ Baixando arquivos da pasta pública do Drive...")
    subprocess.run([
        'gdown',
        '--folder',
        folder_url,
        '--output',
        output_dir
    ], check=True)

# === IDENTIFICAR O PRIMEIRO CSV DENTRO DA PASTA BAIXADA ===

def encontrar_csv(na_pasta):
    for nome_arquivo in os.listdir(na_pasta):
        if nome_arquivo.endswith('.csv'):
            return os.path.join(na_pasta, nome_arquivo)
    raise FileNotFoundError("❌ Nenhum arquivo CSV encontrado na pasta baixada.")

# === INSERIR NO BANCO COM VERIFICAÇÃO DE DUPLICIDADE ===

def inserir_dados(csv_path, config):
    try:
        df = pd.read_csv(csv_path)

        if 'Numero_da_Nota_Fiscal' in df.columns:
            df.rename(columns={'Numero_da_Nota_Fiscal': 'NF'}, inplace=True)

        required_columns = {
            'ctrc', 'data_emissao', 'categoria_de_risco',
            'unidade_emissora', 'Cliente_Remetente',
            'Cliente_Recebedor', 'Num_Quantidade_de_Volumes',
            'valor_da_mercadoria', 'NF'
        }

        if not required_columns.issubset(df.columns):
            raise ValueError(f"O CSV deve conter as colunas: {required_columns}")

        conn = mysql.connector.connect(**config)
        cursor = conn.cursor()

        cursor.execute("SELECT CTRC FROM CTRCS_DO_DIA")
        registros_existentes = set(row[0] for row in cursor.fetchall())

        insert_query = """
            INSERT INTO CTRCS_DO_DIA (
                CTRC, DT_EMISSAO, RISCO, STATUS,
                UND_EMISS, REMETENTE, DESTINATARIO,
                QTD_VOL, VALOR_MERCADORIA, NF
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """

        rows_inserted = 0

        for _, row in df.iterrows():
            ctrc = row['ctrc']
            if ctrc not in registros_existentes:
                values = (
                    row['ctrc'],
                    row['data_emissao'],
                    row['categoria_de_risco'],
                    0,
                    row['unidade_emissora'],
                    row['Cliente_Remetente'],
                    row['Cliente_Recebedor'],
                    row['Num_Quantidade_de_Volumes'],
                    row['valor_da_mercadoria'],
                    row['NF']
                )
                cursor.execute(insert_query, values)
                rows_inserted += 1
                registros_existentes.add(ctrc)

        conn.commit()
        print(f"✅ Inseridos {rows_inserted} novos registros.")
        cursor.close()
        conn.close()

    except Error as e:
        print("❌ Erro de banco:", e)
    except Exception as ex:
        print("❌ Erro geral:", ex)

# === EXECUÇÃO PRINCIPAL ===

if __name__ == "__main__":
    baixar_pasta_drive(folder_url, download_dir)
    output_csv = encontrar_csv(download_dir)
    inserir_dados(output_csv, db_config)
