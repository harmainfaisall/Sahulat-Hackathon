function parsePagination(query = {}, defaults = { page: 1, limit: 20, maxLimit: 100 }) {
  const rawPage = Number(query.page);
  const rawLimit = Number(query.limit);
  const maxLimit = defaults.maxLimit || 100;

  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : defaults.page || 1;
  const limit =
    Number.isInteger(rawLimit) && rawLimit >= 1
      ? Math.min(rawLimit, maxLimit)
      : defaults.limit || 20;

  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function buildPaginatedResponse(items, total, page, limit) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    items,
    total,
    page,
    limit,
    totalPages,
  };
}

module.exports = {
  parsePagination,
  buildPaginatedResponse,
};
