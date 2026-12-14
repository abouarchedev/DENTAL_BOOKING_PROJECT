<?php

use App\Services\BookingService;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

require __DIR__.'/../../vendor/autoload.php';
$app = require __DIR__.'/../../bootstrap/app.php';
$app->make(Kernel::class)->bootstrap();

if (! $app->environment('testing') || config('database.default') !== 'mysql'
    || ! in_array(DB::connection()->getDatabaseName(), ['dental_testing', 'dental_rebuild_tests'], true)) {
    throw new RuntimeException('Booking worker requires the disposable integration database.');
}

echo "ready\n";
flush();

try {
    $app->make(BookingService::class)->bookOnline([
        'service_id' => (int) $argv[1],
        'start_at' => $argv[2],
        'first_name' => 'Patient',
        'last_name' => 'Démo',
        'phone' => '+212612345678',
    ]);
    echo "201\n";
} catch (HttpExceptionInterface $exception) {
    echo $exception->getStatusCode()."\n";
}
