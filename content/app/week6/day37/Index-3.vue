<script setup lang="ts">
import { Head, Link } from '@inertiajs/vue3';
import { Badge } from '@/components/ui/badge';
import type { BadgeVariants } from '@/components/ui/badge';
import { nightsBetween, nightsLabel } from '@/lib/dates';
import { formatCents } from '@/lib/money';
import type { Booking, BookingStatus } from '@/types';

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Bookings', href: '/bookings' }],
    },
});

defineProps<{
    bookings: Booking[];
}>();

const VARIANTS: Record<BookingStatus, BadgeVariants['variant']> = {
    confirmed: 'default',
    pending: 'secondary',
    cancelled: 'outline',
};

function nights(booking: Booking): number {
    return nightsBetween(booking.checkIn, booking.checkOut);
}

// A cancelled booking costs nothing, so it shows a dash instead of a price.
function totalLabel(booking: Booking): string {
    if (booking.status === 'cancelled') {
        return '—';
    }

    return formatCents(nights(booking) * booking.nightlyRateCents);
}
</script>

<template>
    <Head title="Bookings" />

    <div class="p-4">
        <table class="w-full text-left text-sm">
            <caption class="mb-2 text-left text-muted-foreground">
                {{ bookings.length }}
                bookings, in the order guests arrive
            </caption>
            <thead>
                <tr class="border-b">
                    <th scope="col" class="py-2">Guest</th>
                    <th scope="col">Room</th>
                    <th scope="col">Arrives</th>
                    <th scope="col">Stay</th>
                    <th scope="col">Status</th>
                    <th scope="col" class="text-right">Total</th>
                </tr>
            </thead>
            <tbody>
                <tr
                    v-for="booking in bookings"
                    :key="booking.id"
                    class="border-b"
                >
                    <th scope="row" class="py-2 font-medium">
                        <Link
                            :href="`/bookings/${booking.id}`"
                            prefetch
                            class="underline-offset-4 hover:underline"
                        >
                            {{ booking.guest }}
                        </Link>
                    </th>
                    <td>{{ booking.room }}</td>
                    <td>
                        <time :datetime="booking.checkIn">{{
                            booking.checkIn
                        }}</time>
                    </td>
                    <td>{{ nightsLabel(nights(booking)) }}</td>
                    <td>
                        <Badge :variant="VARIANTS[booking.status]">
                            {{ booking.status }}
                        </Badge>
                    </td>
                    <td class="text-right">{{ totalLabel(booking) }}</td>
                </tr>
            </tbody>
        </table>
    </div>
</template>
