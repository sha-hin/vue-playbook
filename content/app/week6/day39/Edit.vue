<script setup lang="ts">
import { Head, setLayoutProps, useForm, useHttp } from '@inertiajs/vue3';
import { watchDebounced } from '@vueuse/core';
import { ref } from 'vue';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { availability, edit, index, show, update } from '@/routes/bookings';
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

// A request that is not a visit: it answers JSON, and the page stays as it is. It has its own
// processing state, response and errors, apart from the form's.
const check = useHttp<Record<string, never>, { available: boolean }>();

// The answer to the last check that finished; null before one, and while the days cannot be checked.
const available = ref<boolean | null>(null);

// True when the server could not answer: a network error or a status other than 2xx and 422. A 422,
// a room or days it cannot check, fills check.errors instead.
const checkFailed = ref(false);

// Asked for half a second after the last change to the room or the days. A new check cancels one
// still running, which is not a failure. A failed check is shown, not hidden: saving validates the
// form anyway, so the only loss is the early warning.
watchDebounced(
    () => [form.room, form.checkIn, form.checkOut],
    () => {
        available.value = null;
        checkFailed.value = false;

        if (form.checkIn === '' || form.checkOut <= form.checkIn) {
            return;
        }

        check
            .get(
                availability.url({
                    query: {
                        room: form.room,
                        checkIn: form.checkIn,
                        checkOut: form.checkOut,
                        except: booking.id,
                    },
                }),
            )
            .then((answer) => {
                available.value = answer?.available ?? null;
            })
            .catch((error: unknown) => {
                if (
                    error instanceof Error &&
                    error.name === 'HttpCancelledError'
                ) {
                    return;
                }

                checkFailed.value = true;
                console.error('The room check failed:', error);
            });
    },
    { debounce: 500 },
);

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

            <p
                v-if="check.processing"
                class="text-sm text-muted-foreground"
                aria-live="polite"
            >
                Checking the room…
            </p>
            <p
                v-else-if="checkFailed || check.hasErrors"
                class="text-sm text-red-600 dark:text-red-500"
                aria-live="polite"
            >
                The room could not be checked. Saving will still check it.
            </p>
            <p
                v-else-if="available === false"
                class="text-sm text-red-600 dark:text-red-500"
                aria-live="polite"
            >
                The room is already booked for some of these nights.
            </p>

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
