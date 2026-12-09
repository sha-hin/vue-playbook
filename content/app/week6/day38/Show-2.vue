<script setup lang="ts">
import { Deferred, Head, Link, setLayoutProps } from '@inertiajs/vue3';
import { computed } from 'vue';
import { Badge } from '@/components/ui/badge';
import { nightsBetween, nightsLabel } from '@/lib/dates';
import { formatCents } from '@/lib/money';
import { edit, index, show } from '@/routes/bookings';
import type { Booking } from '@/types';

const { booking, roomStays } = defineProps<{
    booking: Booking;
    /** The room's next stays after this one; sent after the page, so absent until then. */
    roomStays?: Booking[];
}>();

// The breadcrumb names the guest, so it is set from the props, which defineOptions cannot read.
setLayoutProps({
    breadcrumbs: [
        { title: 'Bookings', href: index() },
        { title: booking.guest, href: show(booking.id) },
    ],
});

const nights = computed((): number =>
    nightsBetween(booking.checkIn, booking.checkOut),
);
</script>

<template>
    <Head :title="booking.guest" />

    <div class="max-w-xl p-4">
        <div class="mb-4 flex items-center gap-3">
            <h1 class="text-xl font-semibold">{{ booking.guest }}</h1>
            <Badge variant="secondary">{{ booking.status }}</Badge>
        </div>

        <dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt class="text-muted-foreground">Room</dt>
            <dd>{{ booking.room }}</dd>
            <dt class="text-muted-foreground">Arrives</dt>
            <dd>
                <time :datetime="booking.checkIn">{{ booking.checkIn }}</time>
            </dd>
            <dt class="text-muted-foreground">Leaves</dt>
            <dd>
                <time :datetime="booking.checkOut">{{ booking.checkOut }}</time>
            </dd>
            <dt class="text-muted-foreground">Stay</dt>
            <dd>{{ nightsLabel(nights) }}</dd>
            <dt class="text-muted-foreground">Nightly rate</dt>
            <dd>{{ formatCents(booking.nightlyRateCents) }}</dd>
        </dl>

        <section class="mt-8">
            <h2 class="mb-2 font-medium">Next in {{ booking.room }}</h2>
            <Deferred data="roomStays">
                <template #fallback>
                    <p class="text-sm text-muted-foreground">Loading…</p>
                </template>

                <p
                    v-if="roomStays?.length === 0"
                    class="text-sm text-muted-foreground"
                >
                    Nothing booked after this stay.
                </p>
                <ul v-else class="space-y-1 text-sm">
                    <li v-for="stay in roomStays" :key="stay.id">
                        <Link
                            :href="show(stay.id)"
                            class="underline-offset-4 hover:underline"
                        >
                            {{ stay.guest }}
                        </Link>
                        <span class="text-muted-foreground">
                            from
                            <time :datetime="stay.checkIn">{{
                                stay.checkIn
                            }}</time>
                        </span>
                    </li>
                </ul>
            </Deferred>
        </section>

        <div class="mt-6 flex gap-4 text-sm">
            <Link
                :href="edit(booking.id)"
                class="underline-offset-4 hover:underline"
            >
                Edit
            </Link>
            <Link :href="index()" class="underline-offset-4 hover:underline">
                Back to the bookings
            </Link>
        </div>
    </div>
</template>
