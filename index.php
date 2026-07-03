<?php
$dataFile = __DIR__ . '/toys.json';

function load_data($file) {
    if (!file_exists($file)) {
        return ['toys' => []];
    }
    $json = file_get_contents($file);
    return json_decode($json, true) ?: ['toys' => []];
}

function save_data($file, $data) {
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
}

function respond($payload) {
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

$action = $_REQUEST['action'] ?? null;
if ($action) {
    header('Content-Type: application/json; charset=utf-8');
    $data = load_data($dataFile);
    $toys = &$data['toys'];

    if ($action === 'get_toys') {
        respond(['success' => true, 'toys' => $toys]);
    }

    if ($action === 'rent') {
        $toyId = intval($_POST['toy_id'] ?? 0);
        $hours = intval($_POST['hours'] ?? 0);
        if ($toyId <= 0 || $hours <= 0) {
            respond(['success' => false, 'message' => 'Durasi sewa harus lebih dari 0 jam.']);
        }
        foreach ($toys as &$toy) {
            if ($toy['id'] === $toyId) {
                if ($toy['status'] === 'rented') {
                    respond(['success' => false, 'message' => 'Mainan ini sedang disewa.']);
                }
                $toy['status'] = 'rented';
                $toy['rented_at'] = time();
                $toy['rented_hours'] = $hours;
                $toy['due_at'] = time() + ($hours * 3600);
                save_data($dataFile, $data);
                respond(['success' => true, 'message' => 'Mainan berhasil disewa.']);
            }
        }
        respond(['success' => false, 'message' => 'Mainan tidak ditemukan.']);
    }

    if ($action === 'return') {
        $toyId = intval($_POST['toy_id'] ?? 0);
        foreach ($toys as &$toy) {
            if ($toy['id'] === $toyId) {
                if ($toy['status'] !== 'rented') {
                    respond(['success' => false, 'message' => 'Mainan ini belum disewa.']);
                }
                $toy['status'] = 'available';
                $toy['rented_at'] = null;
                $toy['rented_hours'] = 0;
                $toy['due_at'] = null;
                save_data($dataFile, $data);
                respond(['success' => true, 'message' => 'Mainan berhasil dikembalikan.']);
            }
        }
        respond(['success' => false, 'message' => 'Mainan tidak ditemukan.']);
    }

    if ($action === 'notifications') {
        $now = time();
        $overdue = [];
        foreach ($toys as $toy) {
            if ($toy['status'] === 'rented' && isset($toy['due_at']) && $toy['due_at'] < $now) {
                $overdue[] = $toy;
            }
        }
        respond(['success' => true, 'overdue' => $overdue]);
    }

    respond(['success' => false, 'message' => 'Aksi tidak dikenal.']);
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Peminjaman Mainan Konstruksi</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <header>
        <div class="container">
            <h1>Peminjaman Mainan Konstruksi</h1>
            <p>Sistem sewa mainan Konstruksi per jam.</p>
        </div>
    </header>
    <main class="container">
        <section class="notifications" id="notifications">
            <h2>Pemberitahuan</h2>
            <div id="notificationContent">...</div>
        </section>
        <section class="toy-list">
            <h2>Daftar Mainan</h2>
            <div id="toyCards" class="cards"></div>
        </section>
    </main>
    <footer>
        <div class="container">Sistem sewa mainan konstruksi per jam</div>
    </footer>
    <script src="script.js"></script>
</body>
</html>
