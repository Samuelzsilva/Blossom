<?php
// salvar.php

// Caminho do arquivo CSV
$arquivo = 'cadastros.csv';

// Pega dados do POST
$nome = trim($_POST['full_name'] ?? '');
$whatsapp = trim($_POST['whatsapp'] ?? '');
$email = trim($_POST['email'] ?? '');

// Função para verificar email duplicado
function emailDuplicado($arquivo, $email) {
    if(!file_exists($arquivo)) return false;
    $lines = file($arquivo, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach($lines as $line) {
        $cols = str_getcsv($line);
        if(isset($cols[2]) && strtolower($cols[2]) === strtolower($email)) {
            return true;
        }
    }
    return false;
}

// Valida dados básicos
if(empty($nome) || empty($whatsapp) || empty($email)) {
    echo "erro";
    exit;
}

// Verifica duplicado
if(emailDuplicado($arquivo, $email)) {
    echo "duplicado";
    exit;
}

// Pega data e hora atual
date_default_timezone_set('America/Sao_Paulo'); // Ajuste para o seu fuso horário
$dataHora = date('d/m/Y H:i:s');

// Salva no CSV
$linha = [$nome, $whatsapp, $email, $dataHora];
$fp = fopen($arquivo, 'a');
fputcsv($fp, $linha);
fclose($fp);

echo "sucesso";
?>