// Builds the pagination info that every "GET all" response includes
export function buildPagination(total: number, page: number, limit: number) {
    return {
        total,                               // total number of records
        page,                                // current page
        limit,                               // records per page
        totalPages: Math.ceil(total / limit) // total number of pages
    };
}
