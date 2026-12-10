<?php

namespace App\Support;

class PhoneNumber
{
    public const RULE = 'regex:/^\+[1-9][0-9]{7,14}$/D';

    public static function normalize(string $phone): string
    {
        $phone = preg_replace('/[\s().-]+/', '', $phone);

        if (str_starts_with($phone, '00')) {
            return '+'.substr($phone, 2);
        }

        if (preg_match('/^0[0-9]{9}$/D', $phone)) {
            return '+212'.substr($phone, 1);
        }

        return $phone;
    }
}