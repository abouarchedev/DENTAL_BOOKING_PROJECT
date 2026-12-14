<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\Service;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

class PatientAccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_profile_changes_are_own_account_only_and_password_changes_require_the_current_password(): void
    {
        $user = User::factory()->create([
            'role' => 'patient',
            'is_active' => true,
            'password' => 'original-password',
        ]);
        $this->withHeader('Origin', config('app.url'))->actingAs($user);

        $this->patchJson('/api/me/profile', ['name' => 'Nom Démo', 'role' => 'admin'])
            ->assertOk()->assertJsonPath('name', 'Nom Démo')->assertJsonPath('role', 'patient');

        $details = ['password' => 'new-fictional-password', 'password_confirmation' => 'new-fictional-password'];
        $this->putJson('/api/me/password', $details + ['current_password' => 'incorrect'])
            ->assertUnprocessable()->assertJsonValidationErrors('current_password');
        $this->putJson('/api/me/password', $details + ['current_password' => 'original-password'])->assertNoContent();
        $this->assertTrue(Hash::check($details['password'], $user->fresh()->password));
    }

    public function test_only_an_administrator_can_manage_non_admin_accounts(): void
    {
        $admin = User::factory()->create(['role' => 'admin', 'is_active' => true]);
        $dentist = User::factory()->create(['role' => 'dentist', 'is_active' => true]);

        $this->actingAs($dentist)->getJson('/api/admin/users')->assertForbidden();
        $this->actingAs($admin)->getJson('/api/admin/users?role=dentist')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonMissingPath('data.0.password');
        $this->patchJson("/api/admin/users/{$admin->id}", ['is_active' => false])->assertForbidden();
        $this->patchJson("/api/admin/users/{$dentist->id}", ['is_active' => false])
            ->assertOk()->assertJsonPath('is_active', false);
        $this->actingAs($dentist->fresh())->getJson('/api/admin/dashboard')->assertForbidden();
    }

    public function test_reset_link_uses_the_frontend_and_the_token_can_only_be_used_once(): void
    {
        Notification::fake();
        $user = User::factory()->create(['role' => 'patient', 'is_active' => true]);
        $token = null;

        $this->postJson('/api/forgot-password', ['email' => $user->email])->assertAccepted();
        $this->postJson('/api/forgot-password', ['email' => 'unknown@example.test'])->assertAccepted();

        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user, &$token): bool {
            $token = $notification->token;
            $url = $notification->toMail($user)->actionUrl;

            return str_starts_with($url, config('app.frontend_url').'/reset-password#');
        });

        $payload = [
            'email' => $user->email,
            'token' => $token,
            'password' => 'new-fictional-password',
            'password_confirmation' => 'new-fictional-password',
        ];
        $this->postJson('/api/reset-password', $payload)->assertOk();
        $this->assertTrue(Hash::check($payload['password'], $user->fresh()->password));
        $this->postJson('/api/reset-password', $payload)->assertUnprocessable();
    }

    public function test_registration_rejects_privilege_escalation_and_preserves_legacy_ownership(): void
    {
        $legacy = Patient::create([
            'first_name' => 'Samira',
            'last_name' => 'Démo',
            'phone' => '+212612345678',
        ]);
        $form = [
            'first_name' => $legacy->first_name,
            'last_name' => $legacy->last_name,
            'phone' => $legacy->phone,
            'email' => 'samira@example.test',
            'password' => 'long-fictional-password',
            'password_confirmation' => 'long-fictional-password',
        ];
        $this->withHeader('Origin', config('app.url'));
        $this->postJson('/api/register', $form + ['role' => 'dentist'])
            ->assertUnprocessable()->assertJsonValidationErrors('role');
        $this->assertDatabaseCount('users', 0);

        $this->postJson('/api/register', $form)
            ->assertCreated()->assertJsonPath('role', 'patient');
        $user = User::where('email', $form['email'])->sole();
        $this->assertNotSame($legacy->id, $user->patient->id);
        $this->assertNull($legacy->fresh()->user_id);
        $this->getJson('/api/user')->assertOk()->assertJsonPath('id', $user->id);
        $this->getJson('/api/patients')->assertForbidden();
    }

    public function test_patient_appointments_exclude_other_accounts_and_staff_notes(): void
    {
        $service = Service::create([
            'name' => 'Consultation',
            'duration_minutes' => 30,
            'price' => 200,
            'is_active' => true,
        ]);
        $appointments = [];
        foreach (['Samira', 'Nora'] as $name) {
            $user = User::factory()->create(['name' => $name, 'role' => 'patient', 'is_active' => true]);
            $patient = $user->patient()->create([
                'first_name' => $name,
                'last_name' => 'Démo',
                'phone' => '+212612345678',
            ]);
            $appointments[] = [$user, $patient->appointments()->create([
                'reference' => Str::random(32),
                'service_id' => $service->id,
                'start_at' => now()->addDay(),
                'end_at' => now()->addDay()->addMinutes(30),
                'duration_minutes' => 30,
                'status' => 'confirmed',
                'booking_source' => 'manual',
                'notes' => 'Note interne',
            ])];
        }

        $this->getJson('/api/me/appointments')->assertUnauthorized();
        [[$owner, $own], [, $other]] = $appointments;
        $this->actingAs($owner)->getJson('/api/me/appointments')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $own->id)
            ->assertJsonMissing(['id' => $other->id])
            ->assertJsonMissingPath('data.0.notes');

        $this->postJson("/api/me/appointments/{$other->id}/change-requests", ['type' => 'cancellation'])
            ->assertNotFound();
        $this->postJson("/api/me/appointments/{$own->id}/change-requests", ['type' => 'cancellation'])
            ->assertCreated()->assertJsonPath('status', 'pending');
        $this->postJson("/api/me/appointments/{$own->id}/change-requests", ['type' => 'cancellation'])
            ->assertConflict();
        $this->getJson('/api/me/appointments')->assertOk()->assertJsonPath('data.0.has_pending_change', true);
    }
}
