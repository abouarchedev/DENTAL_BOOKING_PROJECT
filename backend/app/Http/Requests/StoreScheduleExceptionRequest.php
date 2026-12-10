<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreScheduleExceptionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isClosed = $this->boolean('is_closed');
        $uniqueDate = Rule::unique('schedule_exceptions', 'exception_date');
        if ($exception = $this->route('scheduleException')) {
            $uniqueDate->ignore($exception);
        }

        return [
            'exception_date' => [
                'required',
                'date_format:Y-m-d',
                $uniqueDate,
            ],
            'is_closed' => ['required', 'boolean'],
            'start_time' => [
                Rule::requiredIf(! $isClosed),
                Rule::prohibitedIf($isClosed),
                'nullable',
                'date_format:H:i:s',
            ],
            'end_time' => [
                Rule::requiredIf(! $isClosed),
                Rule::prohibitedIf($isClosed),
                'nullable',
                'date_format:H:i:s',
                'after:start_time',
            ],
            'reason' => ['nullable', 'string', 'max:255'],
        ];
    }
}
