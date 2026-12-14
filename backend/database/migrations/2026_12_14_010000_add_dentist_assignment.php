<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->foreignId('dentist_id')->nullable()->constrained('users')->restrictOnDelete();
            $table->index(['dentist_id', 'start_at']);
        });
    }

    public function down(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->dropForeign(['dentist_id']);
            $table->dropIndex(['dentist_id', 'start_at']);
            $table->dropColumn('dentist_id');
        });
    }
};
