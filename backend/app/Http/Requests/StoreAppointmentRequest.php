<?php

namespace App\Http\Requests;

use App\Support\PhoneNumber;
use Illuminate\Foundation\Http\FormRequest;

class StoreAppointmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $phone = $this->input('phone');

        if (is_string($phone)) {
            $this->merge(['phone' => PhoneNumber::normalize($phone)]);
        }
    }

    public function rules(): array
    {
        return [
            'service_id' => ['required', 'integer', 'min:1'],
            'dentist_id' => ['nullable', 'integer', 'min:1'],
            'start_at' => ['required', 'date_format:Y-m-d\TH:i:sP'],
            'first_name' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', PhoneNumber::RULE],
            'email' => ['nullable', 'email', 'max:255'],
        ];
    }
}
