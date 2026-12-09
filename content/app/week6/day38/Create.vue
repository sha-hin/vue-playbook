<script setup lang="ts">
import { Form, Head } from '@inertiajs/vue3';
import InputError from '@/components/InputError.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { create, index, store } from '@/routes/bookings';

defineOptions({
    layout: {
        breadcrumbs: [
            { title: 'Bookings', href: index() },
            { title: 'New booking', href: create() },
        ],
    },
});

defineProps<{
    rooms: string[];
}>();
</script>

<template>
    <Head title="New booking" />

    <div class="max-w-xl p-4">
        <h1 class="mb-6 text-xl font-semibold">New booking</h1>

        <Form
            v-bind="store.form()"
            class="space-y-6"
            v-slot="{ errors, processing }"
        >
            <div class="grid gap-2">
                <Label for="guest">Guest</Label>
                <Input id="guest" name="guest" required autocomplete="off" />
                <InputError :message="errors.guest" />
            </div>

            <div class="grid gap-2">
                <Label for="room">Room</Label>
                <select
                    id="room"
                    name="room"
                    required
                    class="h-9 rounded-md border bg-background px-3 text-sm"
                >
                    <option v-for="room in rooms" :key="room" :value="room">
                        {{ room }}
                    </option>
                </select>
                <InputError :message="errors.room" />
            </div>

            <div class="grid grid-cols-2 gap-4">
                <div class="grid gap-2">
                    <Label for="checkIn">Arrives</Label>
                    <Input id="checkIn" name="checkIn" type="date" required />
                    <InputError :message="errors.checkIn" />
                </div>
                <div class="grid gap-2">
                    <Label for="checkOut">Leaves</Label>
                    <Input id="checkOut" name="checkOut" type="date" required />
                    <InputError :message="errors.checkOut" />
                </div>
            </div>

            <Button type="submit" :disabled="processing">Create booking</Button>
        </Form>
    </div>
</template>
