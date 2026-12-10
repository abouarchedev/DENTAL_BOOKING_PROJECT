<?php

namespace App\Http\Requests;

class SubmitAppointmentChangeRequest extends LookupAppointmentRequest
{
    public function rules(): array
    {
        return parent::rules() + [
            'reason' => ['nullable', 'string', 'max:1000'],
            'requested_start_at' => $this->routeIs('appointment-requests.reschedule')
                ? ['nullable', 'date_format:Y-m-d\TH:i:sP']
                : ['prohibited'],
        ];
    }
}