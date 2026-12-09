<script setup lang="ts">
import { Head, Link, setLayoutProps } from '@inertiajs/vue3';
import { Badge } from '@/components/ui/badge';
import { nightsBetween, nightsLabel } from '@/lib/dates';
import { formatCents } from '@/lib/money';
import { show as showBooking } from '@/routes/bookings';
import { index, show } from '@/routes/guests';
import type { Booking } from '@/types';

const { name } = defineProps<{
    name: string;
    bookings: Booking[];
    /** What the stays that are not cancelled cost; null unless the user may see it. */
    spentCents: number | null;
}>();

setLayoutProps({
    breadcrumbs: [
        { title: 'Guests', href: index() },
        { title: name, href: show({ guest: name }) },
    ],
});
</script>

<template>
    <Head :title="name" />

    <div class="max-w-2xl p-4">
        <h1 class="text-xl font-semibold">{{ name }}</h1>
        <p
            v-if="spentCents !== null"
            class="mt-1 text-sm text-muted-foreground"
        >
            {{ formatCents(spentCents) }} over every stay that was not cancelled
        </p>

        <table class="mt-6 w-full text-left text-sm">
            <caption class="mb-2 text-left text-muted-foreground">
                {{ bookings.length }}
                bookings, the latest first
            </caption>
            <thead>
                <tr class="border-b">
                    <th scope="col" class="py-2">Arrives</th>
                    <th scope="col">Room</th>
                    <th scope="col">Stay</th>
                    <th scope="col">Status</th>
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
                            :href="showBooking(booking.id)"
                            class="underline-offset-4 hover:underline"
                        >
                            <time :datetime="booking.checkIn">{{
                                booking.checkIn
                            }}</time>
                        </Link>
                    </th>
                    <td>{{ booking.room }}</td>
                    <td>
                        {{
                            nightsLabel(
                                nightsBetween(
                                    booking.checkIn,
                                    booking.checkOut,
                                ),
                            )
                        }}
                    </td>
                    <td>
                        <Badge variant="secondary">{{ booking.status }}</Badge>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>
