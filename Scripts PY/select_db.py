import mysql.connector
from mysql.connector import Error
import pandas as pd

db_config = {
    'host': 'pjt_sinapse.mysql.dbaas.com.br',
    'database': 'pjt_sinapse',
    'user': 'pjt_sinapse',
    'password': 'PjtSinapse@25'
}

def consultar_tabela():
    try:
        conn = mysql.connector.connect(**db_config)

        if conn.is_connected():
            print("Conectado ao banco com sucesso.")
            query = "SELECT * FROM CTRCS_DO_DIA"

            df = pd.read_sql(query, conn)
            total = len(df)

            print(f"\nTotal de registros: {total}\n")
            print(df)

            conn.close()
        else:
            print("Falha na conexão com o banco.")

    except Error as e:
        print("Erro de banco:", e)
    except Exception as ex:
        print("Erro geral:", ex)


if __name__ == "__main__":
    consultar_tabela()
