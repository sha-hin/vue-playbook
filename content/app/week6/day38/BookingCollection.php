<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\ResourceCollection;

/**
 * One page of bookings for the list. Infinite scroll needs only the total next to the bookings: Inertia
 * reads the pages from the paginator itself, so the links and meta Laravel adds by default stay out.
 */
class BookingCollection extends ResourceCollection
{
    /**
     * The resource that this resource collects.
     *
     * @var string
     */
    public $collects = BookingResource::class;

    /**
     * Customize the pagination information for the resource.
     *
     * @param  array<string, mixed>  $paginated
     * @param  array<string, mixed>  $default
     * @return array<string, mixed>
     */
    public function paginationInformation(Request $request, array $paginated, array $default): array
    {
        return ['meta' => ['total' => $paginated['total']]];
    }
}
