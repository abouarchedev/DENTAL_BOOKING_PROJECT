<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class SaveWorkingHourRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isClosed = $this->boolean('is_closed');

        return [
            'day_of_week' => ['required', 'integer', 'between:1,7'],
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
            'breaks' => ['present', 'array', 'list'],
            'breaks.*' => ['required', 'array:start_time,end_time'],
            'breaks.*.start_time' => ['required', 'date_format:H:i:s'],
            'breaks.*.end_time' => ['required', 'date_format:H:i:s'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $day = $validator->validated();
                $breaks = $day['breaks'];

                if ($this->boolean('is_closed')) {
                    if ($breaks !== []) {
                        $validator->errors()->add(
                            'breaks',
                            'Un jour fermé ne peut pas avoir de pauses.',
                        );
                    }

                    return;
                }

                usort($breaks, fn (array $a, array $b): int =>
                    strcmp($a['start_time'], $b['start_time'])
                );

                $previousEnd = $day['start_time'];

                foreach ($breaks as $break) {
                    if (
                        $break['start_time'] < $previousEnd
                        || $break['end_time'] <= $break['start_time']
                        || $break['end_time'] > $day['end_time']
                    ) {
                        $validator->errors()->add(
                            'breaks',
                            'Les pauses doivent être dans les horaires et sans chevauchement.',
                        );

                        return;
                    }

                    $previousEnd = $break['end_time'];
                }
            },
        ];
    }
}