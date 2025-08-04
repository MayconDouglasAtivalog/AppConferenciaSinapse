<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');


parse_str($argv[1] ?? '', $_POST);

if (!isset($_POST['ctrc'])) {
    echo json_encode(["sucesso" => false, "erro" => "CTRC não informado"]);
    exit;
}

$ctrc = $_POST['ctrc'];

$host = 'pjt_sinapse.mysql.dbaas.com.br';
$db = 'pjt_sinapse';
$user = 'pjt_sinapse';
$pass = 'PjtSinapse@25';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $stmt = $pdo->prepare("UPDATE CTRCS_DO_DIA SET STATUS = 1 WHERE CTRC = ?");
    $stmt->execute([$ctrc]);

    echo json_encode(["sucesso" => true]);

} catch (PDOException $e) {
    echo json_encode(["sucesso" => false, "erro" => $e->getMessage()]);
}
