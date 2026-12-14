<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'status' => $this->status,
            'has_pending_change' => $this->whenHas('has_pending_change'),
            'can_request_change' => $this->whenHas('has_pending_change', fn () => ! $this->has_pending_change
                && $this->status === 'confirmed'
                && $this->checked_in_at === null
                && $this->consultation_started_at === null
                && $this->start_at->isFuture()),
            'booking_source' => $this->booking_source,
            'duration_minutes' => $this->duration_minutes,
            'start_at' => $this->start_at
                ->setTimezone('Africa/Casablanca')->toIso8601String(),
            'end_at' => $this->end_at
                ->setTimezone('Africa/Casablanca')->toIso8601String(),
            'checked_in_at' => $this->checked_in_at
                ?->setTimezone('Africa/Casablanca')->toIso8601String(),
            'consultation_started_at' => $this->consultation_started_at
                ?->setTimezone('Africa/Casablanca')->toIso8601String(),
            'consultation_ended_at' => $this->consultation_ended_at
                ?->setTimezone('Africa/Casablanca')->toIso8601String(),
            'patient' => $this->whenLoaded('patient', fn () =>
                $this->patient->only(['id', 'first_name', 'last_name', 'phone'])
            ),
            'service' => $this->whenLoaded('service', fn () =>
                $this->service->only(['id', 'name'])
            ),
            'dentist' => $this->whenLoaded('dentist', fn () =>
                $this->dentist->only(['id', 'name'])
            ),
            'notes' => $this->when(
                $this->resource->relationLoaded('statusHistory'),
                fn () => $this->notes,
            ),
            'status_history' => $this->whenLoaded('statusHistory', fn () =>
                $this->statusHistory->map(fn ($entry): array => [
                    'old_status' => $entry->old_status,
                    'new_status' => $entry->new_status,
                    'changed_by' => $entry->changed_by,
                    'note' => $entry->note,
                    'created_at' => $entry->created_at
                        ->setTimezone('Africa/Casablanca')->toIso8601String(),
                ])
            ),
        ];
    }
}
