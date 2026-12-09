<script setup lang="ts">
import { Head, setLayoutProps, useForm } from '@inertiajs/vue3';
import { computed } from 'vue';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { nightsBetween, nightsLabel } from '@/lib/dates';
import { edit, index, show, update } from '@/routes/bookings';
import type { Booking } from '@/types';

const { booking } = defineProps<{
    booking: Booking;
    rooms: string[];
}>();

setLayoutProps({
    breadcrumbs: [
        { title: 'Bookings', href: index() },
        { title: booking.guest, href: show(booking.id) },
        { title: 'Edit', href: edit(booking.id) },
    ],
});

// The form's own copy of the fields, starting from the booking. The type of each field comes from
// these starting values, so form.guest is a string and form.errors.guest names a real field.
const form = useForm({
    guest: booking.guest,
    room: booking.room,
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
});

// While a date is empty or the days are the wrong way round, there is no stay to count.
const stay = computed((): string | null => {
    if (form.checkIn === '' || form.checkOut === '') {
        return null;
    }

    const nights = nightsBetween(form.checkIn, form.checkOut);

    return nights > 0 ? nightsLabel(nights) : null;
});

function submit(): void {
    form.submit(update(booking.id), { preserveScroll: true });
}
</script>

<template>
    <Head :title="`Edit ${booking.guest}`" />

    <div class="max-w-xl p-4">
        <h1 class="mb-6 text-xl font-semibold">Edit booking</h1>

        <form class="space-y-6" @submit.prevent="submit">
            <div class="grid gap-2">
                <Label for="guest">Guest</Label>
                <Input
                    id="guest"
                    v-model="form.guest"
                    required
                    autocomplete="off"
                />
                <InputError :message="form.errors.guest" />
            </div>

            <div class="grid gap-2">
                <Label for="room">Room</Label>
                <select
                    id="room"
                    v-model="form.room"
                    required
                    class="h-9 rounded-md border bg-background px-3 text-sm"
                >
                    <option v-for="room in rooms" :key="room" :value="room">
                        {{ room }}
                    </option>
                </select>
                <InputError :message="form.errors.room" />
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div class="grid gap-2">
                    <Label for="checkIn">Arrives</Label>
                    <Input
                        id="checkIn"
                        v-model="form.checkIn"
                        type="date"
                        required
                    />
                    <InputError :message="form.errors.checkIn" />
                </div>
                <div class="grid gap-2">
                    <Label for="checkOut">Leaves</Label>
                    <Input
                        id="checkOut"
                        v-model="form.checkOut"
                        type="date"
                        required
                    />
                    <InputError :message="form.errors.checkOut" />
                </div>
            </div>

            <p v-if="stay" class="text-sm text-muted-foreground">{{ stay }}</p>

            <div class="flex items-center gap-4">
                <Button
                    type="submit"
                    :disabled="form.processing || !form.isDirty"
                >
                    Save changes
                </Button>
                <p v-if="form.isDirty" class="text-sm text-muted-foreground">
                    Unsaved changes
                </p>
            </div>
        </form>
    </div>
</template>
