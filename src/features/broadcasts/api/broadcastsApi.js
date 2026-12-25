import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
export const isObjectId = (id) => OBJECT_ID.test(String(id));
const idPath = (id) => {
  if (!isObjectId(id)) throw new Error('Invalid id');
  return encodeURIComponent(id);
};

// The server waits for Telegram, which may first download the picture (up to 30 s).
const SEND_TIMEOUT_MS = 35_000;

const unwrap = (res) => res?.data ?? null;
const unwrapPage = (res) => ({
  items: Array.isArray(res?.data) ? res.data : [],
  pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
});

const api = baseApi.enhanceEndpoints({ addTagTypes: ['Broadcast', 'PlayerActivity'] });
const LIST = { type: 'Broadcast', id: 'LIST' };

/**
 * Telegram messages from the super admin (backend:
 * routes/v1/app/broadcast.route.js and POST /app/user/:id/message; both
 * super admin only). Content: { title, message, imageUrl? or videoFileId?, buttons? }.
 */
export const broadcastsApi = api.injectEndpoints({
  endpoints: (build) => ({
    /** GET /app/broadcast — newest first. */
    listBroadcasts: build.query({
      query: ({ page = 1, limit = 20, status } = {}) => ({
        url: '/app/broadcast',
        params: { page, limit, ...(status ? { status } : {}) }
      }),
      transformResponse: unwrapPage,
      providesTags: [LIST]
    }),

    /** One broadcast and its progress: recipients, sent, blocked, failed. */
    getBroadcast: build.query({
      query: (id) => `/app/broadcast/${idPath(id)}`,
      transformResponse: unwrap,
      providesTags: (_r, _e, id) => [{ type: 'Broadcast', id }],
      // Keep its row in the loaded lists the same as the detail.
      async onQueryStarted(_id, { dispatch, getState, queryFulfilled }) {
        try {
          const { data: fresh } = await queryFulfilled;
          for (const { endpointName, originalArgs } of api.util.selectInvalidatedBy(getState(), [LIST])) {
            if (endpointName !== 'listBroadcasts') continue;
            dispatch(
              broadcastsApi.util.updateQueryData('listBroadcasts', originalArgs, (list) => {
                const i = list.items.findIndex((b) => b._id === fresh._id);
                if (i >= 0) list.items[i] = fresh;
              })
            );
          }
        } catch {
          /* shown where the query is used */
        }
      }
    }),

    /**
     * Who got it and who did not, in the order it was sent. `status` is
     * 'sent' | 'blocked' | 'failed'; `search` a Telegram id, or the start of
     * a username or first name.
     */
    listBroadcastPlayers: build.query({
      query: ({ id, page = 1, limit = 10, status, search }) => ({
        url: `/app/broadcast/${idPath(id)}/players`,
        params: { page, limit, ...(status ? { status } : {}), ...(search ? { search } : {}) }
      }),
      transformResponse: unwrapPage
    }),

    /**
     * Starts sending to every player who is not banned. Repeating the same
     * `idempotencyKey` returns the broadcast already started. Refreshed on
     * failure too: after a lost answer it may have started.
     */
    startBroadcast: build.mutation({
      query: (body) => ({ url: '/app/broadcast', method: 'POST', body }),
      transformResponse: unwrap,
      invalidatesTags: [LIST]
    }),

    /** Stops sending to the players who have not received it yet. */
    cancelBroadcast: build.mutation({
      query: (id) => ({ url: `/app/broadcast/${idPath(id)}/cancel`, method: 'POST' }),
      transformResponse: unwrap,
      // On failure too: it had probably just finished.
      invalidatesTags: (_r, _e, id) => [LIST, { type: 'Broadcast', id }]
    }),

    /** Sends one player a message; answers once Telegram has accepted it. */
    sendPlayerMessage: build.mutation({
      query: ({ id, body }) => ({ url: `/app/user/${idPath(id)}/message`, method: 'POST', body, timeout: SEND_TIMEOUT_MS }),
      transformResponse: unwrap,
      invalidatesTags: (_r, _e, { id }) => [{ type: 'PlayerActivity', id }],
      async onQueryStarted({ body }, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(broadcastsApi.util.upsertQueryData('lastPlayerMessage', undefined, body));
        } catch {
          /* shown in the dialog */
        }
      }
    }),

    /** Content of the last message sent to one player from this tab, to reuse it. Not on the server; gone after a reload or sign-out. */
    lastPlayerMessage: build.query({
      queryFn: () => ({ data: null }),
      keepUnusedDataFor: Infinity
    })
  })
});

export const {
  useListBroadcastsQuery,
  useGetBroadcastQuery,
  useListBroadcastPlayersQuery,
  useStartBroadcastMutation,
  useCancelBroadcastMutation,
  useLastPlayerMessageQuery,
  useSendPlayerMessageMutation
} = broadcastsApi;
