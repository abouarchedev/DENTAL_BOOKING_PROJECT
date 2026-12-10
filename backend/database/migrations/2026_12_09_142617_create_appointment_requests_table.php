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
    Schema::create('appointment_requests', function (Blueprint $table) {
        $table->id();
        $table->foreignId('appointment_id')
            ->constrained()
            ->restrictOnDelete();

        $table->enum('type', ['cancellation', 'reschedule']);
        $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
        $table->dateTime('requested_start_at')->nullable();
        $table->text('reason')->nullable();

        $table->foreignId('resolved_by')
            ->nullable()
            ->constrained('users')
            ->nullOnDelete();

        $table->dateTime('resolved_at')->nullable();
        $table->timestamps();

        $table->index(['appointment_id', 'status']);
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('appointment_requests');
    }
};
