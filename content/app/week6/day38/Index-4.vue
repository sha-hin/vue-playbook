<script setup lang="ts">
import { Head, InfiniteScroll, Link, router, usePoll } from '@inertiajs/vue3';
import { ref, watch } from 'vue';
import { Badge } from '@/components/ui/badge';
import type { BadgeVariants } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { nightsBetween, nightsLabel } from '@/lib/dates';
import { formatCents } from '@/lib/money';
import { create, index, show } from '@/routes/bookings';
import type { Booking, BookingStatus } from '@/types';

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Bookings', href: index() }],
    },
});

const props = defineProps<{
    /** One page of bookings at a time, merged into the list as it scrolls. */
    bookings: { data: Booking[]; meta: { total: number } };
    /** The status the list shows, or null for every booking. */
    status: BookingStatus | null;
}>();

// The select's own value: '' stands for every status.
const status = ref<BookingStatus | ''>(props.status ?? '');

// A new status asks the server for the list again, keeping this page's state and scroll position, and
// replaces the history entry, so Back leaves the list instead of stepping through each filter. Only the
// two props the filter changes are sent back, and the bookings loaded so far are replaced, not added to.
watch(status, (value) => {
    router.get(index(), value === '' ? {} : { status: value }, {
        only: ['bookings', 'status'],
        reset: ['bookings'],
        preserveState: true,
        preserveScroll: true,
        replace: true,
    });
});

// While the list is open, the sidebar's count of pending bookings is asked for again every 30 seconds.
// Polling stops when the page is left, and slows down while the browser tab is in the background.
usePoll(30_000, { only: ['pendingBookings'] });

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
        <div class="mb-4 flex items-center gap-2 text-sm">
            <label for="status">Status</label>
            <select
                id="status"
                v-model="status"
                class="rounded-md border bg-background px-2 py-1"
            >
                <option value="">All</option>
                <option value="confirmed">Confirmed</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
            </select>
            <Button as-child class="ml-auto">
                <Link :href="create()">New booking</Link>
            </Button>
        </div>
        <InfiniteScroll data="bookings" items-element="#booking-rows" only-next>
            <table class="w-full text-left text-sm">
                <caption class="mb-2 text-left text-muted-foreground">
                    {{ bookings.meta.total }}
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
                <tbody id="booking-rows">
                    <tr
                        v-for="booking in bookings.data"
                        :key="booking.id"
                        class="border-b"
                    >
                        <th scope="row" class="py-2 font-medium">
                            <Link
                                :href="show(booking.id)"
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

            <template #loading>
                <p class="py-4 text-center text-sm text-muted-foreground">
                    Loading more bookings…
                </p>
            </template>
        </InfiniteScroll>
    </div>
</template>
