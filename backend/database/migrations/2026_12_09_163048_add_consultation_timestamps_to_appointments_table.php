<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
{
    Schema::table('appointments', function (Blueprint $table) {
        $table->dateTime('checked_in_at')->nullable();
        $table->dateTime('consultation_started_at')->nullable();
        $table->dateTime('consultation_ended_at')->nullable();
    });
}

public function down(): void
{
    Schema::table('appointments', function (Blueprint $table) {
        $table->dropColumn([
            'checked_in_at',
            'consultation_started_at',
            'consultation_ended_at',
        ]);
    });
}
};
