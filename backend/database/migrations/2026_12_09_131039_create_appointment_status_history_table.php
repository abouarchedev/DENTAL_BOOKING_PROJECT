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
    Schema::create('appointment_status_history', function (Blueprint $table) {
        $statuses = ['confirmed', 'cancelled', 'completed', 'no_show'];

        $table->id();
        $table->foreignId('appointment_id')
            ->constrained()
            ->restrictOnDelete();

        $table->enum('old_status', $statuses)->nullable();
        $table->enum('new_status', $statuses);
        $table->foreignId('changed_by')
            ->nullable()
            ->constrained('users')
            ->nullOnDelete();

        $table->text('note')->nullable();
        $table->timestamp('created_at')->useCurrent();
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('appointment_status_history');
    }
};
