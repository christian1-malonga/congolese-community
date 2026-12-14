from rest_framework.pagination import PageNumberPagination


class OptionalPageNumberPagination(PageNumberPagination):
    """Paginate only when the client asks for it with ``?page=`` (or ``?page_size=``).

    Existing frontend calls keep receiving plain arrays, while large lists can be
    fetched page by page: ``/api/news/?page=2&page_size=10``.
    """

    page_size_query_param = 'page_size'
    max_page_size = 100

    def paginate_queryset(self, queryset, request, view=None):
        if self.page_query_param not in request.query_params and self.page_size_query_param not in request.query_params:
            return None
        return super().paginate_queryset(queryset, request, view)
