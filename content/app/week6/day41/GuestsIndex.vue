<script setup lang="ts">
import { Head, Link, router } from '@inertiajs/vue3';
import { watchDebounced } from '@vueuse/core';
import { ref } from 'vue';
import { Input } from '@/components/ui/input';
import { index, show } from '@/routes/guests';

defineOptions({
    layout: {
        breadcrumbs: [{ title: 'Guests', href: index() }],
    },
});

type Guest = {
    name: string;
    stays: number;
    /** The first day of their next stay that is not cancelled, as YYYY-MM-DD, or null. */
    nextStay: string | null;
};

const props = defineProps<{
    guests: Guest[];
    search: string;
}>();

const search = ref(props.search);

// The list follows the search box once typing stops. Only the two props it changes come back, and the
// history entry is replaced, so Back leaves the page instead of stepping through each letter.
watchDebounced(
    search,
    (value) => {
        router.get(index(), value === '' ? {} : { search: value }, {
            only: ['guests', 'search'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    },
    { debounce: 300 },
);
</script>

<template>
    <Head title="Guests" />

    <div class="p-4">
        <div class="mb-4 grid max-w-sm gap-2 text-sm">
            <label for="search">Search by name</label>
            <Input id="search" v-model="search" type="search" />
        </div>

        <p v-if="guests.length === 0" class="text-sm text-muted-foreground">
            No guest matches “{{ search }}”.
        </p>
        <table v-else class="w-full text-left text-sm">
            <caption class="mb-2 text-left text-muted-foreground">
                {{ guests.length }}
                guests, by name
            </caption>
            <thead>
                <tr class="border-b">
                    <th scope="col" class="py-2">Guest</th>
                    <th scope="col">Stays</th>
                    <th scope="col">Next stay</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="guest in guests" :key="guest.name" class="border-b">
                    <th scope="row" class="py-2 font-medium">
                        <Link
                            :href="show({ guest: guest.name })"
                            class="underline-offset-4 hover:underline"
                        >
                            {{ guest.name }}
                        </Link>
                    </th>
                    <td>{{ guest.stays }}</td>
                    <td>
                        <time
                            v-if="guest.nextStay"
                            :datetime="guest.nextStay"
                            >{{ guest.nextStay }}</time
                        >
                        <span v-else class="text-muted-foreground">None</span>
                    </td>
                </tr>
            </tbody>
        </table>
    </div>
</template>
