import { baseApi } from '@/shared/api/baseApi';

const OBJECT_ID = /^[0-9a-f]{24}$/i;
const idPath = (id) => {
  if (!OBJECT_ID.test(String(id))) throw new Error('Invalid staff id');
  return encodeURIComponent(id);
};

const unwrap = (res) => res?.data ?? null;
const api = baseApi.enhanceEndpoints({ addTagTypes: ['Staff'] });
const LIST = { type: 'Staff', id: 'LIST' };

/**
 * Super-admin staff management (backend: routes/v1/app/staff.route.js).
 *
 *  GET  /app/staff               list (role / status filters)
 *  POST /app/staff               { email, name } → new *admin*; sign-in details are emailed
 *  POST /app/staff/:id/disable   { reason? }  admins only, never yourself
 *  POST /app/staff/:id/enable                 admins only
 *
 * There is no role change and no admin-initiated password reset: staff
 * recover access themselves with "Forgot password".
 */
export const staffApi = api.injectEndpoints({
  endpoints: (build) => ({
    listStaff: build.query({
      query: ({ page = 1, limit = 20, role, status } = {}) => ({
        url: '/app/staff',
        params: { page, limit, ...(role ? { role } : {}), ...(status ? { status } : {}) },
        cache: 'no-store'
      }),
      transformResponse: (res) => ({
        items: Array.isArray(res?.data) ? res.data : [],
        pagination: res?.meta?.pagination ?? { page: 1, totalPages: 1, totalDocs: 0 }
      }),
      providesTags: [LIST]
    }),

    /** Returns { staff, credentialsEmailSent }. The temporary password never reaches this app. */
    createStaff: build.mutation({
      query: ({ email, name }) => ({ url: '/app/staff', method: 'POST', body: { email, name } }),
      transformResponse: unwrap,
      invalidatesTags: [LIST]
    }),

    disableStaff: build.mutation({
      query: ({ id, reason }) => ({
        url: `/app/staff/${idPath(id)}/disable`,
        method: 'POST',
        body: reason ? { reason } : {}
      }),
      transformResponse: unwrap,
      invalidatesTags: [LIST]
    }),

    enableStaff: build.mutation({
      query: (id) => ({ url: `/app/staff/${idPath(id)}/enable`, method: 'POST' }),
      transformResponse: unwrap,
      invalidatesTags: [LIST]
    })
  })
});

export const { useListStaffQuery, useCreateStaffMutation, useDisableStaffMutation, useEnableStaffMutation } = staffApi;
