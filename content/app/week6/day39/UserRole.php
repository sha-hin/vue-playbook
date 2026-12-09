<?php

namespace App\Enums;

enum UserRole: string
{
    /** Takes bookings and changes them. */
    case Staff = 'staff';

    /** Does what staff do, and also confirms and cancels bookings. */
    case Manager = 'manager';
}
