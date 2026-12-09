const euros = new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: 'EUR',
});

/** Shows a whole number of cents as euros, such as €285.00. */
export function formatCents(cents: number): string {
    return euros.format(cents / 100);
}
