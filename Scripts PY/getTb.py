import mysql.connector
import pandas as pd
import os
from datetime import datetime

# -------- CONFIGURAÇÕES -------- #
DB_CONFIG = {
    'host': 'pjt_sinapse.mysql.dbaas.com.br',
    'user': 'pjt_sinapse',
    'password': 'PjtSinapse@25',
    'database': 'pjt_sinapse'
}

TABELA = 'CTRCS_DO_DIA'
NOME_ARQUIVO = 'ctrcs_today.csv'
PASTA_DESTINO = r'G:\Meu Drive\PROJETOS\SINAPSE\db_lookerstudio'  # use 'r' para evitar problemas com barra invertida
# -------------------------------- #

def exportar_csv():
    print('[...] Conectando ao banco...')
    conn = mysql.connector.connect(**DB_CONFIG)
    df = pd.read_sql(f'SELECT * FROM {TABELA}', conn)
    conn.close()

    caminho_completo = os.path.join(PASTA_DESTINO, NOME_ARQUIVO)
    df.to_csv(caminho_completo, index=False, encoding='utf-8')
    print(f'[✔] CSV exportado para:\n{caminho_completo} ({len(df)} linhas)')

if __name__ == '__main__':
    exportar_csv()
