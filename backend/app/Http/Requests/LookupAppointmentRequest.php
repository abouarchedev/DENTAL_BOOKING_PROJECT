<?php

namespace App\Http\Requests;

use App\Support\PhoneNumber;
use Illuminate\Foundation\Http\FormRequest;

class LookupAppointmentRequest extends FormRequest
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
            'reference' => ['required', 'string', 'regex:/^[A-Za-z0-9]{32}$/D'],
            'phone' => ['required', 'string', PhoneNumber::RULE],
        ];
    }
}