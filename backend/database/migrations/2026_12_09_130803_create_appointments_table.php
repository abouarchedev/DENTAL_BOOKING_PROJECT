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
    Schema::create('appointments', function (Blueprint $table) {
        $table->id();
        $table->string('reference', 32)->unique();

        $table->foreignId('patient_id')->constrained()->restrictOnDelete();
        $table->foreignId('service_id')->constrained()->restrictOnDelete();
        $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();

        $table->dateTime('start_at');
        $table->dateTime('end_at');
        $table->unsignedSmallInteger('duration_minutes');

        $table->enum('status', ['confirmed', 'cancelled', 'completed', 'no_show']);
        $table->enum('booking_source', ['online', 'manual']);
        $table->text('notes')->nullable();
        $table->timestamps();

        $table->index(['status', 'start_at']);
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('appointments');
    }
};
