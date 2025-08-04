import mysql.connector

# Conexão com o banco
config = {
    'host': 'pjt_sinapse.mysql.dbaas.com.br',
    'user': 'pjt_sinapse',
    'password': 'PjtSinapse@25',
    'database': 'pjt_sinapse'
}

conn = mysql.connector.connect(**config)
cursor = conn.cursor()

# Consulta: pega todas as imagens com CTRC
query = "SELECT CTRC, IMAGEM_PALLET FROM CTRCS_DO_DIA WHERE IMAGEM_PALLET IS NOT NULL"
cursor.execute(query)

# Exibe os resultados
for ctrc, imagem_base64 in cursor.fetchall():
    print(f"\n===== CTRC: {ctrc} =====")
    print(imagem_base64)

# Fecha conexão
cursor.close()
conn.close()
