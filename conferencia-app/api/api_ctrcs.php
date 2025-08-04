<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');

$host = 'pjt_sinapse.mysql.dbaas.com.br';
$db = 'pjt_sinapse';
$user = 'pjt_sinapse';
$pass = 'PjtSinapse@25';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Agora incluindo o campo RISCO
    $stmt = $pdo->query("SELECT CTRC, QTD_VOL, REMETENTE, DESTINATARIO, NF, VALOR_MERCADORIA, RISCO FROM CTRCS_DO_DIA WHERE STATUS = 0");
    $dados = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode($dados);

} catch (PDOException $e) {
    echo json_encode(["erro" => $e->getMessage()]);
}
